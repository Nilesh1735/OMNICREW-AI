import asyncio
import json
import os
import re
import redis
import logging
from agents.crew import run_crew
from db.mysql_client import create_pool, update_task_sync
from models.schemas import AgentLog

logger = logging.getLogger(__name__)

# Updated to use REDIS_URL for Upstash SSL compatibility
redis_client = redis.from_url(os.getenv("REDIS_URL", "redis://localhost:6379/0"), decode_responses=True)

# How long a run's events stay replayable for late WebSocket subscribers.
LOG_TTL_SECONDS = 3600
FAILURE_ACTIONS = {"Error", "Task Failed"}


async def redis_publisher(task_id: str, log_data: dict):
    """
    Publish one run event. Redis pub/sub does not keep messages, so each event
    is also appended to a short-lived list with a sequence number. The
    WebSocket replays that list on connect, so events sent before the browser
    subscribed (fast failures, cache hits) are not lost.
    """
    log_data['task_id'] = task_id
    log_data['seq'] = redis_client.incr(f"task_seq_{task_id}")
    message = json.dumps(log_data)

    pipe = redis_client.pipeline()
    pipe.rpush(f"task_history_{task_id}", message)
    pipe.expire(f"task_history_{task_id}", LOG_TTL_SECONDS)
    pipe.expire(f"task_seq_{task_id}", LOG_TTL_SECONDS)
    pipe.publish(f"task_logs_{task_id}", message)
    pipe.execute()


# Removed @celery_app.task so FastAPI BackgroundTasks can call this directly
def execute_agent_crew_task(task_id: str, task_description: str, target_url: str, user_id: str):
    loop = asyncio.new_event_loop()
    asyncio.set_event_loop(loop)
    loop.run_until_complete(create_pool())

    outcome = {"failed": False, "tokens": None}

    async def publish(task_id: str, log_data: dict):
        # Watch the event stream so the run's final status and token count can be stored.
        action = log_data.get("action")
        if action in FAILURE_ACTIONS:
            outcome["failed"] = True
        elif action == "LLMOps Cost Report":
            match = re.search(r"consumed:\s*(\d+)", log_data.get("thought_process") or "")
            if match:
                outcome["tokens"] = int(match.group(1))
        await redis_publisher(task_id, log_data)

    async def run_async():
        update_task_sync(task_id, "processing")
        try:
            await run_crew(task_id, task_description, target_url, publish, user_id)
            await publish(task_id, AgentLog(
                agent_name="System", action="Task Completed", thought_process="Extraction sequence finished successfully."
            ).model_dump(mode="json"))
        except Exception as e:
            logger.error(f"Task failed: {str(e)}")
            await publish(task_id, AgentLog(
                agent_name="System", action="Task Failed", thought_process=str(e)
            ).model_dump(mode="json"))
        finally:
            update_task_sync(task_id, "failed" if outcome["failed"] else "completed", outcome["tokens"])

    loop.run_until_complete(run_async())
