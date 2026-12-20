import { RotateCcw, Trash2 } from 'lucide-react';
import React from 'react';
import { useEnergy } from '../context/EnergyContext';
import type { AlertSeverity } from '../types/energy';

export const SettingsPage: React.FC = () => {
  const {
    settings,
    updateSettings,
    appliances,
    updateAppliance,
    removeAppliance,
    resetDemoData,
    clearUploadedDataset,
    uploadedDataset,
  } = useEnergy();

  return (
    <div className="flex flex-col gap-6 max-w-5xl">
      <div>
        <h2 className="font-display text-xl sm:text-2xl font-semibold text-[var(--text-primary)]">
          Settings
        </h2>
        <p className="text-sm text-[var(--text-secondary)] mt-0.5">
          All preferences and appliance profiles persist automatically in browser local storage.
        </p>
      </div>

      {/* General & Tariff Settings */}
      <div className="surface-panel rounded-xl p-6 flex flex-col gap-4">
        <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
          Tariff, Monitoring & Appearance
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs text-[var(--text-secondary)]">Household Profile Name</span>
            <input
              value={settings.householdName}
              onChange={(e) => updateSettings({ householdName: e.target.value })}
              className="rounded-lg px-3 py-2 surface-elevated text-[var(--text-primary)]"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs text-[var(--text-secondary)]">Electricity Tariff (₹ / kWh)</span>
            <input
              type="number"
              step="0.5"
              min="0.5"
              value={settings.tariffInrPerKwh}
              onChange={(e) =>
                updateSettings({ tariffInrPerKwh: Math.max(0.5, Number(e.target.value) || 8) })
              }
              className="rounded-lg px-3 py-2 surface-elevated font-mono-data text-[var(--text-primary)]"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs text-[var(--text-secondary)]">Fallback Power Factor (when missing)</span>
            <input
              type="number"
              step="0.01"
              min="0.5"
              max="1"
              value={settings.powerFactorAssumption}
              onChange={(e) =>
                updateSettings({
                  powerFactorAssumption: Math.min(1, Math.max(0.5, Number(e.target.value) || 0.9)),
                })
              }
              className="rounded-lg px-3 py-2 surface-elevated font-mono-data text-[var(--text-primary)]"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs text-[var(--text-secondary)]">Live Simulation Interval (seconds)</span>
            <input
              type="number"
              min="2"
              max="30"
              value={settings.monitoringIntervalSec}
              onChange={(e) =>
                updateSettings({
                  monitoringIntervalSec: Math.min(30, Math.max(2, Number(e.target.value) || 3)),
                })
              }
              className="rounded-lg px-3 py-2 surface-elevated font-mono-data text-[var(--text-primary)]"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs text-[var(--text-secondary)]">Theme</span>
            <select
              value={settings.theme}
              onChange={(e) => updateSettings({ theme: e.target.value as 'dark' | 'light' })}
              className="rounded-lg px-3 py-2 surface-elevated text-[var(--text-primary)]"
            >
              <option value="dark">Dark Navy (Default)</option>
              <option value="light">Light Workspace</option>
            </select>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs text-[var(--text-secondary)]">Minimum Alert Severity</span>
            <select
              value={settings.alertMinSeverity}
              onChange={(e) =>
                updateSettings({ alertMinSeverity: e.target.value as AlertSeverity })
              }
              className="rounded-lg px-3 py-2 surface-elevated text-[var(--text-primary)]"
            >
              <option value="info">Informational & above</option>
              <option value="warning">Warning & Critical</option>
              <option value="critical">Critical only</option>
            </select>
          </label>
        </div>

        <label className="inline-flex items-center gap-2.5 text-sm text-[var(--text-secondary)] pt-2">
          <input
            type="checkbox"
            checked={settings.enableAutoAlerts}
            onChange={(e) => updateSettings({ enableAutoAlerts: e.target.checked })}
            className="w-4 h-4 accent-[#19B9E8]"
          />
          <span>Automatically create alerts when Isolation Forest detects anomalies</span>
        </label>
      </div>

      {/* Appliance Quick Table */}
      <div className="surface-panel rounded-xl p-6 flex flex-col gap-4">
        <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
          Appliance Parameters & Thresholds
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="hairline-b text-[var(--text-muted)]">
                <th className="py-2 pr-3 font-medium">Appliance</th>
                <th className="py-2 px-2 font-medium">Rated (W)</th>
                <th className="py-2 px-2 font-medium">Hours/Day</th>
                <th className="py-2 px-2 font-medium">Warn (W)</th>
                <th className="py-2 px-2 font-medium">Crit (W)</th>
                <th className="py-2 px-2 font-medium">Baseline kWh/d</th>
                <th className="py-2 pl-2 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {appliances.map((app) => (
                <tr key={app.id} className="hairline-b last:border-b-0">
                  <td className="py-2 pr-3 font-medium text-[var(--text-primary)] whitespace-nowrap">
                    {app.name}
                  </td>
                  <td className="py-2 px-2">
                    <input
                      type="number"
                      value={app.ratedPowerW}
                      onChange={(e) =>
                        updateAppliance(app.id, { ratedPowerW: Number(e.target.value) || 0 })
                      }
                      className="w-20 rounded px-2 py-1 surface-elevated font-mono-data text-[var(--text-primary)]"
                    />
                  </td>
                  <td className="py-2 px-2">
                    <input
                      type="number"
                      step="0.5"
                      value={app.dailyOperatingHours}
                      onChange={(e) =>
                        updateAppliance(app.id, {
                          dailyOperatingHours: Number(e.target.value) || 0,
                        })
                      }
                      className="w-16 rounded px-2 py-1 surface-elevated font-mono-data text-[var(--text-primary)]"
                    />
                  </td>
                  <td className="py-2 px-2">
                    <input
                      type="number"
                      value={app.warningThresholdW}
                      onChange={(e) =>
                        updateAppliance(app.id, {
                          warningThresholdW: Number(e.target.value) || 0,
                        })
                      }
                      className="w-20 rounded px-2 py-1 surface-elevated font-mono-data text-[var(--text-primary)]"
                    />
                  </td>
                  <td className="py-2 px-2">
                    <input
                      type="number"
                      value={app.criticalThresholdW}
                      onChange={(e) =>
                        updateAppliance(app.id, {
                          criticalThresholdW: Number(e.target.value) || 0,
                        })
                      }
                      className="w-20 rounded px-2 py-1 surface-elevated font-mono-data text-[var(--text-primary)]"
                    />
                  </td>
                  <td className="py-2 px-2">
                    <input
                      type="number"
                      step="0.1"
                      placeholder="None"
                      value={app.baselineDailyKwh ?? ''}
                      onChange={(e) =>
                        updateAppliance(app.id, {
                          baselineDailyKwh: e.target.value === '' ? null : Number(e.target.value),
                        })
                      }
                      className="w-20 rounded px-2 py-1 surface-elevated font-mono-data text-[var(--text-primary)]"
                    />
                  </td>
                  <td className="py-2 pl-2 text-right">
                    {appliances.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeAppliance(app.id)}
                        className="text-red-500 hover:underline whitespace-nowrap"
                      >
                        Remove
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Data Management */}
      <div className="surface-panel rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
            Data Management
          </h3>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Reset synthetic demonstration data or remove the currently loaded CSV dataset.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={clearUploadedDataset}
            disabled={!uploadedDataset}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium surface-elevated hover:border-[var(--border-strong)] disabled:opacity-45"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear Uploaded Dataset</span>
          </button>
          <button
            type="button"
            onClick={resetDemoData}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-amber-500/15 text-amber-500 hover:bg-amber-500/25"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Demo Data</span>
          </button>
        </div>
      </div>
    </div>
  );
};
