import React, { useState } from 'react';
import { ArrowUpRight, CircleAlert, LoaderCircle } from 'lucide-react';
import { PasswordInput } from './PasswordInput';
import PipelineGraph from './PipelineGraph';
import ThemeToggle from './ThemeToggle';
import { Brand } from './AppHeader';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { API_BASE_URL, REPO_URL } from '../config';
import type { AgentLog } from '../types';

type Mode = 'login' | 'signup';

const STEPS = [
  {
    title: 'Research',
    body: 'The researcher searches for relevant pages and reads them. Pages that only render with JavaScript are fetched through Jina Reader.',
  },
  {
    title: 'Extract',
    body: 'The analyst turns the page text into a JSON record with the fields your request implies, such as founders, pricing or a contact email.',
  },
  {
    title: 'Validate and save',
    body: 'The manager checks the output against the schema. Valid records are saved to your workspace and show up on the dashboard.',
  },
];

const FEATURES = [
  {
    title: 'Model fallback',
    body: 'Runs start on DeepSeek. If a provider errors or rate-limits, the crew is rebuilt on Mistral, then on Gemini.',
  },
  {
    title: 'Cached repeats',
    body: 'Sending the same request again within an hour returns the cached result instead of calling a model.',
  },
  {
    title: 'Flexible records',
    body: 'Fields live in a JSON payload, so a company lookup and a research-paper lookup can share one table.',
  },
  {
    title: 'Live trace',
    body: 'Each agent step streams to the dashboard while the run is in progress. Finished records export to CSV.',
  },
];

// Sample events that drive the real pipeline component in the preview below.
const PREVIEW_LOGS: AgentLog[] = [
  { agent_name: 'System', action: 'Executing Crew', thought_process: null },
  { agent_name: 'System', action: 'LLM Routing', thought_process: 'Engaging AI engine: DeepSeek' },
  { agent_name: 'System', action: 'LLM Fallback', thought_process: null },
  { agent_name: 'System', action: 'LLM Routing', thought_process: 'Engaging AI engine: Mistral AI' },
];

