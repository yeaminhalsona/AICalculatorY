import { ArrowLeft, CheckCircle2, Clock } from 'lucide-react';
import { getCategoryById } from '../data/catalog';
import { useAppState } from '../hooks/useAppState';
import type { CategoryMeta } from '../types/calculator';
import { CategoryIcon } from '../components/CategoryIcon';

const PLANNED_TOOLS: Record<CategoryMeta['id'], string[]> = {
  basic: [],
  scientific: [
    'sin, cos, tan & inverse trigonometry',
    'log and ln logarithms',
    'Square root, cube root & arbitrary powers',
    'Factorial (n!), Pi (π) & Euler’s number (e)',
    'DEG / RAD / GRAD angle modes',
    'Nested parentheses & scientific notation',
  ],
  finance: [
    'Loan & EMI Calculator with amortization breakdown',
    'SIP & SIP Step-up Calculator',
    'FD & RD maturity calculators',
    'Compound & Simple Interest calculators',
    'Retirement & Inflation calculators',
    'Investment Return (CAGR) calculator',
  ],
  tax: [
    'GST Calculator (Add / Remove GST)',
    'CGST, SGST & IGST split breakdown',
    'VAT Calculator',
    'Discount Calculator',
    'Profit & Loss Calculator',
  ],
  converters: [
    'Length, Area & Volume',
    'Weight & Density',
    'Temperature (C / F / K)',
    'Speed, Time & Angle',
    'Pressure, Power & Energy',
    'Data Storage (B, KB, MB, GB, TB, KiB, MiB)',
  ],
  science: [
    'Speed, Distance & Time',
    'Force, Work, Power & Energy',
    'Density & Pressure',
    "Ohm's Law (Voltage, Current, Resistance)",
  ],
  mathematics: [
    'Matrix Add, Subtract, Multiply & Transpose',
    'Matrix Determinant, Inverse & Adjoint',
    'Linear & Quadratic Equation Solvers',
    'Statistics: Mean, Median, Mode, Variance & Std Dev',
  ],
  health: [
    'BMI Calculator with healthy range notes',
    'BMR & Daily Calorie (TDEE) Calculator',
    'Ideal Weight & Body Fat Estimator',
    'Appropriate medical & wellness disclaimers',
  ],
  daily: [
    'Age & Date Difference Calculators',
    'Time Duration Calculator',
    'Fuel Cost & Mileage Calculators',
    'Electricity Bill Estimator',
    'Percentage Increase/Decrease & Number Base Converter',
  ],
  currency: [
    'INR, USD, EUR, GBP, JPY, AED & 30+ global currencies',
    'Live exchange-rate API integration',
    'Last updated timestamp badge',
    'Explicit offline/fallback rate indicator (never faking live rates)',
  ],
  construction: [],
  education: [],
  business: [],
  automobile: [],
};

export function CategoryPlaceholderPage({ categoryId }: { categoryId: CategoryMeta['id'] }) {
  const { navigate } = useAppState();
  const cat = getCategoryById(categoryId);
  if (!cat) return null;

  const tools = PLANNED_TOOLS[categoryId] ?? [];

  return (
    <div className="max-w-3xl space-y-6 pb-10">
      <button
        type="button"
        onClick={() => navigate('home')}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] transition hover:text-violet-400"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Dashboard
      </button>

      <div className="glass-panel relative overflow-hidden rounded-3xl p-6 sm:p-8">
        <div
          className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${cat.gradient} opacity-50`}
        />
        <div className="relative z-10">
          <div className="flex flex-wrap items-center gap-3">
            <div
              className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/15 bg-white/10"
              style={{ color: cat.accentColor }}
            >
              <CategoryIcon name={cat.icon} className="h-6 w-6" />
            </div>
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-400 ring-1 ring-amber-500/30">
                <Clock className="h-3 w-3" />
                Coming Soon · Phase {cat.phase}
              </span>
              <h1 className="mt-1 text-2xl font-extrabold text-[var(--text-primary)]">
                {cat.title}
              </h1>
            </div>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-[var(--text-secondary)]">
            {cat.description} To maintain zero fake calculations and verified accuracy, this
            module is queued for incremental development in <strong>Phase {cat.phase}</strong>.
          </p>

          <div className="mt-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-input)] p-5">
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Planned Calculators & Features
            </h2>
            <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {tools.map((tool) => (
                <li key={tool} className="flex items-start gap-2 text-xs text-[var(--text-primary)]">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-violet-400" />
                  <span>{tool}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => navigate('basic', 'general')}
              className="accent-gradient rounded-xl px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:brightness-110"
            >
              Use Live Basic Calculator
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
