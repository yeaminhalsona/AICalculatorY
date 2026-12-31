import { useState } from 'react';
import { Copy, Star } from 'lucide-react';
import {
  calculateAverage,
  calculateCube,
  calculateFractions,
  calculateSquare,
  parseNumberList,
  percentChange,
  percentOf,
  simplifyFraction,
  simplifyRatio,
  solveProportion,
  whatPercentIs,
  type FractionOp,
} from '../../calculators/basic';
import { useAppState } from '../../hooks/useAppState';
import { formatNumberDisplay } from '../../utils/format';

export type BasicToolId = 'percentage' | 'ratio' | 'average' | 'fraction' | 'square' | 'cube';

const inputClass =
  'w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3.5 py-2.5 font-mono-num text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-violet-500/60 focus:outline-none focus:ring-2 focus:ring-violet-500/20';

const labelClass = 'mb-1.5 block text-xs font-medium text-[var(--text-secondary)]';

function ToolHeader({
  calcId,
  title,
  subtitle,
}: {
  calcId: string;
  title: string;
  subtitle: string;
}) {
  const { isFavorite, toggleFavorite } = useAppState();
  const fav = isFavorite(calcId);

  return (
    <div className="mb-5 flex items-start justify-between gap-3">
      <div>
        <h3 className="text-lg font-bold text-[var(--text-primary)]">{title}</h3>
        <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{subtitle}</p>
      </div>
      <button
        type="button"
        onClick={() => toggleFavorite(calcId)}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-white/5 transition hover:border-amber-400/40"
        aria-label={fav ? 'Remove from favorites' : 'Add to favorites'}
      >
        <Star className={`h-4 w-4 ${fav ? 'fill-amber-400 text-amber-400' : 'text-[var(--text-muted)]'}`} />
      </button>
    </div>
  );
}

function ResultCard({
  label,
  value,
  breakdown,
}: {
  label: string;
  value: string;
  breakdown?: string;
}) {
  const { copyWithFeedback } = useAppState();
  return (
    <div className="mt-5 flex items-center justify-between gap-4 rounded-2xl border border-violet-500/25 bg-gradient-to-br from-violet-500/12 via-indigo-500/8 to-blue-500/10 p-4">
      <div className="min-w-0">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-violet-400">
          {label}
        </div>
        <div className="mt-1 break-all font-mono-num text-2xl font-bold text-[var(--text-primary)]">
          {value}
        </div>
        {breakdown && (
          <p className="mt-1 text-xs text-[var(--text-secondary)]">{breakdown}</p>
        )}
      </div>
      <button
        type="button"
        onClick={() => copyWithFeedback(value, 'Result copied')}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-white/5 text-[var(--text-secondary)] transition hover:border-violet-500/40 hover:text-[var(--text-primary)]"
        aria-label="Copy result"
      >
        <Copy className="h-4 w-4" />
      </button>
    </div>
  );
}

