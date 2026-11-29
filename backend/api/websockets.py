from fastapi import APIRouter, WebSocket, WebSocketDisconnect
import redis
import os
import json
import logging
import asyncio

router = APIRouter()
logger = logging.getLogger(__name__)

# Updated to use REDIS_URL for Upstash SSL compatibility
redis_client = redis.from_url(os.getenv("REDIS_URL", "redis://localhost:6379/0"), decode_responses=True)


def _seq(raw: str):
    try:
        return json.loads(raw).get("seq")
    except (ValueError, AttributeError):
        return None


@router.websocket("/ws/logs")
async def websocket_logs(websocket: WebSocket):
    await websocket.accept()
    pubsub = redis_client.pubsub()
    try:
        task_id = await websocket.receive_text()
        # Subscribe first, then replay what was published before we connected.
        # Anything published in between arrives twice; the sequence number drops the copy.
        pubsub.subscribe(f"task_logs_{task_id}")
        sent = set()
        for raw in redis_client.lrange(f"task_history_{task_id}", 0, -1):
            sent.add(_seq(raw))
            await websocket.send_text(raw)

        while True:
            message = await asyncio.to_thread(pubsub.get_message, ignore_subscribe_messages=True, timeout=1.0)
            if message and message['type'] == 'message':
                seq = _seq(message['data'])
                if seq is None or seq not in sent:
                    sent.add(seq)
                    await websocket.send_text(message['data'])
            await asyncio.sleep(0.01)
    except WebSocketDisconnect:
        logger.info("WebSocket disconnected")
    except Exception as e:
        logger.error(f"WebSocket error: {str(e)}")
    finally:
        pubsub.close()
