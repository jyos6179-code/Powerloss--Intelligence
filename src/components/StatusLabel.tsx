import { AlertTriangle, CheckCircle2, Info, OctagonAlert } from 'lucide-react';
import React from 'react';
import type { AlertSeverity, OperatingStatus } from '../types/energy';

interface StatusLabelProps {
  status: OperatingStatus | AlertSeverity;
  text?: string;
  compact?: boolean;
}

export const StatusLabel: React.FC<StatusLabelProps> = ({ status, text, compact = false }) => {
  const config: Record<
    OperatingStatus | AlertSeverity,
    { label: string; colorClass: string; icon: React.ReactNode }
  > = {
    normal: {
      label: text ?? 'Normal',
      colorClass: 'text-emerald-600 dark:text-emerald-400',
      icon: <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />,
    },
    warning: {
      label: text ?? 'Warning',
      colorClass: 'text-amber-600 dark:text-amber-400',
      icon: <AlertTriangle className="w-3.5 h-3.5 shrink-0" />,
    },
    critical: {
      label: text ?? 'Critical',
      colorClass: 'text-red-600 dark:text-red-400',
      icon: <OctagonAlert className="w-3.5 h-3.5 shrink-0" />,
    },
    info: {
      label: text ?? 'Informational',
      colorClass: 'text-sky-600 dark:text-sky-400',
      icon: <Info className="w-3.5 h-3.5 shrink-0" />,
    },
  };

  const entry = config[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 font-medium whitespace-nowrap shrink-0 ${
        compact ? 'text-xs' : 'text-[13px]'
      } ${entry.colorClass}`}
    >
      {entry.icon}
      <span>{entry.label}</span>
    </span>
  );
};
