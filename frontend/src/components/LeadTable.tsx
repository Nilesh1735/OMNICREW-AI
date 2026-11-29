import React, { ReactNode, useState } from 'react';
import { ArrowUpRight, ChevronRight, CircleAlert, Database } from 'lucide-react';
import EmptyState from './EmptyState';
import type { Classification, LeadData } from '../types';
import { formatDateTime, parseServerDate } from '../config';

interface LeadTableProps {
  leads: LeadData[];
  isLoading: boolean;
  error: string | null;
}

const CLASS_TONE: Record<Classification, string | undefined> = {
  High: 'success',
  Medium: 'warning',
  Low: undefined,
};

const hostOf = (url: string): string | null => {
  try {
    const { protocol, hostname } = new URL(url);
    return protocol.startsWith('http') ? hostname.replace(/^www\./, '') : null;
  } catch {
    return null;
  }
};

const renderValue = (value: unknown): ReactNode => {
  if (value === null || value === undefined || value === '') return <span className="cell-muted">—</span>;
  if (typeof value === 'string') {
    if (/^https?:\/\//i.test(value)) {
      return (
        <a className="link" href={value} target="_blank" rel="noopener noreferrer">
          {value}
        </a>
      );
    }
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      return (
        <a className="link" href={`mailto:${value}`}>
          {value}
        </a>
      );
    }
    return value;
  }
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  if (Array.isArray(value) && value.every((v) => typeof v !== 'object')) return value.join(', ');
  return <code className="code-inline">{JSON.stringify(value)}</code>;
};

const LeadTable: React.FC<LeadTableProps> = ({ leads, isLoading, error }) => {
  const [expanded, setExpanded] = useState<string | null>(null);

  if (isLoading) {
    return (
      <div className="skeleton-list" aria-label="Loading records">
        {[72, 88, 64].map((w) => (
          <div key={w} className="skeleton" style={{ width: `${w}%` }} />
        ))}
      </div>
    );
  }

  if (error && leads.length === 0) {
    return (
      <EmptyState icon={CircleAlert} title="Couldn't load records" isError>
        {error}
      </EmptyState>
    );
  }

  if (leads.length === 0) {
    return (
      <EmptyState icon={Database} title="No records yet">
        Records the manager validates and saves appear here.
      </EmptyState>
    );
  }

  return (
    <div className="scroll-area table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th scope="col">Entity</th>
            <th scope="col">Classification</th>
            <th scope="col">Source</th>
            <th scope="col" className="hide-sm">
              Extracted
            </th>
          </tr>
        </thead>
        <tbody>
          {leads.map((lead, index) => {
            const key = String(lead.id ?? `${lead.entity_name}-${index}`);
            const isOpen = expanded === key;
            const host = hostOf(lead.source_url);
            const fields = Object.entries(lead.data_payload || {});
            const panelId = `lead-${key}`;

            return (
              <React.Fragment key={key}>
                <tr className="is-row">
                  <td>
                    <button
                      type="button"
                      className="row-toggle"
                      aria-expanded={isOpen}
                      aria-controls={isOpen ? panelId : undefined}
                      onClick={() => setExpanded(isOpen ? null : key)}
                    >
                      <ChevronRight size={14} aria-hidden="true" />
                      {lead.entity_name}
                    </button>
                  </td>
                  <td>
                    <span className="tag" data-tone={CLASS_TONE[lead.classification]}>
                      <span className="tag-dot" aria-hidden="true" />
                      {lead.classification}
                    </span>
                  </td>
                  <td className="cell-nowrap">
                    {host ? (
                      <a className="link" href={lead.source_url} target="_blank" rel="noopener noreferrer">
                        {host}
                        <ArrowUpRight size={12} aria-hidden="true" />
                      </a>
                    ) : (
                      <span className="cell-muted">{lead.source_url || '—'}</span>
                    )}
                  </td>
                  <td className="cell-muted cell-nowrap tabular hide-sm">
                    {formatDateTime(parseServerDate(lead.extracted_at))}
                  </td>
                </tr>
                {isOpen && (
                  <tr id={panelId}>
                    <td colSpan={4} className="payload-cell">
                      <div className="payload">
                        {fields.length === 0 ? (
                          <span className="cell-muted">No extra fields were extracted for this record.</span>
                        ) : (
                          <dl className="kv">
                            {fields.map(([k, v]) => (
                              <React.Fragment key={k}>
                                <dt>{k}</dt>
                                <dd>{renderValue(v)}</dd>
                              </React.Fragment>
                            ))}
                          </dl>
                        )}
                      </div>
                    </td>
                  </tr>
                )}
              </React.Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

export default LeadTable;
