import { useCallback, useMemo, useState } from 'react';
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
  MoreVertical,
  Receipt,
  Search,
  Settings,
  Sigma,
  Sparkles,
  Star,
  TrendingUp,
  User,
  X,
} from 'lucide-react';
import { evaluateExpression } from '../calculators/basic';
import { useAppState } from '../hooks/useAppState';
import { useAuth } from '../hooks/useAuth';
import { formatNumberDisplay } from '../utils/format';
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
  const { addHistory, preferences } = useAppState();
  const { user } = useAuth();

  const [view, setView] = useState<AndroidView>('calc');
  const [menuOpen, setMenuOpen] = useState(false);
  const [featureSearch, setFeatureSearch] = useState('');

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
      case 'ai': return <CalcFusionAIPage />;
      case 'auth': return <AuthPage />;
      case 'favorites': return <FavoritesPage />;
      case 'history': return <HistoryPage />;
      case 'settings': return <SettingsPage />;
      case 'about': return <AboutPage />;
      default: return null;
    }
  };

  // Pure black Google Calculator-inspired Home Screen
  if (view === 'calc') {
    const circleBase =
      'flex aspect-square w-full select-none items-center justify-center rounded-full text-2xl font-medium transition-colors focus:outline-none active:brightness-125';
    const numBtn = `${circleBase} bg-[#1c1c1e] text-white`;
    const utilBtn = `${circleBase} bg-[#2c2c2e] text-white`;
    const opBtn = `${circleBase} bg-[#2c2c2e] text-[#FF8A24] text-3xl font-semibold`;

    return (
      <div className="flex min-h-[100dvh] w-full flex-col bg-black text-white pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
        {/* Top Navigation Bar */}
        <header className="relative flex h-14 shrink-0 items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <img src="/logo.jpg" alt="AI Calculator Y" className="h-7 w-7 rounded-lg bg-white p-0.5 object-cover" />
            <span className="text-sm font-bold tracking-tight text-white">AI Calculator Y</span>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setView('scientific')}
              className="flex h-10 w-10 items-center justify-center rounded-full text-neutral-300 active:bg-white/10"
              aria-label="Scientific Calculator"
            >
              <FlaskConical className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => setView('more')}
              className="flex h-10 w-10 items-center justify-center rounded-full text-neutral-300 active:bg-white/10"
              aria-label="All Calculators Grid"
            >
              <LayoutGrid className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              className="flex h-10 w-10 items-center justify-center rounded-full text-neutral-300 active:bg-white/10"
              aria-label="More menu"
            >
              <MoreVertical className="h-5 w-5" />
            </button>
          </div>

          {/* Three-dot dropdown menu */}
          <AnimatePresence>
            {menuOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
                <motion.div
                  initial={{ opacity: 0, y: -8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.96 }}
                  className="absolute right-3 top-12 z-50 w-48 overflow-hidden rounded-2xl border border-neutral-800 bg-[#1c1c1e] py-1.5 shadow-2xl"
                >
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
                        className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-neutral-100 active:bg-white/10"
                      >
                        <Icon className="h-4 w-4 text-[#FF8A24]" />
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
        <div className="flex flex-1 flex-col justify-end px-6 pb-5 text-right">
          {lastSubmitted && (
            <div className="truncate font-mono-num text-base text-neutral-500">
              {lastSubmitted} =
            </div>
          )}
          <div
            className={`mt-1 overflow-x-auto whitespace-nowrap font-mono-num font-light tracking-tight ${
              errorMsg
                ? 'text-2xl text-rose-400'
                : expression.length > 12
                  ? 'text-4xl text-white'
                  : 'text-6xl text-white'
            }`}
          >
            {errorMsg || expression}
          </div>
          <div className="mt-2 min-h-[28px] font-mono-num text-2xl text-neutral-400">
            {livePreview && !justEvaluated ? livePreview : ''}
          </div>
        </div>

        {/* Circular Google Calculator Keypad */}
        <div className="mx-auto grid w-full max-w-[420px] grid-cols-4 gap-3 px-4 pb-3">
          <motion.button whileTap={{ scale: 0.92 }} type="button" onClick={handleClear} className={`${utilBtn} text-rose-400 font-semibold`}>AC</motion.button>
          <motion.button whileTap={{ scale: 0.92 }} type="button" onClick={appendPercent} className={utilBtn}>%</motion.button>
          <motion.button whileTap={{ scale: 0.92 }} type="button" onClick={handleBackspace} className={utilBtn} aria-label="Backspace"><Delete className="h-6 w-6" /></motion.button>
          <motion.button whileTap={{ scale: 0.92 }} type="button" onClick={() => appendOperator('÷')} className={opBtn}>÷</motion.button>

          <motion.button whileTap={{ scale: 0.92 }} type="button" onClick={() => appendDigit('7')} className={numBtn}>7</motion.button>
          <motion.button whileTap={{ scale: 0.92 }} type="button" onClick={() => appendDigit('8')} className={numBtn}>8</motion.button>
          <motion.button whileTap={{ scale: 0.92 }} type="button" onClick={() => appendDigit('9')} className={numBtn}>9</motion.button>
          <motion.button whileTap={{ scale: 0.92 }} type="button" onClick={() => appendOperator('×')} className={opBtn}>×</motion.button>

          <motion.button whileTap={{ scale: 0.92 }} type="button" onClick={() => appendDigit('4')} className={numBtn}>4</motion.button>
          <motion.button whileTap={{ scale: 0.92 }} type="button" onClick={() => appendDigit('5')} className={numBtn}>5</motion.button>
          <motion.button whileTap={{ scale: 0.92 }} type="button" onClick={() => appendDigit('6')} className={numBtn}>6</motion.button>
          <motion.button whileTap={{ scale: 0.92 }} type="button" onClick={() => appendOperator('-')} className={opBtn}>−</motion.button>

          <motion.button whileTap={{ scale: 0.92 }} type="button" onClick={() => appendDigit('1')} className={numBtn}>1</motion.button>
          <motion.button whileTap={{ scale: 0.92 }} type="button" onClick={() => appendDigit('2')} className={numBtn}>2</motion.button>
          <motion.button whileTap={{ scale: 0.92 }} type="button" onClick={() => appendDigit('3')} className={numBtn}>3</motion.button>
          <motion.button whileTap={{ scale: 0.92 }} type="button" onClick={() => appendOperator('+')} className={opBtn}>+</motion.button>

          <motion.button whileTap={{ scale: 0.92 }} type="button" onClick={() => appendDigit('00')} className={numBtn}>00</motion.button>
          <motion.button whileTap={{ scale: 0.92 }} type="button" onClick={() => appendDigit('0')} className={numBtn}>0</motion.button>
          <motion.button whileTap={{ scale: 0.92 }} type="button" onClick={() => appendDigit('.')} className={numBtn}>.</motion.button>
          <motion.button
            whileTap={{ scale: 0.92 }}
            type="button"
            onClick={handleEquals}
            className={`${circleBase} bg-gradient-to-br from-[#FF8A24] to-[#138A45] text-3xl font-bold text-white shadow-lg`}
          >
            =
          </motion.button>
        </div>

        {/* Bottom Visible AI Assistant Button (never auto-opens on launch!) */}
        <div className="mx-auto w-full max-w-[420px] px-4 pb-3 pt-1">
          <button
            type="button"
            onClick={() => setView('ai')}
            className="flex w-full items-center justify-between rounded-full border border-neutral-800 bg-[#141416] px-4 py-3 text-left active:bg-[#1f1f24]"
          >
            <div className="flex items-center gap-3">
              <img src="/logo.jpg" alt="AI Calculator Y" className="h-8 w-8 rounded-full bg-white p-0.5 object-cover" />
              <div>
                <div className="text-sm font-bold text-white">AI Assistant</div>
                <div className="text-[11px] text-emerald-400">AI Calculator Y • Ready</div>
              </div>
            </div>
            <Sparkles className="h-5 w-5 text-[#FF8A24]" />
          </button>
        </div>
      </div>
    );
  }

  // Organized "More" Calculators Hub
  if (view === 'more') {
    return (
      <div className="min-h-[100dvh] w-full bg-black text-white pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-neutral-900 bg-black/95 px-4 backdrop-blur">
          <button type="button" onClick={() => setView('calc')} className="flex h-9 w-9 items-center justify-center rounded-full active:bg-white/10">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <h1 className="text-base font-bold">More Calculators</h1>
        </header>

        <div className="space-y-4 p-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-500" />
            <input
              type="text"
              value={featureSearch}
              onChange={(e) => setFeatureSearch(e.target.value)}
              placeholder="Search all 14 calculator categories..."
              className="w-full rounded-2xl border border-neutral-800 bg-[#1c1c1e] py-3 pl-10 pr-9 text-sm text-white placeholder:text-neutral-500 focus:border-[#FF8A24] focus:outline-none"
            />
            {featureSearch && (
              <button type="button" onClick={() => setFeatureSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400">
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            {filteredFeatures.map((f) => {
              const Icon = f.icon;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setView(f.id)}
                  className="flex flex-col items-start rounded-2xl border border-neutral-800 bg-[#141416] p-4 text-left active:bg-[#1c1c1e]"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/5" style={{ color: f.color }}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="mt-3 text-sm font-bold text-white">{f.label}</div>
                  <div className="mt-0.5 text-[11px] leading-snug text-neutral-400">{f.desc}</div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // Dedicated sub-view reusing the existing real calculator, AI & account pages
  return (
    <div className="dark min-h-[100dvh] w-full bg-[#060918] text-slate-100 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-white/10 bg-[#060918]/95 px-4 backdrop-blur">
        <button
          type="button"
          onClick={() => setView('calc')}
          className="inline-flex items-center gap-2 rounded-full px-2 py-1 text-sm font-semibold text-white active:bg-white/10"
        >
          <ArrowLeft className="h-5 w-5" />
          Calculator
        </button>
        <button
          type="button"
          onClick={() => setView('more')}
          className="flex h-9 w-9 items-center justify-center rounded-full text-slate-300 active:bg-white/10"
          aria-label="More calculators"
        >
          <LayoutGrid className="h-5 w-5" />
        </button>
      </header>
      <div className="p-3 sm:p-5">{renderSubView()}</div>
    </div>
  );
}
