import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Copy,
  Flame,
  Keyboard,
  ShieldCheck,
  Sparkles,
  Star,
  Zap,
} from 'lucide-react';
import { CALCULATORS, CATEGORIES, getCalculatorById } from '../data/catalog';
import { useAppState } from '../hooks/useAppState';
import { BasicCalculatorWidget } from '../components/calculators/BasicCalculatorWidget';
import { CategoryIcon } from '../components/CategoryIcon';
import { BrandLogo } from '../components/BrandLogo';

interface EvaluatedSnapshot {
  id: number;
  expression: string;
  result: string;
  rawValue: number;
  steps: string[];
}

function buildAccurateSteps(expression: string, result: string): string[] {
  const clean = expression.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').trim();
  const steps: string[] = [`Parse expression: ${expression}`];

  if (clean.includes('(') && clean.includes(')')) {
    steps.push('Evaluate expressions inside parentheses ( ) first.');
  }
  if (clean.includes('%')) {
    steps.push('Apply percentage conversion (divide by 100, or relative % for + / −).');
  }
  if (clean.includes('*') || clean.includes('/')) {
    steps.push('Perform multiplication (×) and division (÷) from left to right.');
  }
  if (/[0-9)%]\s*[+-]/.test(clean)) {
    steps.push('Perform addition (+) and subtraction (−) from left to right.');
  }
  steps.push(`Verified result: ${expression} = ${result}`);
  return steps;
}

