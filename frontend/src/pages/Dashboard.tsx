import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, CircleAlert, Download, LoaderCircle } from 'lucide-react';
import AppHeader from '../components/AppHeader';
import PipelineGraph from '../components/PipelineGraph';
import LogViewer from '../components/LogViewer';
import LeadTable from '../components/LeadTable';
import { useLeads } from '../hooks/useLeads';
import { useToast } from '../context/ToastContext';
import { exportToCSV } from '../utils/csvExporter';
import { API_BASE_URL, WS_BASE_URL, authHeaders } from '../config';
import type { AgentLog, RunState } from '../types';

const MIN_TASK_LENGTH = 10; // keeps one-word prompts from starting a full crew run

const EXAMPLES = [
  { label: 'AI startups in Bangalore', prompt: 'Find the top 2 AI startups in Bangalore and their founders' },
  { label: 'Vector databases', prompt: 'List 3 open-source vector databases with their licence and GitHub URL' },
  { label: 'Contact email', prompt: 'Find the contact email for the team behind sarvam.ai' },
];

const SUCCESS_ACTIONS = new Set(['Saved', 'Task Completed']);
const FAILURE_ACTIONS = new Set(['Error', 'Task Failed']);

const STATUS_LABEL: Record<RunState, string> = {
  idle: 'Idle',
  running: 'Running',
  done: 'Completed',
  failed: 'Failed',
};

const RUN_SHORTCUT = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ Enter' : 'Ctrl+Enter';

const Dashboard: React.FC = () => {
  const { showToast } = useToast();
  const { leads, isLoading, error: leadsError, refresh } = useLeads();

  const [task, setTask] = useState('');
  const [runState, setRunState] = useState<RunState>('idle');
  const [error, setError] = useState<string | null>(null);
  const [logs, setLogs] = useState<AgentLog[]>([]);

  const wsRef = useRef<WebSocket | null>(null);
  const runStateRef = useRef<RunState>('idle');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const isRunning = runState === 'running';
  const trimmed = task.trim();
  const tooShort = trimmed.length < MIN_TASK_LENGTH;
  const remaining = MIN_TASK_LENGTH - trimmed.length;

  const updateRunState = (next: RunState) => {
    runStateRef.current = next;
    setRunState(next);
  };

  useEffect(() => () => wsRef.current?.close(), []);

  const finish = (next: 'done' | 'failed') => {
    if (runStateRef.current !== 'running') return;
    updateRunState(next);
    showToast(
      next === 'done' ? 'Run finished. The record is saved.' : 'The run stopped with an error. See Activity.',
      next === 'done' ? 'success' : 'error',
    );
    refresh();
    // Give the trailing "Task Completed" message a moment to arrive, then close.
    const ws = wsRef.current;
    window.setTimeout(() => ws?.close(), 2000);
  };

  const startTask = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (isRunning || tooShort) return;

    setError(null);
    setLogs([]);
    updateRunState('running');

    try {
      const response = await fetch(`${API_BASE_URL}/api/webhook/start-task`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({ task_description: trimmed }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(typeof data.detail === 'string' ? data.detail : `The server answered ${response.status}.`);
      }

      wsRef.current?.close();
      const ws = new WebSocket(`${WS_BASE_URL}/ws/logs`);
      wsRef.current = ws;

      ws.onopen = () => ws.send(data.task_id);

      ws.onmessage = (event) => {
        let log: AgentLog;
        try {
          log = JSON.parse(event.data);
        } catch {
          console.error('Could not parse log message', event.data);
          return;
        }
        if (!log.timestamp) log.timestamp = new Date().toISOString();
        setLogs((prev) => [...prev, log]);

        if (FAILURE_ACTIONS.has(log.action)) finish('failed');
        else if (SUCCESS_ACTIONS.has(log.action)) finish('done');
      };

      ws.onclose = () => {
        if (wsRef.current === ws) wsRef.current = null;
        if (runStateRef.current === 'running') {
          updateRunState('idle');
          showToast('Lost the live connection. Saved records will still show up below.', 'info');
          refresh();
        }
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error.';
      setError(
        message === 'Failed to fetch' ? `Can't reach the server at ${API_BASE_URL}. Is the backend running?` : message,
      );
      updateRunState('failed');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) startTask();
  };

  const fillExample = (prompt: string) => {
    setTask(prompt);
    textareaRef.current?.focus();
  };

  return (
    <div className="shell shell-app">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <AppHeader current="run">
        <span className="status hide-sm" data-state={runState} role="status">
          <span className="status-dot" aria-hidden="true" />
          {STATUS_LABEL[runState]}
        </span>
      </AppHeader>

      <main id="main" className="container page">
        <h1 className="page-title">New run</h1>

        <form className="panel composer" onSubmit={startTask}>
          <label className="visually-hidden" htmlFor="task">
            What should the crew find?
          </label>
          <textarea
            id="task"
            ref={textareaRef}
            className="composer-input"
            rows={3}
            value={task}
            onChange={(e) => setTask(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="What should the crew find? For example: the top 2 AI startups in Bangalore and their founders"
            disabled={isRunning}
          />
          <div className="composer-foot">
            <div className="examples" role="group" aria-label="Example requests">
              {EXAMPLES.map((example) => (
                <button
                  key={example.label}
                  type="button"
                  className="chip"
                  onClick={() => fillExample(example.prompt)}
                  disabled={isRunning}
                  title={example.prompt}
                >
                  {example.label}
                </button>
              ))}
            </div>
            <div className="composer-submit">
              {trimmed.length > 0 && remaining > 0 && (
                <span className="composer-hint">
                  {remaining} more {remaining === 1 ? 'character' : 'characters'}
                </span>
              )}
              <button
                type="submit"
                className="btn btn-primary"
                disabled={isRunning || tooShort}
                aria-busy={isRunning}
                title={`Run crew (${RUN_SHORTCUT})`}
              >
                {isRunning ? (
                  <>
                    <LoaderCircle size={15} className="spin" aria-hidden="true" />
                    Running…
                  </>
                ) : (
                  <>
                    Run crew
                    <ArrowRight size={15} aria-hidden="true" />
                  </>
                )}
              </button>
            </div>
          </div>
        </form>

        {error && (
          <div className="notice notice-error" role="alert">
            <CircleAlert size={15} aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <section className="panel" aria-labelledby="pipeline-title">
          <div className="panel-head">
            <h2 id="pipeline-title" className="panel-title">
              Pipeline
            </h2>
          </div>
          <PipelineGraph logs={logs} runState={runState} />
        </section>

        <div className="split">
          <section className="panel" aria-labelledby="activity-title">
            <div className="panel-head">
              <h2 id="activity-title" className="panel-title">
                Activity
                {logs.length > 0 && <span className="count">{logs.length}</span>}
              </h2>
            </div>
            <LogViewer logs={logs} isRunning={isRunning} />
          </section>

          <section className="panel" aria-labelledby="records-title">
            <div className="panel-head">
              <h2 id="records-title" className="panel-title">
                Records
                {leads.length > 0 && <span className="count">{leads.length}</span>}
              </h2>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => exportToCSV(leads, 'omnicrew_records.csv')}
                disabled={leads.length === 0 || isLoading}
              >
                <Download size={14} aria-hidden="true" />
                Export CSV
              </button>
            </div>
            <LeadTable leads={leads} isLoading={isLoading} error={leadsError} />
          </section>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
