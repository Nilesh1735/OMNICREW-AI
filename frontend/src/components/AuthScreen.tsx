import React, { useCallback, useState } from 'react';
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Braces,
  Database,
  Repeat,
  Search,
  ShieldCheck,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import AuthDialog, { type AuthMode } from './AuthDialog';
import HeroPreview from './HeroPreview';
import ThemeToggle from './ThemeToggle';
import { Brand } from './AppHeader';
import { REPO_URL } from '../config';

const STEPS: { icon: LucideIcon; title: string; body: string }[] = [
  {
    icon: Search,
    title: 'Research',
    body: 'The researcher searches for relevant pages and reads them. Pages that only render with JavaScript are fetched through Jina Reader.',
  },
  {
    icon: Braces,
    title: 'Extract',
    body: 'The analyst turns the page text into a JSON record with the fields your request implies, such as founders, pricing or a contact email.',
  },
  {
    icon: ShieldCheck,
    title: 'Validate and save',
    body: 'The manager checks the output against the schema. Valid records are saved to your workspace and show up on the dashboard.',
  },
];

const FEATURES: { icon: LucideIcon; title: string; body: string }[] = [
  {
    icon: Repeat,
    title: 'Model fallback',
    body: 'Runs start on DeepSeek. If a provider errors or rate-limits, the crew is rebuilt on Mistral, then on Gemini.',
  },
  {
    icon: Zap,
    title: 'Cached repeats',
    body: 'The same request within an hour returns the cached result instead of calling a model again.',
  },
  {
    icon: Database,
    title: 'Flexible records',
    body: 'Fields live in a JSON payload, so a company lookup and a research-paper lookup can share one table.',
  },
  {
    icon: Activity,
    title: 'Live trace',
    body: 'Every agent step streams to the dashboard while the run is in progress. Finished records export to CSV.',
  },
];

const IconTile: React.FC<{ icon: LucideIcon }> = ({ icon: Icon }) => (
  <span className="icon-tile" aria-hidden="true">
    <Icon size={18} />
  </span>
);

const AuthScreen: React.FC = () => {
  const [authMode, setAuthMode] = useState<AuthMode | null>(null);
  const closeAuth = useCallback(() => setAuthMode(null), []);

  return (
    <div className="shell">
      <a className="skip-link" href="#main">
        Skip to content
      </a>

      <header className="app-header">
        <div className="container app-header-inner">
          <Brand />
          <div className="header-actions">
            <a className="btn btn-ghost hide-sm" href={REPO_URL} target="_blank" rel="noopener noreferrer">
              GitHub
              <ArrowUpRight size={14} aria-hidden="true" />
            </a>
            <ThemeToggle />
            <button type="button" className="btn btn-secondary" onClick={() => setAuthMode('login')}>
              Sign in
            </button>
          </div>
        </div>
      </header>

      <main id="main">
        <section className="hero" aria-labelledby="hero-title">
          <div className="container hero-copy">
            <h1 id="hero-title" className="display rise">
              Ask for data in plain English.{' '}
              <span className="display-muted">Get back structured records.</span>
            </h1>
            <p className="lead rise rise-1">
              A crew of AI agents researches the web, extracts the fields you ask for and validates every record
              before it is saved.
            </p>
            <div className="hero-actions rise rise-2">
              <button type="button" className="btn btn-primary btn-xl" onClick={() => setAuthMode('signup')}>
                Get started
                <ArrowRight size={16} aria-hidden="true" />
              </button>
              <a className="btn btn-secondary btn-xl" href={REPO_URL} target="_blank" rel="noopener noreferrer">
                View on GitHub
                <ArrowUpRight size={16} aria-hidden="true" />
              </a>
            </div>
          </div>
          <div className="container rise rise-3">
            <HeroPreview />
          </div>
        </section>

        <section className="container section" aria-labelledby="how-title">
          <div className="section-head">
            <h2 id="how-title" className="section-title">
              How a run works
            </h2>
            <p className="section-lead">One request, three agents, one validated record.</p>
          </div>
          <ol className="steps">
            {STEPS.map((step) => (
              <li key={step.title} className="step">
                <IconTile icon={step.icon} />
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
                <IconTile icon={feature.icon} />
                <h3>{feature.title}</h3>
                <p>{feature.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="container cta-wrap" aria-labelledby="cta-title">
          <div className="cta">
            <h2 id="cta-title" className="section-title">
              Start your first run
            </h2>
            <p className="section-lead">Create an account, describe the data you need and watch the crew work.</p>
            <button type="button" className="btn btn-primary btn-xl" onClick={() => setAuthMode('signup')}>
              Get started
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container">
          <span>OmniCrew AI · Built with CrewAI, FastAPI and React</span>
        </div>
      </footer>

      <AuthDialog mode={authMode} onModeChange={setAuthMode} onClose={closeAuth} />
    </div>
  );
};

export default AuthScreen;
