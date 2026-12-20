import { ArrowDown } from 'lucide-react';
import React, { useState } from 'react';

interface PipelineNode {
  id: string;
  stage: string;
  title: string;
  detail: string;
  output: string;
}

const PIPELINE_NODES: PipelineNode[] = [
  {
    id: 'acquisition',
    stage: '01',
    title: 'Household Electrical Data / CSV Dataset',
    detail: 'Accepts wide appliance-level CSVs, long-format appliance CSVs, aggregate household logs, or synthetic demo readings.',
    output: 'Raw tabular rows',
  },
  {
    id: 'validation',
    stage: '02',
    title: 'CSV Validation & Data Preprocessing',
    detail: 'Detects delimiter and schema, handles missing/NaN entries, parses timestamps, and filters invalid negative values.',
    output: 'Clean time-indexed records',
  },
  {
    id: 'mapping',
    stage: '03',
    title: 'Appliance Identification & Column Mapping',
    detail: 'Auto-matches columns (refrigerator, AC, fan, TV, washing machine, lighting) and lets users override mappings interactively.',
    output: 'Canonical appliance series',
  },
  {
    id: 'features',
    stage: '04',
    title: 'Feature Engineering & Power/Energy Calculations',
    detail: 'Extracts rolling mean/std, step deltas, cyclic time-of-day features, P = V × I × PF (with explicit PF note), and trapezoidal energy Σ [P × Δt] / 1000.',
    output: 'kWh totals & ML feature matrix',
  },
  {
    id: 'isolation',
    stage: '05',
    title: 'Isolation Forest Anomaly Detection',
    detail: 'Runs appliance-level Isolation Forest trees in TypeScript to score outlier intervals based on average path length.',
    output: 'Anomaly score (0–1) & severity',
  },
  {
    id: 'classifier',
    stage: '06',
    title: 'Operating-Condition Classification',
    detail: 'Categorizes flagged events into normal, sudden increase, excessive duration, unusual standby, or temperature deviation (rule-based demo mode when unlabelled; ready for Random Forest/XGBoost with labelled data).',
    output: 'Condition label & inspection hint',
  },
  {
    id: 'xai',
    stage: '07',
    title: 'Explainable AI & Energy Cost Estimation',
    detail: 'Generates plain-language explanations with normalized feature contribution bars and calculates bills using editable ₹/kWh tariff and baseline-guarded excess energy.',
    output: 'Human-readable insights & ₹ estimates',
  },
  {
    id: 'dashboard',
    stage: '08',
    title: 'Dashboard, Analytics, Alerts & Reports',
    detail: 'Delivers interactive Recharts visualizations, live simulation, alert triage, PDF/CSV exports, and persistent settings.',
    output: 'Decision-support workspace',
  },
];

export const ArchitectureDiagram: React.FC = () => {
  const [selectedId, setSelectedId] = useState<string>(PIPELINE_NODES[0].id);
  const selected = PIPELINE_NODES.find((n) => n.id === selectedId) ?? PIPELINE_NODES[0];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-7 flex flex-col items-stretch">
        {PIPELINE_NODES.map((node, index) => {
          const isSelected = node.id === selected.id;
          return (
            <React.Fragment key={node.id}>
              <button
                type="button"
                onClick={() => setSelectedId(node.id)}
                className={`text-left w-full rounded-xl px-4 py-3.5 transition-all duration-150 flex items-center justify-between gap-4 border ${
                  isSelected
                    ? 'bg-[var(--accent-cyan-soft)] border-[var(--accent-cyan)] text-[var(--text-primary)]'
                    : 'surface-panel hover:border-[var(--border-strong)] text-[var(--text-primary)]'
                }`}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className="font-mono-data text-xs font-semibold text-[var(--accent-cyan)] shrink-0">
                    {node.stage}
                  </span>
                  <span className="text-sm font-medium truncate">{node.title}</span>
                </div>
                <span className="hidden sm:inline text-xs text-[var(--text-muted)] whitespace-nowrap shrink-0">
                  {node.output}
                </span>
              </button>
              {index < PIPELINE_NODES.length - 1 && (
                <div className="flex justify-center py-1.5 text-[var(--text-muted)]">
                  <ArrowDown className="w-4 h-4" />
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>

      <div className="lg:col-span-5 lg:sticky lg:top-24 surface-panel rounded-xl p-6 flex flex-col gap-4">
        <div className="text-xs font-mono-data text-[var(--accent-cyan)]">
          Stage {selected.stage} of 08
        </div>
        <h4 className="font-display text-lg font-semibold text-[var(--text-primary)] leading-snug">
          {selected.title}
        </h4>
        <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{selected.detail}</p>
        <div className="pt-3 hairline-t flex items-center justify-between gap-3 text-xs">
          <span className="text-[var(--text-muted)]">Primary Output</span>
          <span className="font-medium text-[var(--text-primary)]">{selected.output}</span>
        </div>
      </div>
    </div>
  );
};
