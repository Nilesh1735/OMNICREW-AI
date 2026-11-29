import React, { useId, useMemo } from 'react';
import { Check, ChevronRight, X } from 'lucide-react';
import type { AgentLog, RunState } from '../types';

type StageState = 'pending' | 'active' | 'done' | 'failed';
type ModelState = 'idle' | 'active' | 'used' | 'failed';

interface PipelineGraphProps {
  logs: AgentLog[];
  runState: RunState;
}

const STAGES = [
  { id: 'request', name: 'Request', desc: 'Prompt queued for the crew' },
  { id: 'crew', name: 'Research & extract', desc: 'Researcher reads pages, analyst pulls fields' },
  { id: 'validate', name: 'Validate', desc: 'Manager checks the JSON schema' },
  { id: 'save', name: 'Save', desc: 'Record written to your workspace' },
] as const;

const MODELS = [
  { id: 'deepseek', name: 'DeepSeek', tier: '1' },
  { id: 'mistral', name: 'Mistral', tier: '2' },
  { id: 'gemini', name: 'Gemini', tier: '3' },
] as const;

const STATE_LABEL: Record<StageState, string> = {
  pending: 'Waiting',
  active: 'In progress',
  done: 'Done',
  failed: 'Failed',
};

const detectModel = (text: string | null): string | null => {
  const t = (text || '').toLowerCase();
  return MODELS.find((m) => t.includes(m.id))?.id ?? null;
};

const PipelineGraph: React.FC<PipelineGraphProps> = ({ logs, runState }) => {
  const chainLabelId = useId();
  const { stages, models, tokens, cached } = useMemo(() => {
    const seen = new Set(logs.map((l) => l.action));
    const started = logs.length > 0 || runState === 'running';
    const crewStarted = seen.has('Executing Crew') || seen.has('LLM Routing') || seen.has('Cache Hit');
    const validating = seen.has('Validation');
    const saved = seen.has('Saved');

    const states: StageState[] = [
      started ? (logs.length > 0 ? 'done' : 'active') : 'pending',
      validating ? 'done' : crewStarted ? 'active' : 'pending',
      saved ? 'done' : validating ? 'active' : 'pending',
      saved ? 'done' : 'pending',
    ];

    // A failed run marks the stage it was in (or the first unfinished one) as failed.
    if (runState === 'failed') {
      const idx = states.findIndex((s) => s === 'active');
      const target = idx !== -1 ? idx : states.findIndex((s) => s !== 'done');
      if (target !== -1) states[target] = 'failed';
    } else if (runState !== 'running') {
      // Nothing is "in progress" once the run has stopped.
      for (let i = 0; i < states.length; i++) if (states[i] === 'active') states[i] = 'pending';
    }

    // Model chain: every engine that was routed to before the latest one failed.
    const routed = logs
      .filter((l) => l.action === 'LLM Routing')
      .map((l) => detectModel(l.thought_process))
      .filter((m): m is string => m !== null);
    const current = routed[routed.length - 1];
    const modelStates: Record<string, ModelState> = {};
    for (const m of MODELS) {
      const last = routed.lastIndexOf(m.id);
      if (last === -1) modelStates[m.id] = 'idle';
      else if (m.id !== current) modelStates[m.id] = 'failed';
      else if (validating || runState === 'done') modelStates[m.id] = 'used';
      else if (runState === 'failed') modelStates[m.id] = 'failed';
      else if (runState === 'running') modelStates[m.id] = 'active';
      else modelStates[m.id] = 'used';
    }

    const costLog = logs.find((l) => l.action === 'LLMOps Cost Report');
    const tokenMatch = costLog?.thought_process?.match(/consumed:\s*([\d,]+)/i);

    return {
      stages: states,
      models: modelStates,
      tokens: tokenMatch ? Number(tokenMatch[1].replace(/,/g, '')) : null,
      cached: seen.has('Cache Hit'),
    };
  }, [logs, runState]);

  return (
    <div className="pipeline">
      <ol className="stages" aria-label="Run stages">
        {STAGES.map((stage, i) => {
          const state = stages[i];
          const label = stage.id === 'crew' && cached && state === 'done' ? 'From cache' : STATE_LABEL[state];
          return (
            <li key={stage.id} className="stage" data-state={state}>
              <span className="stage-marker" aria-hidden="true">
                {state === 'done' ? <Check size={14} /> : state === 'failed' ? <X size={14} /> : i + 1}
              </span>
              <p className="stage-name">{stage.name}</p>
              <p className="stage-desc">{stage.desc}</p>
              <p className="stage-state">
                <span className="visually-hidden">Status: </span>
                {label}
              </p>
            </li>
          );
        })}
      </ol>

      <div className="models">
        <span className="models-label" id={chainLabelId}>
          Model fallback
        </span>
        <ol className="model-chain" aria-labelledby={chainLabelId}>
          {MODELS.map((model, i) => {
            const state = models[model.id];
            return (
              <li key={model.id}>
                {i > 0 && <ChevronRight size={14} className="chain-arrow" aria-hidden="true" />}
                <span className="model" data-state={state}>
                  <span className="model-tier" aria-hidden="true">
                    {model.tier}
                  </span>
                  <span className="model-name">{model.name}</span>
                  {state === 'active' && <span className="model-note">running</span>}
                  {state === 'failed' && <span className="model-note">failed</span>}
                  {state === 'used' && <Check size={12} aria-label="used" />}
                </span>
              </li>
            );
          })}
        </ol>
        {tokens !== null && (
          <span className="models-meta tabular">{tokens.toLocaleString()} tokens</span>
        )}
      </div>
    </div>
  );
};

export default PipelineGraph;
