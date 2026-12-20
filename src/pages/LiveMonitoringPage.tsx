import { Play, Square } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ApplianceIcon } from '../components/ApplianceIcon';
import { ChartTooltip } from '../components/ChartTooltip';
import { StatusLabel } from '../components/StatusLabel';
import { useEnergy } from '../context/EnergyContext';
import {
  formatInr,
  formatKwh,
  formatTimeShort,
  formatWatts,
} from '../utils/formatters';

type LiveWindow = '1m' | '5m' | '30m' | '24h';

export const LiveMonitoringPage: React.FC = () => {
  const {
    dataMode,
    demoReadings,
    activeReadings,
    applianceMetrics,
    appliances,
    updateAppliance,
    householdRollup,
    anomalies,
    isMonitoring,
    toggleMonitoring,
    lastUpdatedAt,
  } = useEnergy();

  const [windowFilter, setWindowFilter] = useState<LiveWindow>('24h');
  const [editingThresholdId, setEditingThresholdId] = useState<string | null>(null);

  const readingsSource = dataMode === 'demo' ? demoReadings : activeReadings;

  const chartData = useMemo(() => {
    const countMap: Record<LiveWindow, number> = {
      '1m': 6,
      '5m': 14,
      '30m': 28,
      '24h': readingsSource.length,
    };
    const slice = readingsSource.slice(-countMap[windowFilter]);
    return slice.map((r) => ({
      time: formatTimeShort(r.timestamp),
      totalPowerW: Math.round(r.totalPowerW),
      ac: Math.round(r.appliances.ac ?? 0),
      refrigerator: Math.round(r.appliances.refrigerator ?? 0),
    }));
  }, [readingsSource, windowFilter]);

  const activeAnomalies = anomalies.filter((a) => a.isAnomaly).length;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-semibold text-[var(--text-primary)]">
            Live Household Monitoring
          </h2>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            Simulated household telemetry stream with configurable demonstration thresholds · Last update:{' '}
            <span className="font-mono-data">{lastUpdatedAt.toLocaleTimeString('en-IN')}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center p-1 rounded-lg bg-[var(--bg-panel)] border border-[var(--border-subtle)]">
            {([
              { id: '1m', label: 'Last 1m' },
              { id: '5m', label: 'Last 5m' },
              { id: '30m', label: 'Last 30m' },
              { id: '24h', label: 'Last 24h' },
            ] as const).map((w) => (
              <button
                key={w.id}
                type="button"
                onClick={() => setWindowFilter(w.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  windowFilter === w.id
                    ? 'bg-[var(--accent-cyan-soft)] text-[var(--accent-cyan)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {w.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={toggleMonitoring}
            disabled={dataMode === 'uploaded'}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 disabled:opacity-45 ${
              isMonitoring
                ? 'bg-red-500/15 text-red-500 border border-red-500/40'
                : 'bg-[#19B9E8] text-[#071426] hover:bg-[#38C8F2]'
            }`}
          >
            {isMonitoring ? <Square className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
            <span>{isMonitoring ? 'Stop Simulation' : 'Start Simulation'}</span>
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="surface-panel rounded-xl p-4">
          <div className="text-xs text-[var(--text-muted)]">Total Household Power</div>
          <div className="font-mono-data text-xl font-semibold text-[var(--text-primary)] mt-1">
            {formatWatts(householdRollup.totalPowerW)}
          </div>
        </div>
        <div className="surface-panel rounded-xl p-4">
          <div className="text-xs text-[var(--text-muted)]">Total Energy (Daily Est.)</div>
          <div className="font-mono-data text-xl font-semibold text-[var(--text-primary)] mt-1">
            {formatKwh(householdRollup.totalDailyEnergyKwh)}
          </div>
        </div>
        <div className="surface-panel rounded-xl p-4">
          <div className="text-xs text-[var(--text-muted)]">Electricity Cost Est.</div>
          <div className="font-mono-data text-xl font-semibold text-[var(--accent-cyan)] mt-1">
            {formatInr(householdRollup.estimatedDailyBillInr, 1)}/d
          </div>
        </div>
        <div className="surface-panel rounded-xl p-4">
          <div className="text-xs text-[var(--text-muted)]">Active Appliances</div>
          <div className="font-mono-data text-xl font-semibold text-[var(--text-primary)] mt-1">
            {householdRollup.activeNowCount} / {householdRollup.monitoredCount}
          </div>
        </div>
        <div className="surface-panel rounded-xl p-4">
          <div className="text-xs text-[var(--text-muted)]">Anomaly Status</div>
          <div className="mt-1.5">
            <StatusLabel
              status={activeAnomalies > 0 ? 'warning' : 'normal'}
              text={activeAnomalies > 0 ? `${activeAnomalies} Flagged` : 'All Normal'}
            />
          </div>
        </div>
      </div>

      {/* Live Multi-Series Trend Chart */}
      <div className="surface-panel rounded-xl p-5 flex flex-col gap-3">
        <div>
          <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
            Real-Time Power Stream (Watts)
          </h3>
          <p className="text-xs text-[var(--text-muted)]">
            Total household load compared against Air Conditioner and Refrigerator channels
          </p>
        </div>
        <div className="h-[290px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 8, right: 14, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.14)" />
              <XAxis dataKey="time" tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `${v}W`} width={54} />
              <Tooltip content={<ChartTooltip valueFormatter={(v) => `${Math.round(v)} W`} />} />
              <Line type="monotone" dataKey="totalPowerW" name="Total Household" stroke="#19B9E8" strokeWidth={2.4} dot={false} isAnimationActive={false} />
              <Line type="monotone" dataKey="ac" name="Air Conditioner" stroke="#F59E0B" strokeWidth={1.7} dot={false} isAnimationActive={false} />
              <Line type="monotone" dataKey="refrigerator" name="Refrigerator" stroke="#22C55E" strokeWidth={1.7} dot={false} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Appliance Threshold Grid */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
            Appliance Readings & Configurable Demonstration Thresholds
          </h3>
          <span className="text-xs text-[var(--text-muted)]">
            Thresholds are illustrative settings, not universal electrical safety standards.
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {applianceMetrics.map((m) => {
            const cfg = appliances.find((a) => a.id === m.applianceId);
            if (!cfg) return null;
            const isEditing = editingThresholdId === cfg.id;
            const pct = Math.min(100, (m.currentPowerW / Math.max(1, cfg.criticalThresholdW)) * 100);

            return (
              <div key={m.applianceId} className="surface-panel rounded-xl p-4 flex flex-col gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg surface-elevated flex items-center justify-center text-[var(--accent-cyan)] shrink-0">
                      <ApplianceIcon iconKey={m.iconKey} className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[var(--text-primary)] truncate">
                        {m.name}
                      </div>
                      <div className="font-mono-data text-xs text-[var(--text-muted)]">
                        {formatWatts(m.currentPowerW)} now
                      </div>
                    </div>
                  </div>
                  <StatusLabel status={m.status} compact />
                </div>

                {/* Operating range bar */}
                <div className="h-2 rounded-full bg-[var(--bg-panel-elevated)] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      m.status === 'critical'
                        ? 'bg-red-500'
                        : m.status === 'warning'
                          ? 'bg-amber-500'
                          : 'bg-emerald-500'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                  <span className="font-mono-data">
                    Warn: {cfg.warningThresholdW} W · Crit: {cfg.criticalThresholdW} W
                  </span>
                  <button
                    type="button"
                    onClick={() => setEditingThresholdId(isEditing ? null : cfg.id)}
                    className="text-[var(--accent-cyan)] hover:underline font-medium"
                  >
                    {isEditing ? 'Done' : 'Thresholds'}
                  </button>
                </div>

                {isEditing && (
                  <div className="grid grid-cols-2 gap-2.5 pt-2 hairline-t text-xs">
                    <label className="flex flex-col gap-1">
                      <span className="text-[var(--text-muted)]">Warning (W)</span>
                      <input
                        type="number"
                        value={cfg.warningThresholdW}
                        onChange={(e) =>
                          updateAppliance(cfg.id, {
                            warningThresholdW: Math.max(10, Number(e.target.value) || 0),
                          })
                        }
                        className="rounded-md px-2 py-1 surface-elevated font-mono-data text-[var(--text-primary)]"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="text-[var(--text-muted)]">Critical (W)</span>
                      <input
                        type="number"
                        value={cfg.criticalThresholdW}
                        onChange={(e) =>
                          updateAppliance(cfg.id, {
                            criticalThresholdW: Math.max(20, Number(e.target.value) || 0),
                          })
                        }
                        className="rounded-md px-2 py-1 surface-elevated font-mono-data text-[var(--text-primary)]"
                      />
                    </label>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
