import type {
  ApplianceComputedMetric,
  ApplianceConfig,
  DataSourceMode,
  OperatingStatus,
  TimeSeriesReading,
} from '../types/energy';

/**
 * Computes real power from single-phase AC parameters: P = V * I * PF.
 * Explicitly returns whether the power factor was assumed.
 */
export function computeSinglePhasePowerW(
  voltageV: number,
  currentA: number,
  powerFactor?: number,
  fallbackPowerFactor = 0.9,
): { powerW: number; pfUsed: number; pfIsAssumed: boolean } {
  const hasMeasuredPf = typeof powerFactor === 'number' && Number.isFinite(powerFactor) && powerFactor > 0 && powerFactor <= 1;
  const pfUsed = hasMeasuredPf ? powerFactor : fallbackPowerFactor;
  return {
    powerW: Math.max(0, voltageV * currentA * pfUsed),
    pfUsed,
    pfIsAssumed: !hasMeasuredPf,
  };
}

/**
 * Rated-power estimation formula:
 * Energy (kWh) = Power (W) * Operating Hours / 1000
 */
export function computeRatedDailyEnergyKwh(
  ratedPowerW: number,
  quantity: number,
  dailyOperatingHours: number,
): number {
  return Math.max(0, (ratedPowerW * quantity * dailyOperatingHours) / 1000);
}

/**
 * Time-series numerical integration (trapezoidal / interval-based):
 * Energy (kWh) = Sum of [Power (W) * Time interval (hours)] / 1000
 */
export function integrateEnergyKwh(
  readings: TimeSeriesReading[],
  getPowerW: (reading: TimeSeriesReading) => number,
): { totalEnergyKwh: number; durationHours: number } {
  if (readings.length === 0) {
    return { totalEnergyKwh: 0, durationHours: 0 };
  }
  if (readings.length === 1) {
    // Default single point to 1 hour assumption is unsafe; report 0 duration
    return { totalEnergyKwh: 0, durationHours: 0 };
  }

  let totalWh = 0;
  let totalHours = 0;

  for (let i = 1; i < readings.length; i++) {
    const prev = readings[i - 1];
    const curr = readings[i];
    const dtHours = Math.max(0, (curr.epochMs - prev.epochMs) / (1000 * 60 * 60));
    // Guard against huge multi-week gaps from malformed rows
    const clampedHours = dtHours > 24 ? 1 : dtHours;
    const pPrev = Math.max(0, getPowerW(prev));
    const pCurr = Math.max(0, getPowerW(curr));
    // Trapezoidal rule for smooth integration
    totalWh += ((pPrev + pCurr) / 2) * clampedHours;
    totalHours += clampedHours;
  }

  return {
    totalEnergyKwh: totalWh / 1000,
    durationHours: totalHours,
  };
}

export function determineStatusFromPower(
  powerW: number,
  warningThresholdW: number,
  criticalThresholdW: number,
): OperatingStatus {
  if (powerW >= criticalThresholdW) return 'critical';
  if (powerW >= warningThresholdW) return 'warning';
  return 'normal';
}

