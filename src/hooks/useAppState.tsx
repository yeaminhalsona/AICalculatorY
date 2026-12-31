import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type {
  AppNotification,
  CalculationRecord,
  RouteId,
  UserPreferences,
} from '../types/calculator';
import {
  createDefaultSnapshot,
  createHistoryEntry,
  localStorageRepo,
} from '../services/storage';
import { copyTextToClipboard } from '../utils/format';

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'info' | 'success' | 'error';
}

interface AppContextValue {
  route: RouteId;
  activeSubTab: string | null;
  navigate: (route: RouteId, subTab?: string) => void;
  preferences: UserPreferences;
  updatePreferences: (patch: Partial<UserPreferences>) => void;
  toggleTheme: () => void;
  history: CalculationRecord[];
  addHistory: (entry: Omit<CalculationRecord, 'id' | 'timestamp'>) => void;
  removeHistoryItem: (id: string) => void;
  clearHistory: () => void;
  favorites: string[];
  toggleFavorite: (calculatorId: string) => void;
  isFavorite: (calculatorId: string) => boolean;
  recents: string[];
  trackRecent: (calculatorId: string) => void;
  notifications: AppNotification[];
  unreadCount: number;
  markAllNotificationsRead: () => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  mobileMenuOpen: boolean;
  setMobileMenuOpen: (open: boolean) => void;
  toasts: ToastMessage[];
  notify: (text: string, tone?: ToastMessage['tone']) => void;
  copyWithFeedback: (text: string, label?: string) => Promise<void>;
  resetAllData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const initial = useMemo(() => localStorageRepo.load(), []);

  const [route, setRoute] = useState<RouteId>('home');
  const [activeSubTab, setActiveSubTab] = useState<string | null>(null);
  const [preferences, setPreferences] = useState<UserPreferences>(initial.preferences);
  const [history, setHistory] = useState<CalculationRecord[]>(initial.history);
  const [favorites, setFavorites] = useState<string[]>(initial.favorites);
  const [recents, setRecents] = useState<string[]>(initial.recents);
  const [notifications, setNotifications] = useState<AppNotification[]>(initial.notifications);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Apply theme class to document root
  useEffect(() => {
    const root = document.documentElement;
    if (preferences.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', preferences.theme === 'dark' ? '#070b1a' : '#f3f6fc');
    }
  }, [preferences.theme]);

  // Persist snapshot to LocalStorage
  useEffect(() => {
    localStorageRepo.save({
      preferences,
      history,
      favorites,
      recents,
      notifications,
    });
  }, [preferences, history, favorites, recents, notifications]);

  const notify = useCallback((text: string, tone: ToastMessage['tone'] = 'info') => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2800);
  }, []);

  const trackRecent = useCallback((calculatorId: string) => {
    setRecents((prev) => {
      const next = [calculatorId, ...prev.filter((id) => id !== calculatorId)];
      return next.slice(0, 8);
    });
  }, []);

  const navigate = useCallback((nextRoute: RouteId, subTab?: string) => {
    setRoute(nextRoute);
    setActiveSubTab(subTab ?? null);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const updatePreferences = useCallback((patch: Partial<UserPreferences>) => {
    setPreferences((prev) => ({ ...prev, ...patch }));
  }, []);

  const toggleTheme = useCallback(() => {
    setPreferences((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  }, []);

  const addHistory = useCallback(
    (entry: Omit<CalculationRecord, 'id' | 'timestamp'>) => {
      const record = createHistoryEntry(entry);
      setHistory((prev) => [record, ...prev].slice(0, 6));
      trackRecent(entry.calculatorId);
    },
    [trackRecent],
  );

  const removeHistoryItem = useCallback((id: string) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const clearHistory = useCallback(() => {
    setHistory([]);
    notify('Calculation history cleared', 'info');
  }, [notify]);

  const toggleFavorite = useCallback(
    (calculatorId: string) => {
      setFavorites((prev) => {
        const exists = prev.includes(calculatorId);
        if (exists) {
          notify('Removed from favorites', 'info');
          return prev.filter((id) => id !== calculatorId);
        }
        notify('Added to favorites', 'success');
        return [calculatorId, ...prev];
      });
    },
    [notify],
  );

  const isFavorite = useCallback(
    (calculatorId: string) => favorites.includes(calculatorId),
    [favorites],
  );

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications],
  );

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const copyWithFeedback = useCallback(
    async (text: string, label = 'Result copied to clipboard') => {
      const ok = await copyTextToClipboard(text);
      if (ok) {
        notify(label, 'success');
      } else {
        notify('Could not copy automatically', 'error');
      }
    },
    [notify],
  );

  const resetAllData = useCallback(() => {
    localStorageRepo.clear();
    const defaults = createDefaultSnapshot();
    setPreferences(defaults.preferences);
    setHistory(defaults.history);
    setFavorites(defaults.favorites);
    setRecents(defaults.recents);
    setNotifications(defaults.notifications);
    notify('All local data reset to defaults', 'info');
  }, [notify]);

  const value = useMemo<AppContextValue>(
    () => ({
      route,
      activeSubTab,
      navigate,
      preferences,
      updatePreferences,
      toggleTheme,
      history,
      addHistory,
      removeHistoryItem,
      clearHistory,
      favorites,
      toggleFavorite,
      isFavorite,
      recents,
      trackRecent,
      notifications,
      unreadCount,
      markAllNotificationsRead,
      searchOpen,
      setSearchOpen,
      mobileMenuOpen,
      setMobileMenuOpen,
      toasts,
      notify,
      copyWithFeedback,
      resetAllData,
    }),
    [
      route,
      activeSubTab,
      navigate,
      preferences,
      updatePreferences,
      toggleTheme,
      history,
      addHistory,
      removeHistoryItem,
      clearHistory,
      favorites,
      toggleFavorite,
      isFavorite,
      recents,
      trackRecent,
      notifications,
      unreadCount,
      markAllNotificationsRead,
      searchOpen,
      mobileMenuOpen,
      toasts,
      notify,
      copyWithFeedback,
      resetAllData,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useAppState(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useAppState must be used inside AppProvider');
  }
  return ctx;
}
