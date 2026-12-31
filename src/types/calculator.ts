export type RouteId =
  | 'home'
  | 'basic'
  | 'scientific'
  | 'finance'
  | 'tax'
  | 'converters'
  | 'science'
  | 'mathematics'
  | 'health'
  | 'daily'
  | 'currency'
  | 'construction'
  | 'education'
  | 'business'
  | 'automobile'
  | 'ai'
  | 'auth'
  | 'pricing'
  | 'admin'
  | 'favorites'
  | 'history'
  | 'settings'
  | 'about';

export type CalculatorStatus = 'ready' | 'coming_soon';

export interface CalculatorItem {
  id: string;
  name: string;
  shortDescription: string;
  category: Exclude<RouteId, 'home' | 'ai' | 'auth' | 'pricing' | 'admin' | 'favorites' | 'history' | 'settings' | 'about'>;
  route: RouteId;
  subTab?: string;
  icon: string;
  status: CalculatorStatus;
  popular?: boolean;
  keywords: string[];
  phase?: number;
}

export interface CategoryMeta {
  id: Exclude<RouteId, 'home' | 'ai' | 'auth' | 'pricing' | 'admin' | 'favorites' | 'history' | 'settings' | 'about'>;
  title: string;
  shortTitle: string;
  description: string;
  icon: string;
  gradient: string;
  accentColor: string;
  phase: number;
  status: CalculatorStatus;
  badgeText?: string;
}

export interface CalculationRecord {
  id: string;
  calculatorId: string;
  calculatorName: string;
  category: CategoryMeta['id'];
  expression: string;
  result: string;
  timestamp: number;
  note?: string;
}

export type ThemeMode = 'dark' | 'light';

export interface UserPreferences {
  theme: ThemeMode;
  decimalPrecision: number;
  thousandsSeparator: boolean;
  autoCopyResult: boolean;
  rightPanelOpen: boolean;
  sidebarCollapsed: boolean;
  angleUnit: 'DEG' | 'RAD' | 'GRAD';
  defaultCurrency: string;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  timestamp: number;
  read: boolean;
  type: 'info' | 'success' | 'warning';
}

export interface AppStateSnapshot {
  preferences: UserPreferences;
  history: CalculationRecord[];
  favorites: string[];
  recents: string[];
  notifications: AppNotification[];
}
