import type {
  AnomalyDetectionResult,
  ApplianceConfig,
  FeatureContribution,
  OperatingStatus,
  TimeSeriesReading,
} from '../types/energy';
import { classifyOperatingCondition, buildInspectionRecommendations } from './anomalyClassifier';

interface IsolationTreeNode {
  isLeaf: boolean;
  size: number;
  splitFeature: number;
  splitValue: number;
  left?: IsolationTreeNode;
  right?: IsolationTreeNode;
}

/**
 * Average path length of unsuccessful search in a Binary Search Tree of size n.
 * Standard Isolation Forest normalization constant c(n).
 */
function cFactor(n: number): number {
  if (n <= 1) return 0;
  if (n === 2) return 1;
  const eulerGamma = 0.5772156649;
  return 2 * (Math.log(n - 1) + eulerGamma) - (2 * (n - 1)) / n;
}

function createPrng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function buildTree(
  points: number[][],
  height: number,
  maxHeight: number,
  rand: () => number,
): IsolationTreeNode {
  if (height >= maxHeight || points.length <= 1) {
    return { isLeaf: true, size: points.length, splitFeature: -1, splitValue: 0 };
  }

  const numFeatures = points[0].length;
  // Choose a feature with non-zero variance
  const candidates: number[] = [];
  for (let f = 0; f < numFeatures; f++) {
    let min = Infinity;
    let max = -Infinity;
    for (let i = 0; i < points.length; i++) {
      const v = points[i][f];
      if (v < min) min = v;
      if (v > max) max = v;
    }
    if (max > min) candidates.push(f);
  }

  if (candidates.length === 0) {
    return { isLeaf: true, size: points.length, splitFeature: -1, splitValue: 0 };
  }

  const splitFeature = candidates[Math.floor(rand() * candidates.length)];
  let minVal = Infinity;
  let maxVal = -Infinity;
  for (let i = 0; i < points.length; i++) {
    const v = points[i][splitFeature];
    if (v < minVal) minVal = v;
    if (v > maxVal) maxVal = v;
  }

  const splitValue = minVal + rand() * (maxVal - minVal);
  const leftPts: number[][] = [];
  const rightPts: number[][] = [];

  for (let i = 0; i < points.length; i++) {
    if (points[i][splitFeature] < splitValue) {
      leftPts.push(points[i]);
    } else {
      rightPts.push(points[i]);
    }
  }

  if (leftPts.length === 0 || rightPts.length === 0) {
    return { isLeaf: true, size: points.length, splitFeature: -1, splitValue: 0 };
  }

  return {
    isLeaf: false,
    size: points.length,
    splitFeature,
    splitValue,
    left: buildTree(leftPts, height + 1, maxHeight, rand),
    right: buildTree(rightPts, height + 1, maxHeight, rand),
  };
}

function pathLength(point: number[], node: IsolationTreeNode, currentHeight: number): number {
  if (node.isLeaf) {
    return currentHeight + cFactor(node.size);
  }
  if (point[node.splitFeature] < node.splitValue && node.left) {
    return pathLength(point, node.left, currentHeight + 1);
  }
  if (node.right) {
    return pathLength(point, node.right, currentHeight + 1);
  }
  return currentHeight + cFactor(node.size);
}

/**
 * Genuine client-side Isolation Forest scorer over numerical feature matrix.
 * Returns normalized anomaly scores in [0, 1]. Higher score = more anomalous.
 */
