import React, { useMemo, useState } from 'react';
import {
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
import { ChartTooltip } from '../components/ChartTooltip';
import { useEnergy } from '../context/EnergyContext';
import { formatInr, formatKwh } from '../utils/formatters';

const COLORS = ['#19B9E8', '#38BDF8', '#22C55E', '#F59E0B', '#60A5FA', '#818CF8', '#FB923C', '#2DD4BF'];

type PeriodTab = 'daily' | 'weekly' | 'monthly';

export const EnergyAnalyticsPage: React.FC = () => {
  const {
    applianceMetrics,
    householdRollup,
    isAggregateOnly,
    settings,
    updateSettings,
  } = useEnergy();

  const [period, setPeriod] = useState<PeriodTab>('monthly');
  const multiplier = period === 'daily' ? 1 : period === 'weekly' ? 7 : 30;
  const periodLabel = period === 'daily' ? 'day' : period === 'weekly' ? 'week' : 'month';

  const sortedMetrics = useMemo(
    () => [...applianceMetrics].sort((a, b) => b.dailyEnergyKwh - a.dailyEnergyKwh),
    [applianceMetrics],
  );

  const energyComparisonData = useMemo(
    () =>
      sortedMetrics.map((m) => ({
        name: m.name.length > 13 ? `${m.name.slice(0, 12)}…` : m.name,
        energyKwh: Number((m.dailyEnergyKwh * multiplier).toFixed(2)),
        costInr: Number((m.dailyCostInr * multiplier).toFixed(0)),
        baselineKwh:
          m.baselineDailyKwh !== null ? Number((m.baselineDailyKwh * multiplier).toFixed(2)) : 0,
        excessKwh:
          m.excessDailyKwh !== null ? Number((m.excessDailyKwh * multiplier).toFixed(2)) : 0,
      })),
    [sortedMetrics, multiplier],
  );

  const wastageShare = useMemo(
    () =>
      sortedMetrics
        .filter((m) => m.excessDailyKwh !== null && m.excessDailyKwh > 0)
        .map((m) => ({
          name: m.name,
          value: Number(((m.excessDailyKwh ?? 0) * multiplier).toFixed(2)),
        })),
    [sortedMetrics, multiplier],
  );

  const trendSummary = useMemo(() => {
    return [
      { label: 'Daily', energy: Number(householdRollup.totalDailyEnergyKwh.toFixed(2)), bill: Number(householdRollup.estimatedDailyBillInr.toFixed(0)) },
      { label: 'Weekly', energy: Number(householdRollup.totalWeeklyEnergyKwh.toFixed(2)), bill: Number((householdRollup.estimatedDailyBillInr * 7).toFixed(0)) },
      { label: 'Monthly', energy: Number(householdRollup.totalMonthlyEnergyKwh.toFixed(2)), bill: Number(householdRollup.estimatedMonthlyBillInr.toFixed(0)) },
    ];
  }, [householdRollup]);

  const totalEnergy = householdRollup.totalDailyEnergyKwh * multiplier;
  const totalBill = totalEnergy * settings.tariffInrPerKwh;
  const totalExcess =
    householdRollup.estimatedExcessDailyKwh !== null
      ? householdRollup.estimatedExcessDailyKwh * multiplier
      : null;
  const potentialSavings = totalExcess !== null ? totalExcess * settings.tariffInrPerKwh : null;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-semibold text-[var(--text-primary)]">
            Energy Analytics & Electricity Bill Calculation
          </h2>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            Compare household consumption, highest-consuming appliances, excess energy, and estimated savings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs surface-panel rounded-lg px-3 py-1.5">
            <span className="text-[var(--text-secondary)] whitespace-nowrap">Tariff (₹/kWh)</span>
            <input
              type="number"
              step="0.5"
              min="0.5"
              max="50"
              value={settings.tariffInrPerKwh}
              onChange={(e) =>
                updateSettings({ tariffInrPerKwh: Math.max(0.5, Number(e.target.value) || 8) })
              }
              className="w-16 font-mono-data font-semibold bg-transparent text-[var(--accent-cyan)] text-right focus:outline-none"
            />
          </label>

          <div className="flex items-center p-1 rounded-lg bg-[var(--bg-panel)] border border-[var(--border-subtle)]">
            {(['daily', 'weekly', 'monthly'] as PeriodTab[]).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPeriod(p)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors whitespace-nowrap shrink-0 ${
                  period === p
                    ? 'bg-[var(--accent-cyan-soft)] text-[var(--accent-cyan)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Primary KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="surface-panel rounded-xl p-5">
          <div className="text-xs text-[var(--text-muted)]">Total Energy ({period})</div>
          <div className="font-mono-data text-2xl font-semibold text-[var(--text-primary)] mt-1">
            {formatKwh(totalEnergy, 1)}
          </div>
          <div className="text-xs text-[var(--text-muted)] mt-1">
            Sum of appliance energy (kWh)
          </div>
        </div>

        <div className="surface-panel rounded-xl p-5">
          <div className="text-xs text-[var(--text-muted)]">Estimated Electricity Bill</div>
          <div className="font-mono-data text-2xl font-semibold text-[var(--accent-cyan)] mt-1">
            {formatInr(totalBill, 0)}
          </div>
          <div className="text-xs text-[var(--text-muted)] mt-1">
            At ₹{settings.tariffInrPerKwh}/kWh tariff (estimate)
          </div>
        </div>

        <div className="surface-panel rounded-xl p-5">
          <div className="text-xs text-[var(--text-muted)]">Highest-Consuming Appliance</div>
          <div className="font-display text-lg font-semibold text-[var(--text-primary)] mt-1 truncate">
            {householdRollup.highestConsumer?.name ?? 'Aggregate Only'}
          </div>
          <div className="text-xs text-[var(--text-muted)] mt-1 font-mono-data">
            {householdRollup.highestConsumer
              ? `${(householdRollup.highestConsumer.dailyEnergyKwh * multiplier).toFixed(1)} kWh (${householdRollup.highestConsumer.shareOfTotalPercent.toFixed(1)}%)`
              : 'No appliance breakdown'}
          </div>
        </div>

        <div className="surface-panel rounded-xl p-5">
          <div className="text-xs text-[var(--text-muted)]">Est. Excess / Potential Savings</div>
          {totalExcess !== null && potentialSavings !== null ? (
            <>
              <div className="font-mono-data text-2xl font-semibold text-amber-500 mt-1">
                {formatInr(potentialSavings, 0)}
              </div>
              <div className="text-xs text-[var(--text-muted)] mt-1 font-mono-data">
                {formatKwh(totalExcess, 2)} above baseline (est.)
              </div>
            </>
          ) : (
            <>
              <div className="font-display text-base font-semibold text-[var(--text-secondary)] mt-1">
                INSUFFICIENT BASELINE DATA
              </div>
              <div className="text-xs text-[var(--text-muted)] mt-1">
                Configure appliance baselines to compute excess
              </div>
            </>
          )}
        </div>
      </div>

      {/* Period Summary & Formulas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 surface-panel rounded-xl p-5 flex flex-col gap-3">
          <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
            Daily, Weekly & Monthly Projection
          </h3>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trendSummary} margin={{ top: 8, right: 12, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="label" tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip content={<ChartTooltip valueFormatter={(v, name) => (name === 'Bill (₹)' ? formatInr(v, 0) : `${v} kWh`)} />} />
                <Bar dataKey="energy" name="Energy (kWh)" fill="#19B9E8" radius={[4, 4, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-3 gap-2 text-xs pt-2 hairline-t">
            {trendSummary.map((t) => (
              <div key={t.label}>
                <div className="text-[var(--text-muted)]">{t.label}</div>
                <div className="font-mono-data font-medium text-[var(--text-primary)]">{t.energy} kWh</div>
                <div className="font-mono-data text-[var(--accent-cyan)]">₹{t.bill}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 surface-panel rounded-xl p-5 flex flex-col gap-3">
          <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
            Appliance-wise Electricity Cost (₹ / {periodLabel})
          </h3>
          {!isAggregateOnly ? (
            <div className="h-[270px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={energyComparisonData.slice(0, 8)} margin={{ top: 8, right: 12, left: -6, bottom: 16 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                  <XAxis dataKey="name" tick={{ fill: '#94A3B8', fontSize: 10 }} axisLine={false} tickLine={false} interval={0} angle={-16} textAnchor="end" height={46} />
                  <YAxis tick={{ fill: '#94A3B8', fontSize: 11 }} tickFormatter={(v) => `₹${v}`} axisLine={false} tickLine={false} />
                  <Tooltip content={<ChartTooltip valueFormatter={(v) => formatInr(v, 0)} />} />
                  <Bar dataKey="costInr" name="Estimated Cost" fill="#19B9E8" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center text-sm text-[var(--text-muted)]">
              Not available for aggregate-only datasets.
            </div>
          )}
        </div>
      </div>

      {/* Normal vs Excess & Wastage Distribution */}
      {!isAggregateOnly && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 surface-panel rounded-xl p-5 flex flex-col gap-3">
            <div>
              <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
                Baseline vs Excess Energy (kWh / {periodLabel})
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Only consumption above a valid configured baseline is marked as excess. Total consumption is never treated as wastage.
              </p>
            </div>
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={energyComparisonData.slice(0, 8)} margin={{ top: 8, right: 12, left: -10, bottom: 16 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                  <XAxis dataKey="name" tick={{ fill: '#94A3B8', fontSize: 10 }} axisLine={false} tickLine={false} interval={0} angle={-16} textAnchor="end" height={46} />
                  <YAxis tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip content={<ChartTooltip valueFormatter={(v) => `${v.toFixed(2)} kWh`} />} />
                  <Bar dataKey="baselineKwh" name="Baseline Energy" stackId="e" fill="#22C55E" isAnimationActive={false} />
                  <Bar dataKey="excessKwh" name="Excess Energy" stackId="e" fill="#F59E0B" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-4 surface-panel rounded-xl p-5 flex flex-col gap-3">
            <div>
              <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
                Excess Energy Distribution
              </h3>
              <p className="text-xs text-[var(--text-muted)]">Share of estimated excess kWh by appliance</p>
            </div>
            {wastageShare.length > 0 ? (
              <div className="h-[230px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={wastageShare}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={78}
                      paddingAngle={2}
                      isAnimationActive={false}
                    >
                      {wastageShare.map((entry, idx) => (
                        <Cell key={entry.name} fill={COLORS[idx % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip content={<ChartTooltip valueFormatter={(v) => `${v.toFixed(2)} kWh`} />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="flex-1 flex items-center justify-center text-center text-xs text-[var(--text-muted)] p-4">
                No excess energy above configured appliance baselines for this dataset.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Calculation Notes */}
      <div className="surface-panel rounded-xl p-5 text-xs text-[var(--text-secondary)] leading-relaxed">
        <strong className="text-[var(--text-primary)]">Estimation methodology: </strong>
        Bill = Energy (kWh) × Tariff (₹{settings.tariffInrPerKwh}/kWh). Excess Energy = Observed − Expected Baseline (only computed when a valid baseline exists). Potential savings shown above are illustrative estimates, not guaranteed reductions.
      </div>
    </div>
  );
};
