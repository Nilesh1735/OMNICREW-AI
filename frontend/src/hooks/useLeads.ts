import { useCallback, useEffect, useState } from 'react';
import type { LeadData } from '../types';
import { API_BASE_URL, authHeaders } from '../config';

const POLL_MS = 10_000;

export const useLeads = () => {
  const [leads, setLeads] = useState<LeadData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/leads`, { headers: authHeaders() });
      if (!response.ok) throw new Error(`The server answered ${response.status}.`);
      const data = await response.json();
      setLeads(Array.isArray(data) ? data : []);
      setError(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error.';
      setError(message === 'Failed to fetch' ? `Can't reach the server at ${API_BASE_URL}.` : message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    const interval = window.setInterval(refresh, POLL_MS);
    return () => window.clearInterval(interval);
  }, [refresh]);

  return { leads, isLoading, error, refresh };
};
