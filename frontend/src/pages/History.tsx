import React, { useCallback, useEffect, useState } from 'react';
import { ArrowRight, CircleAlert, Inbox, RotateCw } from 'lucide-react';
import AppHeader from '../components/AppHeader';
import EmptyState from '../components/EmptyState';
import { API_BASE_URL, authHeaders, formatDateTime, parseServerDate } from '../config';
import type { TaskRecord } from '../types';

const STATUS_TONE: Record<string, string | undefined> = {
  completed: 'success',
  failed: 'danger',
};

const capitalise = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const History: React.FC = () => {
  const [tasks, setTasks] = useState<TaskRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE_URL}/api/tasks/history`, { headers: authHeaders() });
      if (!res.ok) throw new Error(`The server answered ${res.status}.`);
      const data = await res.json();
      setTasks(Array.isArray(data) ? data : []);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error.';
      setError(message === 'Failed to fetch' ? `Can't reach the server at ${API_BASE_URL}.` : message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  let body: React.ReactNode;
  if (loading) {
    body = (
      <div className="skeleton-list" aria-label="Loading history">
        {[84, 70, 90, 62].map((w) => (
          <div key={w} className="skeleton" style={{ width: `${w}%` }} />
        ))}
      </div>
    );
  } else if (error) {
    body = (
      <EmptyState
        icon={CircleAlert}
        title="Couldn't load your history"
        isError
        action={
          <button type="button" className="btn btn-secondary btn-sm" onClick={load}>
            <RotateCw size={14} aria-hidden="true" />
            Try again
          </button>
        }
      >
        {error}
      </EmptyState>
    );
  } else if (tasks.length === 0) {
    body = (
      <EmptyState
        icon={Inbox}
        title="No runs yet"
        action={
          <a href="/" className="btn btn-primary btn-sm">
            Start a run
            <ArrowRight size={14} aria-hidden="true" />
          </a>
        }
      >
        Runs you start from the dashboard are listed here.
      </EmptyState>
    );
  } else {
    body = (
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th scope="col">Request</th>
              <th scope="col">Status</th>
              <th scope="col" className="hide-sm">
                Tokens
              </th>
              <th scope="col">Started</th>
            </tr>
          </thead>
          <tbody>
            {tasks.map((task) => (
              <tr key={task.id} className="is-row" title={`Run ${task.id}`}>
                <td className="cell-clip">{task.description}</td>
                <td>
                  <span className="tag" data-tone={STATUS_TONE[task.status]}>
                    <span className="tag-dot" aria-hidden="true" />
                    {capitalise(task.status)}
                  </span>
                </td>
                <td className="cell-muted tabular hide-sm">
                  {task.cost_tokens ? task.cost_tokens.toLocaleString() : '—'}
                </td>
                <td className="cell-muted cell-nowrap tabular">{formatDateTime(parseServerDate(task.created_at))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div className="shell shell-app">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <AppHeader current="history" />
      <main id="main" className="container page">
        <div className="page-head">
          <h1 className="page-title">History</h1>
          <p className="page-lead">Your 20 most recent runs, newest first.</p>
        </div>
        <section className="panel" aria-label="Recent runs">
          {body}
        </section>
      </main>
    </div>
  );
};

export default History;
