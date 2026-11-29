// Uses the Vercel env var in production, falls back to localhost for development.
export const API_BASE_URL: string = import.meta.env.VITE_API_URL || 'http://localhost:8000';
export const WS_BASE_URL = API_BASE_URL.replace(/^http/, 'ws');

export const TOKEN_KEY = 'omnicrew_token';
export const REPO_URL = 'https://github.com/Nilesh1735/OMNICREW-AI';

export const authHeaders = (): Record<string, string> => ({
  Authorization: `Bearer ${localStorage.getItem(TOKEN_KEY) || 'no_token'}`,
});

/**
 * The backend serialises naive UTC datetimes (no "Z"), which browsers would
 * otherwise read as local time. Treat offset-less values as UTC.
 */
export const parseServerDate = (value?: string | null): Date | null => {
  if (!value) return null;
  const hasZone = /([zZ]|[+-]\d\d:?\d\d)$/.test(value);
  const date = new Date(hasZone ? value : `${value}Z`);
  return Number.isNaN(date.getTime()) ? null : date;
};

export const formatTime = (date: Date | null): string =>
  date ? date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }) : '';

export const formatDateTime = (date: Date | null): string =>
  date
    ? date.toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
    : '—';
