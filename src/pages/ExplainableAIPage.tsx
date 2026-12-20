import { Lightbulb } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ChartTooltip } from '../components/ChartTooltip';
import { EmptyState } from '../components/EmptyState';
import { StatusLabel } from '../components/StatusLabel';
import { useEnergy } from '../context/EnergyContext';
import { formatDateTime } from '../utils/formatters';

export const ExplainableAIPage: React.FC = () => {
  const { anomalies, activeReadings, isAggregateOnly } = useEnergy();
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedAppId, setSelectedAppId] = useState<string>(
    searchParams.get('id') || anomalies[0]?.applianceId || '',
  );

  useEffect(() => {
    const paramId = searchParams.get('id');
    if (paramId && anomalies.some((a) => a.applianceId === paramId)) {
      setSelectedAppId(paramId);
    } else if (!selectedAppId && anomalies[0]) {
      setSelectedAppId(anomalies[0].applianceId);
    }
  }, [searchParams, anomalies, selectedAppId]);

  const selected = useMemo(
    () => anomalies.find((a) => a.applianceId === selectedAppId) ?? anomalies[0],
    [anomalies, selectedAppId],
  );

  const comparisonChart = useMemo(() => {
    if (!selected) return [];
    const series = activeReadings.map((r) => r.appliances[selected.applianceId] ?? 0);
    const avg = series.length > 0 ? series.reduce((a, b) => a + b, 0) / series.length : 0;
    return [
      { label: 'Historical Mean', watts: Math.round(avg), color: '#64748B' },
      { label: 'Expected Baseline', watts: selected.expectedPowerW, color: '#22C55E' },
      {
        label: 'Observed Reading',
        watts: selected.observedPowerW,
        color:
          selected.severity === 'critical'
            ? '#EF4444'
            : selected.severity === 'warning'
              ? '#F59E0B'
              : '#19B9E8',
      },
    ];
  }, [selected, activeReadings]);

  const peerComparisonChart = useMemo(
    () =>
      anomalies.slice(0, 7).map((a) => ({
        name: a.applianceName.length > 11 ? `${a.applianceName.slice(0, 10)}…` : a.applianceName,
        observed: a.observedPowerW,
        expected: a.expectedPowerW,
      })),
    [anomalies],
  );

  if (isAggregateOnly || !selected) {
    return (
      <EmptyState
        icon={<Lightbulb className="w-6 h-6" />}
        title="No appliance-level anomaly explanations available"
        description="Run anomaly detection on an appliance-level CSV dataset or synthetic demo readings to inspect feature contribution analyses."
        actionLabel="Go to Anomaly Detection"
        actionTo="/anomaly-detection"
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-semibold text-[var(--text-primary)]">
            Explainable AI Insights
          </h2>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            Transparent breakdown of why each appliance observation received its Isolation Forest score.
          </p>
        </div>

        <select
          value={selected.applianceId}
          onChange={(e) => {
            setSelectedAppId(e.target.value);
            setSearchParams({ id: e.target.value });
          }}
          aria-label="Select appliance explanation"
          className="rounded-lg px-3.5 py-2 text-sm surface-panel text-[var(--text-primary)]"
        >
          {anomalies.map((a) => (
            <option key={a.id} value={a.applianceId}>
              {a.applianceName} — {a.isAnomaly ? `${a.severity.toUpperCase()} (${a.anomalyScore.toFixed(2)})` : `Normal (${a.anomalyScore.toFixed(2)})`}
            </option>
          ))}
        </select>
      </div>

      {/* Transparency Notice on SHAP vs Illustrative Feature Contribution */}
      <div className="surface-panel rounded-xl px-5 py-3.5 text-xs text-[var(--text-secondary)] leading-relaxed">
        <strong className="text-[var(--text-primary)]">Method disclosure: </strong>
        Because a compatible Python/SHAP backend tree explainer is not active in this browser session, the chart below shows{' '}
        <span className="text-[var(--accent-cyan)] font-medium">
          illustrative baseline-deviation feature-contribution scores
        </span>{' '}
        computed from standardized deviations (z-scores) across power, rolling load, step deltas, and available electrical/thermal inputs — not genuine SHAP values.
      </div>

      {/* Primary AI Detection Narrative Card */}
      <div className="surface-panel rounded-xl p-6 flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="text-xs font-medium text-[var(--accent-cyan)]">
              AI Detection Summary
            </div>
            <h3 className="font-display text-xl font-semibold text-[var(--text-primary)] mt-1">
              {selected.isAnomaly
                ? `Unusual ${selected.applianceName.toLowerCase()} energy consumption detected`
                : `${selected.applianceName} operating within expected baseline`}
            </h3>
            <div className="text-xs text-[var(--text-muted)] mt-1">
              {selected.conditionLabel} · Anomaly score {selected.anomalyScore.toFixed(2)} · {formatDateTime(selected.timestamp)}
            </div>
          </div>
          <StatusLabel
            status={selected.severity}
            text={selected.isAnomaly ? `${selected.severity === 'critical' ? 'Critical' : 'Warning'} Flag` : 'Normal'}
          />
        </div>

        <p className="text-[15px] text-[var(--text-secondary)] leading-relaxed">
          {selected.plainLanguageSummary}
        </p>

        <ul className="flex flex-col gap-2 pt-3 hairline-t text-sm text-[var(--text-secondary)] list-disc pl-5">
          {selected.explanationPoints.map((pt, i) => (
            <li key={i} className="leading-relaxed">
              {pt}
            </li>
          ))}
        </ul>
      </div>

      {/* Horizontal Feature Contribution & Normal vs Abnormal */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 surface-panel rounded-xl p-5 flex flex-col gap-4">
          <div>
            <h4 className="font-display text-base font-semibold text-[var(--text-primary)]">
              Feature Contribution Analysis (Illustrative %)
            </h4>
            <p className="text-xs text-[var(--text-muted)]">
              Relative weight of each parameter driving the deviation score
            </p>
          </div>
          <div className="h-[270px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={selected.featureContributions}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" horizontal={false} />
                <XAxis
                  type="number"
                  domain={[0, 100]}
                  tick={{ fill: '#94A3B8', fontSize: 11 }}
                  tickFormatter={(v) => `${v}%`}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="feature"
                  width={155}
                  tick={{ fill: '#CBD5E1', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<ChartTooltip valueFormatter={(v) => `${v.toFixed(1)}%`} />} />
                <Bar dataKey="contributionPercent" name="Contribution" radius={[0, 4, 4, 0]} isAnimationActive={false}>
                  {selected.featureContributions.map((fc) => (
                    <Cell
                      key={fc.feature}
                      fill={fc.direction === 'high' ? '#F59E0B' : fc.direction === 'low' ? '#38BDF8' : '#19B9E8'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="hairline-b text-[var(--text-muted)]">
                  <th className="py-2 pr-3 font-medium">Parameter</th>
                  <th className="py-2 px-3 font-medium text-right">Observed</th>
                  <th className="py-2 px-3 font-medium text-right">Expected</th>
                  <th className="py-2 pl-3 font-medium text-right">Weight</th>
                </tr>
              </thead>
              <tbody>
                {selected.featureContributions.map((fc) => (
                  <tr key={fc.feature} className="hairline-b last:border-b-0">
                    <td className="py-2 pr-3 text-[var(--text-primary)]">{fc.feature}</td>
                    <td className="py-2 px-3 text-right font-mono-data text-[var(--text-primary)]">
                      {fc.observedValue}
                    </td>
                    <td className="py-2 px-3 text-right font-mono-data text-[var(--text-muted)]">
                      {fc.expectedValue}
                    </td>
                    <td className="py-2 pl-3 text-right font-mono-data text-[var(--accent-cyan)]">
                      {fc.contributionPercent.toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-5">
          {/* Normal vs Abnormal Comparison */}
          <div className="surface-panel rounded-xl p-5 flex flex-col gap-3">
            <div>
              <h4 className="font-display text-base font-semibold text-[var(--text-primary)]">
                Observed vs Baseline Comparison
              </h4>
              <p className="text-xs text-[var(--text-muted)]">Watts (W) at the flagged interval</p>
            </div>
            <div className="h-[210px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={comparisonChart} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                  <XAxis dataKey="label" tick={{ fill: '#94A3B8', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#94A3B8', fontSize: 11 }} tickFormatter={(v) => `${v}W`} axisLine={false} tickLine={false} />
                  <Tooltip content={<ChartTooltip valueFormatter={(v) => `${Math.round(v)} W`} />} />
                  <ReferenceLine y={selected.expectedPowerW} stroke="#22C55E" strokeDasharray="4 4" />
                  <Bar dataKey="watts" name="Power" radius={[4, 4, 0, 0]} isAnimationActive={false}>
                    {comparisonChart.map((item) => (
                      <Cell key={item.label} fill={item.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* What Should Be Inspected? */}
          <div className="surface-panel rounded-xl p-5 flex flex-col gap-3">
            <h4 className="font-display text-base font-semibold text-[var(--text-primary)]">
              What should be inspected?
            </h4>
            <ul className="flex flex-col gap-2.5 text-sm text-[var(--text-secondary)] list-disc pl-5">
              {selected.recommendedActions.map((act, idx) => (
                <li key={idx} className="leading-relaxed">
                  {act}
                </li>
              ))}
            </ul>
            <p className="text-xs text-[var(--text-muted)] pt-2 hairline-t">
              Note: These recommendations are general review steps based on available readings and do not represent a confirmed electrical fault diagnosis.
            </p>
          </div>
        </div>
      </div>

      {/* Appliance Comparison Across Household */}
      <div className="surface-panel rounded-xl p-5 flex flex-col gap-3">
        <div>
          <h4 className="font-display text-base font-semibold text-[var(--text-primary)]">
            Observed vs Expected Peak Power Across Appliances
          </h4>
          <p className="text-xs text-[var(--text-muted)]">Comparative view of peak interval demand (Watts)</p>
        </div>
        <div className="h-[240px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={peerComparisonChart} margin={{ top: 8, right: 12, left: -8, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
              <XAxis dataKey="name" tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#94A3B8', fontSize: 11 }} tickFormatter={(v) => `${v}W`} axisLine={false} tickLine={false} />
              <Tooltip content={<ChartTooltip valueFormatter={(v) => `${Math.round(v)} W`} />} />
              <Bar dataKey="expected" name="Expected Baseline" fill="#22C55E" radius={[4, 4, 0, 0]} isAnimationActive={false} />
              <Bar dataKey="observed" name="Observed Peak" fill="#19B9E8" radius={[4, 4, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
