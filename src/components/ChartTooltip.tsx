import React from 'react';

interface ChartTooltipProps {
  active?: boolean;
  payload?: Array<{
    name?: string;
    value?: number | string;
    color?: string;
    dataKey?: string;
  }>;
  label?: string;
  unit?: string;
  valueFormatter?: (val: number, name: string) => string;
}

export const ChartTooltip: React.FC<ChartTooltipProps> = ({
  active,
  payload,
  label,
  unit = '',
  valueFormatter,
}) => {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="rounded-lg bg-[#071426] border border-[rgba(25,185,232,0.3)] px-3.5 py-2.5 shadow-xl text-xs text-[#F1F5F9]">
      {label && <div className="font-medium text-[#A8B9CF] mb-1.5">{label}</div>}
      <div className="flex flex-col gap-1">
        {payload.map((entry, idx) => {
          const numericVal = typeof entry.value === 'number' ? entry.value : Number(entry.value ?? 0);
          const name = String(entry.name ?? entry.dataKey ?? 'Value');
          const formatted = valueFormatter
            ? valueFormatter(numericVal, name)
            : `${Number.isFinite(numericVal) ? numericVal.toFixed(1) : entry.value}${unit ? ` ${unit}` : ''}`;
          return (
            <div key={`${name}-${idx}`} className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-1.5 text-[#CBD5E1]">
                <span
                  className="inline-block w-2 h-2 rounded-sm shrink-0"
                  style={{ backgroundColor: entry.color || '#19B9E8' }}
                />
                <span>{name}</span>
              </span>
              <span className="font-mono-data font-medium text-white">{formatted}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
