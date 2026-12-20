export type ApplianceCategory =
  | 'Cooling'
  | 'Heating'
  | 'Kitchen'
  | 'Laundry'
  | 'Entertainment'
  | 'Lighting'
  | 'Utility'
  | 'Computing'
  | 'Other';

export type ApplianceIconKey =
  | 'refrigerator'
  | 'ac'
  | 'washing_machine'
  | 'television'
  | 'fan'
  | 'water_heater'
  | 'microwave'
  | 'iron'
  | 'lighting'
  | 'water_pump'
  | 'computer'
  | 'other';

export type OperatingStatus = 'normal' | 'warning' | 'critical';

export type AlertSeverity = 'critical' | 'warning' | 'info';

export type AlertStatus = 'open' | 'reviewed' | 'resolved';

export type DataSourceMode = 'demo' | 'uploaded';

export type DatasetFormatType = 'wide_appliance' | 'long_appliance' | 'aggregate_only';

export type ConditionCategory =
  | 'Normal operation'
  | 'Unusual power consumption'
  | 'Excessive operating duration'
  | 'Sudden consumption increase'
  | 'Unexpected standby consumption'
  | 'Temperature deviation';

export interface ApplianceConfig {
  id: string;
  name: string;
  category: ApplianceCategory;
  iconKey: ApplianceIconKey;
  ratedPowerW: number;
  quantity: number;
  dailyOperatingHours: number;
  warningThresholdW: number;
  criticalThresholdW: number;
  baselineDailyKwh: number | null;
  csvColumnMapping: string;
  active: boolean;
  standbyPowerW?: number;
  defaultPowerFactor?: number;
}

export interface TimeSeriesReading {
  timestamp: string; // ISO string or readable time label
  epochMs: number;
  totalPowerW: number;
  voltageV?: number;
  currentA?: number;
  powerFactor?: number;
  temperatureC?: number;
  appliances: Record<string, number>; // applianceId -> power in Watts
}

export interface ApplianceComputedMetric {
  applianceId: string;
  name: string;
  category: ApplianceCategory;
  iconKey: ApplianceIconKey;
  currentPowerW: number;
  averagePowerW: number;
  peakPowerW: number;
  voltageV?: number;
  currentA?: number;
  powerFactor?: number;
  pfIsAssumed: boolean;
  dailyOperatingHours: number;
  dailyEnergyKwh: number;
  weeklyEnergyKwh: number;
  monthlyEnergyKwh: number;
  totalPeriodEnergyKwh: number;
  dailyCostInr: number;
  monthlyCostInr: number;
  totalPeriodCostInr: number;
  baselineDailyKwh: number | null;
  excessDailyKwh: number | null;
  excessCostMonthlyInr: number | null;
  status: OperatingStatus;
  dataBasis: 'measured_timeseries' | 'rated_estimate' | 'simulated_demo';
  shareOfTotalPercent: number;
}

export interface FeatureContribution {
  feature: string;
  observedValue: string;
  expectedValue: string;
  contributionPercent: number; // 0 to 100 normalized sum = 100
  direction: 'high' | 'low' | 'normal';
}

export interface AnomalyDetectionResult {
  id: string;
  applianceId: string;
  applianceName: string;
  timestamp: string;
  isAnomaly: boolean;
  anomalyScore: number; // 0 to 1 from Isolation Forest
  severity: OperatingStatus;
  conditionLabel: ConditionCategory;
  observedPowerW: number;
  expectedPowerW: number;
  detectedParameters: string[];
  modelSource: 'isolation_forest_js' | 'heuristic_rule_engine';
  classifierSource: 'rule_based_demo' | 'labelled_data_split';
  explanationPoints: string[];
  plainLanguageSummary: string;
  featureContributions: FeatureContribution[];
  recommendedActions: string[];
}

export interface EnergyAlert {
  id: string;
  timestamp: string;
  applianceId: string;
  applianceName: string;
  severity: AlertSeverity;
  parameter: string;
  observedValue: string;
  expectedValue: string;
  anomalyScore: number;
  explanation: string;
  suggestedAction: string;
  status: AlertStatus;
}

export interface UploadedDatasetSummary {
  id: string;
  fileName: string;
  uploadedAt: string;
  format: DatasetFormatType;
  totalRecords: number;
  validRecords: number;
  missingValueCount: number;
  invalidValueCount: number;
  timeRangeLabel: string;
  durationHours: number;
  averageIntervalMinutes: number;
  averageHouseholdPowerW: number;
  maxHouseholdPowerW: number;
  totalEnergyKwh: number;
  detectedColumns: string[];
  timestampColumn: string;
  applianceColumns: Record<string, string>; // applianceId or slug -> CSV column name
  aggregatePowerColumn?: string;
  voltageColumn?: string;
  currentColumn?: string;
  powerFactorColumn?: string;
  temperatureColumn?: string;
  applianceNameColumn?: string; // long format
  powerValueColumn?: string; // long format
  energyValueColumn?: string; // long format
  rawRows: Record<string, string>[];
  readings: TimeSeriesReading[];
  mappedApplianceIds: string[];
  estimationNote: string;
}

export interface LiteratureReference {
  slot: number;
  title: string;
  authors: string;
  publication: string;
  year: string;
  citation: string;
  isConfigured: boolean;
}

export interface AppSettings {
  tariffInrPerKwh: number;
  monitoringIntervalSec: number;
  enableAutoAlerts: boolean;
  alertMinSeverity: AlertSeverity;
  theme: 'dark' | 'light';
  householdName: string;
  powerFactorAssumption: number;
}
