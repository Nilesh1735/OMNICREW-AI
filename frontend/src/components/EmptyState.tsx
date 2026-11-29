import React, { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  isError?: boolean;
}

const EmptyState: React.FC<EmptyStateProps> = ({ icon: Icon, title, children, action, isError }) => (
  <div className="empty" role={isError ? 'alert' : undefined} data-tone={isError ? 'danger' : undefined}>
    <span className="empty-icon" aria-hidden="true">
      <Icon size={18} />
    </span>
    <span className="empty-title">{title}</span>
    {children && <span className="empty-text">{children}</span>}
    {action}
  </div>
);

export default EmptyState;
