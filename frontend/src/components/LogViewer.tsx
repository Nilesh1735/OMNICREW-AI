import React, { useEffect, useRef, useState } from 'react';
import { Activity } from 'lucide-react';
import EmptyState from './EmptyState';
import type { AgentLog } from '../types';
import { formatTime, parseServerDate } from '../config';

interface LogViewerProps {
  logs: AgentLog[];
  isRunning: boolean;
}

type Tone = 'success' | 'danger' | 'warning' | 'accent' | undefined;

const TONES: Record<string, Tone> = {
  Saved: 'success',
  'Task Completed': 'success',
  'Task Failed': 'danger',
  Error: 'danger',
  'LLM Fallback': 'warning',
  'Cache Hit': 'accent',
};

// LangChain callbacks report the run UUID as the agent name; show something readable instead.
const displayAgent = (name: string) => (/^[0-9a-f-]{20,}$/i.test(name) ? 'Agent' : name);

const CLAMP_AT = 280;

const LogText: React.FC<{ text: string }> = ({ text }) => {
  const [expanded, setExpanded] = useState(false);
  const long = text.length > CLAMP_AT;

  return (
    <>
      <p className={`log-text${long && !expanded ? ' is-clamped' : ''}`}>{text}</p>
      {long && (
        <button type="button" className="text-button" onClick={() => setExpanded((v) => !v)}>
          {expanded ? 'Show less' : 'Show more'}
        </button>
      )}
    </>
  );
};

const LogViewer: React.FC<LogViewerProps> = ({ logs, isRunning }) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const pinnedToBottom = useRef(true);

  // Follow new entries only while the reader is already at the bottom,
  // and scroll the panel itself rather than the whole page.
  useEffect(() => {
    const el = scrollRef.current;
    if (el && pinnedToBottom.current) el.scrollTop = el.scrollHeight;
  }, [logs]);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    pinnedToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
  };

  if (logs.length === 0) {
    return (
      <EmptyState icon={Activity} title={isRunning ? 'Waiting for the first step…' : 'No activity yet'}>
        {isRunning
          ? 'The crew is starting up. Steps appear here as they happen.'
          : 'Start a run and each agent step streams in here.'}
      </EmptyState>
    );
  }

  return (
    // Focusable so keyboard users can scroll the log with the arrow keys.
    <div
      className="scroll-area"
      ref={scrollRef}
      onScroll={handleScroll}
      tabIndex={0}
      role="region"
      aria-label="Activity log"
    >
      <ol className="log-list" aria-live="polite" aria-relevant="additions">
        {logs.map((log, index) => {
          const time = formatTime(parseServerDate(log.timestamp));
          return (
            <li key={index} className="log-item">
              <time className="log-time" dateTime={log.timestamp}>
                {time}
              </time>
              <div>
                <div className="log-meta">
                  <span className="log-agent">{displayAgent(log.agent_name)}</span>
                  <span className="tag" data-tone={TONES[log.action]}>
                    {log.action}
                  </span>
                </div>
                {log.thought_process && <LogText text={log.thought_process} />}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
};

export default LogViewer;
