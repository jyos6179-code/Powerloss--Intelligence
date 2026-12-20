import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_APPLIANCES, DEFAULT_SETTINGS } from '../data/defaultAppliances';
import { DEFAULT_LITERATURE_SLOTS } from '../data/literatureReferences';
import { generateSyntheticDemoReadings } from '../data/sampleDataset';
import { detectApplianceAnomalies } from '../services/isolationForest';
import { storageService } from '../services/storageService';
import type {
  AlertStatus,
  AnomalyDetectionResult,
  ApplianceComputedMetric,
  ApplianceConfig,
  AppSettings,
  DataSourceMode,
  EnergyAlert,
  LiteratureReference,
  TimeSeriesReading,
  UploadedDatasetSummary,
} from '../types/energy';
import {
  computeApplianceMetrics,
  computeHouseholdRollup,
  type HouseholdRollup,
} from '../utils/calculations';

interface EnergyContextValue {
  // Mode & Data
  dataMode: DataSourceMode;
  setDataMode: (mode: DataSourceMode) => void;
  demoReadings: TimeSeriesReading[];
  uploadedDataset: UploadedDatasetSummary | null;
  setUploadedDataset: (dataset: UploadedDatasetSummary | null) => void;
  activeReadings: TimeSeriesReading[];
  isAggregateOnly: boolean;

  // Live monitoring simulation
  isMonitoring: boolean;
  toggleMonitoring: () => void;
  startMonitoring: () => void;
  stopMonitoring: () => void;
  lastUpdatedAt: Date;

  // Appliances & Metrics
  appliances: ApplianceConfig[];
  addAppliance: (app: Omit<ApplianceConfig, 'id'>) => void;
  updateAppliance: (id: string, patch: Partial<ApplianceConfig>) => void;
  removeAppliance: (id: string) => void;
  applianceMetrics: ApplianceComputedMetric[];
  householdRollup: HouseholdRollup;

  // Anomaly Detection & Alerts
  anomalies: AnomalyDetectionResult[];
  lastAnomalyRunAt: Date | null;
  runAnomalyDetection: () => AnomalyDetectionResult[];
  alerts: EnergyAlert[];
  unreadAlertCount: number;
  updateAlertStatus: (id: string, status: AlertStatus) => void;
  markAllAlertsReviewed: () => void;
  clearResolvedAlerts: () => void;

  // Settings
  settings: AppSettings;
  updateSettings: (patch: Partial<AppSettings>) => void;

  // Literature references (8 honest slots)
  literatureReferences: LiteratureReference[];
  updateLiteratureReference: (slot: number, patch: Partial<LiteratureReference>) => void;

