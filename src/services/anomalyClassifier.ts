import type { ConditionCategory } from '../types/energy';

interface ClassificationInput {
  observedPowerW: number;
  expectedPowerW: number;
  prevPowerW: number;
  warningThresholdW: number;
  standbyPowerW: number;
  hourOfDay: number;
  elevatedStreak: number;
  temperatureDeltaC?: number;
  isAnomaly: boolean;
}

/**
 * Demonstration rule-based operating-condition classifier.
 * Used when no labelled fault-training dataset is uploaded for Random Forest / XGBoost training.
 * Does NOT claim to conclusively diagnose a physical electrical fault.
 */
export function classifyOperatingCondition(input: ClassificationInput): ConditionCategory {
  if (!input.isAnomaly) {
    return 'Normal operation';
  }

  const jumpW = input.observedPowerW - input.prevPowerW;
  const isNight = input.hourOfDay >= 0 && input.hourOfDay < 5;

  if (
    typeof input.temperatureDeltaC === 'number' &&
    Math.abs(input.temperatureDeltaC) >= 4.5 &&
    input.observedPowerW > input.expectedPowerW * 1.15
  ) {
    return 'Temperature deviation';
  }

  if (input.elevatedStreak >= 4) {
    return 'Excessive operating duration';
  }

  if (jumpW > Math.max(120, input.expectedPowerW * 0.45)) {
    return 'Sudden consumption increase';
  }

  if (
    isNight &&
    input.observedPowerW > input.standbyPowerW * 2.5 &&
    input.observedPowerW < input.warningThresholdW * 0.5
  ) {
    return 'Unexpected standby consumption';
  }

  return 'Unusual power consumption';
}

export function buildInspectionRecommendations(
  condition: ConditionCategory,
  applianceName: string,
): string[] {
  const lower = applianceName.toLowerCase();
  const base = [
    'Review whether the appliance was used more frequently or at higher settings during this interval.',
    'Arrange inspection by a qualified electrician if unusual consumption persists or electrical irregularities are suspected.',
  ];

  switch (condition) {
    case 'Excessive operating duration':
      return [
        `Check whether the ${lower} remained active longer than normal or lacked auto-cutoff.`,
        'Compare operating schedule against typical household usage patterns.',
        ...base,
      ];
    case 'Sudden consumption increase':
      return [
        `Inspect recent mode or thermostat adjustments on the ${lower} around the flagged timestamp.`,
        'Verify whether another appliance is inadvertently sharing the same measurement channel.',
        ...base,
      ];
    case 'Unexpected standby consumption':
      return [
        `Check whether the ${lower} can be switched off at the outlet when idle overnight.`,
        'Inspect standby power indicators and timer schedules.',
        ...base,
      ];
    case 'Temperature deviation':
      return [
        `Ambient temperature shifted noticeably during this interval; review thermal load and ventilation around the ${lower}.`,
        'Check thermostat setpoint, door seals, or air filter cleanliness if applicable.',
        ...base,
      ];
    case 'Unusual power consumption':
      return [
        `Compare the ${lower} baseline and configured thresholds against nameplate ratings.`,
        'Monitor subsequent readings after verifying normal settings and load.',
        ...base,
      ];
    default:
      return [
        'No immediate inspection required; consumption aligns with the current baseline envelope.',
      ];
  }
}
