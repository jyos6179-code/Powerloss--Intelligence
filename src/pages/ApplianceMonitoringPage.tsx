import { Edit3, Plus, Trash2, X } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ApplianceIcon } from '../components/ApplianceIcon';
import { ChartTooltip } from '../components/ChartTooltip';
import { EmptyState } from '../components/EmptyState';
import { StatusLabel } from '../components/StatusLabel';
import { useEnergy } from '../context/EnergyContext';
import type {
  ApplianceCategory,
  ApplianceConfig,
  ApplianceIconKey,
} from '../types/energy';
import {
  formatInr,
  formatKwh,
  formatTimeShort,
  formatWatts,
} from '../utils/formatters';

const CATEGORIES: ApplianceCategory[] = [
  'Cooling',
  'Heating',
  'Kitchen',
  'Laundry',
  'Entertainment',
  'Lighting',
  'Utility',
  'Computing',
  'Other',
];

const ICON_OPTIONS: { key: ApplianceIconKey; label: string }[] = [
  { key: 'refrigerator', label: 'Refrigerator' },
  { key: 'ac', label: 'Air Conditioner' },
  { key: 'washing_machine', label: 'Washing Machine' },
  { key: 'television', label: 'Television' },
  { key: 'fan', label: 'Ceiling Fan' },
  { key: 'water_heater', label: 'Water Heater' },
  { key: 'microwave', label: 'Microwave' },
  { key: 'iron', label: 'Electric Iron' },
  { key: 'lighting', label: 'Lighting' },
  { key: 'water_pump', label: 'Water Pump' },
  { key: 'computer', label: 'Computer' },
  { key: 'other', label: 'Other Appliance' },
];

