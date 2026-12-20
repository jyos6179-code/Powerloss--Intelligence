import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import Papa from 'papaparse';
import type {
  AnomalyDetectionResult,
  ApplianceComputedMetric,
  DataSourceMode,
  TimeSeriesReading,
} from '../types/energy';
import type { HouseholdRollup } from '../utils/calculations';
import { formatInr, formatKwh, formatWatts } from '../utils/formatters';

export function triggerTextDownload(content: string, fileName: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportApplianceCsv(metrics: ApplianceComputedMetric[], fileName: string): void {
  const rows = metrics.map((m) => ({
    Appliance: m.name,
    Category: m.category,
    Data_Basis: m.dataBasis,
    Current_Power_W: m.currentPowerW.toFixed(1),
    Average_Power_W: m.averagePowerW.toFixed(1),
    Peak_Power_W: m.peakPowerW.toFixed(1),
    Daily_Energy_kWh: m.dailyEnergyKwh.toFixed(3),
    Weekly_Energy_kWh: m.weeklyEnergyKwh.toFixed(3),
    Monthly_Energy_kWh: m.monthlyEnergyKwh.toFixed(3),
    Daily_Cost_INR: m.dailyCostInr.toFixed(2),
    Monthly_Cost_INR: m.monthlyCostInr.toFixed(2),
    Baseline_Daily_kWh: m.baselineDailyKwh !== null ? m.baselineDailyKwh.toFixed(3) : 'INSUFFICIENT_BASELINE',
    Excess_Daily_kWh: m.excessDailyKwh !== null ? m.excessDailyKwh.toFixed(3) : 'INSUFFICIENT_BASELINE',
    Share_Percent: m.shareOfTotalPercent.toFixed(1),
    Status: m.status,
  }));
  triggerTextDownload(Papa.unparse(rows), fileName, 'text/csv;charset=utf-8;');
}

export function exportProcessedReadingsCsv(
  readings: TimeSeriesReading[],
  fileName: string,
): void {
  const applianceKeys = Array.from(
    new Set(readings.flatMap((r) => Object.keys(r.appliances))),
  );
  const rows = readings.map((r) => {
    const base: Record<string, string | number> = {
      timestamp: r.timestamp,
      total_power_W: r.totalPowerW.toFixed(1),
      voltage_V: r.voltageV !== undefined ? r.voltageV.toFixed(1) : '',
      current_A: r.currentA !== undefined ? r.currentA.toFixed(2) : '',
      power_factor: r.powerFactor !== undefined ? r.powerFactor.toFixed(2) : '',
      ambient_temp_C: r.temperatureC !== undefined ? r.temperatureC.toFixed(1) : '',
    };
    applianceKeys.forEach((k) => {
      base[`${k}_W`] = r.appliances[k] !== undefined ? r.appliances[k].toFixed(1) : '';
    });
    return base;
  });
  triggerTextDownload(Papa.unparse(rows), fileName, 'text/csv;charset=utf-8;');
}

export function exportAnomaliesCsv(
  anomalies: AnomalyDetectionResult[],
  fileName: string,
): void {
  const rows = anomalies.map((a) => ({
    Appliance: a.applianceName,
    Timestamp: a.timestamp,
    Is_Anomaly: a.isAnomaly ? 'Yes' : 'No',
    Severity: a.severity,
    Isolation_Forest_Score: a.anomalyScore.toFixed(2),
    Operating_Condition: a.conditionLabel,
    Observed_Power_W: a.observedPowerW,
    Expected_Power_W: a.expectedPowerW,
    Model_Source: a.modelSource,
    Classifier_Source: a.classifierSource,
    Explanation: a.plainLanguageSummary,
  }));
  triggerTextDownload(Papa.unparse(rows), fileName, 'text/csv;charset=utf-8;');
}

export function exportEnergyReportPdf(params: {
  reportTitle: string;
  dataMode: DataSourceMode;
  sourceLabel: string;
  tariffInr: number;
  rollup: HouseholdRollup;
  metrics: ApplianceComputedMetric[];
  anomalies: AnomalyDetectionResult[];
  fileName: string;
}): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  // Header band
  doc.setFillColor(7, 20, 38);
  doc.rect(0, 0, pageWidth, 84, 'F');
  doc.setTextColor(25, 185, 232);
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('PowerLoss AI', 40, 36);

  doc.setTextColor(241, 245, 249);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'normal');
  doc.text(params.reportTitle, 40, 56);

  doc.setTextColor(168, 185, 207);
  doc.setFontSize(9);
  doc.text(
    `Generated: ${new Date().toLocaleString('en-IN')}  |  Source: ${params.sourceLabel}  |  Tariff: ₹${params.tariffInr}/kWh`,
    40,
    72,
  );

  let y = 110;
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('Executive Summary', 40, y);
  y += 14;

  const summaryRows = [
    ['Total Household Power (Instantaneous)', formatWatts(params.rollup.totalPowerW)],
    ['Estimated Daily Energy', formatKwh(params.rollup.totalDailyEnergyKwh)],
    ['Estimated Monthly Energy', formatKwh(params.rollup.totalMonthlyEnergyKwh)],
    ['Estimated Monthly Electricity Bill', formatInr(params.rollup.estimatedMonthlyBillInr)],
    [
      'Highest-Consuming Appliance',
      params.rollup.highestConsumer
        ? `${params.rollup.highestConsumer.name} (${formatKwh(params.rollup.highestConsumer.monthlyEnergyKwh)}/mo)`
        : 'Not available (aggregate dataset)',
    ],
    [
      'Estimated Excess Energy (Monthly)',
      params.rollup.estimatedExcessMonthlyKwh !== null
        ? formatKwh(params.rollup.estimatedExcessMonthlyKwh)
        : 'INSUFFICIENT BASELINE DATA',
    ],
    [
      'Estimated Excess Cost (Monthly)',
      params.rollup.estimatedExcessMonthlyCostInr !== null
        ? formatInr(params.rollup.estimatedExcessMonthlyCostInr)
        : 'INSUFFICIENT BASELINE DATA',
    ],
    [
      'Flagged Anomalies (Isolation Forest)',
      String(params.anomalies.filter((a) => a.isAnomaly).length),
    ],
  ];

  autoTable(doc, {
    startY: y,
    head: [['Metric', 'Value']],
    body: summaryRows,
    theme: 'grid',
    headStyles: { fillColor: [16, 35, 63], textColor: [241, 245, 249], fontSize: 9 },
    bodyStyles: { fontSize: 9, textColor: [30, 41, 59] },
    margin: { left: 40, right: 40 },
  });

  const afterSummaryY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 180;
  y = afterSummaryY + 24;

  if (params.metrics.length > 0) {
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('Appliance-wise Power & Energy Breakdown', 40, y);
    y += 10;

    autoTable(doc, {
      startY: y,
      head: [['Appliance', 'Power', 'Daily kWh', 'Monthly kWh', 'Monthly Cost', 'Excess/day', 'Status']],
      body: params.metrics.map((m) => [
        m.name,
        formatWatts(m.currentPowerW),
        m.dailyEnergyKwh.toFixed(2),
        m.monthlyEnergyKwh.toFixed(1),
        `Rs. ${m.monthlyCostInr.toFixed(0)}`,
        m.excessDailyKwh !== null ? `${m.excessDailyKwh.toFixed(2)} kWh` : 'N/A',
        m.status.toUpperCase(),
      ]),
      theme: 'striped',
      headStyles: { fillColor: [16, 35, 63], textColor: [241, 245, 249], fontSize: 8.5 },
      bodyStyles: { fontSize: 8, textColor: [30, 41, 59] },
      margin: { left: 40, right: 40 },
    });

    y = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 180) + 24;
  }

  const flagged = params.anomalies.filter((a) => a.isAnomaly);
  if (flagged.length > 0) {
    if (y > 680) {
      doc.addPage();
      y = 48;
    }
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('Detected Anomalies & Inspection Guidance', 40, y);
    y += 10;

    autoTable(doc, {
      startY: y,
      head: [['Appliance', 'Severity', 'Score', 'Condition', 'Observed / Expected']],
      body: flagged.map((a) => [
        a.applianceName,
        a.severity.toUpperCase(),
        a.anomalyScore.toFixed(2),
        a.conditionLabel,
        `${a.observedPowerW} W / ${a.expectedPowerW} W`,
      ]),
      theme: 'striped',
      headStyles: { fillColor: [16, 35, 63], textColor: [241, 245, 249], fontSize: 8.5 },
      bodyStyles: { fontSize: 8, textColor: [30, 41, 59] },
      margin: { left: 40, right: 40 },
    });

    y = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 100) + 22;
  }

  // Disclaimer footer
  if (y > 760) {
    doc.addPage();
    y = 48;
  }
  doc.setFontSize(8);
  doc.setFont('helvetica', 'italic');
  doc.setTextColor(100, 116, 139);
  doc.text(
    'Disclaimer: PowerLoss AI is an educational decision-support and energy-monitoring system. Estimates depend on uploaded data quality and configured tariffs/baselines. It does not replace certified electrical protection or professional inspection.',
    40,
    y,
    { maxWidth: pageWidth - 80 },
  );
  if (params.dataMode === 'demo') {
    doc.text(
      'NOTE: DEMO DATA — NOT CONNECTED TO PHYSICAL SENSORS.',
      40,
      y + 28,
    );
  }

  doc.save(params.fileName);
}
