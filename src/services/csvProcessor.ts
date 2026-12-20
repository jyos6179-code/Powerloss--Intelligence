import Papa from 'papaparse';
import type {
  ApplianceConfig,
  DatasetFormatType,
  TimeSeriesReading,
  UploadedDatasetSummary,
} from '../types/energy';
import { integrateEnergyKwh } from '../utils/calculations';
import { slugifyApplianceName } from '../utils/formatters';

export interface ParsedCsvDraft {
  fileName: string;
  columns: string[];
  rawRows: Record<string, string>[];
  detectedFormat: DatasetFormatType;
  timestampColumn: string;
  applianceColumns: Record<string, string>; // key = applianceId or slug, value = csv header
  aggregatePowerColumn: string;
  voltageColumn: string;
  currentColumn: string;
  powerFactorColumn: string;
  temperatureColumn: string;
  applianceNameColumn: string;
  powerValueColumn: string;
  energyValueColumn: string;
}

const TIMESTAMP_PATTERNS = ['timestamp', 'time', 'date', 'datetime', 'recorded_at'];
const VOLTAGE_PATTERNS = ['voltage', 'volt', 'v_rms', 'v_avg'];
const CURRENT_PATTERNS = ['current', 'amp', 'amps', 'i_rms'];
const PF_PATTERNS = ['power_factor', 'pf', 'cos_phi'];
const TEMP_PATTERNS = ['temp', 'temperature', 'ambient'];
const AGG_PATTERNS = ['total_power', 'household_power', 'aggregate_power', 'main_power', 'grid_power', 'power_kw', 'power_w', 'total_w'];
const APPLIANCE_COL_PATTERNS = ['appliance', 'device', 'load_name', 'equipment'];
const ENERGY_COL_PATTERNS = ['energy', 'kwh', 'wh', 'consumption_kwh'];

const APPLIANCE_KEYWORDS: Record<string, string[]> = {
  refrigerator: ['fridge', 'refrigerator', 'freezer'],
  ac: ['ac', 'air_conditioner', 'aircon', 'hvac', 'cooling'],
  washing_machine: ['washing_machine', 'washer', 'laundry'],
  television: ['tv', 'television', 'smart_tv'],
  fan: ['fan', 'ceiling_fan'],
  water_heater: ['water_heater', 'geyser', 'heater', 'boiler'],
  microwave: ['microwave', 'oven'],
  iron: ['iron', 'press'],
  lighting: ['light', 'lighting', 'lamp', 'led', 'bulb'],
  water_pump: ['pump', 'water_pump', 'motor'],
  computer: ['computer', 'laptop', 'pc', 'desktop', 'workstation'],
};

function findBestColumn(columns: string[], patterns: string[]): string {
  const lowerCols = columns.map((c) => c.toLowerCase().trim());
  for (const pat of patterns) {
    const exact = lowerCols.findIndex((c) => c === pat);
    if (exact !== -1) return columns[exact];
  }
  for (const pat of patterns) {
    const partial = lowerCols.findIndex((c) => c.includes(pat));
    if (partial !== -1) return columns[partial];
  }
  return '';
}

function parseTimestamp(raw: string, fallbackIndex: number): Date {
  if (!raw || !raw.trim()) {
    return new Date(Date.now() - (200 - fallbackIndex) * 3600 * 1000);
  }
  const normalized = raw.trim().replace(' ', 'T');
  const d1 = new Date(normalized);
  if (!Number.isNaN(d1.getTime())) return d1;
  const d2 = new Date(raw.trim());
  if (!Number.isNaN(d2.getTime())) return d2;
  return new Date(Date.now() - (200 - fallbackIndex) * 3600 * 1000);
}

