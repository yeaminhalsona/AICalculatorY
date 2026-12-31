import { useCallback, useEffect, useMemo, useState } from 'react';
import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowLeftRight,
  Atom,
  Briefcase,
  Calculator,
  Car,
  Clock,
  Delete,
  FlaskConical,
  Globe2,
  GraduationCap,
  HardHat,
  HeartPulse,
  History,
  Info,
  LayoutGrid,
  Moon,
  MoreVertical,
  Receipt,
  Search,
  Settings,
  Sigma,
  Sparkles,
  Star,
  Sun,
  TrendingUp,
  User,
  X,
} from 'lucide-react';
import { evaluateExpression } from '../calculators/basic';
import { useAppState } from '../hooks/useAppState';
import { useAuth } from '../hooks/useAuth';
import { formatNumberDisplay } from '../utils/format';
import {
  captureScreenContext,
  getPageDisplayName,
  type ScreenContextSnapshot,
} from '../ai/screenContext';
import type { RouteId } from '../types/calculator';
import { BasicCalculatorsPage } from '../pages/BasicCalculatorsPage';
import { ScientificPage } from '../pages/ScientificPage';
import { FinancePage } from '../pages/FinancePage';
import { TaxPage } from '../pages/TaxPage';
import { ConvertersPage } from '../pages/ConvertersPage';
import { SciencePage } from '../pages/SciencePage';
import { MathematicsPage } from '../pages/MathematicsPage';
import { HealthPage } from '../pages/HealthPage';
import { DailyPage } from '../pages/DailyPage';
import { CurrencyPage } from '../pages/CurrencyPage';
import { ConstructionPage } from '../pages/ConstructionPage';
import { EducationPage } from '../pages/EducationPage';
import { BusinessPage } from '../pages/BusinessPage';
import { AutomobilePage } from '../pages/AutomobilePage';
import { CalcFusionAIPage } from '../pages/CalcFusionAIPage';
import { AuthPage } from '../pages/AuthPage';
import { FavoritesPage } from '../pages/FavoritesPage';
import { HistoryPage } from '../pages/HistoryPage';
import { SettingsPage } from '../pages/SettingsPage';
import { AboutPage } from '../pages/AboutPage';

type AndroidView = 'calc' | 'more' | RouteId;

const OPERATORS = new Set(['+', '-', '×', '÷']);

const ALL_FEATURES: { id: RouteId; label: string; desc: string; icon: typeof Calculator; color: string }[] = [
  { id: 'scientific', label: 'Scientific Calculator', desc: 'Trig, log, ln, powers & factorial', icon: FlaskConical, color: '#38bdf8' },
  { id: 'basic', label: 'Basic Tools Suite', desc: 'Percentage, ratio, fraction, HCF/LCM', icon: Calculator, color: '#22c55e' },
  { id: 'finance', label: 'Finance & Investment', desc: 'EMI, Loan, SIP, FD, RD & CAGR', icon: TrendingUp, color: '#10b981' },
  { id: 'tax', label: 'Tax & Shopping', desc: 'GST, CGST/SGST, VAT & discount', icon: Receipt, color: '#f59e0b' },
  { id: 'converters', label: 'Unit Converter', desc: '13 domains incl. length, weight, temp', icon: ArrowLeftRight, color: '#0ea5e9' },
  { id: 'science', label: 'Engineering', desc: "Force, work, power & Ohm's Law", icon: Atom, color: '#818cf8' },
  { id: 'mathematics', label: 'Mathematics', desc: 'Matrices, equations & statistics', icon: Sigma, color: '#d946ef' },
  { id: 'health', label: 'Health & Fitness', desc: 'BMI, BMR, calories & water intake', icon: HeartPulse, color: '#f43f5e' },
  { id: 'daily', label: 'Daily Life', desc: 'Age, date diff, fuel & electricity', icon: Clock, color: '#14b8a6' },
  { id: 'currency', label: 'Currency Converter', desc: 'Live INR, USD, EUR, GBP, AED & more', icon: Globe2, color: '#60a5fa' },
  { id: 'construction', label: 'Construction', desc: 'Concrete, bricks, tiles, paint & roof', icon: HardHat, color: '#fb923c' },
  { id: 'education', label: 'Education / Student Hub', desc: 'Marks %, CGPA, GPA & attendance', icon: GraduationCap, color: '#38bdf8' },
  { id: 'business', label: 'Business', desc: 'Margin, break-even, salary & growth', icon: Briefcase, color: '#22c55e' },
  { id: 'automobile', label: 'Automobile', desc: 'EV charging, mileage & running cost', icon: Car, color: '#f59e0b' },
];