  // Utility actions
  resetDemoData: () => void;
  clearUploadedDataset: () => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const EnergyContext = createContext<EnergyContextValue | undefined>(undefined);

function alertsFromAnomalies(anomalies: AnomalyDetectionResult[], existing: EnergyAlert[]): EnergyAlert[] {
  const existingMap = new Map(existing.map((a) => [a.id, a]));
  const next: EnergyAlert[] = [...existing];

  anomalies
    .filter((a) => a.isAnomaly)
    .forEach((a) => {
      const id = `ALT-${a.applianceId.toUpperCase()}-${a.timestamp.slice(11, 16).replace(':', '')}`;
      if (!existingMap.has(id)) {
        next.unshift({
          id,
          timestamp: a.timestamp,
          applianceId: a.applianceId,
          applianceName: a.applianceName,
          severity: a.severity === 'critical' ? 'critical' : 'warning',
          parameter: a.detectedParameters[0] ?? 'Real Power Draw (W)',
          observedValue: `${a.observedPowerW} W`,
          expectedValue: `~${a.expectedPowerW} W baseline`,
          anomalyScore: a.anomalyScore,
          explanation: a.plainLanguageSummary,
          suggestedAction: a.recommendedActions[0] ?? 'Inspect appliance settings and load.',
          status: 'open',
        });
      }
    });

  return next.slice(0, 60);
}

export const EnergyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<AppSettings>(() =>
    storageService.loadSettings(DEFAULT_SETTINGS),
  );
  const [appliances, setAppliances] = useState<ApplianceConfig[]>(() =>
    storageService.loadAppliances(DEFAULT_APPLIANCES),
  );
  const [literatureReferences, setLiteratureReferences] = useState<LiteratureReference[]>(() =>
    storageService.loadReferences(DEFAULT_LITERATURE_SLOTS),
  );
  const [dataMode, setDataMode] = useState<DataSourceMode>('demo');
  const [demoReadings, setDemoReadings] = useState<TimeSeriesReading[]>(() =>
    generateSyntheticDemoReadings(),
  );
  const [uploadedDataset, setUploadedDatasetState] = useState<UploadedDatasetSummary | null>(null);
  const [isMonitoring, setIsMonitoring] = useState(false);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<Date>(() => new Date());
  const [lastAnomalyRunAt, setLastAnomalyRunAt] = useState<Date | null>(() => new Date());
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 3200);
  }, []);

  // Sync dark/light class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    storageService.saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    storageService.saveAppliances(appliances);
  }, [appliances]);

  useEffect(() => {
    storageService.saveReferences(literatureReferences);
  }, [literatureReferences]);

  const activeReadings = useMemo(
    () => (dataMode === 'uploaded' && uploadedDataset ? uploadedDataset.readings : demoReadings),
    [dataMode, uploadedDataset, demoReadings],
  );

  const isAggregateOnly = useMemo(
    () => dataMode === 'uploaded' && uploadedDataset?.format === 'aggregate_only',
    [dataMode, uploadedDataset],
  );

  const applianceMetrics = useMemo(() => {
    if (isAggregateOnly) return [];
    return computeApplianceMetrics(
      appliances,
      activeReadings,
      settings.tariffInrPerKwh,
      dataMode,
      settings.powerFactorAssumption,
      dataMode === 'uploaded' ? uploadedDataset?.mappedApplianceIds : undefined,
    );
  }, [
    appliances,
    activeReadings,
    settings.tariffInrPerKwh,
    settings.powerFactorAssumption,
    dataMode,
    uploadedDataset?.mappedApplianceIds,
    isAggregateOnly,
  ]);

  const householdRollup = useMemo(
    () =>
      computeHouseholdRollup(
        applianceMetrics,
        settings.tariffInrPerKwh,
        activeReadings,
        isAggregateOnly,
      ),
    [applianceMetrics, settings.tariffInrPerKwh, activeReadings, isAggregateOnly],
  );

  const [anomalies, setAnomalies] = useState<AnomalyDetectionResult[]>(() =>
    detectApplianceAnomalies(
      storageService.loadAppliances(DEFAULT_APPLIANCES),
      demoReadings,
    ),
  );

  const [alerts, setAlerts] = useState<EnergyAlert[]>(() => {
    const saved = storageService.loadAlerts([]);
    if (saved.length > 0) return saved;
    const initialAnomalies = detectApplianceAnomalies(
      storageService.loadAppliances(DEFAULT_APPLIANCES),
      demoReadings,
    );
    return alertsFromAnomalies(initialAnomalies, []);
  });

  useEffect(() => {
    storageService.saveAlerts(alerts);
  }, [alerts]);

  const runAnomalyDetection = useCallback(() => {
    const detected = detectApplianceAnomalies(
      appliances,
      activeReadings,
      dataMode === 'uploaded' ? uploadedDataset?.mappedApplianceIds : undefined,
    );
    setAnomalies(detected);
    setLastAnomalyRunAt(new Date());
    if (settings.enableAutoAlerts) {
      setAlerts((prev) => alertsFromAnomalies(detected, prev));
    }
    showToast(
      `Isolation Forest completed: ${detected.filter((d) => d.isAnomaly).length} unusual pattern(s) flagged.`,
    );
    return detected;
  }, [
    appliances,
    activeReadings,
    dataMode,
    uploadedDataset?.mappedApplianceIds,
    settings.enableAutoAlerts,
    showToast,
  ]);

  // Live monitoring simulation loop (only runs in demo mode or appends simulated points when started)
  const tickCountRef = useRef(0);
  useEffect(() => {
    if (!isMonitoring) return;

    const intervalMs = Math.max(1500, settings.monitoringIntervalSec * 1000);
    const timer = window.setInterval(() => {
      tickCountRef.current += 1;
      const tick = tickCountRef.current;

      setDemoReadings((prev) => {
        const last = prev[prev.length - 1];
        const nextDate = new Date((last?.epochMs ?? Date.now()) + 60 * 1000);
        const nextAppliances: Record<string, number> = {};

        appliances.forEach((app) => {
          const prevVal = last?.appliances[app.id] ?? app.ratedPowerW * (app.active ? 0.8 : 0.05);
          const isSpikeTick =
            (tick % 5 === 0 && app.id === 'ac') ||
            (tick % 7 === 0 && app.id === 'refrigerator');

          let nextVal = prevVal + (Math.random() - 0.48) * Math.max(14, app.ratedPowerW * 0.1);
          if (isSpikeTick) {
            nextVal = app.criticalThresholdW + Math.round(Math.random() * 90);
          } else {
            const minVal = app.standbyPowerW ?? 0;
            const maxVal = app.active ? app.warningThresholdW * 0.96 : Math.max(minVal + 5, 20);
            if (!app.active && Math.random() > 0.92) {
              nextVal = app.ratedPowerW * 0.85;
            } else {
              nextVal = Math.max(minVal, Math.min(maxVal, nextVal));
            }
          }
          nextAppliances[app.id] = Number(nextVal.toFixed(1));
        });

        const totalPowerW = Object.values(nextAppliances).reduce((sum, v) => sum + v, 0);
        const voltageV = Number((228 + (Math.random() - 0.5) * 9).toFixed(1));
        const powerFactor = Number((0.86 + (Math.random() - 0.4) * 0.09).toFixed(2));
        const currentA = Number((totalPowerW / (voltageV * powerFactor)).toFixed(2));
        const temperatureC = Number(
          ((last?.temperatureC ?? 29) + (Math.random() - 0.5) * 0.6).toFixed(1),
        );

        const nextReading: TimeSeriesReading = {
          timestamp: nextDate.toISOString(),
          epochMs: nextDate.getTime(),
          totalPowerW,
          voltageV,
          currentA,
          powerFactor,
          temperatureC,
          appliances: nextAppliances,
        };

        const nextList = [...prev.slice(-71), nextReading];

        // Trigger simulated alert on spike ticks
        if (tick % 5 === 0) {
          const detected = detectApplianceAnomalies(appliances, nextList);
          setAnomalies(detected);
          setLastAnomalyRunAt(new Date());
          if (settings.enableAutoAlerts) {
            setAlerts((cur) => alertsFromAnomalies(detected, cur));
          }
        }

        return nextList;
      });
      setLastUpdatedAt(new Date());
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [isMonitoring, settings.monitoringIntervalSec, settings.enableAutoAlerts, appliances]);

  const setUploadedDataset = useCallback(
    (dataset: UploadedDatasetSummary | null) => {
      setUploadedDatasetState(dataset);
      if (dataset) {
        setIsMonitoring(false);
        setDataMode('uploaded');
        if (dataset.format !== 'aggregate_only') {
          const detected = detectApplianceAnomalies(
            appliances,
            dataset.readings,
            dataset.mappedApplianceIds,
          );
          setAnomalies(detected);
          setLastAnomalyRunAt(new Date());
          if (settings.enableAutoAlerts) {
            setAlerts((cur) => alertsFromAnomalies(detected, cur));
          }
        } else {
          setAnomalies([]);
        }
        showToast(`Loaded dataset "${dataset.fileName}" (${dataset.validRecords} valid rows).`);
      }
    },
    [appliances, settings.enableAutoAlerts, showToast],
  );

  const addAppliance = useCallback(
    (app: Omit<ApplianceConfig, 'id'>) => {
      const id = `${app.name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_${Date.now().toString().slice(-4)}`;
      setAppliances((prev) => [...prev, { ...app, id }]);
      showToast(`Added appliance "${app.name}".`);
    },
    [showToast],
  );

  const updateAppliance = useCallback((id: string, patch: Partial<ApplianceConfig>) => {
    setAppliances((prev) => prev.map((a) => (a.id === id ? { ...a, ...patch } : a)));
  }, []);

  const removeAppliance = useCallback(
    (id: string) => {
      setAppliances((prev) => prev.filter((a) => a.id !== id));
      showToast('Appliance removed.');
    },
    [showToast],
  );

  const updateAlertStatus = useCallback((id: string, status: AlertStatus) => {
    setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)));
  }, []);

  const markAllAlertsReviewed = useCallback(() => {
    setAlerts((prev) =>
      prev.map((a) => (a.status === 'open' ? { ...a, status: 'reviewed' } : a)),
    );
    showToast('All open alerts marked as reviewed.');
  }, [showToast]);

  const clearResolvedAlerts = useCallback(() => {
    setAlerts((prev) => prev.filter((a) => a.status !== 'resolved'));
    showToast('Cleared resolved alerts.');
  }, [showToast]);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const updateLiteratureReference = useCallback(
    (slot: number, patch: Partial<LiteratureReference>) => {
      setLiteratureReferences((prev) =>
        prev.map((r) => {
          if (r.slot !== slot) return r;
          const next = { ...r, ...patch };
          next.isConfigured = Boolean(next.title.trim() || next.citation.trim());
          return next;
        }),
      );
    },
    [],
  );

  const resetDemoData = useCallback(() => {
    setIsMonitoring(false);
    const freshReadings = generateSyntheticDemoReadings();
    setDemoReadings(freshReadings);
    setAppliances(DEFAULT_APPLIANCES);
    setSettings(DEFAULT_SETTINGS);
    setDataMode('demo');
    const freshAnomalies = detectApplianceAnomalies(DEFAULT_APPLIANCES, freshReadings);
    setAnomalies(freshAnomalies);
    setAlerts(alertsFromAnomalies(freshAnomalies, []));
    setLastUpdatedAt(new Date());
    setLastAnomalyRunAt(new Date());
    showToast('Synthetic demo dataset and defaults restored.');
  }, [showToast]);

  const clearUploadedDataset = useCallback(() => {
    setUploadedDatasetState(null);
    setDataMode('demo');
    const detected = detectApplianceAnomalies(appliances, demoReadings);
    setAnomalies(detected);
    showToast('Uploaded dataset cleared. Switched back to demo data.');
  }, [appliances, demoReadings, showToast]);

  const unreadAlertCount = useMemo(
    () => alerts.filter((a) => a.status === 'open').length,
    [alerts],
  );

  const value: EnergyContextValue = {
    dataMode,
    setDataMode,
    demoReadings,
    uploadedDataset,
    setUploadedDataset,
    activeReadings,
    isAggregateOnly,
    isMonitoring,
    toggleMonitoring: () => setIsMonitoring((v) => !v),
    startMonitoring: () => setIsMonitoring(true),
    stopMonitoring: () => setIsMonitoring(false),
    lastUpdatedAt,
    appliances,
    addAppliance,
    updateAppliance,
    removeAppliance,
    applianceMetrics,
    householdRollup,
    anomalies,
    lastAnomalyRunAt,
    runAnomalyDetection,
    alerts,
    unreadAlertCount,
    updateAlertStatus,
    markAllAlertsReviewed,
    clearResolvedAlerts,
    settings,
    updateSettings,
    literatureReferences,
    updateLiteratureReference,
    resetDemoData,
    clearUploadedDataset,
    toastMessage,
    showToast,
  };

  return <EnergyContext.Provider value={value}>{children}</EnergyContext.Provider>;
};

export function useEnergy(): EnergyContextValue {
  const ctx = useContext(EnergyContext);
  if (!ctx) throw new Error('useEnergy must be used inside EnergyProvider');
  return ctx;
}