function parseNumericValue(raw: string | undefined): number | null {
  if (raw === undefined || raw === null) return null;
  const cleaned = String(raw).trim();
  if (cleaned === '' || cleaned.toLowerCase() === 'nan' || cleaned.toLowerCase() === 'null') {
    return null;
  }
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

export function parseCsvTextToDraft(
  csvText: string,
  fileName: string,
  appliances: ApplianceConfig[],
): { draft?: ParsedCsvDraft; error?: string } {
  const parsed = Papa.parse<Record<string, string>>(csvText, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
  });

  if (parsed.errors.length > 0 && (!parsed.data || parsed.data.length === 0)) {
    return { error: `CSV parsing failed: ${parsed.errors[0].message}` };
  }

  const columns = (parsed.meta.fields ?? []).filter((c) => c && c.trim().length > 0);
  if (columns.length < 2) {
    return {
      error: 'The uploaded CSV must contain at least 2 columns (e.g., timestamp and power readings).',
    };
  }

  if (parsed.data.length === 0) {
    return { error: 'The uploaded CSV contains headers but no data rows.' };
  }

  const timestampColumn = findBestColumn(columns, TIMESTAMP_PATTERNS) || columns[0];
  const voltageColumn = findBestColumn(columns, VOLTAGE_PATTERNS);
  const currentColumn = findBestColumn(columns, CURRENT_PATTERNS);
  const powerFactorColumn = findBestColumn(columns, PF_PATTERNS);
  const temperatureColumn = findBestColumn(columns, TEMP_PATTERNS);
  const applianceNameColumn = findBestColumn(columns, APPLIANCE_COL_PATTERNS);
  const energyValueColumn = findBestColumn(columns, ENERGY_COL_PATTERNS);

  // Check if long format (has appliance name column + single power column)
  if (applianceNameColumn) {
    const powerValueColumn =
      columns.find(
        (c) =>
          c !== timestampColumn &&
          c !== applianceNameColumn &&
          c !== voltageColumn &&
          c !== currentColumn &&
          c !== powerFactorColumn &&
          c !== temperatureColumn &&
          c !== energyValueColumn &&
          c.toLowerCase().includes('power'),
      ) ||
      columns.find(
        (c) =>
          c !== timestampColumn &&
          c !== applianceNameColumn &&
          c !== energyValueColumn &&
          c.toLowerCase().includes('watt'),
      ) ||
      '';

    return {
      draft: {
        fileName,
        columns,
        rawRows: parsed.data,
        detectedFormat: 'long_appliance',
        timestampColumn,
        applianceColumns: {},
        aggregatePowerColumn: '',
        voltageColumn,
        currentColumn,
        powerFactorColumn,
        temperatureColumn,
        applianceNameColumn,
        powerValueColumn,
        energyValueColumn,
      },
    };
  }

  // Otherwise check wide-format appliance columns
  const nonMetricCols = new Set([
    timestampColumn,
    voltageColumn,
    currentColumn,
    powerFactorColumn,
    temperatureColumn,
  ]);
  const applianceColumns: Record<string, string> = {};
  const matchedHeaders = new Set<string>();

  for (const app of appliances) {
    const directCol = columns.find(
      (c) =>
        !nonMetricCols.has(c) &&
        app.csvColumnMapping &&
        c.toLowerCase() === app.csvColumnMapping.toLowerCase(),
    );
    if (directCol) {
      applianceColumns[app.id] = directCol;
      matchedHeaders.add(directCol);
      continue;
    }

    const keywords = APPLIANCE_KEYWORDS[app.id] ?? [slugifyApplianceName(app.name)];
    const found = columns.find((c) => {
      if (nonMetricCols.has(c) || matchedHeaders.has(c)) return false;
      const lower = c.toLowerCase();
      return keywords.some((kw) => lower === kw || lower.includes(kw));
    });
    if (found) {
      applianceColumns[app.id] = found;
      matchedHeaders.add(found);
    }
  }

  const aggregatePowerColumn = findBestColumn(
    columns.filter((c) => !nonMetricCols.has(c) && !matchedHeaders.has(c)),
    AGG_PATTERNS,
  );

  // If no known appliances matched, inspect whether there is just one remaining numeric power column (aggregate-only)
  const remainingCols = columns.filter(
    (c) => !nonMetricCols.has(c) && !matchedHeaders.has(c) && c !== aggregatePowerColumn,
  );

  let detectedFormat: DatasetFormatType = 'wide_appliance';
  if (Object.keys(applianceColumns).length === 0) {
    if (aggregatePowerColumn || remainingCols.length === 1) {
      detectedFormat = 'aggregate_only';
    } else if (remainingCols.length >= 2) {
      // Treat unmatched extra columns as custom wide appliance columns
      remainingCols.slice(0, 8).forEach((col) => {
        applianceColumns[slugifyApplianceName(col)] = col;
      });
      detectedFormat = 'wide_appliance';
    } else {
      detectedFormat = 'aggregate_only';
    }
  }

  return {
    draft: {
      fileName,
      columns,
      rawRows: parsed.data,
      detectedFormat,
      timestampColumn,
      applianceColumns,
      aggregatePowerColumn: aggregatePowerColumn || (detectedFormat === 'aggregate_only' ? remainingCols[0] || '' : ''),
      voltageColumn,
      currentColumn,
      powerFactorColumn,
      temperatureColumn,
      applianceNameColumn: '',
      powerValueColumn: '',
      energyValueColumn,
    },
  };
}

