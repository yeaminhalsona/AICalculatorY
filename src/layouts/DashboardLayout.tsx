import { useEffect, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeftRight,
  Atom,
  Bell,
  Calculator,
  Car,
  Clock,
  FlaskConical,
  Globe2,
  GraduationCap,
  HardHat,
  HeartPulse,
  History,
  Home,
  Info,
  Briefcase,
  Shield,
  Maximize2,
  Menu,
  Minimize2,
  Moon,
  PanelRightClose,
  PanelRightOpen,
  Receipt,
  Search,
  Settings,
  Sigma,
  Sparkles,
  Star,
  Sun,
  Trash2,
  TrendingUp,
  User,
  X,
} from 'lucide-react';
import { CALCULATORS, getCalculatorById } from '../data/catalog';
import { useAppState } from '../hooks/useAppState';
import { useAuth } from '../hooks/useAuth';
import type { RouteId } from '../types/calculator';
import { formatRelativeTime } from '../utils/format';
import { BrandLogo } from '../components/BrandLogo';
import { CategoryIcon } from '../components/CategoryIcon';

interface NavItem {
  id: RouteId;
  label: string;
  icon: typeof Home;
  badge?: string;
}

const PRIMARY_NAV: NavItem[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'ai', label: 'AI Calculator Y AI', icon: Sparkles, badge: 'AI' },
  { id: 'basic', label: 'Basic Calculator', icon: Calculator, badge: 'Live' },
  { id: 'scientific', label: 'Scientific Calculator', icon: FlaskConical },
  { id: 'finance', label: 'Finance & Investment', icon: TrendingUp },
  { id: 'tax', label: 'Tax & Shopping', icon: Receipt },
  { id: 'converters', label: 'Unit Converter', icon: ArrowLeftRight },
  { id: 'science', label: 'Engineering', icon: Atom },
  { id: 'mathematics', label: 'Mathematics', icon: Sigma },
  { id: 'health', label: 'Health & Fitness', icon: HeartPulse },
  { id: 'daily', label: 'Daily Life', icon: Clock },
  { id: 'currency', label: 'Currency Converter', icon: Globe2 },
  { id: 'construction', label: 'Construction', icon: HardHat },
  { id: 'education', label: 'Education', icon: GraduationCap },
  { id: 'business', label: 'Business', icon: Briefcase },
  { id: 'automobile', label: 'Automobile', icon: Car },
];

const SECONDARY_NAV: NavItem[] = [
  { id: 'auth', label: 'Account', icon: User },
  { id: 'admin', label: 'Admin Dashboard', icon: Shield },
  { id: 'favorites', label: 'Favorites', icon: Star },
  { id: 'history', label: 'History', icon: History },
  { id: 'settings', label: 'Settings', icon: Settings },
  { id: 'about', label: 'About', icon: Info },
];