export function computeApplianceMetrics(
  appliances: ApplianceConfig[],
  readings: TimeSeriesReading[],
  tariffInrPerKwh: number,
  mode: DataSourceMode,
  fallbackPf: number,
  mappedApplianceIds?: string[],
): ApplianceComputedMetric[] {
  const latestReading = readings.length > 0 ? readings[readings.length - 1] : null;
  const activeSet =
    mode === 'uploaded' && mappedApplianceIds && mappedApplianceIds.length > 0
      ? new Set(mappedApplianceIds)
      : null;

  const rawMetrics = appliances.map((app) => {
    const hasTimeSeriesForApp =
      readings.length >= 2 &&
      readings.some((r) => typeof r.appliances[app.id] === 'number' && Number.isFinite(r.appliances[app.id])) &&
      (!activeSet || activeSet.has(app.id));

    let currentPowerW = 0;
    let averagePowerW = 0;
    let peakPowerW = 0;
    let dailyEnergyKwh = 0;
    let totalPeriodEnergyKwh = 0;
    let dataBasis: ApplianceComputedMetric['dataBasis'] =
      mode === 'demo' ? 'simulated_demo' : 'rated_estimate';

    if (hasTimeSeriesForApp) {
      const series = readings.map((r) => Math.max(0, r.appliances[app.id] ?? 0));
      currentPowerW = series[series.length - 1] ?? 0;
      averagePowerW = series.reduce((a, b) => a + b, 0) / series.length;
      peakPowerW = Math.max(...series);

      const integrated = integrateEnergyKwh(readings, (r) => r.appliances[app.id] ?? 0);
      totalPeriodEnergyKwh = integrated.totalEnergyKwh;
      const daysSpan = integrated.durationHours > 0 ? integrated.durationHours / 24 : 1;
      dailyEnergyKwh = daysSpan > 0 ? totalPeriodEnergyKwh / daysSpan : totalPeriodEnergyKwh;
      dataBasis = mode === 'demo' ? 'simulated_demo' : 'measured_timeseries';
    } else {
      // Rated power fallback when no CSV column is mapped for this appliance
      currentPowerW = app.active ? app.ratedPowerW * app.quantity : app.standbyPowerW ?? 0;
      averagePowerW = currentPowerW;
      peakPowerW = currentPowerW;
      dailyEnergyKwh = computeRatedDailyEnergyKwh(
        app.ratedPowerW,
        app.quantity,
        app.dailyOperatingHours,
      );
      totalPeriodEnergyKwh = dailyEnergyKwh;
      dataBasis = 'rated_estimate';
    }

    const weeklyEnergyKwh = dailyEnergyKwh * 7;
    const monthlyEnergyKwh = dailyEnergyKwh * 30;
    const dailyCostInr = dailyEnergyKwh * tariffInrPerKwh;
    const monthlyCostInr = monthlyEnergyKwh * tariffInrPerKwh;
    const totalPeriodCostInr = totalPeriodEnergyKwh * tariffInrPerKwh;

    // Excess calculation strictly requires a configured/valid baseline
    const hasBaseline =
      typeof app.baselineDailyKwh === 'number' && Number.isFinite(app.baselineDailyKwh) && app.baselineDailyKwh > 0;
    const excessDailyKwh = hasBaseline ? Math.max(0, dailyEnergyKwh - (app.baselineDailyKwh as number)) : null;
    const excessCostMonthlyInr =
      excessDailyKwh !== null ? excessDailyKwh * 30 * tariffInrPerKwh : null;

    const voltageV = latestReading?.voltageV;
    const measuredPf = latestReading?.powerFactor;
    const pfIsAssumed = typeof measuredPf !== 'number' || !Number.isFinite(measuredPf);
    const pfUsed = pfIsAssumed ? app.defaultPowerFactor ?? fallbackPf : measuredPf;
    const currentA =
      voltageV && voltageV > 0 ? Number((currentPowerW / (voltageV * pfUsed)).toFixed(2)) : undefined;

    const status = determineStatusFromPower(
      currentPowerW,
      app.warningThresholdW,
      app.criticalThresholdW,
    );

    return {
      applianceId: app.id,
      name: app.name,
      category: app.category,
      iconKey: app.iconKey,
      currentPowerW,
      averagePowerW,
      peakPowerW,
      voltageV,
      currentA,
      powerFactor: pfUsed,
      pfIsAssumed,
      dailyOperatingHours: app.dailyOperatingHours,
      dailyEnergyKwh,
      weeklyEnergyKwh,
      monthlyEnergyKwh,
      totalPeriodEnergyKwh,
      dailyCostInr,
      monthlyCostInr,
      totalPeriodCostInr,
      baselineDailyKwh: hasBaseline ? app.baselineDailyKwh : null,
      excessDailyKwh,
      excessCostMonthlyInr,
      status,
      dataBasis,
      shareOfTotalPercent: 0,
    };
  });

  const sumDaily = rawMetrics.reduce((acc, m) => acc + m.dailyEnergyKwh, 0);
  return rawMetrics.map((m) => ({
    ...m,
    shareOfTotalPercent: sumDaily > 0 ? (m.dailyEnergyKwh / sumDaily) * 100 : 0,
  }));
}

