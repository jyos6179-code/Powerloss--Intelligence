import React from 'react';
import { Link } from 'react-router-dom';

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  actionTo?: string;
  onAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  actionLabel,
  actionTo,
  onAction,
}) => {
  return (
    <div className="surface-panel rounded-xl p-10 flex flex-col items-center text-center gap-3">
      <div className="w-11 h-11 rounded-lg surface-elevated flex items-center justify-center text-[var(--accent-cyan)]">
        {icon}
      </div>
      <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">{title}</h3>
      <p className="text-sm text-[var(--text-secondary)] max-w-md leading-relaxed">{description}</p>
      {actionLabel && actionTo && (
        <Link
          to={actionTo}
          className="mt-2 inline-flex items-center justify-center px-4 py-2 rounded-lg text-sm font-medium bg-[#19B9E8] text-[#071426] hover:bg-[#38C8F2] transition-colors whitespace-nowrap shrink-0"
        >
          {actionLabel}
        </Link>
      )}
      {actionLabel && onAction && !actionTo && (
        <button
          type="button"
          onClick={onAction}
          className="mt-2 inline-flex items-center justify-center px-4 py-2 rounded-lg text-sm font-medium bg-[#19B9E8] text-[#071426] hover:bg-[#38C8F2] transition-colors whitespace-nowrap shrink-0"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
};
