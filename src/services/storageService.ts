import type {
  ApplianceConfig,
  AppSettings,
  EnergyAlert,
  LiteratureReference,
} from '../types/energy';

const KEYS = {
  SETTINGS: 'powerloss_ai_settings_v1',
  APPLIANCES: 'powerloss_ai_appliances_v1',
  ALERTS: 'powerloss_ai_alerts_v1',
  REFERENCES: 'powerloss_ai_references_v1',
};

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export const storageService = {
  loadSettings: (fallback: AppSettings) => safeRead<AppSettings>(KEYS.SETTINGS, fallback),
  saveSettings: (settings: AppSettings) => safeWrite(KEYS.SETTINGS, settings),

  loadAppliances: (fallback: ApplianceConfig[]) =>
    safeRead<ApplianceConfig[]>(KEYS.APPLIANCES, fallback),
  saveAppliances: (appliances: ApplianceConfig[]) => safeWrite(KEYS.APPLIANCES, appliances),

  loadAlerts: (fallback: EnergyAlert[]) => safeRead<EnergyAlert[]>(KEYS.ALERTS, fallback),
  saveAlerts: (alerts: EnergyAlert[]) => safeWrite(KEYS.ALERTS, alerts),

  loadReferences: (fallback: LiteratureReference[]) =>
    safeRead<LiteratureReference[]>(KEYS.REFERENCES, fallback),
  saveReferences: (refs: LiteratureReference[]) => safeWrite(KEYS.REFERENCES, refs),

  clearAll: () => {
    try {
      Object.values(KEYS).forEach((k) => window.localStorage.removeItem(k));
    } catch {
      // ignore
    }
  },
};