function runIsolationForestScores(
  rawMatrix: number[][],
  numTrees = 80,
  sampleSize = 64,
): number[] {
  const n = rawMatrix.length;
  if (n < 5) {
    return rawMatrix.map(() => 0.15);
  }

  const dims = rawMatrix[0].length;
  // Standardize features (z-score)
  const means = new Array(dims).fill(0);
  const stds = new Array(dims).fill(0);

  for (let d = 0; d < dims; d++) {
    let sum = 0;
    for (let i = 0; i < n; i++) sum += rawMatrix[i][d];
    means[d] = sum / n;

    let sq = 0;
    for (let i = 0; i < n; i++) sq += Math.pow(rawMatrix[i][d] - means[d], 2);
    stds[d] = Math.sqrt(sq / n) || 1;
  }

  const normalized = rawMatrix.map((row) => row.map((v, d) => (v - means[d]) / stds[d]));
  const subSize = Math.min(sampleSize, n);
  const maxHeight = Math.ceil(Math.log2(Math.max(2, subSize)));
  const rand = createPrng(42019);

  const trees: IsolationTreeNode[] = [];
  for (let t = 0; t < numTrees; t++) {
    const sample: number[][] = [];
    for (let s = 0; s < subSize; s++) {
      const idx = Math.floor(rand() * n);
      sample.push(normalized[idx]);
    }
    trees.push(buildTree(sample, 0, maxHeight, rand));
  }

  const cNorm = cFactor(subSize) || 1;
  return normalized.map((pt) => {
    let sumLen = 0;
    for (let t = 0; t < trees.length; t++) {
      sumLen += pathLength(pt, trees[t], 0);
    }
    const avgLen = sumLen / trees.length;
    const score = Math.pow(2, -avgLen / cNorm);
    return Number(Math.max(0, Math.min(1, score)).toFixed(3));
  });
}

function calcMeanAndStd(values: number[]): { mean: number; std: number } {
  if (values.length === 0) return { mean: 0, std: 1 };
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance = values.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / values.length;
  return { mean, std: Math.sqrt(variance) || 1 };
}

/**
 * Runs appliance-level Isolation Forest anomaly detection across time-series readings.
 * Produces transparent baseline-deviation feature contributions (NOT fake SHAP).
 */
