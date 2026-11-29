import React from 'react';
import { LoaderCircle } from 'lucide-react';
import PipelineGraph from './PipelineGraph';
import type { AgentLog } from '../types';

// Sample events that drive the real pipeline component: DeepSeek fails, Mistral takes over.
const PREVIEW_LOGS: AgentLog[] = [
  { agent_name: 'System', action: 'Executing Crew', thought_process: null },
  { agent_name: 'System', action: 'LLM Routing', thought_process: 'Engaging AI engine: DeepSeek' },
  { agent_name: 'System', action: 'LLM Fallback', thought_process: null },
  { agent_name: 'System', action: 'LLM Routing', thought_process: 'Engaging AI engine: Mistral AI' },
];

/** A static, non-interactive picture of the dashboard mid-run, built from the real components. */
const HeroPreview: React.FC = () => (
  <div
    className="hero-preview"
    role="img"
    aria-label="The OmniCrew dashboard during a run. DeepSeek failed, so the crew moved on to Mistral."
  >
    <div className="preview-window">
      <div className="preview-bar">
        <span className="brand">
          <img src="/favicon.svg" alt="" width={22} height={22} />
          <span>
            OmniCrew <span className="brand-suffix">AI</span>
          </span>
        </span>
        <span className="preview-nav">
          <span data-current="true">Run</span>
          <span>History</span>
        </span>
        <span className="status" data-state="running">
          <span className="status-dot" />
          Running
        </span>
      </div>

      <div className="preview-body">
        <div className="panel preview-composer">
          <p className="preview-prompt">Find the top 2 AI startups in Bangalore and their founders</p>
          <div className="composer-foot">
            <div className="examples">
              <span className="chip">AI startups in Bangalore</span>
              <span className="chip">Vector databases</span>
              <span className="chip">Contact email</span>
            </div>
            <span className="btn btn-primary preview-run">
              <LoaderCircle size={15} className="spin" />
              Running…
            </span>
          </div>
        </div>

        <div className="panel">
          <div className="panel-head">
            <span className="panel-title">Pipeline</span>
          </div>
          <PipelineGraph logs={PREVIEW_LOGS} runState="running" />
        </div>
      </div>
    </div>
  </div>
);

export default HeroPreview;
