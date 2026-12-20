import { ArrowRight, Gauge, Play } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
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

type FilterTab = 'all' | 'anomalies' | 'normal';

export const AnomalyDetectionPage: React.FC = () => {
  const {
    anomalies,
    runAnomalyDetection,
    lastAnomalyRunAt,
    isAggregateOnly,
    activeReadings,
  } = useEnergy();

  const [filter, setFilter] = useState<FilterTab>('all');
  const [isRunning, setIsRunning] = useState(false);

  const handleRun = () => {
    setIsRunning(true);
    window.setTimeout(() => {
      runAnomalyDetection();
      setIsRunning(false);
    }, 280);
  };

  const filtered = useMemo(() => {
    if (filter === 'anomalies') return anomalies.filter((a) => a.isAnomaly);
    if (filter === 'normal') return anomalies.filter((a) => !a.isAnomaly);
    return anomalies;
  }, [anomalies, filter]);

  const scoreChart = useMemo(
    () =>
      anomalies.map((a) => ({
        name: a.applianceName.length > 12 ? `${a.applianceName.slice(0, 11)}…` : a.applianceName,
        score: a.anomalyScore,
        severity: a.severity,
      })),
    [anomalies],
  );

  if (isAggregateOnly) {
    return (
      <EmptyState
        icon={<Gauge className="w-6 h-6" />}
        title="Appliance-level anomaly detection requires appliance columns"
        description="Your uploaded dataset contains aggregate household consumption only. PowerLoss AI runs Isolation Forest at the individual appliance level to avoid misleading flags."
        actionLabel="Upload Appliance CSV"
        actionTo="/upload"
      />
    );
  }

  const flaggedCount = anomalies.filter((a) => a.isAnomaly).length;
  const criticalCount = anomalies.filter((a) => a.severity === 'critical').length;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-semibold text-[var(--text-primary)]">
            AI Anomaly Detection
          </h2>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            Client-side Isolation Forest over appliance power, rolling averages, cyclic time, and available electrical features.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRun}
          disabled={isRunning}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-[#19B9E8] text-[#071426] hover:bg-[#38C8F2] transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
        >
          <Play className="w-3.5 h-3.5 fill-current" />
          <span>{isRunning ? 'Running...' : 'RUN ANOMALY DETECTION'}</span>
        </button>
      </div>

      {/* Model Transparency Banner */}
      <div className="surface-panel rounded-xl p-5 grid grid-cols-1 md:grid-cols-3 gap-5 text-xs">
        <div>
          <div className="font-semibold text-[var(--text-primary)] mb-1">A. Data Preprocessing</div>
          <p className="text-[var(--text-secondary)] leading-relaxed">
            Handled {activeReadings.length} timestamp-aligned records with missing/invalid filtering, z-score feature normalization, cyclic hour encoding, and 4-interval rolling mean/std statistics.
          </p>
        </div>
        <div>
          <div className="font-semibold text-[var(--text-primary)] mb-1">B. Isolation Forest (Executed Locally)</div>
          <p className="text-[var(--text-secondary)] leading-relaxed">
            64 isolation trees per appliance compute average path-length anomaly scores (0 = typical, 1 = isolated outlier). This is an actual statistical Isolation Forest algorithm running in TypeScript.
          </p>
        </div>
        <div>
          <div className="font-semibold text-[var(--text-primary)] mb-1">C. Operating-Condition Classifier</div>
          <p className="text-[var(--text-secondary)] leading-relaxed">
            <span className="text-amber-500 font-medium">Rule-based demonstration classifier</span> (no pre-labelled fault dataset bundled for Random Forest/XGBoost training). Does not claim a confirmed physical electrical fault.
          </p>
        </div>
      </div>

      {/* Score Summary + Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4 flex flex-col gap-3">
          <div className="surface-panel rounded-xl p-5">
            <div className="text-xs text-[var(--text-muted)]">Appliances Evaluated</div>
            <div className="font-mono-data text-2xl font-semibold text-[var(--text-primary)] mt-1">
              {anomalies.length}
            </div>
            <div className="text-xs text-[var(--text-muted)] mt-1">
              Last run: {lastAnomalyRunAt ? lastAnomalyRunAt.toLocaleTimeString('en-IN') : 'Not yet run'}
            </div>
          </div>
          <div className="surface-panel rounded-xl p-5">
            <div className="text-xs text-[var(--text-muted)]">Flagged Unusual Patterns</div>
            <div className="font-mono-data text-2xl font-semibold text-amber-500 mt-1">
              {flaggedCount}
            </div>
            <div className="text-xs text-[var(--text-muted)] mt-1">
              {criticalCount} critical · {flaggedCount - criticalCount} warning
            </div>
          </div>
          <div className="surface-panel rounded-xl p-5">
            <div className="text-xs text-[var(--text-muted)]">Normal Operating Profiles</div>
            <div className="font-mono-data text-2xl font-semibold text-emerald-500 mt-1">
              {anomalies.length - flaggedCount}
            </div>
            <div className="text-xs text-[var(--text-muted)] mt-1">
              Score threshold: 0.62 (or configured W limit)
            </div>
          </div>
        </div>

        <div className="lg:col-span-8 surface-panel rounded-xl p-5 flex flex-col gap-3">
          <div>
            <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
              Peak Isolation Forest Score by Appliance
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              Dashed line marks the 0.62 anomaly review threshold
            </p>
          </div>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={scoreChart} margin={{ top: 10, right: 12, left: -12, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.14)" />
                <XAxis dataKey="name" tick={{ fill: '#94A3B8', fontSize: 10 }} axisLine={false} tickLine={false} interval={0} angle={-18} textAnchor="end" height={48} />
                <YAxis domain={[0, 1]} tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip content={<ChartTooltip valueFormatter={(v) => v.toFixed(2)} />} />
                <ReferenceLine y={0.62} stroke="#F59E0B" strokeDasharray="4 4" />
                <Bar dataKey="score" name="Anomaly Score" radius={[4, 4, 0, 0]} isAnimationActive={false}>
                  {scoreChart.map((item) => (
                    <Cell
                      key={item.name}
                      fill={
                        item.severity === 'critical'
                          ? '#EF4444'
                          : item.severity === 'warning'
                            ? '#F59E0B'
                            : '#22C55E'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center p-1 rounded-lg bg-[var(--bg-panel)] border border-[var(--border-subtle)]">
          {([
            { id: 'all', label: `All (${anomalies.length})` },
            { id: 'anomalies', label: `Anomalies (${flaggedCount})` },
            { id: 'normal', label: `Normal (${anomalies.length - flaggedCount})` },
          ] as const).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setFilter(t.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                filter === t.id
                  ? 'bg-[var(--accent-cyan-soft)] text-[var(--accent-cyan)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Detection Result Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filtered.map((item) => (
          <div key={item.id} className="surface-panel rounded-xl p-5 flex flex-col gap-3.5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h4 className="font-display text-base font-semibold text-[var(--text-primary)]">
                  {item.applianceName}
                </h4>
                <div className="text-xs text-[var(--text-muted)] mt-0.5">
                  {item.conditionLabel} · {formatDateTime(item.timestamp)}
                </div>
              </div>
              <StatusLabel
                status={item.severity}
                text={item.isAnomaly ? (item.severity === 'critical' ? 'Critical Anomaly' : 'Anomaly') : 'Normal'}
                compact
              />
            </div>

            <div className="grid grid-cols-3 gap-3 py-3 hairline-t hairline-b text-xs">
              <div>
                <div className="text-[var(--text-muted)]">Anomaly Score</div>
                <div className="font-mono-data text-sm font-semibold text-[var(--text-primary)] mt-0.5">
                  {item.anomalyScore.toFixed(2)}
                </div>
              </div>
              <div>
                <div className="text-[var(--text-muted)]">Observed Power</div>
                <div className="font-mono-data text-sm font-semibold text-[var(--text-primary)] mt-0.5">
                  {item.observedPowerW} W
                </div>
              </div>
              <div>
                <div className="text-[var(--text-muted)]">Expected Baseline</div>
                <div className="font-mono-data text-sm text-[var(--text-secondary)] mt-0.5">
                  ~{item.expectedPowerW} W
                </div>
              </div>
            </div>

            <div className="text-xs text-[var(--text-secondary)] leading-relaxed">
              <strong className="text-[var(--text-primary)]">Detected parameters:</strong>{' '}
              {item.detectedParameters.join(', ')}
            </div>

            <div className="text-xs text-[var(--text-secondary)] leading-relaxed">
              <strong className="text-[var(--text-primary)]">Suggested inspection:</strong>{' '}
              {item.recommendedActions[0]}
            </div>

            <div className="flex items-center justify-between gap-2 pt-1 text-xs">
              <span className="text-[var(--text-muted)]">
                Isolation Forest (JS) · Rule-based condition label
              </span>
              <Link
                to={`/explainable-ai?id=${item.applianceId}`}
                className="inline-flex items-center gap-1 font-medium text-[var(--accent-cyan)] hover:underline whitespace-nowrap shrink-0"
              >
                <span>Explain</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