export function PercentageCalculator() {
  const { addHistory, preferences } = useAppState();
  const [mode, setMode] = useState<'of' | 'is' | 'change'>('of');
  const [a, setA] = useState('15');
  const [b, setB] = useState('240');
  const [output, setOutput] = useState<{ label: string; value: string; breakdown: string } | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const run = (e: React.FormEvent) => {
    e.preventDefault();
    const numA = Number(a);
    const numB = Number(b);
    if (!Number.isFinite(numA) || !Number.isFinite(numB)) {
      setErr('Please enter valid numbers.');
      return;
    }
    setErr(null);

    if (mode === 'of') {
      const val = percentOf(numA, numB);
      const formatted = formatNumberDisplay(val, preferences.decimalPrecision, preferences.thousandsSeparator);
      const breakdown = `(${numA} ÷ 100) × ${numB} = ${formatted}`;
      setOutput({ label: `${numA}% of ${numB}`, value: formatted, breakdown });
      addHistory({
        calculatorId: 'basic-percentage',
        calculatorName: 'Percentage Calculator',
        category: 'basic',
        expression: `${numA}% of ${numB}`,
        result: formatted,
      });
    } else if (mode === 'is') {
      const res = whatPercentIs(numA, numB);
      if (!res.ok) {
        setErr(res.error);
        setOutput(null);
        return;
      }
      const formatted = `${formatNumberDisplay(res.value, 6, preferences.thousandsSeparator)}%`;
      setOutput({
        label: `${numA} as % of ${numB}`,
        value: formatted,
        breakdown: `(${numA} ÷ ${numB}) × 100 = ${formatted}`,
      });
      addHistory({
        calculatorId: 'basic-percentage',
        calculatorName: 'Percentage Calculator',
        category: 'basic',
        expression: `${numA} of ${numB} (%)`,
        result: formatted,
      });
    } else {
      const res = percentChange(numA, numB);
      if (!res.ok) {
        setErr(res.error);
        setOutput(null);
        return;
      }
      const formatted = `${res.value > 0 ? '+' : ''}${formatNumberDisplay(res.value, 6, preferences.thousandsSeparator)}%`;
      setOutput({
        label: `Percentage ${res.direction === 'decrease' ? 'Decrease' : 'Increase'}`,
        value: formatted,
        breakdown: `From ${numA} to ${numB} (${numB - numA >= 0 ? '+' : ''}${numB - numA})`,
      });
      addHistory({
        calculatorId: 'basic-percentage',
        calculatorName: 'Percentage Calculator',
        category: 'basic',
        expression: `% change ${numA} → ${numB}`,
        result: formatted,
      });
    }
  };

  return (
    <div className="glass-panel rounded-3xl p-6">
      <ToolHeader
        calcId="basic-percentage"
        title="Percentage Calculator"
        subtitle="Solve percentage of a value, portion ratio, or percentage change."
      />

      <div className="mb-5 grid grid-cols-3 gap-2 rounded-xl bg-[var(--bg-input)] p-1">
        {[
          { id: 'of', label: 'X% of Y' },
          { id: 'is', label: 'X is % of Y' },
          { id: 'change', label: '% Change' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setMode(item.id as 'of' | 'is' | 'change');
              setOutput(null);
              setErr(null);
            }}
            className={`rounded-lg py-2 text-xs font-semibold transition ${
              mode === item.id
                ? 'accent-gradient text-white shadow'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <form onSubmit={run} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass}>
              {mode === 'of' ? 'Percentage (X%)' : mode === 'is' ? 'Part Value (X)' : 'From Value'}
            </label>
            <input
              type="number"
              step="any"
              value={a}
              onChange={(e) => setA(e.target.value)}
              className={inputClass}
              required
            />
          </div>
          <div>
            <label className={labelClass}>
              {mode === 'change' ? 'To Value' : 'Total Value (Y)'}
            </label>
            <input
              type="number"
              step="any"
              value={b}
              onChange={(e) => setB(e.target.value)}
              className={inputClass}
              required
            />
          </div>
        </div>
        {err && <p className="text-xs font-medium text-rose-400">{err}</p>}
        <button
          type="submit"
          className="accent-gradient w-full rounded-xl py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:brightness-110"
        >
          Calculate Percentage
        </button>
      </form>

      {output && <ResultCard label={output.label} value={output.value} breakdown={output.breakdown} />}
    </div>
  );
}

export function RatioCalculator() {
  const { addHistory } = useAppState();
  const [a, setA] = useState('16');
  const [b, setB] = useState('24');
  const [c, setC] = useState('10');
  const [result, setResult] = useState<{ simplified: string; proportion: string | null; decimal: string } | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const run = (e: React.FormEvent) => {
    e.preventDefault();
    const numA = Number(a);
    const numB = Number(b);
    const simp = simplifyRatio(numA, numB);
    if (!simp.ok) {
      setErr(simp.error);
      setResult(null);
      return;
    }
    setErr(null);

    const numC = c.trim() !== '' ? Number(c) : NaN;
    let proportion: string | null = null;
    if (Number.isFinite(numC)) {
      const prop = solveProportion(numA, numB, numC);
      if (prop.ok) {
        proportion = `${numA}:${numB} = ${numC}:${prop.d}`;
      }
    }

    const simplifiedStr = `${simp.a} : ${simp.b}`;
    setResult({
      simplified: simplifiedStr,
      proportion,
      decimal: String(simp.decimal),
    });

    addHistory({
      calculatorId: 'basic-ratio',
      calculatorName: 'Ratio Calculator',
      category: 'basic',
      expression: `${numA} : ${numB}`,
      result: simplifiedStr,
    });
  };

  return (
    <div className="glass-panel rounded-3xl p-6">
      <ToolHeader
        calcId="basic-ratio"
        title="Ratio Calculator"
        subtitle="Simplify ratios to lowest terms and optionally solve proportions (A : B = C : D)."
      />
      <form onSubmit={run} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className={labelClass}>Term A</label>
            <input type="number" step="any" value={a} onChange={(e) => setA(e.target.value)} className={inputClass} required />
          </div>
          <div>
            <label className={labelClass}>Term B</label>
            <input type="number" step="any" value={b} onChange={(e) => setB(e.target.value)} className={inputClass} required />
          </div>
          <div>
            <label className={labelClass}>Term C (optional)</label>
            <input type="number" step="any" value={c} onChange={(e) => setC(e.target.value)} placeholder="Solve D" className={inputClass} />
          </div>
        </div>
        {err && <p className="text-xs font-medium text-rose-400">{err}</p>}
        <button type="submit" className="accent-gradient w-full rounded-xl py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:brightness-110">
          Simplify Ratio
        </button>
      </form>
      {result && (
        <ResultCard
          label="Simplified Ratio"
          value={result.simplified}
          breakdown={`Decimal ratio: ${result.decimal}${result.proportion ? ` · Proportion: ${result.proportion}` : ''}`}
        />
      )}
    </div>
  );
}

export function AverageCalculator() {
  const { addHistory, preferences } = useAppState();
  const [raw, setRaw] = useState('12, 18, 24, 30, 42');
  const [stats, setStats] = useState<ReturnType<typeof calculateAverage> | null>(null);

  const run = (e: React.FormEvent) => {
    e.preventDefault();
    const nums = parseNumberList(raw);
    const res = calculateAverage(nums);
    setStats(res);
    if (res.ok) {
      const meanStr = formatNumberDisplay(res.data.mean, preferences.decimalPrecision, preferences.thousandsSeparator);
      addHistory({
        calculatorId: 'basic-average',
        calculatorName: 'Average Calculator',
        category: 'basic',
        expression: `avg(${nums.length} numbers)`,
        result: meanStr,
      });
    }
  };

  return (
    <div className="glass-panel rounded-3xl p-6">
      <ToolHeader
        calcId="basic-average"
        title="Average Calculator"
        subtitle="Enter numbers separated by commas, spaces, or new lines."
      />
      <form onSubmit={run} className="space-y-4">
        <div>
          <label className={labelClass}>Number Set</label>
          <textarea
            rows={3}
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
            placeholder="e.g. 10, 20, 30, 40"
            className={inputClass}
          />
        </div>
        <button type="submit" className="accent-gradient w-full rounded-xl py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:brightness-110">
          Calculate Average
        </button>
      </form>

      {stats && !stats.ok && <p className="mt-3 text-xs font-medium text-rose-400">{stats.error}</p>}
      {stats && stats.ok && (
        <>
          <ResultCard
            label="Arithmetic Mean"
            value={formatNumberDisplay(stats.data.mean, preferences.decimalPrecision, preferences.thousandsSeparator)}
            breakdown={`Sum (${stats.data.sum}) ÷ Count (${stats.data.count})`}
          />
          <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {[
              { label: 'Sum', val: stats.data.sum },
              { label: 'Count', val: stats.data.count },
              { label: 'Min', val: stats.data.min },
              { label: 'Max', val: stats.data.max },
            ].map((item) => (
              <div key={item.label} className="rounded-xl border border-[var(--border-subtle)] bg-white/[0.03] p-3">
                <div className="text-[11px] text-[var(--text-muted)]">{item.label}</div>
                <div className="mt-0.5 font-mono-num text-sm font-bold text-[var(--text-primary)]">
                  {formatNumberDisplay(item.val, 6, preferences.thousandsSeparator)}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export function FractionCalculator() {
  const { addHistory } = useAppState();
  const [n1, setN1] = useState('3');
  const [d1, setD1] = useState('4');
  const [op, setOp] = useState<FractionOp>('+');
  const [n2, setN2] = useState('2');
  const [d2, setD2] = useState('5');
  const [out, setOut] = useState<ReturnType<typeof calculateFractions> | null>(null);

  const run = (e: React.FormEvent) => {
    e.preventDefault();
    const res = calculateFractions(Number(n1), Number(d1), op, Number(n2), Number(d2));
    setOut(res);
    if (res.ok) {
      addHistory({
        calculatorId: 'basic-fraction',
        calculatorName: 'Fraction Calculator',
        category: 'basic',
        expression: `${n1}/${d1} ${op} ${n2}/${d2}`,
        result: res.data.simplified,
      });
    }
  };

  const handleSimplifyFirst = () => {
    const res = simplifyFraction(Number(n1), Number(d1));
    setOut(res);
  };

  return (
    <div className="glass-panel rounded-3xl p-6">
      <ToolHeader
        calcId="basic-fraction"
        title="Fraction Calculator"
        subtitle="Add, subtract, multiply, divide, and reduce fractions to simplest & mixed form."
      />
      <form onSubmit={run} className="space-y-4">
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
          <div className="space-y-2">
            <input type="number" step="1" value={n1} onChange={(e) => setN1(e.target.value)} className={`${inputClass} text-center`} placeholder="Num" aria-label="First numerator" required />
            <div className="h-px w-full bg-[var(--border-strong)]" />
            <input type="number" step="1" value={d1} onChange={(e) => setD1(e.target.value)} className={`${inputClass} text-center`} placeholder="Den" aria-label="First denominator" required />
          </div>

          <select
            value={op}
            onChange={(e) => setOp(e.target.value as FractionOp)}
            className="h-12 w-14 rounded-xl border border-violet-500/35 bg-violet-500/15 text-center font-mono text-lg font-bold text-violet-300 focus:outline-none"
            aria-label="Fraction operator"
          >
            <option value="+">+</option>
            <option value="-">−</option>
            <option value="*">×</option>
            <option value="/">÷</option>
          </select>

          <div className="space-y-2">
            <input type="number" step="1" value={n2} onChange={(e) => setN2(e.target.value)} className={`${inputClass} text-center`} placeholder="Num" aria-label="Second numerator" required />
            <div className="h-px w-full bg-[var(--border-strong)]" />
            <input type="number" step="1" value={d2} onChange={(e) => setD2(e.target.value)} className={`${inputClass} text-center`} placeholder="Den" aria-label="Second denominator" required />
          </div>
        </div>

        <div className="flex gap-2.5">
          <button type="submit" className="accent-gradient flex-1 rounded-xl py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:brightness-110">
            Calculate Fraction
          </button>
          <button
            type="button"
            onClick={handleSimplifyFirst}
            className="rounded-xl border border-[var(--border-strong)] bg-white/5 px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)] transition hover:bg-white/10"
          >
            Simplify 1st
          </button>
        </div>
      </form>

      {out && !out.ok && <p className="mt-3 text-xs font-medium text-rose-400">{out.error}</p>}
      {out && out.ok && (
        <ResultCard
          label="Simplified Fraction"
          value={out.data.simplified}
          breakdown={`Mixed: ${out.data.mixed} · Decimal: ${out.data.decimal}`}
        />
      )}
    </div>
  );
}

export function SquareCalculator() {
  const { addHistory, preferences } = useAppState();
  const [value, setValue] = useState('12');
  const num = Number(value);
  const valid = value.trim() !== '' && Number.isFinite(num);
  const res = valid ? calculateSquare(num) : null;

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!res) return;
    addHistory({
      calculatorId: 'basic-square',
      calculatorName: 'Square Calculator',
      category: 'basic',
      expression: `${res.input}²`,
      result: formatNumberDisplay(res.square, preferences.decimalPrecision, preferences.thousandsSeparator),
    });
  };

  return (
    <div className="glass-panel rounded-3xl p-6">
      <ToolHeader
        calcId="basic-square"
        title="Square Calculator"
        subtitle="Compute x², √x, double, and reciprocal instantaneously."
      />
      <form onSubmit={save} className="space-y-4">
        <div>
          <label className={labelClass}>Number (x)</label>
          <input type="number" step="any" value={value} onChange={(e) => setValue(e.target.value)} className={inputClass} required />
        </div>
        <button type="submit" className="accent-gradient w-full rounded-xl py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:brightness-110">
          Save to History
        </button>
      </form>

      {res && (
        <>
          <ResultCard
            label={`${res.input} Squared (x²)`}
            value={formatNumberDisplay(res.square, preferences.decimalPrecision, preferences.thousandsSeparator)}
            breakdown={`${res.input} × ${res.input}`}
          />
          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-white/[0.03] p-3">
              <div className="text-[11px] text-[var(--text-muted)]">Square Root (√x)</div>
              <div className="mt-0.5 font-mono-num text-sm font-bold text-[var(--text-primary)]">
                {res.squareRoot !== null ? formatNumberDisplay(res.squareRoot, 8, preferences.thousandsSeparator) : 'Imaginary'}
              </div>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-white/[0.03] p-3">
              <div className="text-[11px] text-[var(--text-muted)]">Double (2x)</div>
              <div className="mt-0.5 font-mono-num text-sm font-bold text-[var(--text-primary)]">
                {formatNumberDisplay(res.double, 8, preferences.thousandsSeparator)}
              </div>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-white/[0.03] p-3">
              <div className="text-[11px] text-[var(--text-muted)]">Reciprocal (1/x)</div>
              <div className="mt-0.5 font-mono-num text-sm font-bold text-[var(--text-primary)]">
                {res.reciprocal !== null ? formatNumberDisplay(res.reciprocal, 8, preferences.thousandsSeparator) : 'Undefined'}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export function CubeCalculator() {
  const { addHistory, preferences } = useAppState();
  const [value, setValue] = useState('5');
  const num = Number(value);
  const valid = value.trim() !== '' && Number.isFinite(num);
  const res = valid ? calculateCube(num) : null;

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!res) return;
    addHistory({
      calculatorId: 'basic-cube',
      calculatorName: 'Cube Calculator',
      category: 'basic',
      expression: `${res.input}³`,
      result: formatNumberDisplay(res.cube, preferences.decimalPrecision, preferences.thousandsSeparator),
    });
  };

  return (
    <div className="glass-panel rounded-3xl p-6">
      <ToolHeader
        calcId="basic-cube"
        title="Cube Calculator"
        subtitle="Compute x³, cube root ∛x, and total cube surface area."
      />
      <form onSubmit={save} className="space-y-4">
        <div>
          <label className={labelClass}>Number / Side Length (x)</label>
          <input type="number" step="any" value={value} onChange={(e) => setValue(e.target.value)} className={inputClass} required />
        </div>
        <button type="submit" className="accent-gradient w-full rounded-xl py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:brightness-110">
          Save to History
        </button>
      </form>

      {res && (
        <>
          <ResultCard
            label={`${res.input} Cubed (x³)`}
            value={formatNumberDisplay(res.cube, preferences.decimalPrecision, preferences.thousandsSeparator)}
            breakdown={`${res.input} × ${res.input} × ${res.input}`}
          />
          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-white/[0.03] p-3">
              <div className="text-[11px] text-[var(--text-muted)]">Cube Root (∛x)</div>
              <div className="mt-0.5 font-mono-num text-sm font-bold text-[var(--text-primary)]">
                {formatNumberDisplay(res.cubeRoot, 8, preferences.thousandsSeparator)}
              </div>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-white/[0.03] p-3">
              <div className="text-[11px] text-[var(--text-muted)]">Cube Surface Area (6x²)</div>
              <div className="mt-0.5 font-mono-num text-sm font-bold text-[var(--text-primary)]">
                {formatNumberDisplay(res.surfaceAreaOfCube, 8, preferences.thousandsSeparator)}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
