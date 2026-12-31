import { memo, useCallback, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react';
import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { AnimatePresence, motion, useDragControls } from 'framer-motion';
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
import {
  androidCalcReducer,
  CALC_OPERATORS,
  INITIAL_CALC_STATE,
} from './calcReducer';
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

interface CalcKeyProps {
  onPress: () => void;
  className: string;
  ariaLabel?: string;
  children: ReactNode;
}

/**
 * High-responsiveness calculator button for Android WebView.
 * Uses onPointerDown (fires immediately on touch start, zero 300ms click delay)
 * with preventDefault to suppress ghost click events, plus CSS-only active feedback.
 */
const CalcKey = memo(function CalcKey({
  onPress,
  className,
  ariaLabel,
  children,
}: CalcKeyProps) {
  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      e.preventDefault();
      onPress();
    },
    [onPress],
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLButtonElement>) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onPress();
      }
    },
    [onPress],
  );

  return (
    <button
      type="button"
      onPointerDown={handlePointerDown}
      onKeyDown={handleKeyDown}
      aria-label={ariaLabel}
      style={{ touchAction: 'manipulation', WebkitTapHighlightColor: 'transparent' }}
      className={className}
    >
      {children}
    </button>
  );
});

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
  const subViewRef = useRef<HTMLElement>(null);
  const dragControls = useDragControls();

  // Native Android hardware/gesture back button handling:
  // 1) Close AI Assistant sheet first
  // 2) Close menu if open
  // 3) Return from any individual calculator directly to main Calculator screen
  // 4) Exit only when already on main Calculator screen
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

  // Atomic reducer state (zero stale closures during rapid multi-tap input)
  const [calc, dispatch] = useReducer(androidCalcReducer, INITIAL_CALC_STATE);
  const { expression, lastSubmitted, justEvaluated, errorMsg } = calc;
  const calcRef = useRef(calc);
  calcRef.current = calc;

  const displayScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = displayScrollRef.current;
    if (el) {
      el.scrollLeft = el.scrollWidth;
    }
  }, [expression, errorMsg]);

  const livePreview = useMemo(() => {
    const trimmed = expression.trim();
    if (!trimmed || trimmed === '0' || errorMsg) return null;
    const lastChar = trimmed[trimmed.length - 1];
    if (CALC_OPERATORS.has(lastChar) || lastChar === '(' || lastChar === '.') return null;
    // Skip redundant preview evaluation when expression is a plain single number
    if (/^\d+(\.\d+)?$/.test(trimmed)) return null;
    const res = evaluateExpression(trimmed);
    if (!res.ok) return null;
    return formatNumberDisplay(res.value, preferences.decimalPrecision, preferences.thousandsSeparator);
  }, [expression, errorMsg, preferences.decimalPrecision, preferences.thousandsSeparator]);

  const makeDigitHandler = useCallback(
    (digit: string) => () => {
      hapticTap();
      dispatch({ type: 'DIGIT', value: digit });
    },
    [],
  );

  const makeOperatorHandler = useCallback(
    (op: string) => () => {
      hapticTap();
      dispatch({ type: 'OPERATOR', value: op });
    },
    [],
  );

  const pressDigit = useMemo(
    () => ({
      '0': makeDigitHandler('0'),
      '00': makeDigitHandler('00'),
      '1': makeDigitHandler('1'),
      '2': makeDigitHandler('2'),
      '3': makeDigitHandler('3'),
      '4': makeDigitHandler('4'),
      '5': makeDigitHandler('5'),
      '6': makeDigitHandler('6'),
      '7': makeDigitHandler('7'),
      '8': makeDigitHandler('8'),
      '9': makeDigitHandler('9'),
      '.': makeDigitHandler('.'),
    }),
    [makeDigitHandler],
  );

  const pressOp = useMemo(
    () => ({
      '+': makeOperatorHandler('+'),
      '-': makeOperatorHandler('-'),
      '×': makeOperatorHandler('×'),
      '÷': makeOperatorHandler('÷'),
    }),
    [makeOperatorHandler],
  );

  const appendPercent = useCallback(() => {
    hapticTap();
    dispatch({ type: 'PERCENT' });
  }, []);

  const handleClear = useCallback(() => {
    hapticTap();
    dispatch({ type: 'CLEAR' });
  }, []);

  const handleBackspace = useCallback(() => {
    hapticTap();
    dispatch({ type: 'BACKSPACE' });
  }, []);

  const handleEquals = useCallback(() => {
    hapticTap();
    const current = calcRef.current;
    if (current.justEvaluated && !current.errorMsg) return;
    const trimmed = current.expression.trim();
    const res = evaluateExpression(trimmed);
    if (!res.ok) {
      dispatch({ type: 'SET_ERROR', message: res.error });
      return;
    }
    const formatted = formatNumberDisplay(res.value, preferences.decimalPrecision, preferences.thousandsSeparator);
    const plain = formatNumberDisplay(res.value, preferences.decimalPrecision, false);
    dispatch({ type: 'SET_RESULT', expression: trimmed, plain });
    addHistory({
      calculatorId: 'basic-general',
      calculatorName: 'General Calculator',
      category: 'basic',
      expression: trimmed,
      result: formatted,
    });
  }, [preferences.decimalPrecision, preferences.thousandsSeparator, addHistory]);

  const filteredFeatures = useMemo(() => {
    const q = featureSearch.trim().toLowerCase();
    if (!q) return ALL_FEATURES;
    return ALL_FEATURES.filter(
      (f) => f.label.toLowerCase().includes(q) || f.desc.toLowerCase().includes(q),
    );
  }, [featureSearch]);

  const captureCurrentScreenContext = useCallback((): ScreenContextSnapshot => {
    const currentCalc = calcRef.current;
    if (view === 'calc') {
      const evalCheck =
        currentCalc.expression &&
        currentCalc.expression !== '0' &&
        !CALC_OPERATORS.has(currentCalc.expression[currentCalc.expression.length - 1])
          ? evaluateExpression(currentCalc.expression.trim())
          : null;
      const computedResult =
        evalCheck && evalCheck.ok
          ? formatNumberDisplay(evalCheck.value, preferences.decimalPrecision, preferences.thousandsSeparator)
          : null;
      const fields = [
        `Current Expression: ${currentCalc.expression}`,
        ...(currentCalc.lastSubmitted ? [`Last Evaluated Expression: ${currentCalc.lastSubmitted}`] : []),
        ...(computedResult ? [`Calculated Result: ${computedResult}`] : []),
        ...(currentCalc.errorMsg ? [`Error Shown: ${currentCalc.errorMsg}`] : []),
      ];
      return {
        route: 'basic',
        pageName: 'Standard Calculator (Android)',
        activeHeading: 'Standard Arithmetic Calculator',
        activeSubTab: 'Standard Arithmetic',
        visibleFields: fields,
        visibleSummary: `Standard arithmetic calculator supporting AC, %, Backspace, ÷, ×, −, +, 00, decimal, and =. ${fields.join(' | ')}`,
      };
    }

    if (view !== 'more' && view !== 'ai') {
      const snap = captureScreenContext(view, null, subViewRef.current);
      return {
        ...snap,
        pageName: getPageDisplayName(view),
      };
    }

    return {
      route: 'home',
      pageName: 'AI Calculator Y (Android)',
      activeHeading: 'All Calculators Hub',
      activeSubTab: 'More Calculators',
      visibleFields: [],
      visibleSummary: 'Android app hub showing all 14 calculator categories.',
    };
  }, [view, preferences.decimalPrecision, preferences.thousandsSeparator]);

  const openAIWithCurrentContext = useCallback(() => {
    setCapturedContext(captureCurrentScreenContext());
    setAiOpen(true);
  }, [captureCurrentScreenContext]);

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
        <div
          key="android-ai-overlay-root"
          data-ai-overlay="true"
          className="fixed inset-0 z-50 flex flex-col justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="AI Assistant"
        >
          {/* Subtle translucent backdrop so the active calculator stays visible behind */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setAiOpen(false)}
            className="absolute inset-0 bg-black/25 backdrop-blur-[2px]"
          />

          {/* Compact draggable floating bottom sheet (~68% screen height) */}
          <motion.div
            initial={{ opacity: 0, y: '100%' }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 32, mass: 0.85 }}
            drag="y"
            dragControls={dragControls}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 320 }}
            dragElastic={{ top: 0.05, bottom: 0.25 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 100 || info.velocity.y > 480) {
                setAiOpen(false);
              }
            }}
            className={`relative z-10 flex h-[68dvh] max-h-[700px] min-h-[380px] w-full flex-col overflow-hidden rounded-t-3xl border-t pb-[env(safe-area-inset-bottom)] shadow-[0_-12px_40px_rgba(0,0,0,0.28)] backdrop-blur-xl ${
              isDark
                ? 'dark border-white/15 bg-[#060918]/92 text-slate-100'
                : 'border-slate-200/90 bg-white/94 text-[#172033]'
            }`}
          >
            {/* Draggable top handle */}
            <div
              onPointerDown={(e) => dragControls.start(e)}
              className="flex shrink-0 cursor-grab items-center justify-center py-2.5 active:cursor-grabbing"
              style={{ touchAction: 'none' }}
              aria-label="Drag to close AI Assistant"
            >
              <span
                className={`h-1.5 w-12 rounded-full ${
                  isDark ? 'bg-white/25' : 'bg-slate-300'
                }`}
              />
            </div>

            <div className="min-h-0 flex-1">
              <CalcFusionAIPage
                hideExamples
                enableVoice
                androidScreenContext={capturedContext}
                onRefreshContext={captureCurrentScreenContext}
                onClose={() => setAiOpen(false)}
              />
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );

  // Google Calculator-inspired Home Screen (Pure Black Dark Mode + Indian Tricolour Light Mode)
  if (view === 'calc') {
    const circleBase =
      'relative flex aspect-square w-full select-none items-center justify-center overflow-hidden rounded-full text-2xl font-medium transition-transform duration-75 ease-out active:scale-[0.91] focus:outline-none will-change-transform';
    const numBtn = isDark
      ? `${circleBase} border border-white/15 bg-white/[0.11] text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.22),0_4px_12px_rgba(0,0,0,0.4)] active:bg-white/[0.22]`
      : `${circleBase} border border-slate-200/90 bg-white/95 text-[#172033] shadow-[inset_0_1px_2px_rgba(255,255,255,0.95),0_4px_12px_rgba(23,32,51,0.08)] active:bg-slate-100`;
    const utilBtn = isDark
      ? `${circleBase} border border-white/20 bg-white/[0.17] text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.28)] active:bg-white/[0.28]`
      : `${circleBase} border border-emerald-600/20 bg-[#EAF6EE] text-[#138808] font-semibold shadow-[inset_0_1px_2px_rgba(255,255,255,0.9),0_4px_10px_rgba(19,136,8,0.10)] active:bg-emerald-100`;
    const opBtn = isDark
      ? `${circleBase} border border-[#FF9933]/35 bg-[#FF9933]/[0.18] text-[#FF9933] text-3xl font-semibold shadow-[inset_0_1px_1px_rgba(255,255,255,0.22)] active:bg-[#FF9933]/[0.32]`
      : `${circleBase} border border-[#FF9933]/40 bg-[#FFF3E6] text-[#C2410C] text-3xl font-semibold shadow-[inset_0_1px_2px_rgba(255,255,255,0.95),0_4px_10px_rgba(255,153,51,0.14)] active:bg-orange-100`;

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
            ref={displayScrollRef}
            className={`mt-1 overflow-x-auto whitespace-nowrap font-mono-num font-light tracking-tight ${
              errorMsg
                ? 'text-2xl text-rose-500'
                : expression.length > 15
                  ? `text-3xl ${isDark ? 'text-white' : 'text-[#172033]'}`
                  : expression.length > 11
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

        {/* High-Responsiveness Liquid Glass Circular Keypad */}
        <div className="relative z-10 mx-auto grid w-full max-w-[420px] grid-cols-4 gap-3 px-4 pb-20">
          <CalcKey onPress={handleClear} className={`${utilBtn} ${isDark ? 'text-rose-400' : 'text-rose-600'} font-semibold`}>AC</CalcKey>
          <CalcKey onPress={appendPercent} className={utilBtn}>%</CalcKey>
          <CalcKey onPress={handleBackspace} className={utilBtn} ariaLabel="Backspace"><Delete className="h-6 w-6" /></CalcKey>
          <CalcKey onPress={pressOp['÷']} className={opBtn}>÷</CalcKey>

          <CalcKey onPress={pressDigit['7']} className={numBtn}>7</CalcKey>
          <CalcKey onPress={pressDigit['8']} className={numBtn}>8</CalcKey>
          <CalcKey onPress={pressDigit['9']} className={numBtn}>9</CalcKey>
          <CalcKey onPress={pressOp['×']} className={opBtn}>×</CalcKey>

          <CalcKey onPress={pressDigit['4']} className={numBtn}>4</CalcKey>
          <CalcKey onPress={pressDigit['5']} className={numBtn}>5</CalcKey>
          <CalcKey onPress={pressDigit['6']} className={numBtn}>6</CalcKey>
          <CalcKey onPress={pressOp['-']} className={opBtn}>−</CalcKey>

          <CalcKey onPress={pressDigit['1']} className={numBtn}>1</CalcKey>
          <CalcKey onPress={pressDigit['2']} className={numBtn}>2</CalcKey>
          <CalcKey onPress={pressDigit['3']} className={numBtn}>3</CalcKey>
          <CalcKey onPress={pressOp['+']} className={opBtn}>+</CalcKey>

          <CalcKey onPress={pressDigit['00']} className={numBtn}>00</CalcKey>
          <CalcKey onPress={pressDigit['0']} className={numBtn}>0</CalcKey>
          <CalcKey onPress={pressDigit['.']} className={numBtn}>.</CalcKey>
          <CalcKey
            onPress={handleEquals}
            ariaLabel="Equals"
            className={`${circleBase} border border-white/30 bg-gradient-to-br from-[#FF9933] to-[#138808] text-3xl font-bold text-white shadow-[0_6px_20px_rgba(255,153,51,0.34)] active:brightness-95`}
          >
            =
          </CalcKey>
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
      <main ref={subViewRef} className="p-3 sm:p-5">{renderSubView()}</main>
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
