export interface AgentLog {
  agent_name: string;
  action: string;
  thought_process: string | null;
  /** ISO string from the backend. Missing on a few System messages. */
  timestamp?: string;
}

export type Classification = 'High' | 'Medium' | 'Low';

export interface LeadData {
  id?: number;
  entity_name: string;
  data_payload: Record<string, unknown>;
  classification: Classification;
  /** Usually a URL, but the backend can also store "Internal Knowledge". */
  source_url: string;
  extracted_at?: string | null;
}

export interface TaskRecord {
  id: string;
  description: string;
  status: string;
  cost_tokens?: number | null;
  created_at: string;
}

export type RunState = 'idle' | 'running' | 'done' | 'failed';
