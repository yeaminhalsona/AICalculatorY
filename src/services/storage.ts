import type {
  AppNotification,
  AppStateSnapshot,
  CalculationRecord,
  UserPreferences,
} from '../types/calculator';

const STORAGE_KEY = 'calcfusion_pro_state_v1';
const MAX_HISTORY_ITEMS = 6;

export const DEFAULT_PREFERENCES: UserPreferences = {
  theme: 'light',
  decimalPrecision: 10,
  thousandsSeparator: true,
  autoCopyResult: false,
  rightPanelOpen: true,
  sidebarCollapsed: false,
  angleUnit: 'DEG',
  defaultCurrency: 'USD',
};

export const DEFAULT_NOTIFICATIONS: AppNotification[] = [
  {
    id: 'welcome-1',
    title: 'Welcome to AI Calculator Y',
    message: 'All 14 calculator categories and AI Calculator Y AI are live!',
    timestamp: Date.now(),
    read: false,
    type: 'success',
  },
  {
    id: 'shortcut-1',
    title: 'Pro Tip: Quick Search',
    message: 'Press Ctrl + K (or Cmd + K) anywhere to jump to any calculator.',
    timestamp: Date.now() - 60_000,
    read: false,
    type: 'info',
  },
];

export const DEFAULT_FAVORITES: string[] = [
  'basic-general',
  'basic-percentage',
  'basic-average',
];

export const DEFAULT_RECENTS: string[] = [
  'basic-general',
  'basic-percentage',
  'basic-fraction',
];

export interface StorageRepository {
  load(): AppStateSnapshot;
  save(snapshot: AppStateSnapshot): void;
  clear(): void;
}

/**
 * LocalStorage repository for Guest Mode.
 * Designed behind an interface so a PostgreSQL/REST sync adapter
 * can be plugged in seamlessly in future versions.
 */
export const localStorageRepo: StorageRepository = {
  load(): AppStateSnapshot {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return createDefaultSnapshot();
      }
      const parsed = JSON.parse(raw) as Partial<AppStateSnapshot>;
      return {
        preferences: {
          ...DEFAULT_PREFERENCES,
          ...(parsed.preferences ?? {}),
        },
        history: Array.isArray(parsed.history) ? parsed.history.slice(0, MAX_HISTORY_ITEMS) : [],
        favorites: Array.isArray(parsed.favorites) ? parsed.favorites : [...DEFAULT_FAVORITES],
        recents: Array.isArray(parsed.recents) ? parsed.recents : [...DEFAULT_RECENTS],
        notifications: Array.isArray(parsed.notifications)
          ? parsed.notifications
          : [...DEFAULT_NOTIFICATIONS],
      };
    } catch {
      return createDefaultSnapshot();
    }
  },

  save(snapshot: AppStateSnapshot): void {
    try {
      const trimmed: AppStateSnapshot = {
        ...snapshot,
        history: snapshot.history.slice(0, MAX_HISTORY_ITEMS),
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
    } catch {
      // Gracefully ignore storage quota or privacy mode errors.
    }
  },

  clear(): void {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore errors.
    }
  },
};

export function createDefaultSnapshot(): AppStateSnapshot {
  return {
    preferences: { ...DEFAULT_PREFERENCES },
    history: [],
    favorites: [...DEFAULT_FAVORITES],
    recents: [...DEFAULT_RECENTS],
    notifications: [...DEFAULT_NOTIFICATIONS],
  };
}

export function createHistoryEntry(
  partial: Omit<CalculationRecord, 'id' | 'timestamp'>,
): CalculationRecord {
  return {
    ...partial,
    id: `calc_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    timestamp: Date.now(),
  };
}
