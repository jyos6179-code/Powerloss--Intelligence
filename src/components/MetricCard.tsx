import React from 'react';
import { Line, LineChart, ResponsiveContainer } from 'recharts';
import type { OperatingStatus } from '../types/energy';
import { StatusLabel } from './StatusLabel';

interface MetricCardProps {
  title: string;
  value: string;
  subtitle: string;
  deltaText: string;
  deltaTone?: 'positive' | 'negative' | 'neutral';
  status: OperatingStatus;
  statusText?: string;
  sparklineData: number[];
  strokeColor?: string;
}

export const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  subtitle,
  deltaText,
  deltaTone = 'neutral',
  status,
  statusText,
  sparklineData,
  strokeColor = '#19B9E8',
}) => {
  const chartData = sparklineData.map((v, i) => ({ idx: i, v }));
  const deltaClass =
    deltaTone === 'positive'
      ? 'text-emerald-600 dark:text-emerald-400'
      : deltaTone === 'negative'
        ? 'text-amber-600 dark:text-amber-400'
        : 'text-[var(--text-secondary)]';

  return (
    <div className="surface-panel rounded-xl p-5 flex flex-col justify-between gap-3 transition-colors duration-200 hover:border-[var(--border-strong)] min-w-0">
      <div className="flex items-start justify-between gap-2">
        <span className="text-[13px] font-medium text-[var(--text-secondary)] leading-snug">
          {title}
        </span>
        <StatusLabel status={status} text={statusText} compact />
      </div>

      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <div className="font-mono-data text-[26px] font-semibold tracking-tight text-[var(--text-primary)] leading-tight truncate">
            {value}
          </div>
          <div className="mt-1.5 flex items-center gap-1.5 text-xs text-[var(--text-muted)] flex-wrap">
            <span className={`font-medium tabular-nums ${deltaClass}`}>{deltaText}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{subtitle}</span>
          </div>
        </div>
        <div className="w-20 h-10 shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <Line
                type="monotone"
                dataKey="v"
                stroke={strokeColor}
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
