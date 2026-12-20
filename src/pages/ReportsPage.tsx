import { Download, FileText } from 'lucide-react';
import React, { useState } from 'react';
import { useEnergy } from '../context/EnergyContext';
import {
  exportAnomaliesCsv,
  exportApplianceCsv,
  exportEnergyReportPdf,
} from '../services/reportExporter';
import { formatInr, formatKwh } from '../utils/formatters';

const REPORT_TYPES = [
  { id: 'daily', title: 'Daily Household Electricity Report', periodFactor: 1 },
  { id: 'weekly', title: 'Weekly Electricity Report', periodFactor: 7 },
  { id: 'monthly', title: 'Monthly Electricity Report', periodFactor: 30 },
  { id: 'appliance', title: 'Appliance-wise Consumption Report', periodFactor: 30 },
  { id: 'cost', title: 'Electricity Cost Report', periodFactor: 30 },
  { id: 'anomaly', title: 'Anomaly Detection Report', periodFactor: 1 },
  { id: 'wastage', title: 'Energy Wastage Report', periodFactor: 30 },
];

export const ReportsPage: React.FC = () => {
  const {
    dataMode,
    uploadedDataset,
    applianceMetrics,
    householdRollup,
    anomalies,
    settings,
    showToast,
  } = useEnergy();

  const [selectedId, setSelectedId] = useState(REPORT_TYPES[0].id);
  const activeReport = REPORT_TYPES.find((r) => r.id === selectedId) ?? REPORT_TYPES[0];
  const sourceLabel =
    dataMode === 'uploaded' && uploadedDataset
      ? uploadedDataset.fileName
      : 'DEMO DATA (Synthetic)';

  const handleExportPdf = () => {
    exportEnergyReportPdf({
      reportTitle: activeReport.title,
      dataMode,
      sourceLabel,
      tariffInr: settings.tariffInrPerKwh,
      rollup: householdRollup,
      metrics: applianceMetrics,
      anomalies,
      fileName: `powerloss_ai_${activeReport.id}_report.pdf`,
    });
    showToast(`Exported PDF: ${activeReport.title}`);
  };

  const handleExportCsv = () => {
    if (activeReport.id === 'anomaly') {
      exportAnomaliesCsv(anomalies, 'powerloss_ai_anomaly_report.csv');
    } else {
      exportApplianceCsv(applianceMetrics, `powerloss_ai_${activeReport.id}_report.csv`);
    }
    showToast(`Exported CSV: ${activeReport.title}`);
  };

  const flaggedAnomalies = anomalies.filter((a) => a.isAnomaly);
  const scaledEnergy = householdRollup.totalDailyEnergyKwh * activeReport.periodFactor;
  const scaledBill = scaledEnergy * settings.tariffInrPerKwh;
  const scaledExcess =
    householdRollup.estimatedExcessDailyKwh !== null
      ? householdRollup.estimatedExcessDailyKwh * activeReport.periodFactor
      : null;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-semibold text-[var(--text-primary)]">
            Report Generation & Exports
          </h2>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            Generate formatted PDF and CSV reports directly from the active dataset.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium surface-panel hover:border-[var(--border-strong)] whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5 text-[var(--accent-cyan)]" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={handleExportPdf}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#19B9E8] text-[#071426] hover:bg-[#38C8F2] whitespace-nowrap shrink-0"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Export PDF Report</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-4 flex flex-col gap-2">
          {REPORT_TYPES.map((rt) => (
            <button
              key={rt.id}
              type="button"
              onClick={() => setSelectedId(rt.id)}
              className={`text-left rounded-xl px-4 py-3 text-sm font-medium transition-colors border ${
                rt.id === selectedId
                  ? 'bg-[var(--accent-cyan-soft)] border-[var(--accent-cyan)] text-[var(--accent-cyan)]'
                  : 'surface-panel text-[var(--text-primary)] hover:border-[var(--border-strong)]'
              }`}
            >
              {rt.title}
            </button>
          ))}
        </div>

        {/* Live Report Preview */}
        <div className="lg:col-span-8 surface-panel rounded-xl p-6 flex flex-col gap-5">
          <div className="pb-4 hairline-b flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="text-xs font-medium text-[var(--accent-cyan)]">Report Preview</div>
              <h3 className="font-display text-xl font-semibold text-[var(--text-primary)] mt-1">
                {activeReport.title}
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-1">
                Source: {sourceLabel} · Tariff: ₹{settings.tariffInrPerKwh}/kWh
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
            <div>
              <div className="text-[var(--text-muted)]">Energy Summary</div>
              <div className="font-mono-data text-base font-semibold text-[var(--text-primary)] mt-0.5">
                {formatKwh(scaledEnergy, 1)}
              </div>
            </div>
            <div>
              <div className="text-[var(--text-muted)]">Bill Estimate</div>
              <div className="font-mono-data text-base font-semibold text-[var(--accent-cyan)] mt-0.5">
                {formatInr(scaledBill, 0)}
              </div>
            </div>
            <div>
              <div className="text-[var(--text-muted)]">Est. Excess Energy</div>
              <div className="font-mono-data text-base font-semibold text-amber-500 mt-0.5">
                {scaledExcess !== null ? formatKwh(scaledExcess, 1) : 'No Baseline'}
              </div>
            </div>
            <div>
              <div className="text-[var(--text-muted)]">Detected Anomalies</div>
              <div className="font-mono-data text-base font-semibold text-[var(--text-primary)] mt-0.5">
                {flaggedAnomalies.length}
              </div>
            </div>
          </div>

          {applianceMetrics.length > 0 && (
            <div className="overflow-x-auto pt-2 hairline-t">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="hairline-b text-[var(--text-muted)]">
                    <th className="py-2 pr-3 font-medium">Appliance</th>
                    <th className="py-2 px-3 font-medium text-right">Daily kWh</th>
                    <th className="py-2 px-3 font-medium text-right">Monthly kWh</th>
                    <th className="py-2 px-3 font-medium text-right">Monthly ₹</th>
                    <th className="py-2 pl-3 font-medium text-right">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {applianceMetrics.slice(0, 8).map((m) => (
                    <tr key={m.applianceId} className="hairline-b last:border-b-0">
                      <td className="py-2 pr-3 text-[var(--text-primary)] font-medium">{m.name}</td>
                      <td className="py-2 px-3 text-right font-mono-data">{m.dailyEnergyKwh.toFixed(2)}</td>
                      <td className="py-2 px-3 text-right font-mono-data">{m.monthlyEnergyKwh.toFixed(1)}</td>
                      <td className="py-2 px-3 text-right font-mono-data">₹{m.monthlyCostInr.toFixed(0)}</td>
                      <td className="py-2 pl-3 text-right capitalize">{m.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {flaggedAnomalies.length > 0 && (
            <div className="pt-3 hairline-t flex flex-col gap-2 text-xs text-[var(--text-secondary)]">
              <div className="font-semibold text-[var(--text-primary)]">AI Insights Included</div>
              {flaggedAnomalies.slice(0, 3).map((a) => (
                <p key={a.id} className="leading-relaxed">
                  · <strong className="text-[var(--text-primary)]">{a.applianceName}:</strong>{' '}
                  {a.plainLanguageSummary}
                </p>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
