import React, { useEffect, useRef, useState } from 'react';
import { CircleAlert, LoaderCircle, X } from 'lucide-react';
import { PasswordInput } from './PasswordInput';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { API_BASE_URL } from '../config';

export type AuthMode = 'login' | 'signup';

interface AuthDialogProps {
  /** null keeps the dialog closed. */
  mode: AuthMode | null;
  onModeChange: (mode: AuthMode) => void;
  onClose: () => void;
}

const AuthDialog: React.FC<AuthDialogProps> = ({ mode, onModeChange, onClose }) => {
  const { login } = useAuth();
  const { showToast } = useToast();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const firstFieldRef = useRef<HTMLInputElement>(null);

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const isLogin = mode !== 'signup';

  // Drive the native <dialog>: it gives us the backdrop, Esc to close and a focus trap.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (mode && !dialog.open) {
      dialog.showModal();
      firstFieldRef.current?.focus();
    } else if (!mode && dialog.open) {
      dialog.close();
    }
  }, [mode]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const handleClose = () => onClose();
    dialog.addEventListener('close', handleClose);
    return () => dialog.removeEventListener('close', handleClose);
  }, [onClose]);

  useEffect(() => setErrorMessage(null), [mode]);

  // A click that lands on the dialog element itself is a click on the backdrop.
  const handleBackdropClick = (e: React.MouseEvent<HTMLDialogElement>) => {
    if (e.target === e.currentTarget) dialogRef.current?.close();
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
        onModeChange('login');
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
    <dialog ref={dialogRef} className="auth-dialog" aria-labelledby="auth-title" onClick={handleBackdropClick}>
      <div className="auth-dialog-body">
        <button
          type="button"
          className="btn btn-ghost btn-icon dialog-close"
          onClick={() => dialogRef.current?.close()}
          aria-label="Close"
        >
          <X size={16} aria-hidden="true" />
        </button>

        <h2 id="auth-title" className="auth-title">
          {isLogin ? 'Welcome back' : 'Create your account'}
        </h2>
        <p className="auth-sub">
          {isLogin ? 'Sign in to pick up where your last run left off.' : 'Your runs and records stay in your own workspace.'}
        </p>

        <div className="segmented" role="group" aria-label="Account">
          <button type="button" aria-pressed={isLogin} onClick={() => onModeChange('login')}>
            Sign in
          </button>
          <button type="button" aria-pressed={!isLogin} onClick={() => onModeChange('signup')}>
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
                ref={firstFieldRef}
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
              ref={isLogin ? firstFieldRef : undefined}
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
      </div>
    </dialog>
  );
};

export default AuthDialog;