export interface HouseholdRollup {
  totalPowerW: number;
  totalDailyEnergyKwh: number;
  totalWeeklyEnergyKwh: number;
  totalMonthlyEnergyKwh: number;
  estimatedDailyBillInr: number;
  estimatedMonthlyBillInr: number;
  estimatedExcessDailyKwh: number | null;
  estimatedExcessMonthlyKwh: number | null;
  estimatedExcessMonthlyCostInr: number | null;
  hasSufficientBaseline: boolean;
  highestConsumer: ApplianceComputedMetric | null;
  monitoredCount: number;
  activeNowCount: number;
}

export function computeHouseholdRollup(
  metrics: ApplianceComputedMetric[],
  tariffInrPerKwh: number,
  readings: TimeSeriesReading[],
  isAggregateOnly = false,
): HouseholdRollup {
  if (isAggregateOnly && readings.length >= 2) {
    const integrated = integrateEnergyKwh(readings, (r) => r.totalPowerW);
    const daysSpan = integrated.durationHours > 0 ? integrated.durationHours / 24 : 1;
    const totalDailyEnergyKwh = integrated.totalEnergyKwh / daysSpan;
    const latestW = readings[readings.length - 1]?.totalPowerW ?? 0;
    return {
      totalPowerW: latestW,
      totalDailyEnergyKwh,
      totalWeeklyEnergyKwh: totalDailyEnergyKwh * 7,
      totalMonthlyEnergyKwh: totalDailyEnergyKwh * 30,
      estimatedDailyBillInr: totalDailyEnergyKwh * tariffInrPerKwh,
      estimatedMonthlyBillInr: totalDailyEnergyKwh * 30 * tariffInrPerKwh,
      estimatedExcessDailyKwh: null,
      estimatedExcessMonthlyKwh: null,
      estimatedExcessMonthlyCostInr: null,
      hasSufficientBaseline: false,
      highestConsumer: null,
      monitoredCount: 0,
      activeNowCount: 0,
    };
  }

  const totalPowerW = metrics.reduce((sum, m) => sum + m.currentPowerW, 0);
  const totalDailyEnergyKwh = metrics.reduce((sum, m) => sum + m.dailyEnergyKwh, 0);
  const totalWeeklyEnergyKwh = totalDailyEnergyKwh * 7;
  const totalMonthlyEnergyKwh = totalDailyEnergyKwh * 30;

  const baselinedMetrics = metrics.filter((m) => m.excessDailyKwh !== null);
  const hasSufficientBaseline = baselinedMetrics.length > 0;
  const estimatedExcessDailyKwh = hasSufficientBaseline
    ? baselinedMetrics.reduce((sum, m) => sum + (m.excessDailyKwh ?? 0), 0)
    : null;

  const highestConsumer =
    metrics.length > 0
      ? [...metrics].sort((a, b) => b.dailyEnergyKwh - a.dailyEnergyKwh)[0]
      : null;

  return {
    totalPowerW,
    totalDailyEnergyKwh,
    totalWeeklyEnergyKwh,
    totalMonthlyEnergyKwh,
    estimatedDailyBillInr: totalDailyEnergyKwh * tariffInrPerKwh,
    estimatedMonthlyBillInr: totalMonthlyEnergyKwh * tariffInrPerKwh,
    estimatedExcessDailyKwh,
    estimatedExcessMonthlyKwh: estimatedExcessDailyKwh !== null ? estimatedExcessDailyKwh * 30 : null,
    estimatedExcessMonthlyCostInr:
      estimatedExcessDailyKwh !== null ? estimatedExcessDailyKwh * 30 * tariffInrPerKwh : null,
    hasSufficientBaseline,
    highestConsumer,
    monitoredCount: metrics.length,
    activeNowCount: metrics.filter((m) => m.currentPowerW > 18).length,
  };
}