function hapticTap() {
  try {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(10);
    }
  } catch {
    // ignore
  }
}

export function AndroidAppShell() {
  const { addHistory, preferences, toggleTheme } = useAppState();
  const { user } = useAuth();
  const isDark = preferences.theme === 'dark';

  const [view, setView] = useState<AndroidView>('calc');
  const [menuOpen, setMenuOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [featureSearch, setFeatureSearch] = useState('');
  const [capturedContext, setCapturedContext] = useState<ScreenContextSnapshot | null>(null);

  // Native Android hardware/gesture back button handling:
  // Always close AI Assistant overlay first without leaving the active calculator screen.
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const handlePromise = CapApp.addListener('backButton', () => {
      if (aiOpen) {
        setAiOpen(false);
        return;
      }
      if (menuOpen) {
        setMenuOpen(false);
        return;
      }
      if (view !== 'calc') {
        setView('calc');
        return;
      }
      void CapApp.exitApp();
    });
    return () => {
      void handlePromise.then((h) => h.remove());
    };
  }, [aiOpen, menuOpen, view]);

  // Calculator state (uses existing safe evaluateExpression parser — zero eval())
  const [expression, setExpression] = useState('0');
  const [lastSubmitted, setLastSubmitted] = useState<string | null>(null);
  const [justEvaluated, setJustEvaluated] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const livePreview = useMemo(() => {
    const trimmed = expression.trim();
    if (!trimmed || trimmed === '0' || errorMsg) return null;
    const lastChar = trimmed[trimmed.length - 1];
    if (OPERATORS.has(lastChar) || lastChar === '(' || lastChar === '.') return null;
    const res = evaluateExpression(trimmed);
    if (!res.ok) return null;
    return formatNumberDisplay(res.value, preferences.decimalPrecision, preferences.thousandsSeparator);
  }, [expression, errorMsg, preferences.decimalPrecision, preferences.thousandsSeparator]);

  const appendDigit = useCallback((digit: string) => {
    hapticTap();
    setErrorMsg(null);
    setExpression((prev) => {
      if (justEvaluated || prev === '0') {
        setJustEvaluated(false);
        if (digit === '.') return '0.';
        if (digit === '00') return '0';
        return digit;
      }
      if (digit === '.') {
        const seg = prev.split(/[+\-×÷]/).pop() ?? '';
        if (seg.includes('.')) return prev;
        if (seg === '') return `${prev}0.`;
      }
      return prev + digit;
    });
  }, [justEvaluated]);

  const appendOperator = useCallback((op: string) => {
    hapticTap();
    setErrorMsg(null);
    setJustEvaluated(false);
    setExpression((prev) => {
      const trimmed = prev.trimEnd();
      const last = trimmed[trimmed.length - 1];
      if (OPERATORS.has(last)) return trimmed.slice(0, -1) + op;
      return `${trimmed}${op}`;
    });
  }, []);

  const appendPercent = useCallback(() => {
    hapticTap();
    setErrorMsg(null);
    setJustEvaluated(false);
    setExpression((prev) => {
      if (!prev || prev === '0') return '0';
      const last = prev[prev.length - 1];
      if (OPERATORS.has(last)) return prev;
      return `${prev}%`;
    });
  }, []);

  const handleClear = useCallback(() => {
    hapticTap();
    setExpression('0');
    setLastSubmitted(null);
    setJustEvaluated(false);
    setErrorMsg(null);
  }, []);

  const handleBackspace = useCallback(() => {
    hapticTap();
    setErrorMsg(null);
    if (justEvaluated) {
      setExpression('0');
      setJustEvaluated(false);
      return;
    }
    setExpression((prev) => (prev.length <= 1 ? '0' : prev.slice(0, -1)));
  }, [justEvaluated]);

  const handleEquals = useCallback(() => {
    hapticTap();
    const res = evaluateExpression(expression.trim());
    if (!res.ok) {
      setErrorMsg(res.error);
      return;
    }
    const formatted = formatNumberDisplay(res.value, preferences.decimalPrecision, preferences.thousandsSeparator);
    const plain = formatNumberDisplay(res.value, preferences.decimalPrecision, false);
    setLastSubmitted(expression.trim());
    setExpression(plain);
    setJustEvaluated(true);
    setErrorMsg(null);
    addHistory({
      calculatorId: 'basic-general',
      calculatorName: 'General Calculator',
      category: 'basic',
      expression: expression.trim(),
      result: formatted,
    });
  }, [expression, preferences.decimalPrecision, preferences.thousandsSeparator, addHistory]);

  const filteredFeatures = useMemo(() => {
    const q = featureSearch.trim().toLowerCase();
    if (!q) return ALL_FEATURES;
    return ALL_FEATURES.filter(
      (f) => f.label.toLowerCase().includes(q) || f.desc.toLowerCase().includes(q),
    );
  }, [featureSearch]);

  const openAIWithCurrentContext = useCallback(() => {
    if (view === 'calc') {
      const fields = [
        `Current Expression: ${expression}`,
        ...(lastSubmitted ? [`Last Evaluated: ${lastSubmitted}`] : []),
        ...(livePreview ? [`Live Result Preview: ${livePreview}`] : []),
        ...(errorMsg ? [`Error Shown: ${errorMsg}`] : []),
      ];
      setCapturedContext({
        route: 'basic',
        pageName: 'Standard Calculator (Android)',
        activeHeading: 'Standard Calculator',
        visibleFields: fields,
        visibleSummary: `Standard arithmetic calculator with AC, %, Backspace, ÷, ×, −, +, 00, decimal, and =. ${fields.join(' | ')}`,
      });
    } else if (view !== 'more' && view !== 'ai') {
      const snap = captureScreenContext(view);
      setCapturedContext({
        ...snap,
        pageName: getPageDisplayName(view),
      });
    } else {
      setCapturedContext({
        route: 'home',
        pageName: 'AI Calculator Y (Android)',
        activeHeading: 'All Calculators',
        visibleFields: [],
        visibleSummary: 'Android app with 14 calculator categories and Gemini AI assistant.',
      });
    }
    setAiOpen(true);
  }, [view, expression, lastSubmitted, livePreview, errorMsg]);

  const renderSubView = () => {
    switch (view) {
      case 'basic': return <BasicCalculatorsPage />;
      case 'scientific': return <ScientificPage />;
      case 'finance': return <FinancePage />;
      case 'tax': return <TaxPage />;
      case 'converters': return <ConvertersPage />;
      case 'science': return <SciencePage />;
      case 'mathematics': return <MathematicsPage />;
      case 'health': return <HealthPage />;
      case 'daily': return <DailyPage />;
      case 'currency': return <CurrencyPage />;
      case 'construction': return <ConstructionPage />;
      case 'education': return <EducationPage />;
      case 'business': return <BusinessPage />;
      case 'automobile': return <AutomobilePage />;
      case 'auth': return <AuthPage />;
      case 'favorites': return <FavoritesPage />;
      case 'history': return <HistoryPage />;
      case 'settings': return <SettingsPage />;
      case 'about': return <AboutPage />;
      default: return null;
    }
  };

  const renderAIOverlay = () => (
    <AnimatePresence>
      {aiOpen && (
        <motion.div
          key="android-ai-overlay"
          initial={{ opacity: 0, y: 28, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 32, scale: 0.97 }}
          transition={{ duration: 0.22, ease: 'easeOut' }}
          className={`fixed inset-0 z-50 flex flex-col pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] ${
            isDark ? 'dark bg-[#060918] text-slate-100' : 'bg-[#F5F7FA] text-[#172033]'
          }`}
          role="dialog"
          aria-modal="true"
          aria-label="AI Assistant"
        >
          <div className="min-h-0 flex-1">
            <CalcFusionAIPage
              hideExamples
              androidScreenContext={capturedContext}
              onClose={() => setAiOpen(false)}
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  // Google Calculator-inspired Home Screen (Pure Black Dark Mode + Indian Tricolour Light Mode)
  if (view === 'calc') {
    const circleBase =
      'relative flex aspect-square w-full select-none items-center justify-center overflow-hidden rounded-full text-2xl font-medium backdrop-blur-xl transition-shadow focus:outline-none';
    const numBtn = isDark
      ? `${circleBase} border border-white/15 bg-white/[0.10] text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.22),0_4px_14px_rgba(0,0,0,0.45)]`
      : `${circleBase} border border-slate-200/90 bg-white/85 text-[#172033] shadow-[inset_0_1px_2px_rgba(255,255,255,0.95),0_4px_14px_rgba(23,32,51,0.08)]`;
    const utilBtn = isDark
      ? `${circleBase} border border-white/20 bg-white/[0.16] text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.28)]`
      : `${circleBase} border border-emerald-600/20 bg-[#EAF6EE]/90 text-[#138808] font-semibold shadow-[inset_0_1px_2px_rgba(255,255,255,0.9),0_4px_12px_rgba(19,136,8,0.10)]`;
    const opBtn = isDark
      ? `${circleBase} border border-[#FF9933]/35 bg-[#FF9933]/[0.16] text-[#FF9933] text-3xl font-semibold shadow-[inset_0_1px_1px_rgba(255,255,255,0.22)]`
      : `${circleBase} border border-[#FF9933]/40 bg-[#FFF3E6]/95 text-[#C2410C] text-3xl font-semibold shadow-[inset_0_1px_2px_rgba(255,255,255,0.95),0_4px_12px_rgba(255,153,51,0.14)]`;

    return (
      <div
        className={`relative flex min-h-[100dvh] w-full flex-col overflow-hidden pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] ${
          isDark ? 'dark bg-black text-white' : 'bg-[#FFFFFF] text-[#172033]'
        }`}
      >
        {/* Subtle Animated Indian Tricolour Dream Light / Aurora Glow in LEFT Corner */}
        <motion.div
          aria-hidden="true"
          animate={{ opacity: [0.45, 0.72, 0.45], scale: [1, 1.08, 1] }}
          transition={{ repeat: Infinity, duration: 7.5, ease: 'easeInOut' }}
          className="pointer-events-none absolute -left-24 -top-24 z-0 h-80 w-80 rounded-full blur-3xl"
          style={{
            background: isDark
              ? 'radial-gradient(circle at 30% 30%, rgba(255,153,51,0.42) 0%, rgba(255,255,255,0.18) 42%, rgba(19,136,8,0.38) 78%, transparent 100%)'
              : 'radial-gradient(circle at 30% 30%, rgba(255,153,51,0.30) 0%, rgba(255,255,255,0.55) 45%, rgba(19,136,8,0.24) 80%, transparent 100%)',
          }}
        />
        <motion.div
          aria-hidden="true"
          animate={{ opacity: [0.28, 0.52, 0.28], scale: [1.05, 0.96, 1.05] }}
          transition={{ repeat: Infinity, duration: 9, ease: 'easeInOut', delay: 1 }}
          className="pointer-events-none absolute -left-20 top-48 z-0 h-64 w-64 rounded-full blur-3xl"
          style={{
            background: isDark
              ? 'radial-gradient(circle, rgba(19,136,8,0.30) 0%, rgba(255,153,51,0.18) 55%, transparent 100%)'
              : 'radial-gradient(circle, rgba(19,136,8,0.20) 0%, rgba(255,153,51,0.15) 55%, transparent 100%)',
          }}
        />

        {/* Top Navigation Bar */}
        <header className="relative z-20 flex h-14 shrink-0 items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <img src="/logo.jpg" alt="AI Calculator Y" className="h-7 w-7 rounded-lg bg-white p-0.5 object-cover shadow-sm" />
            <span className={`text-sm font-bold tracking-tight ${isDark ? 'text-white' : 'text-[#172033]'}`}>
              AI Calculator Y
            </span>
          </div>

          <div className="flex items-center gap-1">
            <motion.button
              whileTap={{ scale: 0.9 }}
              type="button"
              onClick={() => setView('scientific')}
              className={`flex h-10 w-10 items-center justify-center rounded-full ${isDark ? 'text-neutral-300 active:bg-white/10' : 'text-[#172033] active:bg-slate-100'}`}
              aria-label="Scientific Calculator"
            >
              <FlaskConical className="h-5 w-5" />
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.9 }}
              type="button"
              onClick={() => setView('more')}
              className={`flex h-10 w-10 items-center justify-center rounded-full ${isDark ? 'text-neutral-300 active:bg-white/10' : 'text-[#172033] active:bg-slate-100'}`}
              aria-label="All Calculators Grid"
            >
              <LayoutGrid className="h-5 w-5" />
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.9 }}
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              className={`flex h-10 w-10 items-center justify-center rounded-full ${isDark ? 'text-neutral-300 active:bg-white/10' : 'text-[#172033] active:bg-slate-100'}`}
              aria-label="More menu"
            >
              <MoreVertical className="h-5 w-5" />
            </motion.button>
          </div>

          {/* Three-dot dropdown menu (Login stays cleanly inside Menu -> Account / Login) */}
          <AnimatePresence>
            {menuOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
                <motion.div
                  initial={{ opacity: 0, y: -8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.96 }}
                  className={`absolute right-3 top-12 z-50 w-52 overflow-hidden rounded-2xl border py-1.5 shadow-2xl ${
                    isDark ? 'border-neutral-800 bg-[#1c1c1e]' : 'border-slate-200 bg-white'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      toggleTheme();
                      setMenuOpen(false);
                    }}
                    className={`flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm ${
                      isDark ? 'text-neutral-100 active:bg-white/10' : 'text-[#172033] active:bg-slate-100'
                    }`}
                  >
                    {isDark ? <Sun className="h-4 w-4 text-[#FF9933]" /> : <Moon className="h-4 w-4 text-[#138808]" />}
                    <span>{isDark ? 'Light Mode' : 'Dark Mode'}</span>
                  </button>
                  {[
                    { id: 'more' as AndroidView, label: 'All Calculators', icon: LayoutGrid },
                    { id: 'history' as AndroidView, label: 'History', icon: History },
                    { id: 'favorites' as AndroidView, label: 'Favorites', icon: Star },
                    { id: 'auth' as AndroidView, label: user ? user.name.split(' ')[0] : 'Account / Login', icon: User },
                    { id: 'settings' as AndroidView, label: 'Settings', icon: Settings },
                    { id: 'about' as AndroidView, label: 'About', icon: Info },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          setView(item.id);
                        }}
                        className={`flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm ${
                          isDark ? 'text-neutral-100 active:bg-white/10' : 'text-[#172033] active:bg-slate-100'
                        }`}
                      >
                        <Icon className={`h-4 w-4 ${isDark ? 'text-[#FF9933]' : 'text-[#138808]'}`} />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </header>

        {/* Large Display Area */}
        <div className="relative z-10 flex flex-1 flex-col justify-end px-6 pb-5 text-right">
          {lastSubmitted && (
            <div className={`truncate font-mono-num text-base ${isDark ? 'text-neutral-500' : 'text-slate-500'}`}>
              {lastSubmitted} =
            </div>
          )}
          <div
            className={`mt-1 overflow-x-auto whitespace-nowrap font-mono-num font-light tracking-tight ${
              errorMsg
                ? 'text-2xl text-rose-500'
                : expression.length > 12
                  ? `text-4xl ${isDark ? 'text-white' : 'text-[#172033]'}`
                  : `text-6xl ${isDark ? 'text-white' : 'text-[#172033]'}`
            }`}
          >
            {errorMsg || expression}
          </div>
          <div className={`mt-2 min-h-[28px] font-mono-num text-2xl ${isDark ? 'text-neutral-400' : 'text-[#138808]'}`}>
            {livePreview && !justEvaluated ? livePreview : ''}
          </div>
        </div>

        {/* Liquid Glass Circular Keypad */}
        <div className="relative z-10 mx-auto grid w-full max-w-[420px] grid-cols-4 gap-3 px-4 pb-20">
          <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.90 }} type="button" onClick={handleClear} className={`${utilBtn} ${isDark ? 'text-rose-400' : 'text-rose-600'} font-semibold`}>AC</motion.button>
          <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.90 }} type="button" onClick={appendPercent} className={utilBtn}>%</motion.button>
          <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.90 }} type="button" onClick={handleBackspace} className={utilBtn} aria-label="Backspace"><Delete className="h-6 w-6" /></motion.button>
          <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.90 }} type="button" onClick={() => appendOperator('÷')} className={opBtn}>÷</motion.button>

          <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.90 }} type="button" onClick={() => appendDigit('7')} className={numBtn}>7</motion.button>
          <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.90 }} type="button" onClick={() => appendDigit('8')} className={numBtn}>8</motion.button>
          <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.90 }} type="button" onClick={() => appendDigit('9')} className={numBtn}>9</motion.button>
          <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.90 }} type="button" onClick={() => appendOperator('×')} className={opBtn}>×</motion.button>

          <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.90 }} type="button" onClick={() => appendDigit('4')} className={numBtn}>4</motion.button>
          <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.90 }} type="button" onClick={() => appendDigit('5')} className={numBtn}>5</motion.button>
          <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.90 }} type="button" onClick={() => appendDigit('6')} className={numBtn}>6</motion.button>
          <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.90 }} type="button" onClick={() => appendOperator('-')} className={opBtn}>−</motion.button>

          <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.90 }} type="button" onClick={() => appendDigit('1')} className={numBtn}>1</motion.button>
          <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.90 }} type="button" onClick={() => appendDigit('2')} className={numBtn}>2</motion.button>
          <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.90 }} type="button" onClick={() => appendDigit('3')} className={numBtn}>3</motion.button>
          <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.90 }} type="button" onClick={() => appendOperator('+')} className={opBtn}>+</motion.button>

          <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.90 }} type="button" onClick={() => appendDigit('00')} className={numBtn}>00</motion.button>
          <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.90 }} type="button" onClick={() => appendDigit('0')} className={numBtn}>0</motion.button>
          <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.90 }} type="button" onClick={() => appendDigit('.')} className={numBtn}>.</motion.button>
          <motion.button
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.90 }}
            type="button"
            onClick={handleEquals}
            className={`${circleBase} border border-white/30 bg-gradient-to-br from-[#FF9933] to-[#138808] text-3xl font-bold text-white shadow-[0_6px_22px_rgba(255,153,51,0.38)]`}
          >
            =
          </motion.button>
        </div>

        {/* Floating AI Assistant Button at Bottom-Right (no Login button here!) */}
        {!aiOpen && (
          <motion.button
            type="button"
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.92 }}
            onClick={openAIWithCurrentContext}
            aria-label="Open AI Assistant"
            title="AI Assistant"
            className="fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] right-4 z-30 flex items-center gap-2 rounded-full border border-white/25 bg-gradient-to-r from-[#FF9933] to-[#138808] px-4 py-2.5 text-xs font-bold text-white shadow-[0_6px_24px_rgba(19,136,8,0.35)] backdrop-blur-md"
          >
            <Sparkles className="h-4 w-4" />
            <span>AI Assistant</span>
          </motion.button>
        )}
        {renderAIOverlay()}
      </div>
    );
  }

  // Organized "More" Calculators Hub
  if (view === 'more') {
    return (
      <div className={`min-h-[100dvh] w-full pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] ${isDark ? 'dark bg-black text-white' : 'bg-[#F5F7FA] text-[#172033]'}`}>
        <header className={`sticky top-0 z-30 flex h-14 items-center gap-3 border-b px-4 backdrop-blur ${isDark ? 'border-neutral-900 bg-black/95' : 'border-slate-200 bg-white/95'}`}>
          <button type="button" onClick={() => setView('calc')} className="flex h-9 w-9 items-center justify-center rounded-full active:bg-black/10">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <h1 className="text-base font-bold">More Calculators</h1>
        </header>

        <div className="space-y-4 p-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={featureSearch}
              onChange={(e) => setFeatureSearch(e.target.value)}
              placeholder="Search all 14 calculator categories..."
              className={`w-full rounded-2xl border py-3 pl-10 pr-9 text-sm focus:border-[#FF9933] focus:outline-none ${isDark ? 'border-neutral-800 bg-[#1c1c1e] text-white placeholder:text-neutral-500' : 'border-slate-200 bg-white text-[#172033] placeholder:text-slate-500'}`}
            />
            {featureSearch && (
              <button type="button" onClick={() => setFeatureSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            {filteredFeatures.map((f) => {
              const Icon = f.icon;
              return (
                <motion.button
                  key={f.id}
                  whileTap={{ scale: 0.96 }}
                  type="button"
                  onClick={() => setView(f.id)}
                  className={`flex flex-col items-start rounded-2xl border p-4 text-left shadow-sm ${isDark ? 'border-neutral-800 bg-[#141416] active:bg-[#1c1c1e]' : 'border-slate-200 bg-white active:bg-slate-50'}`}
                >
                  <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${isDark ? 'bg-white/5' : 'bg-[#EAF6EE]'}`} style={{ color: isDark ? f.color : '#138808' }}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className={`mt-3 text-sm font-bold ${isDark ? 'text-white' : 'text-[#172033]'}`}>{f.label}</div>
                  <div className={`mt-0.5 text-[11px] leading-snug ${isDark ? 'text-neutral-400' : 'text-[#475569]'}`}>{f.desc}</div>
                </motion.button>
              );
            })}
          </div>
        </div>
        {renderAIOverlay()}
      </div>
    );
  }

  // Dedicated sub-view reusing the existing real calculator, AI & account pages
  return (
    <div className={`min-h-[100dvh] w-full pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] ${isDark ? 'dark bg-[#060918] text-slate-100' : 'bg-[#F5F7FA] text-[#172033]'}`}>
      <header className={`sticky top-0 z-30 flex h-14 items-center justify-between border-b px-4 backdrop-blur ${isDark ? 'border-white/10 bg-[#060918]/95' : 'border-slate-200 bg-white/95'}`}>
        <button
          type="button"
          onClick={() => setView('calc')}
          className={`inline-flex items-center gap-2 rounded-full px-2 py-1 text-sm font-semibold active:bg-black/10 ${isDark ? 'text-white' : 'text-[#172033]'}`}
        >
          <ArrowLeft className="h-5 w-5" />
          Calculator
        </button>
        <button
          type="button"
          onClick={() => setView('more')}
          className={`flex h-9 w-9 items-center justify-center rounded-full active:bg-black/10 ${isDark ? 'text-slate-300' : 'text-[#172033]'}`}
          aria-label="More calculators"
        >
          <LayoutGrid className="h-5 w-5" />
        </button>
      </header>
      <div className="p-3 sm:p-5">{renderSubView()}</div>
      {!aiOpen && (
        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={openAIWithCurrentContext}
          aria-label="Explain this calculator with AI"
          className="fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] right-4 z-30 flex items-center gap-1.5 rounded-full border border-white/25 bg-gradient-to-r from-[#FF9933] to-[#138808] px-3.5 py-2 text-xs font-bold text-white shadow-lg"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>Explain Screen</span>
        </motion.button>
      )}
      {renderAIOverlay()}
    </div>
  );
}
