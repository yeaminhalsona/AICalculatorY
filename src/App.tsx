import { useCallback, useEffect, useState } from 'react';
import { AppProvider, useAppState } from './hooks/useAppState';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { useAndroidBackButton } from './hooks/useAndroidBackButton';
import { useSeo } from './hooks/useSeo';
import { Capacitor } from '@capacitor/core';
import { DashboardLayout } from './layouts/DashboardLayout';
import { AndroidAppShell } from './android/AndroidAppShell';
import { GlobalSearchModal } from './components/GlobalSearchModal';
import { FloatingAIAssistant } from './components/FloatingAIAssistant';
import { LoadingScreen } from './components/LoadingScreen';
import { ToastContainer } from './components/Toast';
import { HomePage } from './pages/HomePage';
import { BasicCalculatorsPage } from './pages/BasicCalculatorsPage';
import { ScientificPage } from './pages/ScientificPage';
import { FinancePage } from './pages/FinancePage';
import { TaxPage } from './pages/TaxPage';
import { ConvertersPage } from './pages/ConvertersPage';
import { SciencePage } from './pages/SciencePage';
import { MathematicsPage } from './pages/MathematicsPage';
import { HealthPage } from './pages/HealthPage';
import { DailyPage } from './pages/DailyPage';
import { CurrencyPage } from './pages/CurrencyPage';
import { ConstructionPage } from './pages/ConstructionPage';
import { EducationPage } from './pages/EducationPage';
import { BusinessPage } from './pages/BusinessPage';
import { AutomobilePage } from './pages/AutomobilePage';
import { CalcFusionAIPage } from './pages/CalcFusionAIPage';
import { AuthPage } from './pages/AuthPage';
import { PricingPage } from './pages/PricingPage';
import { AdminPage } from './pages/AdminPage';
import { FavoritesPage } from './pages/FavoritesPage';
import { HistoryPage } from './pages/HistoryPage';
import { SettingsPage } from './pages/SettingsPage';
import { AboutPage } from './pages/AboutPage';

function AppShell() {
  const { route, navigate, searchOpen, mobileMenuOpen, setSearchOpen, setMobileMenuOpen } = useAppState();
  const { user } = useAuth();
  const [booting, setBooting] = useState(true);
  const [isOffline, setIsOffline] = useState(!navigator.onLine);

  useSeo(route);

  useEffect(() => {
    const goOnline = () => setIsOffline(false);
    const goOffline = () => setIsOffline(true);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  useAndroidBackButton({
    route,
    searchOpen,
    mobileMenuOpen,
    onCloseSearch: () => setSearchOpen(false),
    onCloseMenu: () => setMobileMenuOpen(false),
    onNavigateHome: () => navigate('home'),
    enabled: !Capacitor.isNativePlatform(),
  });

  // Allow direct deep-linking from sitemap / search results (e.g. /?page=finance)
  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get('page');
    if (param && param !== 'home') {
      navigate(param as Parameters<typeof navigate>[0]);
    }
    // Run only once on initial mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => setBooting(false), 550);
    return () => window.clearTimeout(timer);
  }, []);

  // Lightweight live presence heartbeat so Master Admin sees who is online & total visits
  useEffect(() => {
    let visitorId = '';
    try {
      visitorId = window.localStorage.getItem('ai_calc_y_visitor_id') || '';
      if (!visitorId) {
        visitorId = `v_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
        window.localStorage.setItem('ai_calc_y_visitor_id', visitorId);
      }
    } catch {
      visitorId = `v_temp_${Math.random().toString(36).slice(2, 9)}`;
    }

    const ping = (isVisit = false) => {
      void fetch('/api/analytics/ping', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          visitorId,
          page: route,
          userLabel: user ? `${user.name} (${user.email})` : 'Guest Visitor',
          isVisit,
        }),
      }).catch(() => {});
    };

    let countedThisLoad = false;
    try {
      countedThisLoad = window.sessionStorage.getItem('ai_calc_y_visit_counted') === 'true';
      if (!countedThisLoad) {
        window.sessionStorage.setItem('ai_calc_y_visit_counted', 'true');
      }
    } catch {
      countedThisLoad = true;
    }

    ping(!countedThisLoad);
    const interval = window.setInterval(() => ping(false), 25_000);
    return () => window.clearInterval(interval);
  }, [route, user]);

  const handleOpenSearch = useCallback(() => setSearchOpen(true), [setSearchOpen]);
  const handleEscape = useCallback(() => {
    setSearchOpen(false);
    setMobileMenuOpen(false);
  }, [setSearchOpen, setMobileMenuOpen]);

  useKeyboardShortcuts({
    onOpenSearch: handleOpenSearch,
    onEscape: handleEscape,
  });

  const renderPage = () => {
    switch (route) {
      case 'home':
        return <HomePage />;
      case 'basic':
        return <BasicCalculatorsPage />;
      case 'scientific':
        return <ScientificPage />;
      case 'finance':
        return <FinancePage />;
      case 'tax':
        return <TaxPage />;
      case 'converters':
        return <ConvertersPage />;
      case 'science':
        return <SciencePage />;
      case 'mathematics':
        return <MathematicsPage />;
      case 'health':
        return <HealthPage />;
      case 'daily':
        return <DailyPage />;
      case 'currency':
        return <CurrencyPage />;
      case 'construction':
        return <ConstructionPage />;
      case 'education':
        return <EducationPage />;
      case 'business':
        return <BusinessPage />;
      case 'automobile':
        return <AutomobilePage />;
      case 'ai':
        return <CalcFusionAIPage />;
      case 'auth':
        return <AuthPage />;
      case 'pricing':
        return <PricingPage />;
      case 'admin':
        return <AdminPage />;
      case 'favorites':
        return <FavoritesPage />;
      case 'history':
        return <HistoryPage />;
      case 'settings':
        return <SettingsPage />;
      case 'about':
        return <AboutPage />;
      default:
        return <HomePage />;
    }
  };

  if (Capacitor.isNativePlatform()) {
    return (
      <>
        {isOffline && (
          <div className="fixed inset-x-0 top-0 z-[110] bg-amber-600 px-4 py-1.5 text-center text-xs font-semibold text-white shadow">
            You are offline — local calculators work normally; AI &amp; live currency require internet.
          </div>
        )}
        <AndroidAppShell />
        <ToastContainer />
      </>
    );
  }

  return (
    <>
      <LoadingScreen visible={booting} />
      {isOffline && (
        <div className="fixed inset-x-0 top-0 z-[110] bg-amber-600 px-4 py-1.5 text-center text-xs font-semibold text-white shadow">
          You are offline — local calculators work normally; AI &amp; live currency require internet.
        </div>
      )}
      <DashboardLayout>{renderPage()}</DashboardLayout>
      <GlobalSearchModal />
      <FloatingAIAssistant />
      <ToastContainer />
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppProvider>
        <AppShell />
      </AppProvider>
    </AuthProvider>
  );
}