const AuthScreen: React.FC = () => {
  const { login } = useAuth();
  const { showToast } = useToast();

  const [mode, setMode] = useState<Mode>('login');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const isLogin = mode === 'login';

  const switchMode = (next: Mode) => {
    setMode(next);
    setErrorMessage(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsLoading(true);

    const endpoint = `${API_BASE_URL}/api/auth/${isLogin ? 'login' : 'signup'}`;
    const payload = isLogin ? { login_id: email, password } : { username, email, password };

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(typeof data.detail === 'string' ? data.detail : 'Authentication failed.');

      if (isLogin) {
        login(data.token);
      } else {
        showToast('Account created. Sign in to continue.', 'success');
        setMode('login');
        setPassword('');
        setUsername('');
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Authentication failed.';
      setErrorMessage(
        message === 'Failed to fetch' ? `Can't reach the server at ${API_BASE_URL}. Is the backend running?` : message,
      );
    } finally {
      setIsLoading(false);
    }
  };

  const submitLabel = isLoading
    ? isLogin
      ? 'Signing in…'
      : 'Creating account…'
    : isLogin
      ? 'Sign in'
      : 'Create account';

  return (
    <div className="shell">
      <a className="skip-link" href="#auth">
        Skip to sign in
      </a>

      <header className="app-header">
        <div className="container app-header-inner">
          <Brand />
          <div className="header-actions">
            <a className="btn btn-ghost" href={REPO_URL} target="_blank" rel="noopener noreferrer">
              GitHub
              <ArrowUpRight size={14} aria-hidden="true" />
            </a>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main>
        <div className="container hero">
          <div>
            <p className="eyebrow rise">Multi-agent web extraction</p>
            <h1 className="display rise rise-1">
              Ask for data in plain English. <span className="display-muted">Get back structured records.</span>
            </h1>
            <p className="lead rise rise-2">
              OmniCrew sends a small crew of agents to the web. A researcher finds and reads the pages, an analyst
              pulls out the fields you asked for, and a manager checks the result before it is saved.
            </p>
            <dl className="facts rise rise-3">
              <div>
                <dt>Agents</dt>
                <dd>CrewAI</dd>
              </div>
              <div>
                <dt>Models</dt>
                <dd>DeepSeek, Mistral, Gemini</dd>
              </div>
              <div>
                <dt>Backend</dt>
                <dd>FastAPI, Redis, MySQL</dd>
              </div>
            </dl>
          </div>

          <section id="auth" className="panel auth-panel rise rise-2" aria-labelledby="auth-title">
            <h2 id="auth-title" className="auth-title">
              {isLogin ? 'Sign in to OmniCrew' : 'Create your account'}
            </h2>
            <p className="auth-sub">
              {isLogin ? 'Pick up where your last run left off.' : 'Your runs and records stay in your own workspace.'}
            </p>

            <div className="segmented" role="group" aria-label="Account">
              <button type="button" aria-pressed={isLogin} onClick={() => switchMode('login')}>
                Sign in
              </button>
              <button type="button" aria-pressed={!isLogin} onClick={() => switchMode('signup')}>
                Create account
              </button>
            </div>

            <form onSubmit={handleSubmit} className="form">
              {errorMessage && (
                <div className="notice notice-error" role="alert">
                  <CircleAlert size={15} aria-hidden="true" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {!isLogin && (
                <div className="field">
                  <label className="field-label" htmlFor="auth-username">
                    Username
                  </label>
                  <input
                    id="auth-username"
                    className="input"
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    autoComplete="username"
                    required
                  />
                </div>
              )}

              <div className="field">
                <label className="field-label" htmlFor="auth-email">
                  {isLogin ? 'Email or username' : 'Email'}
                </label>
                <input
                  id="auth-email"
                  className="input"
                  type={isLogin ? 'text' : 'email'}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete={isLogin ? 'username' : 'email'}
                  placeholder="you@company.com"
                  required
                />
              </div>

              <div className="field">
                <label className="field-label" htmlFor="auth-password">
                  Password
                </label>
                <PasswordInput
                  id="auth-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={isLogin ? 'current-password' : 'new-password'}
                  required
                />
              </div>

              <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={isLoading}>
                {isLoading && <LoaderCircle size={16} className="spin" aria-hidden="true" />}
                {submitLabel}
              </button>
            </form>
          </section>
        </div>

        <section className="container section" aria-labelledby="how-title">
          <div className="section-head">
            <h2 id="how-title" className="section-title">
              How a run works
            </h2>
            <p className="section-lead">One request, three agents, one validated record.</p>
          </div>

          <figure className="panel preview">
            <div className="panel-head">
              <span className="panel-title">Pipeline</span>
              <span className="status" data-state="running">
                <span className="status-dot" aria-hidden="true" />
                Running
              </span>
            </div>
            <PipelineGraph logs={PREVIEW_LOGS} runState="running" />
            <figcaption className="preview-caption">
              Example of the dashboard during a run: DeepSeek failed, so the crew moved on to Mistral.
            </figcaption>
          </figure>

          <ol className="steps">
            {STEPS.map((step, i) => (
              <li key={step.title} className="step">
                <span className="step-index" aria-hidden="true">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="container section" aria-labelledby="built-title">
          <div className="section-head">
            <h2 id="built-title" className="section-title">
              Built to finish the run
            </h2>
            <p className="section-lead">What keeps a run going when a page or a provider misbehaves.</p>
          </div>
          <div className="features">
            {FEATURES.map((feature) => (
              <div key={feature.title} className="feature">
                <h3>{feature.title}</h3>
                <p>{feature.body}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container">
          <span>OmniCrew AI · Built with CrewAI, FastAPI and React</span>
        </div>
      </footer>
    </div>
  );
};

export default AuthScreen;
