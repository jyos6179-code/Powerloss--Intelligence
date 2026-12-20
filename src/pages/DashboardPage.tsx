import { Play, Square, Upload } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ApplianceIcon } from '../components/ApplianceIcon';
import { ChartTooltip } from '../components/ChartTooltip';
import { MetricCard } from '../components/MetricCard';
import { StatusLabel } from '../components/StatusLabel';
import { useEnergy } from '../context/EnergyContext';
import {
  formatInr,
  formatKwh,
  formatTimeShort,
  formatWatts,
} from '../utils/formatters';

const PIE_COLORS = ['#19B9E8', '#38BDF8', '#22C55E', '#F59E0B', '#60A5FA', '#818CF8', '#2DD4BF', '#FB923C'];

type RangeFilter = '12h' | '24h' | 'all';

export const DashboardPage: React.FC = () => {
  const {
    dataMode,
    activeReadings,
    isAggregateOnly,
    uploadedDataset,
    applianceMetrics,
    householdRollup,
    anomalies,
    isMonitoring,
    toggleMonitoring,
    settings,
  } = useEnergy();

  const [range, setRange] = useState<RangeFilter>('24h');

  const filteredReadings = useMemo(() => {
    if (range === 'all' || activeReadings.length <= 12) return activeReadings;
    const latestEpoch = activeReadings[activeReadings.length - 1]?.epochMs ?? Date.now();
    const hours = range === '12h' ? 12 : 24;
    const cutoff = latestEpoch - hours * 3600 * 1000;
    const subset = activeReadings.filter((r) => r.epochMs >= cutoff);
    return subset.length >= 2 ? subset : activeReadings.slice(-24);
  }, [activeReadings, range]);

  const timeSeriesChart = useMemo(
    () =>
      filteredReadings.map((r) => ({
        time: formatTimeShort(r.timestamp),
        totalPowerW: Math.round(r.totalPowerW),
        energyWh: Number(((r.totalPowerW * 0.5) / 1000).toFixed(2)),
      })),
    [filteredReadings],
  );

  // Derive daily buckets from active readings (or fallback projection)
  const dailyEnergyChart = useMemo(() => {
    if (activeReadings.length < 2) return [];
    const buckets = new Map<string, { label: string; kwh: number }>();
    for (let i = 1; i < activeReadings.length; i++) {
      const prev = activeReadings[i - 1];
      const curr = activeReadings[i];
      const dtH = Math.min(4, Math.max(0, (curr.epochMs - prev.epochMs) / 3600000));
      const d = new Date(curr.timestamp);
      const key = Number.isNaN(d.getTime()) ? curr.timestamp.slice(0, 10) : d.toISOString().slice(0, 10);
      const label = Number.isNaN(d.getTime())
        ? key
        : d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
      const prevBucket = buckets.get(key) ?? { label, kwh: 0 };
      prevBucket.kwh += ((prev.totalPowerW + curr.totalPowerW) / 2) * dtH / 1000;
      buckets.set(key, prevBucket);
    }
    return Array.from(buckets.values()).map((b) => ({
      day: b.label,
      kwh: Number(b.kwh.toFixed(2)),
    }));
  }, [activeReadings]);

  const sortedMetrics = useMemo(
    () => [...applianceMetrics].sort((a, b) => b.dailyEnergyKwh - a.dailyEnergyKwh),
    [applianceMetrics],
  );

  const applianceEnergyChart = useMemo(
    () =>
      sortedMetrics.slice(0, 8).map((m) => ({
        name: m.name.length > 13 ? `${m.name.slice(0, 12)}…` : m.name,
        fullName: m.name,
        dailyKwh: Number(m.dailyEnergyKwh.toFixed(2)),
        expectedKwh: m.baselineDailyKwh !== null ? Number(m.baselineDailyKwh.toFixed(2)) : 0,
        excessKwh: m.excessDailyKwh !== null ? Number(m.excessDailyKwh.toFixed(2)) : 0,
      })),
    [sortedMetrics],
  );

  const costDistributionChart = useMemo(
    () =>
      sortedMetrics.slice(0, 6).map((m) => ({
        name: m.name,
        cost: Number(m.monthlyCostInr.toFixed(0)),
      })),
    [sortedMetrics],
  );

  const activeAnomalyCount = anomalies.filter((a) => a.isAnomaly).length;
  const powerSpark = filteredReadings.slice(-16).map((r) => r.totalPowerW);
  const energySpark = dailyEnergyChart.length > 1 ? dailyEnergyChart.map((d) => d.kwh) : powerSpark.map((p) => p / 1000);
  const billSpark = energySpark.map((e) => e * settings.tariffInrPerKwh);

  const prevPowerAvg = useMemo(() => {
    if (filteredReadings.length < 4) return householdRollup.totalPowerW;
    const firstHalf = filteredReadings.slice(0, Math.floor(filteredReadings.length / 2));
    return firstHalf.reduce((s, r) => s + r.totalPowerW, 0) / firstHalf.length;
  }, [filteredReadings, householdRollup.totalPowerW]);

  const powerDeltaPct =
    prevPowerAvg > 0
      ? ((householdRollup.totalPowerW - prevPowerAvg) / prevPowerAvg) * 100
      : 0;

  return (
    <div className="flex flex-col gap-6">
      {/* Control Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-semibold text-[var(--text-primary)]">
            Household Energy Overview
          </h2>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            {dataMode === 'demo'
              ? 'Simulated illustrative readings updated in real time when monitoring is started.'
              : `Analyzing uploaded CSV dataset (${uploadedDataset?.fileName}).`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center p-1 rounded-lg bg-[var(--bg-panel)] border border-[var(--border-subtle)]">
            {(['12h', '24h', 'all'] as RangeFilter[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  range === r
                    ? 'bg-[var(--accent-cyan-soft)] text-[var(--accent-cyan)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {r === 'all' ? 'All Data' : `Last ${r}`}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={toggleMonitoring}
            disabled={dataMode === 'uploaded'}
            title={dataMode === 'uploaded' ? 'Switch to Demo Data to run live simulation' : undefined}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 disabled:opacity-45 disabled:cursor-not-allowed ${
              isMonitoring
                ? 'bg-red-500/15 text-red-500 dark:text-red-400 border border-red-500/40 hover:bg-red-500/25'
                : 'bg-[#19B9E8] text-[#071426] hover:bg-[#38C8F2]'
            }`}
          >
            {isMonitoring ? <Square className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
            <span>{isMonitoring ? 'STOP MONITORING' : 'START MONITORING'}</span>
          </button>

          <Link
            to="/upload"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium surface-panel text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors whitespace-nowrap shrink-0"
          >
            <Upload className="w-3.5 h-3.5 text-[var(--accent-cyan)]" />
            <span>Upload CSV</span>
          </Link>
        </div>
      </div>

      {isAggregateOnly && (
        <div className="surface-panel rounded-xl p-4 border-amber-500/40 text-sm text-[var(--text-secondary)]">
          <strong className="text-amber-500 font-semibold">Aggregate-only dataset detected: </strong>
          Individual appliance consumption cannot be directly calculated from total household readings alone. Showing household-level power, energy, and bill estimates without inventing appliance breakdowns.
        </div>
      )}

      {/* 6 Main Metric Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        <MetricCard
          title="Total Household Power"
          value={formatWatts(householdRollup.totalPowerW)}
          subtitle="vs earlier window"
          deltaText={`${powerDeltaPct >= 0 ? '+' : ''}${powerDeltaPct.toFixed(1)}%`}
          deltaTone={powerDeltaPct > 12 ? 'negative' : 'neutral'}
          status={householdRollup.totalPowerW > 4200 ? 'warning' : 'normal'}
          statusText={householdRollup.totalPowerW > 4200 ? 'High load' : 'Normal'}
          sparklineData={powerSpark}
          strokeColor="#19B9E8"
        />

        <MetricCard
          title="Total Energy Consumption"
          value={formatKwh(householdRollup.totalDailyEnergyKwh)}
          subtitle="est. daily average"
          deltaText={`${householdRollup.totalMonthlyEnergyKwh.toFixed(0)} kWh/mo`}
          deltaTone="neutral"
          status="normal"
          sparklineData={energySpark}
          strokeColor="#38BDF8"
        />

        <MetricCard
          title="Estimated Electricity Bill"
          value={formatInr(householdRollup.estimatedMonthlyBillInr, 0)}
          subtitle={`at ₹${settings.tariffInrPerKwh}/kWh`}
          deltaText={`${formatInr(householdRollup.estimatedDailyBillInr, 1)}/day`}
          deltaTone="neutral"
          status="normal"
          statusText="Estimated"
          sparklineData={billSpark}
          strokeColor="#22C55E"
        />

        <MetricCard
          title="Estimated Excess Energy"
          value={
            householdRollup.estimatedExcessDailyKwh !== null
              ? formatKwh(householdRollup.estimatedExcessDailyKwh)
              : 'No Baseline'
          }
          subtitle={
            householdRollup.estimatedExcessMonthlyCostInr !== null
              ? `~${formatInr(householdRollup.estimatedExcessMonthlyCostInr, 0)}/mo est.`
              : 'INSUFFICIENT BASELINE DATA'
          }
          deltaText={
            householdRollup.estimatedExcessMonthlyKwh !== null
              ? `${householdRollup.estimatedExcessMonthlyKwh.toFixed(1)} kWh/mo`
              : 'Configure baseline'
          }
          deltaTone={
            householdRollup.estimatedExcessDailyKwh && householdRollup.estimatedExcessDailyKwh > 1
              ? 'negative'
              : 'positive'
          }
          status={
            householdRollup.estimatedExcessDailyKwh === null
              ? 'normal'
              : householdRollup.estimatedExcessDailyKwh > 2
                ? 'warning'
                : 'normal'
          }
          statusText={householdRollup.estimatedExcessDailyKwh === null ? 'Pending' : householdRollup.estimatedExcessDailyKwh > 2 ? 'Above base' : 'Within base'}
          sparklineData={sortedMetrics.map((m) => m.excessDailyKwh ?? 0)}
          strokeColor="#F59E0B"
        />

        <MetricCard
          title="Monitored Appliances"
          value={String(householdRollup.monitoredCount)}
          subtitle="individual profiles"
          deltaText={`${householdRollup.activeNowCount} active now`}
          deltaTone="neutral"
          status="normal"
          sparklineData={sortedMetrics.slice(0, 8).map((m) => m.currentPowerW)}
          strokeColor="#60A5FA"
        />

        <MetricCard
          title="Active Anomalies"
          value={String(activeAnomalyCount)}
          subtitle="Isolation Forest flags"
          deltaText={
            activeAnomalyCount > 0 ? 'Review required' : 'All within bounds'
          }
          deltaTone={activeAnomalyCount > 0 ? 'negative' : 'positive'}
          status={
            anomalies.some((a) => a.severity === 'critical')
              ? 'critical'
              : activeAnomalyCount > 0
                ? 'warning'
                : 'normal'
          }
          sparklineData={anomalies.map((a) => a.anomalyScore)}
          strokeColor={activeAnomalyCount > 0 ? '#EF4444' : '#22C55E'}
        />
      </section>

      {/* Primary Charts Grid */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Household power over time */}
        <div className="xl:col-span-8 surface-panel rounded-xl p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
                Household Electricity Consumption Over Time
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Instantaneous real power profile (Watts) across the selected window
              </p>
            </div>
            <span className="font-mono-data text-xs text-[var(--text-secondary)]">
              Peak: {formatWatts(Math.max(0, ...filteredReadings.map((r) => r.totalPowerW)))}
            </span>
          </div>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timeSeriesChart} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="powerAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#19B9E8" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#19B9E8" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.14)" />
                <XAxis
                  dataKey="time"
                  tick={{ fill: '#94A3B8', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  minTickGap={24}
                />
                <YAxis
                  tick={{ fill: '#94A3B8', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `${v}W`}
                  width={54}
                />
                <Tooltip
                  content={
                    <ChartTooltip
                      valueFormatter={(v) => `${Math.round(v).toLocaleString('en-IN')} W`}
                    />
                  }
                />
                <Area
                  type="monotone"
                  dataKey="totalPowerW"
                  name="Total Power"
                  stroke="#19B9E8"
                  strokeWidth={2.2}
                  fill="url(#powerAreaGrad)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Appliance-wise cost distribution */}
        <div className="xl:col-span-4 surface-panel rounded-xl p-5 flex flex-col gap-4">
          <div>
            <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
              Cost Distribution (₹ / month)
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              Estimated share of electricity bill by appliance
            </p>
          </div>
          {costDistributionChart.length > 0 ? (
            <>
              <div className="h-[200px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={costDistributionChart}
                      dataKey="cost"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={82}
                      paddingAngle={2}
                      isAnimationActive={false}
                    >
                      {costDistributionChart.map((entry, idx) => (
                        <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      content={
                        <ChartTooltip valueFormatter={(v) => formatInr(v, 0)} />
                      }
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
                {costDistributionChart.map((item, idx) => (
                  <div key={item.name} className="flex items-center justify-between gap-2 min-w-0">
                    <span className="flex items-center gap-1.5 truncate text-[var(--text-secondary)]">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                      />
                      <span className="truncate">{item.name}</span>
                    </span>
                    <span className="font-mono-data text-[var(--text-primary)] shrink-0">
                      ₹{item.cost}
                    </span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-xs text-[var(--text-muted)]">
              Not available for aggregate-only CSV data.
            </div>
          )}
        </div>
      </section>

      {/* Secondary Charts Grid */}
      {!isAggregateOnly && (
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Appliance-wise daily energy */}
          <div className="surface-panel rounded-xl p-5 flex flex-col gap-3">
            <div>
              <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                Appliance-wise Energy (kWh/day)
              </h3>
              <p className="text-xs text-[var(--text-muted)]">Top appliances ranked by daily energy</p>
            </div>
            <div className="h-[230px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={applianceEnergyChart} layout="vertical" margin={{ left: 6, right: 14 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" horizontal={false} />
                  <XAxis type="number" tick={{ fill: '#94A3B8', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={92}
                    tick={{ fill: '#CBD5E1', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    content={<ChartTooltip valueFormatter={(v) => `${v.toFixed(2)} kWh`} />}
                  />
                  <Bar dataKey="dailyKwh" name="Daily Energy" fill="#19B9E8" radius={[0, 4, 4, 0]} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Normal vs Excess Consumption */}
          <div className="surface-panel rounded-xl p-5 flex flex-col gap-3">
            <div>
              <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                Baseline vs Excess Energy (kWh/day)
              </h3>
              <p className="text-xs text-[var(--text-muted)]">Excess shown strictly above configured baseline</p>
            </div>
            <div className="h-[230px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={applianceEnergyChart.slice(0, 6)} margin={{ left: -12, right: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                  <XAxis dataKey="name" tick={{ fill: '#94A3B8', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#94A3B8', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <Tooltip content={<ChartTooltip valueFormatter={(v) => `${v.toFixed(2)} kWh`} />} />
                  <Bar dataKey="expectedKwh" name="Baseline" stackId="a" fill="#22C55E" radius={[0, 0, 0, 0]} isAnimationActive={false} />
                  <Bar dataKey="excessKwh" name="Excess" stackId="a" fill="#F59E0B" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Daily Energy Usage */}
          <div className="surface-panel rounded-xl p-5 flex flex-col gap-3">
            <div>
              <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                Daily Energy Usage (kWh)
              </h3>
              <p className="text-xs text-[var(--text-muted)]">Integrated from interval power readings</p>
            </div>
            <div className="h-[230px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dailyEnergyChart} margin={{ left: -12, right: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                  <XAxis dataKey="day" tick={{ fill: '#94A3B8', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#94A3B8', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <Tooltip content={<ChartTooltip valueFormatter={(v) => `${v.toFixed(2)} kWh`} />} />
                  <Bar dataKey="kwh" name="Energy" fill="#38BDF8" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>
      )}

      {/* Appliance-wise Overview Cards */}
      {!isAggregateOnly && (
        <section className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                Appliance-wise Overview
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Power values are instantaneous (W/kW); energy values are accumulated (kWh). Illustrative defaults can be edited in Appliance Monitoring.
              </p>
            </div>
            <Link
              to="/appliances"
              className="text-xs font-medium text-[var(--accent-cyan)] hover:underline whitespace-nowrap shrink-0"
            >
              Manage all appliances
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {sortedMetrics.map((m) => (
              <Link
                key={m.applianceId}
                to={`/appliances?selected=${m.applianceId}`}
                className="surface-panel rounded-xl p-4 flex flex-col gap-3 hover:border-[var(--border-strong)] transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-lg surface-elevated flex items-center justify-center text-[var(--accent-cyan)] shrink-0">
                      <ApplianceIcon iconKey={m.iconKey} className="w-[18px] h-[18px]" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[var(--text-primary)] truncate">
                        {m.name}
                      </div>
                      <div className="text-xs text-[var(--text-muted)]">{m.category}</div>
                    </div>
                  </div>
                  <StatusLabel status={m.status} compact />
                </div>

                <div className="grid grid-cols-2 gap-y-2 gap-x-3 pt-2 hairline-t text-xs">
                  <div>
                    <div className="text-[var(--text-muted)]">Current Power</div>
                    <div className="font-mono-data font-medium text-[var(--text-primary)] mt-0.5">
                      {formatWatts(m.currentPowerW)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[var(--text-muted)]">Daily Energy</div>
                    <div className="font-mono-data font-medium text-[var(--text-primary)] mt-0.5">
                      {formatKwh(m.dailyEnergyKwh)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[var(--text-muted)]">Monthly Est.</div>
                    <div className="font-mono-data text-[var(--text-secondary)] mt-0.5">
                      {m.monthlyEnergyKwh.toFixed(1)} kWh
                    </div>
                  </div>
                  <div>
                    <div className="text-[var(--text-muted)]">Est. Cost / mo</div>
                    <div className="font-mono-data font-medium text-[var(--accent-cyan)] mt-0.5">
                      {formatInr(m.monthlyCostInr, 0)}
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