export function buildDatasetSummaryFromDraft(
  draft: ParsedCsvDraft,
  appliances: ApplianceConfig[],
): UploadedDatasetSummary {
  let missingValueCount = 0;
  let invalidValueCount = 0;
  const readings: TimeSeriesReading[] = [];
  const mappedApplianceIdsSet = new Set<string>();

  if (draft.detectedFormat === 'long_appliance' && draft.applianceNameColumn && draft.powerValueColumn) {
    const grouped = new Map<string, TimeSeriesReading>();
    const appLookup = new Map<string, string>();
    appliances.forEach((a) => {
      appLookup.set(a.id.toLowerCase(), a.id);
      appLookup.set(a.name.toLowerCase(), a.id);
      appLookup.set(slugifyApplianceName(a.name), a.id);
    });

    draft.rawRows.forEach((row, idx) => {
      const rawTs = row[draft.timestampColumn] ?? '';
      const dt = parseTimestamp(rawTs, idx);
      const iso = dt.toISOString();
      const rawName = (row[draft.applianceNameColumn] ?? '').trim();
      if (!rawName) {
        missingValueCount++;
        return;
      }

      const rawPower = parseNumericValue(row[draft.powerValueColumn]);
      if (rawPower === null) {
        if ((row[draft.powerValueColumn] ?? '').trim() === '') missingValueCount++;
        else invalidValueCount++;
        return;
      }

      const canonicalId =
        appLookup.get(rawName.toLowerCase()) ||
        appLookup.get(slugifyApplianceName(rawName)) ||
        slugifyApplianceName(rawName);
      mappedApplianceIdsSet.add(canonicalId);

      const existing = grouped.get(iso) ?? {
        timestamp: iso,
        epochMs: dt.getTime(),
        totalPowerW: 0,
        appliances: {},
      };

      const cleanW = Math.max(0, rawPower);
      existing.appliances[canonicalId] = cleanW;
      if (draft.voltageColumn) {
        const v = parseNumericValue(row[draft.voltageColumn]);
        if (v !== null) existing.voltageV = v;
      }
      if (draft.currentColumn) {
        const c = parseNumericValue(row[draft.currentColumn]);
        if (c !== null) existing.currentA = c;
      }
      if (draft.powerFactorColumn) {
        const pf = parseNumericValue(row[draft.powerFactorColumn]);
        if (pf !== null && pf > 0 && pf <= 1) existing.powerFactor = pf;
      }
      if (draft.temperatureColumn) {
        const temp = parseNumericValue(row[draft.temperatureColumn]);
        if (temp !== null) existing.temperatureC = temp;
      }

      grouped.set(iso, existing);
    });

    grouped.forEach((item) => {
      item.totalPowerW = Object.values(item.appliances).reduce((a, b) => a + b, 0);
      readings.push(item);
    });
    readings.sort((a, b) => a.epochMs - b.epochMs);
  } else if (draft.detectedFormat === 'wide_appliance' && Object.keys(draft.applianceColumns).length > 0) {
    draft.rawRows.forEach((row, idx) => {
      const dt = parseTimestamp(row[draft.timestampColumn] ?? '', idx);
      const appMap: Record<string, number> = {};
      let hasAnyNumeric = false;

      Object.entries(draft.applianceColumns).forEach(([appId, colName]) => {
        if (!colName) return;
        const raw = row[colName];
        const val = parseNumericValue(raw);
        if (val === null) {
          if (raw === undefined || raw.trim() === '') missingValueCount++;
          else invalidValueCount++;
          appMap[appId] = 0;
        } else {
          appMap[appId] = Math.max(0, val);
          mappedApplianceIdsSet.add(appId);
          hasAnyNumeric = true;
        }
      });

      if (!hasAnyNumeric) return;

      const totalPowerW = Object.values(appMap).reduce((sum, v) => sum + v, 0);
      const reading: TimeSeriesReading = {
        timestamp: dt.toISOString(),
        epochMs: dt.getTime(),
        totalPowerW,
        appliances: appMap,
      };

      if (draft.voltageColumn) {
        const v = parseNumericValue(row[draft.voltageColumn]);
        if (v !== null) reading.voltageV = v;
      }
      if (draft.currentColumn) {
        const c = parseNumericValue(row[draft.currentColumn]);
        if (c !== null) reading.currentA = c;
      }
      if (draft.powerFactorColumn) {
        const pf = parseNumericValue(row[draft.powerFactorColumn]);
        if (pf !== null && pf > 0 && pf <= 1) reading.powerFactor = pf;
      }
      if (draft.temperatureColumn) {
        const t = parseNumericValue(row[draft.temperatureColumn]);
        if (t !== null) reading.temperatureC = t;
      }

      readings.push(reading);
    });
    readings.sort((a, b) => a.epochMs - b.epochMs);
  } else {
    // Aggregate-only household consumption dataset
    const aggCol = draft.aggregatePowerColumn;
    draft.rawRows.forEach((row, idx) => {
      const dt = parseTimestamp(row[draft.timestampColumn] ?? '', idx);
      const val = aggCol ? parseNumericValue(row[aggCol]) : null;
      if (val === null) {
        if (!aggCol || (row[aggCol] ?? '').trim() === '') missingValueCount++;
        else invalidValueCount++;
        return;
      }
      const isKw = aggCol.toLowerCase().includes('kw');
      const totalPowerW = Math.max(0, isKw ? val * 1000 : val);
      const reading: TimeSeriesReading = {
        timestamp: dt.toISOString(),
        epochMs: dt.getTime(),
        totalPowerW,
        appliances: {},
      };
      if (draft.voltageColumn) {
        const v = parseNumericValue(row[draft.voltageColumn]);
        if (v !== null) reading.voltageV = v;
      }
      if (draft.currentColumn) {
        const c = parseNumericValue(row[draft.currentColumn]);
        if (c !== null) reading.currentA = c;
      }
      readings.push(reading);
    });
    readings.sort((a, b) => a.epochMs - b.epochMs);
  }

  const integrated = integrateEnergyKwh(readings, (r) => r.totalPowerW);
  const averageHouseholdPowerW =
    readings.length > 0
      ? readings.reduce((sum, r) => sum + r.totalPowerW, 0) / readings.length
      : 0;
  const maxHouseholdPowerW =
    readings.length > 0 ? Math.max(...readings.map((r) => r.totalPowerW)) : 0;

  const averageIntervalMinutes =
    readings.length >= 2
      ? Math.max(1, (integrated.durationHours * 60) / (readings.length - 1))
      : 0;

  const firstTs = readings[0]?.timestamp;
  const lastTs = readings[readings.length - 1]?.timestamp;
  const timeRangeLabel =
    firstTs && lastTs
      ? `${new Date(firstTs).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })} – ${new Date(lastTs).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}`
      : 'Unavailable';

  const estimationNote =
    draft.detectedFormat === 'aggregate_only'
      ? 'This dataset contains only aggregate household power readings. Individual appliance consumption cannot be directly calculated and is intentionally not fabricated.'
      : draft.detectedFormat === 'long_appliance'
        ? 'Calculated directly from long-format individual appliance time-series readings using trapezoidal integration: Σ [P(W) × Δt(h)] / 1000.'
        : 'Calculated directly from mapped wide-format appliance power columns using trapezoidal integration: Σ [P(W) × Δt(h)] / 1000.';

  return {
    id: `ds-${Date.now()}`,
    fileName: draft.fileName,
    uploadedAt: new Date().toISOString(),
    format: draft.detectedFormat,
    totalRecords: draft.rawRows.length,
    validRecords: readings.length,
    missingValueCount,
    invalidValueCount,
    timeRangeLabel,
    durationHours: Number(integrated.durationHours.toFixed(2)),
    averageIntervalMinutes: Number(averageIntervalMinutes.toFixed(1)),
    averageHouseholdPowerW: Number(averageHouseholdPowerW.toFixed(1)),
    maxHouseholdPowerW: Number(maxHouseholdPowerW.toFixed(1)),
    totalEnergyKwh: Number(integrated.totalEnergyKwh.toFixed(3)),
    detectedColumns: draft.columns,
    timestampColumn: draft.timestampColumn,
    applianceColumns: draft.applianceColumns,
    aggregatePowerColumn: draft.aggregatePowerColumn || undefined,
    voltageColumn: draft.voltageColumn || undefined,
    currentColumn: draft.currentColumn || undefined,
    powerFactorColumn: draft.powerFactorColumn || undefined,
    temperatureColumn: draft.temperatureColumn || undefined,
    applianceNameColumn: draft.applianceNameColumn || undefined,
    powerValueColumn: draft.powerValueColumn || undefined,
    energyValueColumn: draft.energyValueColumn || undefined,
    rawRows: draft.rawRows.slice(0, 200),
    readings,
    mappedApplianceIds: Array.from(mappedApplianceIdsSet),
    estimationNote,
  };
}