export function DashboardLayout({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const {
    route,
    navigate,
    preferences,
    updatePreferences,
    toggleTheme,
    setSearchOpen,
    mobileMenuOpen,
    setMobileMenuOpen,
    history,
    clearHistory,
    favorites,
    recents,
    notifications,
    unreadCount,
    markAllNotificationsRead,
    copyWithFeedback,
  } = useAppState();

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Browser may deny fullscreen in sandboxed contexts
    }
  };

  const renderSidebarLinks = () => (
    <div className="flex h-full flex-col">
      {/* Brand Header */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-[var(--border-subtle)] px-4">
        <button
          type="button"
          onClick={() => navigate('home')}
          className="focus:outline-none"
          aria-label="Go to CalcFusion Pro Home"
        >
          <BrandLogo />
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-white/10 lg:hidden"
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation Lists */}
      <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Main navigation">
        <div className="mb-2 px-3 text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Workspace
        </div>
        <ul className="space-y-1">
          {PRIMARY_NAV.map((item) => {
            const Icon = item.icon;
            const active = route === item.id;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`group flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium transition-all ${
                    active
                      ? 'bg-gradient-to-r from-violet-600/25 via-indigo-500/20 to-blue-500/15 text-[var(--text-primary)] ring-1 ring-violet-500/35 shadow-sm'
                      : 'text-[var(--text-secondary)] hover:bg-white/5 hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon
                      className={`h-4 w-4 shrink-0 transition ${
                        active ? 'text-violet-400' : 'text-[var(--text-muted)] group-hover:text-violet-400'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge && (
                    <span className="rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wider text-emerald-400 ring-1 ring-emerald-500/25">
                      {item.badge}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>

        <div className="my-4 border-t border-[var(--border-subtle)]" />

        <div className="mb-2 px-3 text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Personal
        </div>
        <ul className="space-y-1">
          {SECONDARY_NAV.filter(
            (item) =>
              item.id !== 'admin' ||
              user?.role === 'admin' ||
              user?.role === 'MASTER_ADMIN',
          ).map((item) => {
            const Icon = item.icon;
            const active = route === item.id;
            const count =
              item.id === 'favorites'
                ? favorites.length
                : item.id === 'history'
                  ? history.length
                  : undefined;

            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`group flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium transition-all ${
                    active
                      ? 'bg-gradient-to-r from-violet-600/25 via-indigo-500/20 to-blue-500/15 text-[var(--text-primary)] ring-1 ring-violet-500/35'
                      : 'text-[var(--text-secondary)] hover:bg-white/5 hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon
                      className={`h-4 w-4 shrink-0 transition ${
                        active ? 'text-violet-400' : 'text-[var(--text-muted)] group-hover:text-violet-400'
                      }`}
                    />
                    <span>{item.label}</span>
                  </span>
                  {count !== undefined && count > 0 && (
                    <span className="rounded-md bg-white/8 px-1.5 py-0.5 font-mono-num text-[10.5px] text-[var(--text-muted)]">
                      {count}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Bottom Status Card */}
      <div className="shrink-0 border-t border-[var(--border-subtle)] p-3">
        <div className="rounded-xl bg-gradient-to-br from-violet-600/15 via-indigo-500/10 to-blue-500/10 p-3 ring-1 ring-violet-500/20">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[var(--text-primary)]">
              Guest Mode Active
            </span>
            <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-secondary)]">
            Saved locally on this device. Cloud sync ready for future releases.
          </p>
        </div>
      </div>
    </div>
  );

  const favoriteItems = favorites
    .map((id) => getCalculatorById(id))
    .filter((item): item is NonNullable<typeof item> => Boolean(item))
    .slice(0, 5);

  const recentItems = recents
    .map((id) => getCalculatorById(id))
    .filter((item): item is NonNullable<typeof item> => Boolean(item))
    .slice(0, 4);

  return (
    <div className="app-backdrop flex min-h-screen w-full text-[var(--text-primary)]">
      {/* Desktop Left Sidebar */}
      <aside className="glass-sidebar sticky top-0 hidden h-screen w-[252px] shrink-0 border-r lg:flex lg:flex-col">
        {renderSidebarLinks()}
      </aside>

      {/* Mobile Drawer Sidebar */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-[80] flex lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              className="glass-panel-elevated relative z-10 h-full w-[268px] border-r"
            >
              {renderSidebarLinks()}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Navigation Bar */}
        <header className="glass-sidebar sticky top-0 z-40 flex h-16 shrink-0 items-center justify-between gap-3 border-b px-4 sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-xl border border-[var(--border-subtle)] bg-white/5 p-2 text-[var(--text-secondary)] transition hover:text-[var(--text-primary)] lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Global Search Trigger */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex h-10 w-full max-w-md items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3.5 text-left text-sm text-[var(--text-muted)] transition hover:border-violet-500/40 hover:text-[var(--text-secondary)]"
            >
              <span className="flex items-center gap-2.5 truncate">
                <Search className="h-4 w-4 shrink-0 text-violet-400" />
                <span className="truncate">Search calculators...</span>
              </span>
              <kbd className="hidden shrink-0 rounded-md border border-[var(--border-strong)] bg-white/5 px-1.5 py-0.5 font-mono text-[10px] font-medium text-[var(--text-muted)] sm:inline-block">
                Ctrl K
              </kbd>
            </button>
          </div>

          {/* Right Action Bar */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={toggleFullscreen}
              className="hidden h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-white/5 text-[var(--text-secondary)] transition hover:border-violet-500/35 hover:text-[var(--text-primary)] sm:flex"
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
            >
              {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-white/5 text-[var(--text-secondary)] transition hover:border-violet-500/35 hover:text-[var(--text-primary)]"
              aria-label="Toggle color theme"
              title={preferences.theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {preferences.theme === 'dark' ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4 text-indigo-500" />
              )}
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((prev) => !prev);
                  if (!notifOpen && unreadCount > 0) {
                    markAllNotificationsRead();
                  }
                }}
                className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-white/5 text-[var(--text-secondary)] transition hover:border-violet-500/35 hover:text-[var(--text-primary)]"
                aria-label="Notifications"
                title="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-violet-500 ring-2 ring-[var(--bg-app)]" />
                )}
              </button>

              <AnimatePresence>
                {notifOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setNotifOpen(false)}
                    />
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.96 }}
                      transition={{ duration: 0.14 }}
                      className="glass-panel-elevated absolute right-0 top-12 z-50 w-80 overflow-hidden rounded-2xl shadow-2xl"
                    >
                      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-3">
                        <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
                          Notifications
                        </span>
                        <span className="text-[11px] text-[var(--text-muted)]">
                          {notifications.length} items
                        </span>
                      </div>
                      <div className="max-h-72 divide-y divide-[var(--border-subtle)] overflow-y-auto">
                        {notifications.map((n) => (
                          <div key={n.id} className="px-4 py-3">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-[var(--text-primary)]">
                                {n.title}
                              </span>
                              <span className="text-[10px] text-[var(--text-muted)]">
                                {formatRelativeTime(n.timestamp)}
                              </span>
                            </div>
                            <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                              {n.message}
                            </p>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>

            {/* Right Panel Toggle */}
            <button
              type="button"
              onClick={() => updatePreferences({ rightPanelOpen: !preferences.rightPanelOpen })}
              className="hidden h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-white/5 text-[var(--text-secondary)] transition hover:border-violet-500/35 hover:text-[var(--text-primary)] xl:flex"
              aria-label="Toggle activity panel"
              title={preferences.rightPanelOpen ? 'Hide right panel' : 'Show right panel'}
            >
              {preferences.rightPanelOpen ? (
                <PanelRightClose className="h-4 w-4" />
              ) : (
                <PanelRightOpen className="h-4 w-4" />
              )}
            </button>

            {/* Profile / Account Badge */}
            <button
              type="button"
              onClick={() => navigate('auth')}
              className="flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-white/5 px-2.5 py-1.5 transition hover:border-emerald-500/40"
              title={user ? `Signed in as ${user.email}` : 'Sign in or create account'}
            >
              <div className="flex h-6 w-6 items-center justify-center rounded-lg accent-gradient text-white">
                <User className="h-3.5 w-3.5" />
              </div>
              <span className="hidden text-xs font-semibold text-[var(--text-primary)] md:inline">
                {user ? user.name.split(' ')[0] : 'Login'}
              </span>
            </button>
          </div>
        </header>

        {/* Main Content + Optional Right Panel */}
        <div className="flex min-w-0 flex-1">
          <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
            <div className={route === 'ai' ? 'mx-auto max-w-[1280px]' : 'mx-auto max-w-[1160px]'}>
              {children}
            </div>
          </main>

          {/* Right Activity Panel (xl+) — hidden on dedicated CalcFusion AI workspace */}
          {preferences.rightPanelOpen && route !== 'ai' && (
            <aside className="glass-sidebar sticky top-16 hidden h-[calc(100vh-4rem)] w-[300px] shrink-0 flex-col border-l xl:flex">
              <div className="flex-1 overflow-y-auto p-4 space-y-6">
                {/* Calculation History */}
                <section>
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <History className="h-4 w-4 text-violet-400" />
                      <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
                        History
                      </h2>
                    </div>
                    {history.length > 0 && (
                      <button
                        type="button"
                        onClick={clearHistory}
                        className="flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium text-rose-400 transition hover:bg-rose-500/10"
                      >
                        <Trash2 className="h-3 w-3" />
                        Clear
                      </button>
                    )}
                  </div>

                  {history.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-white/[0.02] px-3 py-5 text-center">
                      <p className="text-xs text-[var(--text-muted)]">
                        Your calculations will appear here automatically.
                      </p>
                    </div>
                  ) : (
                    <ul className="space-y-2">
                      {history.slice(0, 7).map((entry) => (
                        <li key={entry.id}>
                          <button
                            type="button"
                            onClick={() => copyWithFeedback(entry.result, 'Copied result from history')}
                            className="group w-full rounded-xl border border-[var(--border-subtle)] bg-white/[0.03] px-3 py-2.5 text-left transition hover:border-violet-500/35 hover:bg-violet-500/10"
                            title="Click to copy result"
                          >
                            <div className="flex items-center justify-between gap-2 text-[10.5px] text-[var(--text-muted)]">
                              <span className="truncate">{entry.calculatorName}</span>
                              <span className="shrink-0">{formatRelativeTime(entry.timestamp)}</span>
                            </div>
                            <div className="mt-1 truncate font-mono-num text-xs text-[var(--text-secondary)]">
                              {entry.expression}
                            </div>
                            <div className="mt-0.5 truncate font-mono-num text-sm font-bold text-[var(--text-primary)] group-hover:text-violet-300">
                              = {entry.result}
                            </div>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}

                  {history.length > 7 && (
                    <button
                      type="button"
                      onClick={() => navigate('history')}
                      className="mt-2.5 w-full rounded-lg border border-[var(--border-subtle)] py-1.5 text-xs font-medium text-violet-400 transition hover:bg-violet-500/10"
                    >
                      View all {history.length} entries
                    </button>
                  )}
                </section>

                {/* Favorite Calculators */}
                <section>
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Star className="h-4 w-4 text-amber-400" />
                      <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
                        Favorites
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate('favorites')}
                      className="text-[11px] font-medium text-[var(--text-muted)] hover:text-violet-400"
                    >
                      Manage
                    </button>
                  </div>

                  {favoriteItems.length === 0 ? (
                    <p className="text-xs text-[var(--text-muted)]">
                      Star any calculator to pin it here.
                    </p>
                  ) : (
                    <ul className="space-y-1.5">
                      {favoriteItems.map((calc) => (
                        <li key={calc.id}>
                          <button
                            type="button"
                            onClick={() => navigate(calc.route, calc.subTab)}
                            className="flex w-full items-center gap-2.5 rounded-xl border border-transparent px-2.5 py-2 text-left transition hover:border-[var(--border-subtle)] hover:bg-white/5"
                          >
                            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-violet-500/15 text-violet-400">
                              <CategoryIcon name={calc.icon} className="h-3.5 w-3.5" />
                            </div>
                            <span className="truncate text-xs font-medium text-[var(--text-primary)]">
                              {calc.name}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>

                {/* Recently Used */}
                <section>
                  <div className="mb-3 flex items-center gap-2">
                    <Clock className="h-4 w-4 text-sky-400" />
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
                      Recently Used
                    </h2>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(recentItems.length > 0 ? recentItems : CALCULATORS.slice(0, 3)).map((calc) => (
                      <button
                        key={calc.id}
                        type="button"
                        onClick={() => navigate(calc.route, calc.subTab)}
                        className="rounded-lg border border-[var(--border-subtle)] bg-white/[0.03] px-2.5 py-1.5 text-[11px] font-medium text-[var(--text-secondary)] transition hover:border-violet-500/35 hover:text-[var(--text-primary)]"
                      >
                        {calc.name.replace(' Calculator', '')}
                      </button>
                    ))}
                  </div>
                </section>
              </div>
            </aside>
          )}
        </div>
      </div>
    </div>
  );
}
