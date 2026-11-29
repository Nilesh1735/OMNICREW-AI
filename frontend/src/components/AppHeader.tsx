import React, { ReactNode } from 'react';
import { LogOut } from 'lucide-react';
import ThemeToggle from './ThemeToggle';
import { useAuth } from '../context/AuthContext';

type Section = 'run' | 'history';

interface AppHeaderProps {
  current: Section;
  /** Extra items shown before the theme toggle, e.g. the run status. */
  children?: ReactNode;
}

export const Brand: React.FC = () => (
  <a href="/" className="brand" aria-label="OmniCrew AI home">
    <img src="/favicon.svg" alt="" width={24} height={24} />
    <span className="brand-text">
      OmniCrew <span className="brand-suffix">AI</span>
    </span>
  </a>
);

const NAV: { id: Section; label: string; href: string }[] = [
  { id: 'run', label: 'Run', href: '/' },
  { id: 'history', label: 'History', href: '/?view=history' },
];

const AppHeader: React.FC<AppHeaderProps> = ({ current, children }) => {
  const { logout } = useAuth();

  return (
    <header className="app-header">
      <div className="container app-header-inner">
        <Brand />
        <nav className="app-nav" aria-label="Main">
          {NAV.map((item) => (
            <a key={item.id} href={item.href} aria-current={current === item.id ? 'page' : undefined}>
              {item.label}
            </a>
          ))}
        </nav>
        <div className="header-actions">
          {children}
          <ThemeToggle />
          <button type="button" className="btn btn-ghost" onClick={logout} aria-label="Sign out">
            <LogOut size={15} aria-hidden="true" />
            <span className="hide-sm">Sign out</span>
          </button>
        </div>
      </div>
    </header>
  );
};

export default AppHeader;