export function HomePage() {
  const { navigate, recents, isFavorite, toggleFavorite, setSearchOpen, copyWithFeedback } =
    useAppState();

  const [solution, setSolution] = useState<EvaluatedSnapshot | null>(null);

  const popularCalcs = CALCULATORS.filter((c) => c.popular);
  const recentCalcs = recents
    .map((id) => getCalculatorById(id))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  const quickShortcuts = [
    { label: 'Percentage', route: 'basic' as const, subTab: 'percentage', icon: 'Percent' },
    { label: 'Fraction', route: 'basic' as const, subTab: 'fraction', icon: 'Divide' },
    { label: 'Average', route: 'basic' as const, subTab: 'average', icon: 'BarChart3' },
    { label: 'Ratio', route: 'basic' as const, subTab: 'ratio', icon: 'Scale' },
  ];

  const handleEvaluated = (payload: { expression: string; result: string; rawValue: number }) => {
    setSolution({
      id: Date.now(),
      expression: payload.expression,
      result: payload.result,
      rawValue: payload.rawValue,
      steps: buildAccurateSteps(payload.expression, payload.result),
    });
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Main Two-Column Approved Homepage Layout */}
      <section className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* LEFT COLUMN: Standard Calculator + Solution & Steps */}
        <div className="space-y-5 lg:col-span-5">
          <BasicCalculatorWidget onEvaluated={handleEvaluated} />

          {/* Solution & Steps Panel */}
          <div className="glass-panel overflow-hidden rounded-3xl p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CheckCircle2
                  className={`h-4 w-4 ${
                    solution ? 'text-emerald-500' : 'text-[var(--text-muted)]'
                  }`}
                />
                <h2 className="text-sm font-bold text-[var(--text-primary)]">
                  Solution &amp; Steps
                </h2>
              </div>
              {solution && (
                <button
                  type="button"
                  onClick={() => copyWithFeedback(solution.result, 'Copied final answer')}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-[var(--text-secondary)] transition hover:border-emerald-500/40 hover:text-[var(--text-primary)]"
                >
                  <Copy className="h-3 w-3" />
                  Copy
                </button>
              )}
            </div>

            <AnimatePresence mode="wait">
              {solution ? (
                <motion.div
                  key={solution.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.22 }}
                  className="mt-4 space-y-3"
                >
                  <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-3.5">
                    <div className="text-[10.5px] font-semibold uppercase tracking-wider text-emerald-500">
                      Final Answer
                    </div>
                    <div className="mt-0.5 font-mono-num text-xs text-[var(--text-secondary)]">
                      {solution.expression} =
                    </div>
                    <motion.div
                      initial={{ scale: 0.96 }}
                      animate={{ scale: 1 }}
                      transition={{ duration: 0.2 }}
                      className="mt-0.5 break-all font-mono-num text-2xl font-extrabold text-[var(--text-primary)]"
                    >
                      {solution.result}
                    </motion.div>
                  </div>

                  <ol className="space-y-1.5 pl-1">
                    {solution.steps.map((step, idx) => (
                      <li
                        key={step}
                        className="flex items-start gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-white/[0.03] px-3 py-2 text-xs text-[var(--text-secondary)]"
                      >
                        <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-[10px] font-bold text-emerald-500">
                          {idx + 1}
                        </span>
                        <span className="leading-relaxed">{step}</span>
                      </li>
                    ))}
                  </ol>
                </motion.div>
              ) : (
                <motion.p
                  key="empty"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="mt-3 text-xs leading-relaxed text-[var(--text-muted)]"
                >
                  Perform any calculation with <strong>=</strong> to view the verified step-by-step evaluation order and final answer here.
                </motion.p>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* RIGHT COLUMN: Compact AI Calculator Y Hero + Highlights + Quick Categories */}
        <div className="space-y-6 lg:col-span-7">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="glass-panel relative overflow-hidden rounded-3xl p-6 sm:p-7"
          >
            <div className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full bg-emerald-500/15 blur-3xl dark:bg-violet-600/20" />
            <div className="pointer-events-none absolute -bottom-20 -left-16 h-48 w-48 rounded-full bg-orange-400/15 blur-3xl dark:bg-blue-500/15" />

            <div className="relative z-10">
              <BrandLogo size="lg" />

              <h1 className="mt-4 text-2xl font-extrabold leading-tight tracking-tight text-[var(--text-primary)] sm:text-3xl">
                AI Calculator <span className="tricolour-text">Y</span>
              </h1>

              <p className="mt-1.5 text-sm font-medium text-[var(--text-secondary)]">
                All Calculations in One Place — fast, verified, and assisted by Gemini AI.
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    document
                      .getElementById('calculator-categories')
                      ?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="accent-gradient calc-key inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white shadow-lg transition hover:-translate-y-0.5 hover:brightness-110"
                >
                  Explore Calculators
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setSearchOpen(true)}
                  className="calc-key inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-white/5 px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] transition hover:border-orange-400/50 hover:bg-white/10"
                >
                  <Keyboard className="h-4 w-4 text-orange-500" />
                  Search (Ctrl+K)
                </button>
              </div>

              {/* Compact Feature Highlights */}
              <div className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <div className="rounded-2xl border border-[var(--border-subtle)] bg-white/[0.03] p-3">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                    <ShieldCheck className="h-4 w-4 text-emerald-500" />
                    Zero eval()
                  </div>
                  <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                    Safe PEMDAS expression parser.
                  </p>
                </div>
                <div className="rounded-2xl border border-[var(--border-subtle)] bg-white/[0.03] p-3">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                    <Zap className="h-4 w-4 text-orange-500" />
                    Instant Offline
                  </div>
                  <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                    Local history &amp; favourites saved.
                  </p>
                </div>
                <div className="rounded-2xl border border-[var(--border-subtle)] bg-white/[0.03] p-3">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                    <Sparkles className="h-4 w-4 text-emerald-500" />
                    14 Categories
                  </div>
                  <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                    Plus live Gemini AI help.
                  </p>
                </div>
              </div>

              {/* Quick Access Shortcuts */}
              <div className="mt-5 flex flex-wrap gap-2">
                {quickShortcuts.map((sc) => (
                  <button
                    key={sc.label}
                    type="button"
                    onClick={() => navigate(sc.route, sc.subTab)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition hover:border-emerald-500/40 hover:bg-emerald-500/10"
                  >
                    <CategoryIcon name={sc.icon} className="h-3.5 w-3.5 text-emerald-500" />
                    {sc.label}
                  </button>
                ))}
              </div>
            </div>
          </motion.div>

          {/* Top Featured Category Cards inside Right Column */}
          <div id="calculator-categories" className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            {CATEGORIES.slice(0, 6).map((cat, idx) => (
              <motion.button
                key={cat.id}
                type="button"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, delay: idx * 0.03 }}
                onClick={() => navigate(cat.id)}
                className="glass-panel group relative overflow-hidden rounded-2xl p-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-500/45"
              >
                <div className="flex items-start justify-between gap-2">
                  <div
                    className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-white/10"
                    style={{ color: cat.accentColor }}
                  >
                    <CategoryIcon name={cat.icon} className="h-5 w-5" />
                  </div>
                  <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-500">
                    {cat.badgeText ?? 'Live'}
                  </span>
                </div>
                <h3 className="mt-3 text-sm font-bold text-[var(--text-primary)]">
                  {cat.title}
                </h3>
                <p className="mt-1 line-clamp-2 text-[11.5px] leading-relaxed text-[var(--text-secondary)]">
                  {cat.description}
                </p>
              </motion.button>
            ))}
          </div>
        </div>
      </section>

      {/* Remaining Calculator Categories */}
      <section>
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              More Calculator Categories
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Explore all 14 specialized calculation domains.
            </p>
          </div>
          <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-500">
            All 14 Live
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CATEGORIES.slice(6).map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => navigate(cat.id)}
              className="glass-panel group rounded-2xl p-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-500/45"
            >
              <div className="flex items-start justify-between gap-2">
                <div
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-white/10"
                  style={{ color: cat.accentColor }}
                >
                  <CategoryIcon name={cat.icon} className="h-5 w-5" />
                </div>
                <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-500">
                  Live
                </span>
              </div>
              <h3 className="mt-3 text-sm font-bold text-[var(--text-primary)]">
                {cat.title}
              </h3>
              <p className="mt-1 line-clamp-2 text-[11.5px] leading-relaxed text-[var(--text-secondary)]">
                {cat.description}
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* Recently Used & Popular */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="glass-panel rounded-2xl p-5">
          <div className="mb-4 flex items-center gap-2">
            <Clock className="h-4 w-4 text-sky-500" />
            <h2 className="text-sm font-bold text-[var(--text-primary)]">
              Recently Used Calculators
            </h2>
          </div>
          {recentCalcs.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)]">
              Open any calculator to build your recent list.
            </p>
          ) : (
            <div className="space-y-2">
              {recentCalcs.slice(0, 5).map((calc) => (
                <button
                  key={calc.id}
                  type="button"
                  onClick={() => navigate(calc.route, calc.subTab)}
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-white/[0.02] px-3.5 py-2.5 text-left transition hover:border-emerald-500/35 hover:bg-emerald-500/8"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-500/15 text-sky-500">
                      <CategoryIcon name={calc.icon} className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold text-[var(--text-primary)]">
                        {calc.name}
                      </div>
                      <div className="truncate text-[11px] text-[var(--text-muted)]">
                        {calc.shortDescription}
                      </div>
                    </div>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <div className="mb-4 flex items-center gap-2">
            <Flame className="h-4 w-4 text-orange-500" />
            <h2 className="text-sm font-bold text-[var(--text-primary)]">
              Popular Calculators
            </h2>
          </div>
          <div className="space-y-2">
            {popularCalcs.slice(0, 5).map((calc) => {
              const fav = isFavorite(calc.id);
              return (
                <div
                  key={calc.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-white/[0.02] px-3.5 py-2.5 transition hover:border-emerald-500/35 hover:bg-emerald-500/8"
                >
                  <button
                    type="button"
                    onClick={() => navigate(calc.route, calc.subTab)}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-500">
                      <CategoryIcon name={calc.icon} className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-xs font-semibold text-[var(--text-primary)]">
                          {calc.name}
                        </span>
                        <span className="rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[9.5px] font-semibold text-emerald-500">
                          Live
                        </span>
                      </div>
                      <div className="truncate text-[11px] text-[var(--text-muted)]">
                        {calc.shortDescription}
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleFavorite(calc.id)}
                    className="rounded-lg p-1.5 hover:bg-white/10"
                    aria-label={fav ? 'Remove favorite' : 'Add favorite'}
                  >
                    <Star
                      className={`h-3.5 w-3.5 ${
                        fav ? 'fill-amber-400 text-amber-400' : 'text-[var(--text-muted)]'
                      }`}
                    />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
