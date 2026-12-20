import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Play,
  Trash2,
  Upload,
} from 'lucide-react';
import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useEnergy } from '../context/EnergyContext';
import { buildSampleHouseholdCsv, buildSampleLongFormatCsv } from '../data/sampleDataset';
import {
  buildDatasetSummaryFromDraft,
  parseCsvTextToDraft,
  type ParsedCsvDraft,
} from '../services/csvProcessor';
import {
  exportAnomaliesCsv,
  exportApplianceCsv,
  exportProcessedReadingsCsv,
  triggerTextDownload,
} from '../services/reportExporter';
import type { DatasetFormatType } from '../types/energy';
import { formatKwh, formatWatts } from '../utils/formatters';

export const DatasetUploadPage: React.FC = () => {
  const {
    appliances,
    uploadedDataset,
    setUploadedDataset,
    clearUploadedDataset,
    applianceMetrics,
    anomalies,
    showToast,
  } = useEnergy();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState<ParsedCsvDraft | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFile = (file: File) => {
    setErrorMsg(null);
    if (!file.name.toLowerCase().endsWith('.csv')) {
      setErrorMsg('Please upload a valid .csv file.');
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = String(ev.target?.result ?? '');
      const result = parseCsvTextToDraft(text, file.name, appliances);
      if (result.error || !result.draft) {
        setErrorMsg(result.error ?? 'Could not parse CSV.');
        setDraft(null);
      } else {
        setDraft(result.draft);
        showToast(`Parsed "${file.name}" (${result.draft.rawRows.length} rows). Review mapping below.`);
      }
    };
    reader.onerror = () => setErrorMsg('Failed to read the selected file.');
    reader.readAsText(file);
  };

  const handleLoadSampleInline = (format: 'wide' | 'long') => {
    setErrorMsg(null);
    const text = format === 'wide' ? buildSampleHouseholdCsv() : buildSampleLongFormatCsv();
    const name =
      format === 'wide'
        ? 'powerloss_synthetic_wide_sample.csv'
        : 'powerloss_synthetic_long_sample.csv';
    const result = parseCsvTextToDraft(text, name, appliances);
    if (result.draft) {
      setDraft(result.draft);
      const summary = buildDatasetSummaryFromDraft(result.draft, appliances);
      setUploadedDataset(summary);
    }
  };

  const handleAnalyze = () => {
    if (!draft) return;
    const summary = buildDatasetSummaryFromDraft(draft, appliances);
    if (summary.validRecords === 0) {
      setErrorMsg(
        'No valid numeric power readings could be extracted with the selected column mapping.',
      );
      return;
    }
    setErrorMsg(null);
    setUploadedDataset(summary);
  };

  const updateWideMapping = (appId: string, colName: string) => {
    if (!draft) return;
    const nextMap = { ...draft.applianceColumns };
    if (!colName) delete nextMap[appId];
    else nextMap[appId] = colName;
    setDraft({ ...draft, applianceColumns: nextMap });
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-semibold text-[var(--text-primary)]">
            Upload Household Electricity Dataset
          </h2>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            Supports wide-format appliance CSVs, long-format appliance CSVs, and aggregate household CSVs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              triggerTextDownload(
                buildSampleHouseholdCsv(),
                'powerloss_sample_wide_synthetic.csv',
                'text/csv;charset=utf-8;',
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium surface-panel hover:border-[var(--border-strong)] whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5 text-[var(--accent-cyan)]" />
            <span>Download Sample CSV (Wide)</span>
          </button>
          <button
            type="button"
            onClick={() =>
              triggerTextDownload(
                buildSampleLongFormatCsv(),
                'powerloss_sample_long_synthetic.csv',
                'text/csv;charset=utf-8;',
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium surface-panel hover:border-[var(--border-strong)] whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5 text-[var(--accent-cyan)]" />
            <span>Sample CSV (Long)</span>
          </button>
        </div>
      </div>

      {/* Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          const f = e.dataTransfer.files?.[0];
          if (f) handleFile(f);
        }}
        className={`surface-panel rounded-2xl p-8 sm:p-10 text-center flex flex-col items-center gap-3 border-dashed transition-colors ${
          isDragging ? 'border-[var(--accent-cyan)] bg-[var(--accent-cyan-soft)]' : ''
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,text/csv"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleFile(f);
          }}
          className="hidden"
        />
        <div className="w-12 h-12 rounded-xl surface-elevated flex items-center justify-center text-[var(--accent-cyan)]">
          <Upload className="w-6 h-6" />
        </div>
        <div>
          <p className="font-display text-base font-semibold text-[var(--text-primary)]">
            Drop your household CSV file here
          </p>
          <p className="text-xs text-[var(--text-muted)] mt-1 max-w-lg">
            Format A (wide): <span className="font-mono-data">timestamp, refrigerator_power, ac_power, fan_power, ...</span> · Format B (long): <span className="font-mono-data">timestamp, appliance, power, energy</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-[#19B9E8] text-[#071426] hover:bg-[#38C8F2] transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Select CSV File</span>
          </button>
          <button
            type="button"
            onClick={() => handleLoadSampleInline('wide')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium surface-elevated hover:border-[var(--border-strong)]"
          >
            Load Synthetic Wide Sample
          </button>
          <button
            type="button"
            onClick={() => handleLoadSampleInline('long')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium surface-elevated hover:border-[var(--border-strong)]"
          >
            Load Synthetic Long Sample
          </button>
        </div>
        <span className="text-xs text-[var(--text-muted)]">
          Sample datasets are synthetic demonstration data, not real household meter exports.
        </span>
      </div>

      {errorMsg && (
        <div className="surface-panel rounded-xl px-4 py-3 border-red-500/40 text-sm text-red-500 dark:text-red-400">
          {errorMsg}
        </div>
      )}

      {/* Column Mapping Step */}
      {draft && (
        <div className="surface-panel rounded-xl p-6 flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                Column Mapping & Validation — {draft.fileName}
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                {draft.rawRows.length} rows detected · {draft.columns.length} columns
              </p>
            </div>

            <button
              type="button"
              onClick={handleAnalyze}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-[#19B9E8] text-[#071426] hover:bg-[#38C8F2]"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Analyze & Run Anomaly Detection</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 text-xs">
            <label className="flex flex-col gap-1">
              <span className="text-[var(--text-secondary)]">Dataset Format</span>
              <select
                value={draft.detectedFormat}
                onChange={(e) =>
                  setDraft({ ...draft, detectedFormat: e.target.value as DatasetFormatType })
                }
                className="rounded-lg px-3 py-2 surface-elevated text-[var(--text-primary)]"
              >
                <option value="wide_appliance">Format A: Wide appliance-level</option>
                <option value="long_appliance">Format B: Long appliance-level</option>
                <option value="aggregate_only">Aggregate household only</option>
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[var(--text-secondary)]">Timestamp Column</span>
              <select
                value={draft.timestampColumn}
                onChange={(e) => setDraft({ ...draft, timestampColumn: e.target.value })}
                className="rounded-lg px-3 py-2 surface-elevated text-[var(--text-primary)]"
              >
                {draft.columns.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[var(--text-secondary)]">Voltage Column (optional)</span>
              <select
                value={draft.voltageColumn}
                onChange={(e) => setDraft({ ...draft, voltageColumn: e.target.value })}
                className="rounded-lg px-3 py-2 surface-elevated text-[var(--text-primary)]"
              >
                <option value="">None</option>
                {draft.columns.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[var(--text-secondary)]">Power Factor (optional)</span>
              <select
                value={draft.powerFactorColumn}
                onChange={(e) => setDraft({ ...draft, powerFactorColumn: e.target.value })}
                className="rounded-lg px-3 py-2 surface-elevated text-[var(--text-primary)]"
              >
                <option value="">None</option>
                {draft.columns.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {draft.detectedFormat === 'wide_appliance' && (
            <div className="pt-3 hairline-t">
              <div className="text-xs font-medium text-[var(--text-secondary)] mb-3">
                Map Appliance Power Columns (Watts)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                {appliances.map((app) => (
                  <label key={app.id} className="flex items-center justify-between gap-2 surface-elevated rounded-lg px-3 py-2">
                    <span className="text-[var(--text-primary)] truncate">{app.name}</span>
                    <select
                      value={draft.applianceColumns[app.id] ?? ''}
                      onChange={(e) => updateWideMapping(app.id, e.target.value)}
                      className="rounded bg-[var(--bg-panel)] px-2 py-1 text-[var(--text-primary)] max-w-[140px]"
                    >
                      <option value="">Unmapped</option>
                      {draft.columns.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>
            </div>
          )}

          {draft.detectedFormat === 'long_appliance' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 hairline-t text-xs">
              <label className="flex flex-col gap-1">
                <span className="text-[var(--text-secondary)]">Appliance Name Column</span>
                <select
                  value={draft.applianceNameColumn}
                  onChange={(e) => setDraft({ ...draft, applianceNameColumn: e.target.value })}
                  className="rounded-lg px-3 py-2 surface-elevated text-[var(--text-primary)]"
                >
                  <option value="">Select column</option>
                  {draft.columns.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-[var(--text-secondary)]">Power Value Column (W)</span>
                <select
                  value={draft.powerValueColumn}
                  onChange={(e) => setDraft({ ...draft, powerValueColumn: e.target.value })}
                  className="rounded-lg px-3 py-2 surface-elevated text-[var(--text-primary)]"
                >
                  <option value="">Select column</option>
                  {draft.columns.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}

          {draft.detectedFormat === 'aggregate_only' && (
            <div className="pt-3 hairline-t flex flex-col gap-2 text-xs">
              <label className="flex flex-col gap-1 max-w-xs">
                <span className="text-[var(--text-secondary)]">Aggregate Household Power Column</span>
                <select
                  value={draft.aggregatePowerColumn}
                  onChange={(e) => setDraft({ ...draft, aggregatePowerColumn: e.target.value })}
                  className="rounded-lg px-3 py-2 surface-elevated text-[var(--text-primary)]"
                >
                  <option value="">Select column</option>
                  {draft.columns.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
              <p className="text-amber-500">
                Note: Aggregate-only datasets cannot directly reveal individual appliance consumption. PowerLoss AI will compute household-level energy and bills without fabricating appliance breakdowns.
              </p>
            </div>
          )}

          {/* Raw preview table */}
          <div className="pt-3 hairline-t overflow-x-auto">
            <div className="text-xs font-medium text-[var(--text-secondary)] mb-2">
              Preview (First 6 Rows)
            </div>
            <table className="w-full text-xs text-left font-mono-data">
              <thead>
                <tr className="hairline-b text-[var(--text-muted)]">
                  {draft.columns.map((c) => (
                    <th key={c} className="py-2 pr-4 whitespace-nowrap font-medium">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {draft.rawRows.slice(0, 6).map((row, rIdx) => (
                  <tr key={rIdx} className="hairline-b last:border-b-0">
                    {draft.columns.map((c) => (
                      <td key={c} className="py-1.5 pr-4 whitespace-nowrap text-[var(--text-secondary)]">
                        {row[c] ?? '—'}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Active Uploaded Dataset Summary & Downloads */}
      {uploadedDataset && (
        <div className="surface-panel rounded-xl p-6 flex flex-col gap-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-500 mt-0.5 shrink-0" />
              <div>
                <h3 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                  Active Uploaded Dataset: {uploadedDataset.fileName}
                </h3>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                  {uploadedDataset.estimationNote}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={clearUploadedDataset}
              className="inline-flex items-center gap-1.5 text-xs text-red-500 hover:underline whitespace-nowrap shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear Dataset</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs pt-3 hairline-t">
            <div>
              <div className="text-[var(--text-muted)]">Total / Valid Records</div>
              <div className="font-mono-data text-base font-semibold text-[var(--text-primary)] mt-0.5">
                {uploadedDataset.totalRecords} / {uploadedDataset.validRecords}
              </div>
            </div>
            <div>
              <div className="text-[var(--text-muted)]">Appliances Identified</div>
              <div className="font-mono-data text-base font-semibold text-[var(--text-primary)] mt-0.5">
                {uploadedDataset.mappedApplianceIds.length}
              </div>
            </div>
            <div>
              <div className="text-[var(--text-muted)]">Missing / Invalid</div>
              <div className="font-mono-data text-base font-semibold text-[var(--text-primary)] mt-0.5">
                {uploadedDataset.missingValueCount} / {uploadedDataset.invalidValueCount}
              </div>
            </div>
            <div>
              <div className="text-[var(--text-muted)]">Time Range</div>
              <div className="text-xs font-medium text-[var(--text-primary)] mt-1">
                {uploadedDataset.timeRangeLabel}
              </div>
            </div>
            <div>
              <div className="text-[var(--text-muted)]">Average Power</div>
              <div className="font-mono-data text-base font-semibold text-[var(--text-primary)] mt-0.5">
                {formatWatts(uploadedDataset.averageHouseholdPowerW)}
              </div>
            </div>
            <div>
              <div className="text-[var(--text-muted)]">Maximum Power</div>
              <div className="font-mono-data text-base font-semibold text-[var(--text-primary)] mt-0.5">
                {formatWatts(uploadedDataset.maxHouseholdPowerW)}
              </div>
            </div>
            <div>
              <div className="text-[var(--text-muted)]">Total Period Energy</div>
              <div className="font-mono-data text-base font-semibold text-[var(--accent-cyan)] mt-0.5">
                {formatKwh(uploadedDataset.totalEnergyKwh)}
              </div>
            </div>
            <div>
              <div className="text-[var(--text-muted)]">Duration</div>
              <div className="font-mono-data text-base font-semibold text-[var(--text-primary)] mt-0.5">
                {uploadedDataset.durationHours} h
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-3 hairline-t">
            <button
              type="button"
              onClick={() =>
                exportProcessedReadingsCsv(
                  uploadedDataset.readings,
                  `processed_${uploadedDataset.fileName}`,
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium surface-elevated hover:border-[var(--border-strong)]"
            >
              <Download className="w-3.5 h-3.5 text-[var(--accent-cyan)]" />
              <span>Download Processed CSV</span>
            </button>
            {applianceMetrics.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  exportApplianceCsv(applianceMetrics, 'powerloss_appliance_consumption.csv')
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium surface-elevated hover:border-[var(--border-strong)]"
              >
                <Download className="w-3.5 h-3.5 text-[var(--accent-cyan)]" />
                <span>Appliance Report CSV</span>
              </button>
            )}
            {anomalies.length > 0 && (
              <button
                type="button"
                onClick={() => exportAnomaliesCsv(anomalies, 'powerloss_anomaly_results.csv')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium surface-elevated hover:border-[var(--border-strong)]"
              >
                <Download className="w-3.5 h-3.5 text-[var(--accent-cyan)]" />
                <span>Anomaly Results CSV</span>
              </button>
            )}
            <Link
              to="/dashboard"
              className="ml-auto inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-cyan)] hover:underline"
            >
              Open Dashboard Analytics
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};