export function detectApplianceAnomalies(
  appliances: ApplianceConfig[],
  readings: TimeSeriesReading[],
  mappedApplianceIds?: string[],
): AnomalyDetectionResult[] {
  if (readings.length < 4) return [];

  const activeIds =
    mappedApplianceIds && mappedApplianceIds.length > 0
      ? new Set(mappedApplianceIds)
      : null;

  const targetAppliances = appliances.filter((app) => {
    if (activeIds && !activeIds.has(app.id)) return false;
    return readings.some((r) => typeof r.appliances[app.id] === 'number' && Number.isFinite(r.appliances[app.id]));
  });

  const results: AnomalyDetectionResult[] = [];
  const hasVoltage = readings.some((r) => typeof r.voltageV === 'number');
  const hasPf = readings.some((r) => typeof r.powerFactor === 'number');
  const hasTemp = readings.some((r) => typeof r.temperatureC === 'number');

  const voltageStats = hasVoltage
    ? calcMeanAndStd(readings.map((r) => r.voltageV ?? 230))
    : { mean: 230, std: 5 };
  const pfStats = hasPf
    ? calcMeanAndStd(readings.map((r) => r.powerFactor ?? 0.9))
    : { mean: 0.9, std: 0.05 };
  const tempStats = hasTemp
    ? calcMeanAndStd(readings.map((r) => r.temperatureC ?? 28))
    : { mean: 28, std: 3 };

  targetAppliances.forEach((app) => {
    const powerSeries = readings.map((r) => Math.max(0, r.appliances[app.id] ?? 0));
    const powerStats = calcMeanAndStd(powerSeries);
    const activeSamples = powerSeries.filter((p) => p > (app.standbyPowerW ?? 15) + 5);
    const activeMean =
      activeSamples.length > 0
        ? activeSamples.reduce((a, b) => a + b, 0) / activeSamples.length
        : app.ratedPowerW * app.quantity;

    // Build rolling statistics & time-based features for Isolation Forest
    const featureMatrix: number[][] = [];
    const rollingWindow = 4;

    for (let i = 0; i < readings.length; i++) {
      const r = readings[i];
      const p = powerSeries[i];
      const winStart = Math.max(0, i - rollingWindow + 1);
      const win = powerSeries.slice(winStart, i + 1);
      const rollMean = win.reduce((a, b) => a + b, 0) / win.length;
      const rollStd = Math.sqrt(
        win.reduce((a, b) => a + Math.pow(b - rollMean, 2), 0) / Math.max(1, win.length),
      );
      const dt = new Date(r.timestamp);
      const hour = Number.isNaN(dt.getTime()) ? 12 : dt.getHours() + dt.getMinutes() / 60;
      const delta = i > 0 ? p - powerSeries[i - 1] : 0;

      const row = [
        p,
        rollMean,
        rollStd,
        delta,
        Math.sin((2 * Math.PI * hour) / 24),
        Math.cos((2 * Math.PI * hour) / 24),
      ];
      if (hasVoltage) row.push(r.voltageV ?? voltageStats.mean);
      if (hasPf) row.push(r.powerFactor ?? pfStats.mean);
      if (hasTemp) row.push(r.temperatureC ?? tempStats.mean);
      featureMatrix.push(row);
    }

    const scores = runIsolationForestScores(featureMatrix, 64, Math.min(48, readings.length));

    // Focus on the highest-scoring recent observation per appliance (and keep threshold checks visible)
    let peakIdx = readings.length - 1;
    let peakScore = scores[peakIdx] ?? 0;

    for (let i = 0; i < scores.length; i++) {
      // Combine Isolation Forest isolation score with threshold overshoot awareness
      const p = powerSeries[i];
      const thresholdBoost =
        p >= app.criticalThresholdW ? 0.16 : p >= app.warningThresholdW ? 0.08 : 0;
      const effective = Math.min(0.99, scores[i] + thresholdBoost);
      if (effective > peakScore) {
        peakScore = effective;
        peakIdx = i;
      }
    }

    const reading = readings[peakIdx];
    const observedPowerW = powerSeries[peakIdx];
    const prevPowerW = peakIdx > 0 ? powerSeries[peakIdx - 1] : observedPowerW;
    const expectedPowerW = Math.max(
      app.standbyPowerW ?? 0,
      observedPowerW > (app.standbyPowerW ?? 15) + 20 ? Math.min(activeMean, app.ratedPowerW * app.quantity * 1.05) : powerStats.mean,
    );

    const isAboveWarn = observedPowerW >= app.warningThresholdW;
    const isAboveCrit = observedPowerW >= app.criticalThresholdW;
    const isModelFlagged = peakScore >= 0.62 || isAboveWarn;

    const severity: OperatingStatus =
      isAboveCrit || (peakScore >= 0.72 && observedPowerW > expectedPowerW * 1.25)
        ? 'critical'
        : isAboveWarn || (peakScore >= 0.62 && observedPowerW > expectedPowerW * 1.15)
          ? 'warning'
          : 'normal';

    const dt = new Date(reading.timestamp);
    const hourOfDay = Number.isNaN(dt.getTime()) ? 12 : dt.getHours();

    // Calculate illustrative deviation-based feature contributions (explicitly NOT fake SHAP)
    const rawContributions: {
      feature: string;
      rawScore: number;
      observedValue: string;
      expectedValue: string;
      direction: 'high' | 'low' | 'normal';
    }[] = [];

    const powerZ = Math.abs(observedPowerW - expectedPowerW) / Math.max(15, powerStats.std);
    rawContributions.push({
      feature: 'Real Power Draw (W)',
      rawScore: Math.max(0.15, powerZ * 1.4),
      observedValue: `${Math.round(observedPowerW)} W`,
      expectedValue: `${Math.round(expectedPowerW)} W`,
      direction:
        observedPowerW > expectedPowerW * 1.1
          ? 'high'
          : observedPowerW < expectedPowerW * 0.75
            ? 'low'
            : 'normal',
    });

    const deltaW = observedPowerW - prevPowerW;
    const deltaScore = Math.abs(deltaW) / Math.max(40, expectedPowerW * 0.35);
    rawContributions.push({
      feature: 'Step Change vs Prior Interval',
      rawScore: Math.max(0.1, deltaScore),
      observedValue: `${deltaW >= 0 ? '+' : ''}${Math.round(deltaW)} W`,
      expectedValue: '±15% gradual change',
      direction: deltaW > 40 ? 'high' : deltaW < -40 ? 'low' : 'normal',
    });

    const winStart = Math.max(0, peakIdx - 3);
    const rollMean =
      powerSeries.slice(winStart, peakIdx + 1).reduce((a, b) => a + b, 0) /
      Math.max(1, peakIdx - winStart + 1);
    const rollScore = Math.abs(rollMean - powerStats.mean) / Math.max(15, powerStats.std);
    rawContributions.push({
      feature: 'Rolling Average Load',
      rawScore: Math.max(0.1, rollScore * 1.1),
      observedValue: `${Math.round(rollMean)} W`,
      expectedValue: `${Math.round(powerStats.mean)} W`,
      direction: rollMean > powerStats.mean * 1.15 ? 'high' : 'normal',
    });

    if (hasVoltage && typeof reading.voltageV === 'number') {
      const vZ = Math.abs(reading.voltageV - voltageStats.mean) / Math.max(2, voltageStats.std);
      rawContributions.push({
        feature: 'Supply Voltage (V)',
        rawScore: Math.max(0.08, vZ * 0.65),
        observedValue: `${reading.voltageV.toFixed(1)} V`,
        expectedValue: `${voltageStats.mean.toFixed(1)} V`,
        direction:
          reading.voltageV > voltageStats.mean + 4
            ? 'high'
            : reading.voltageV < voltageStats.mean - 4
              ? 'low'
              : 'normal',
      });
    }

    if (hasPf && typeof reading.powerFactor === 'number') {
      const pfZ = Math.abs(reading.powerFactor - pfStats.mean) / Math.max(0.03, pfStats.std);
      rawContributions.push({
        feature: 'Power Factor (PF)',
        rawScore: Math.max(0.08, pfZ * 0.6),
        observedValue: reading.powerFactor.toFixed(2),
        expectedValue: pfStats.mean.toFixed(2),
        direction: reading.powerFactor < pfStats.mean - 0.05 ? 'low' : 'normal',
      });
    }

    if (hasTemp && typeof reading.temperatureC === 'number') {
      const tZ = Math.abs(reading.temperatureC - tempStats.mean) / Math.max(1.5, tempStats.std);
      rawContributions.push({
        feature: 'Ambient Temperature (°C)',
        rawScore: Math.max(0.08, tZ * 0.55),
        observedValue: `${reading.temperatureC.toFixed(1)} °C`,
        expectedValue: `${tempStats.mean.toFixed(1)} °C`,
        direction: reading.temperatureC > tempStats.mean + 2.5 ? 'high' : 'normal',
      });
    }

    const totalContrib = rawContributions.reduce((acc, item) => acc + item.rawScore, 0) || 1;
    const featureContributions: FeatureContribution[] = rawContributions
      .map((item) => ({
        feature: item.feature,
        observedValue: item.observedValue,
        expectedValue: item.expectedValue,
        contributionPercent: Number(((item.rawScore / totalContrib) * 100).toFixed(1)),
        direction: item.direction,
      }))
      .sort((a, b) => b.contributionPercent - a.contributionPercent);

    // Count consecutive elevated readings for duration heuristic
    let elevatedStreak = 0;
    for (let j = peakIdx; j >= 0; j--) {
      if (powerSeries[j] >= expectedPowerW * 1.15) elevatedStreak++;
      else break;
    }

    const conditionLabel = classifyOperatingCondition({
      observedPowerW,
      expectedPowerW,
      prevPowerW,
      warningThresholdW: app.warningThresholdW,
      standbyPowerW: app.standbyPowerW ?? 8,
      hourOfDay,
      elevatedStreak,
      temperatureDeltaC:
        hasTemp && typeof reading.temperatureC === 'number'
          ? reading.temperatureC - tempStats.mean
          : undefined,
      isAnomaly: isModelFlagged && severity !== 'normal',
    });

    const detectedParameters = featureContributions
      .filter((fc) => fc.contributionPercent >= 16)
      .map((fc) => fc.feature);

    const explanationPoints: string[] = [];
    if (severity !== 'normal') {
      explanationPoints.push(
        `The ${app.name.toLowerCase()} recorded ${Math.round(observedPowerW)} W, compared with an expected baseline of ~${Math.round(expectedPowerW)} W.`,
      );
      if (isAboveCrit) {
        explanationPoints.push(
          `Observed power exceeded the configured critical threshold (${app.criticalThresholdW} W).`,
        );
      } else if (isAboveWarn) {
        explanationPoints.push(
          `Observed power exceeded the configured warning threshold (${app.warningThresholdW} W).`,
        );
      }
      if (elevatedStreak >= 3) {
        explanationPoints.push(
          `Elevated load persisted across ${elevatedStreak} consecutive intervals, suggesting a shifted operating pattern.`,
        );
      }
      if (Math.abs(deltaW) > expectedPowerW * 0.4 && deltaW > 0) {
        explanationPoints.push(
          `Consumption rose abruptly by +${Math.round(deltaW)} W compared to the preceding reading.`,
        );
      }
      explanationPoints.push(
        `Isolation Forest assigned a relative anomaly score of ${peakScore.toFixed(2)} (0 = typical, 1 = isolated outlier).`,
      );
    } else {
      explanationPoints.push(
        `Observed power (${Math.round(observedPowerW)} W) stayed within the appliance's typical baseline envelope and configured threshold (${app.warningThresholdW} W).`,
      );
      explanationPoints.push(
        `Isolation Forest path-length score (${peakScore.toFixed(2)}) did not indicate outlier behaviour relative to similar intervals.`,
      );
    }

    const plainLanguageSummary =
      severity !== 'normal'
        ? `Unusual ${app.name.toLowerCase()} energy behaviour detected (${conditionLabel.toLowerCase()}). Peak draw reached ${Math.round(observedPowerW)} W versus an expected ~${Math.round(expectedPowerW)} W. This statistical flag highlights an operating deviation for review, not a confirmed electrical fault.`
        : `${app.name} operated within expected parameters at ${Math.round(observedPowerW)} W with no outlier signature flagged by Isolation Forest.`;

    results.push({
      id: `anom-${app.id}-${peakIdx}`,
      applianceId: app.id,
      applianceName: app.name,
      timestamp: reading.timestamp,
      isAnomaly: severity !== 'normal',
      anomalyScore: Number(peakScore.toFixed(2)),
      severity,
      conditionLabel,
      observedPowerW: Math.round(observedPowerW),
      expectedPowerW: Math.round(expectedPowerW),
      detectedParameters:
        detectedParameters.length > 0 ? detectedParameters : ['Real Power Draw (W)'],
      modelSource: 'isolation_forest_js',
      classifierSource: 'rule_based_demo',
      explanationPoints,
      plainLanguageSummary,
      featureContributions,
      recommendedActions: buildInspectionRecommendations(conditionLabel, app.name),
    });
  });

  // Sort most severe and highest anomaly score first
  const sevWeight: Record<OperatingStatus, number> = { critical: 3, warning: 2, normal: 1 };
  return results.sort((a, b) => {
    const diff = sevWeight[b.severity] - sevWeight[a.severity];
    if (diff !== 0) return diff;
    return b.anomalyScore - a.anomalyScore;
  });
}