export const ApplianceMonitoringPage: React.FC = () => {
  const {
    appliances,
    applianceMetrics,
    activeReadings,
    isAggregateOnly,
    addAppliance,
    updateAppliance,
    removeAppliance,
    settings,
  } = useEnergy();

  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedId, setSelectedId] = useState<string>(
    searchParams.get('selected') || appliances[0]?.id || '',
  );
  const [editingApp, setEditingApp] = useState<ApplianceConfig | null>(null);
  const [isAdding, setIsAdding] = useState(false);

  const [draftForm, setDraftForm] = useState<Omit<ApplianceConfig, 'id'>>({
    name: '',
    category: 'Other',
    iconKey: 'other',
    ratedPowerW: 200,
    quantity: 1,
    dailyOperatingHours: 4,
    warningThresholdW: 260,
    criticalThresholdW: 340,
    baselineDailyKwh: 0.8,
    csvColumnMapping: '',
    active: true,
    standbyPowerW: 5,
    defaultPowerFactor: 0.9,
  });

  useEffect(() => {
    const paramId = searchParams.get('selected');
    if (paramId && appliances.some((a) => a.id === paramId)) {
      setSelectedId(paramId);
    }
  }, [searchParams, appliances]);

  const selectedConfig = useMemo(
    () => appliances.find((a) => a.id === selectedId) ?? appliances[0],
    [appliances, selectedId],
  );

  const selectedMetric = useMemo(
    () => applianceMetrics.find((m) => m.applianceId === selectedConfig?.id),
    [applianceMetrics, selectedConfig],
  );

  const historySeries = useMemo(() => {
    if (!selectedConfig) return [];
    return activeReadings.map((r) => ({
      time: formatTimeShort(r.timestamp),
      powerW: Number((r.appliances[selectedConfig.id] ?? 0).toFixed(1)),
    }));
  }, [activeReadings, selectedConfig]);

  const openEditModal = (app: ApplianceConfig) => {
    setEditingApp(app);
    setIsAdding(false);
    setDraftForm({
      name: app.name,
      category: app.category,
      iconKey: app.iconKey,
      ratedPowerW: app.ratedPowerW,
      quantity: app.quantity,
      dailyOperatingHours: app.dailyOperatingHours,
      warningThresholdW: app.warningThresholdW,
      criticalThresholdW: app.criticalThresholdW,
      baselineDailyKwh: app.baselineDailyKwh,
      csvColumnMapping: app.csvColumnMapping,
      active: app.active,
      standbyPowerW: app.standbyPowerW ?? 0,
      defaultPowerFactor: app.defaultPowerFactor ?? 0.9,
    });
  };

  const openAddModal = () => {
    setEditingApp(null);
    setIsAdding(true);
    setDraftForm({
      name: '',
      category: 'Other',
      iconKey: 'other',
      ratedPowerW: 180,
      quantity: 1,
      dailyOperatingHours: 4,
      warningThresholdW: 240,
      criticalThresholdW: 320,
      baselineDailyKwh: null,
      csvColumnMapping: '',
      active: true,
      standbyPowerW: 4,
      defaultPowerFactor: 0.9,
    });
  };

  const handleSaveModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftForm.name.trim()) return;
    if (isAdding) {
      addAppliance(draftForm);
    } else if (editingApp) {
      updateAppliance(editingApp.id, draftForm);
    }
    setIsAdding(false);
    setEditingApp(null);
  };

  if (isAggregateOnly) {
    return (
      <EmptyState
        icon={<ApplianceIcon iconKey="other" className="w-6 h-6" />}
        title="Appliance-level readings unavailable in current dataset"
        description="Your uploaded CSV contains only aggregate household consumption. PowerLoss AI does not fabricate individual appliance consumption from total readings. Upload an appliance-level CSV or switch back to Demo Data."
        actionLabel="Upload Appliance CSV"
        actionTo="/upload"
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-semibold text-[var(--text-primary)]">
            Appliance Monitoring
          </h2>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            Inspect electrical parameters, daily/weekly/monthly energy, and customize rated power or CSV mappings.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-[#19B9E8] text-[#071426] hover:bg-[#38C8F2] transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add Custom Appliance</span>
        </button>
      </div>

      {/* Formula Transparency Strip */}
      <div className="surface-panel rounded-xl px-5 py-4 flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[var(--text-secondary)]">
          <span>
            <strong className="text-[var(--text-primary)]">Power:</strong>{' '}
            <span className="font-mono-data">P = V × I × PF</span>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <strong className="text-[var(--text-primary)]">Rated Estimate:</strong>{' '}
            <span className="font-mono-data">E (kWh) = P(W) × h / 1000</span>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <strong className="text-[var(--text-primary)]">Time-Series:</strong>{' '}
            <span className="font-mono-data">E (kWh) = Σ [P(W) × Δt(h)] / 1000</span>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <strong className="text-[var(--text-primary)]">Cost:</strong>{' '}
            <span className="font-mono-data">E × ₹{settings.tariffInrPerKwh}/kWh</span>
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Appliance Selector List */}
        <div className="lg:col-span-4 flex flex-col gap-2">
          {applianceMetrics.map((m) => {
            const isSelected = m.applianceId === selectedConfig?.id;
            return (
              <button
                key={m.applianceId}
                type="button"
                onClick={() => {
                  setSelectedId(m.applianceId);
                  setSearchParams({ selected: m.applianceId });
                }}
                className={`text-left w-full rounded-xl px-4 py-3.5 transition-colors flex items-center justify-between gap-3 border ${
                  isSelected
                    ? 'bg-[var(--accent-cyan-soft)] border-[var(--accent-cyan)]'
                    : 'surface-panel hover:border-[var(--border-strong)]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg surface-elevated flex items-center justify-center text-[var(--accent-cyan)] shrink-0">
                    <ApplianceIcon iconKey={m.iconKey} className="w-[18px] h-[18px]" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[var(--text-primary)] truncate">
                      {m.name}
                    </div>
                    <div className="text-xs text-[var(--text-muted)]">
                      {m.category} · {m.shareOfTotalPercent.toFixed(1)}% share
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-mono-data text-sm font-semibold text-[var(--text-primary)]">
                    {formatWatts(m.currentPowerW)}
                  </div>
                  <div className="font-mono-data text-xs text-[var(--text-muted)]">
                    {m.dailyEnergyKwh.toFixed(2)} kWh/d
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Right Detailed Analytics Panel */}
        {selectedConfig && selectedMetric && (
          <div className="lg:col-span-8 flex flex-col gap-5">
            <div className="surface-panel rounded-xl p-6 flex flex-col gap-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-xl surface-elevated flex items-center justify-center text-[var(--accent-cyan)]">
                    <ApplianceIcon iconKey={selectedConfig.iconKey} className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-3 flex-wrap">
                      <h3 className="font-display text-xl font-semibold text-[var(--text-primary)]">
                        {selectedConfig.name}
                      </h3>
                      <StatusLabel status={selectedMetric.status} compact />
                    </div>
                    <p className="text-xs text-[var(--text-muted)] mt-1">
                      {selectedConfig.category} · Qty {selectedConfig.quantity} · Rated {selectedConfig.ratedPowerW} W · CSV column:{' '}
                      <span className="font-mono-data text-[var(--text-secondary)]">
                        {selectedConfig.csvColumnMapping || 'not mapped'}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEditModal(selectedConfig)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium surface-elevated hover:border-[var(--border-strong)] transition-colors"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  {appliances.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeAppliance(selectedConfig.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-red-500 hover:bg-red-500/10 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Electrical readings grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 hairline-t">
                <div>
                  <div className="text-xs text-[var(--text-muted)]">Current Power</div>
                  <div className="font-mono-data text-lg font-semibold text-[var(--text-primary)] mt-0.5">
                    {formatWatts(selectedMetric.currentPowerW)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[var(--text-muted)]">Voltage (V)</div>
                  <div className="font-mono-data text-lg font-semibold text-[var(--text-primary)] mt-0.5">
                    {selectedMetric.voltageV !== undefined ? `${selectedMetric.voltageV.toFixed(1)} V` : 'N/A'}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[var(--text-muted)]">Current (A)</div>
                  <div className="font-mono-data text-lg font-semibold text-[var(--text-primary)] mt-0.5">
                    {selectedMetric.currentA !== undefined ? `${selectedMetric.currentA.toFixed(2)} A` : 'N/A'}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[var(--text-muted)]">
                    Power Factor {selectedMetric.pfIsAssumed ? '(Assumed)' : '(Measured)'}
                  </div>
                  <div className="font-mono-data text-lg font-semibold text-[var(--text-primary)] mt-0.5">
                    {selectedMetric.powerFactor?.toFixed(2) ?? 'N/A'}
                  </div>
                </div>
              </div>

              {/* Energy & Cost Breakdown */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 hairline-t">
                <div>
                  <div className="text-xs text-[var(--text-muted)]">Daily Energy</div>
                  <div className="font-mono-data text-base font-semibold text-[var(--accent-cyan)] mt-0.5">
                    {formatKwh(selectedMetric.dailyEnergyKwh)}
                  </div>
                  <div className="text-xs text-[var(--text-muted)] font-mono-data">
                    {formatInr(selectedMetric.dailyCostInr, 1)}/day
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[var(--text-muted)]">Weekly Energy</div>
                  <div className="font-mono-data text-base font-semibold text-[var(--text-primary)] mt-0.5">
                    {formatKwh(selectedMetric.weeklyEnergyKwh)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[var(--text-muted)]">Monthly Est.</div>
                  <div className="font-mono-data text-base font-semibold text-[var(--text-primary)] mt-0.5">
                    {formatKwh(selectedMetric.monthlyEnergyKwh, 1)}
                  </div>
                  <div className="text-xs text-[var(--text-muted)] font-mono-data">
                    {formatInr(selectedMetric.monthlyCostInr, 0)}/mo
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[var(--text-muted)]">Excess vs Baseline</div>
                  <div className="font-mono-data text-base font-semibold text-[var(--text-primary)] mt-0.5">
                    {selectedMetric.excessDailyKwh !== null
                      ? formatKwh(selectedMetric.excessDailyKwh)
                      : 'No Baseline'}
                  </div>
                  <div className="text-xs text-[var(--text-muted)]">
                    {selectedMetric.baselineDailyKwh !== null
                      ? `Base: ${selectedMetric.baselineDailyKwh.toFixed(2)} kWh/d`
                      : 'Set in Edit'}
                  </div>
                </div>
              </div>

              <div className="text-xs text-[var(--text-muted)] pt-3 hairline-t">
                Calculation basis:{' '}
                <span className="font-medium text-[var(--text-secondary)]">
                  {selectedMetric.dataBasis === 'measured_timeseries'
                    ? 'Directly measured time-series integration'
                    : selectedMetric.dataBasis === 'simulated_demo'
                      ? 'Synthetic demo time-series integration'
                      : 'Estimated from rated power × daily operating hours'}
                </span>
                . Rated power multiplied by operating hours is an estimate; measured time-series readings provide higher accuracy.
              </div>
            </div>

            {/* Historical Consumption Chart */}
            <div className="surface-panel rounded-xl p-5 flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="font-display text-base font-semibold text-[var(--text-primary)]">
                    {selectedConfig.name} Power History (W)
                  </h4>
                  <p className="text-xs text-[var(--text-muted)]">
                    Warning threshold: {selectedConfig.warningThresholdW} W · Critical threshold: {selectedConfig.criticalThresholdW} W
                  </p>
                </div>
                <span className="font-mono-data text-xs text-[var(--text-secondary)]">
                  Peak: {formatWatts(selectedMetric.peakPowerW)}
                </span>
              </div>
              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={historySeries} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.14)" />
                    <XAxis dataKey="time" tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} minTickGap={22} />
                    <YAxis tick={{ fill: '#94A3B8', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `${v}W`} width={54} />
                    <Tooltip content={<ChartTooltip valueFormatter={(v) => `${v.toFixed(1)} W`} />} />
                    <ReferenceLine
                      y={selectedConfig.warningThresholdW}
                      stroke="#F59E0B"
                      strokeDasharray="4 4"
                    />
                    <ReferenceLine
                      y={selectedConfig.criticalThresholdW}
                      stroke="#EF4444"
                      strokeDasharray="4 4"
                    />
                    <Area
                      type="monotone"
                      dataKey="powerW"
                      name={selectedConfig.name}
                      stroke="#19B9E8"
                      strokeWidth={2}
                      fill="rgba(25,185,232,0.16)"
                      isAnimationActive={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Add / Edit Appliance Modal */}
      {(isAdding || editingApp) && (
        <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveModal}
            className="surface-panel rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 flex flex-col gap-4 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-2 pb-3 hairline-b">
              <h3 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                {isAdding ? 'Add Custom Appliance' : `Edit ${editingApp?.name}`}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setIsAdding(false);
                  setEditingApp(null);
                }}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-sm">
              <label className="flex flex-col gap-1 sm:col-span-2">
                <span className="text-xs text-[var(--text-secondary)]">Appliance Name</span>
                <input
                  required
                  value={draftForm.name}
                  onChange={(e) => setDraftForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="e.g., Induction Cooktop"
                  className="rounded-lg px-3 py-2 surface-elevated text-[var(--text-primary)]"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-xs text-[var(--text-secondary)]">Category</span>
                <select
                  value={draftForm.category}
                  onChange={(e) =>
                    setDraftForm((f) => ({ ...f, category: e.target.value as ApplianceCategory }))
                  }
                  className="rounded-lg px-3 py-2 surface-elevated text-[var(--text-primary)]"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-xs text-[var(--text-secondary)]">Icon</span>
                <select
                  value={draftForm.iconKey}
                  onChange={(e) =>
                    setDraftForm((f) => ({ ...f, iconKey: e.target.value as ApplianceIconKey }))
                  }
                  className="rounded-lg px-3 py-2 surface-elevated text-[var(--text-primary)]"
                >
                  {ICON_OPTIONS.map((i) => (
                    <option key={i.key} value={i.key}>
                      {i.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-xs text-[var(--text-secondary)]">Rated Power (W)</span>
                <input
                  type="number"
                  min={1}
                  required
                  value={draftForm.ratedPowerW}
                  onChange={(e) =>
                    setDraftForm((f) => ({ ...f, ratedPowerW: Number(e.target.value) || 0 }))
                  }
                  className="rounded-lg px-3 py-2 surface-elevated font-mono-data text-[var(--text-primary)]"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-xs text-[var(--text-secondary)]">Quantity</span>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={draftForm.quantity}
                  onChange={(e) =>
                    setDraftForm((f) => ({ ...f, quantity: Number(e.target.value) || 1 }))
                  }
                  className="rounded-lg px-3 py-2 surface-elevated font-mono-data text-[var(--text-primary)]"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-xs text-[var(--text-secondary)]">Daily Operating Hours</span>
                <input
                  type="number"
                  step="0.1"
                  min={0}
                  max={24}
                  value={draftForm.dailyOperatingHours}
                  onChange={(e) =>
                    setDraftForm((f) => ({ ...f, dailyOperatingHours: Number(e.target.value) || 0 }))
                  }
                  className="rounded-lg px-3 py-2 surface-elevated font-mono-data text-[var(--text-primary)]"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-xs text-[var(--text-secondary)]">Baseline Daily Energy (kWh)</span>
                <input
                  type="number"
                  step="0.1"
                  min={0}
                  placeholder="Optional"
                  value={draftForm.baselineDailyKwh ?? ''}
                  onChange={(e) =>
                    setDraftForm((f) => ({
                      ...f,
                      baselineDailyKwh: e.target.value === '' ? null : Number(e.target.value),
                    }))
                  }
                  className="rounded-lg px-3 py-2 surface-elevated font-mono-data text-[var(--text-primary)]"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-xs text-[var(--text-secondary)]">Warning Threshold (W)</span>
                <input
                  type="number"
                  min={1}
                  value={draftForm.warningThresholdW}
                  onChange={(e) =>
                    setDraftForm((f) => ({ ...f, warningThresholdW: Number(e.target.value) || 0 }))
                  }
                  className="rounded-lg px-3 py-2 surface-elevated font-mono-data text-[var(--text-primary)]"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-xs text-[var(--text-secondary)]">Critical Threshold (W)</span>
                <input
                  type="number"
                  min={1}
                  value={draftForm.criticalThresholdW}
                  onChange={(e) =>
                    setDraftForm((f) => ({ ...f, criticalThresholdW: Number(e.target.value) || 0 }))
                  }
                  className="rounded-lg px-3 py-2 surface-elevated font-mono-data text-[var(--text-primary)]"
                />
              </label>

              <label className="flex flex-col gap-1 sm:col-span-2">
                <span className="text-xs text-[var(--text-secondary)]">CSV Column Mapping Name</span>
                <input
                  value={draftForm.csvColumnMapping}
                  onChange={(e) => setDraftForm((f) => ({ ...f, csvColumnMapping: e.target.value }))}
                  placeholder="e.g., induction_power"
                  className="rounded-lg px-3 py-2 surface-elevated font-mono-data text-[var(--text-primary)]"
                />
              </label>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-3 hairline-t">
              <button
                type="button"
                onClick={() => {
                  setIsAdding(false);
                  setEditingApp(null);
                }}
                className="px-4 py-2 rounded-lg text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#19B9E8] text-[#071426] hover:bg-[#38C8F2]"
              >
                Save Appliance
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
