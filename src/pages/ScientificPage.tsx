import { useCallback, useMemo, useState } from 'react';
import { Copy, Delete, RotateCcw, Star } from 'lucide-react';
import { evaluateScientific, type AngleMode } from '../calculators/scientific/scientificEngine';
import { useAppState } from '../hooks/useAppState';
import { formatNumberDisplay } from '../utils/format';
import { PageHeader } from '../components/calculators/CalculatorUI';

export function ScientificPage() {
  const {
    preferences,
    updatePreferences,
    addHistory,
    copyWithFeedback,
    isFavorite,
    toggleFavorite,
  } = useAppState();

  const [expr, setExpr] = useState('sin(30) + log(100)');
  const [inverse, setInverse] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastExpr, setLastExpr] = useState<string | null>(null);
  const [sciNotation, setSciNotation] = useState(false);

  const angleMode = preferences.angleUnit;
  const fav = isFavorite('sci-trig');

  const preview = useMemo(() => {
    if (!expr.trim() || error) return null;
    const res = evaluateScientific(expr, angleMode);
    if (!res.ok) return null;
    return sciNotation
      ? res.value.toExponential(6)
      : formatNumberDisplay(res.value, preferences.decimalPrecision, preferences.thousandsSeparator);
  }, [expr, angleMode, error, sciNotation, preferences.decimalPrecision, preferences.thousandsSeparator]);

  const append = useCallback((token: string) => {
    setError(null);
    setExpr((prev) => (prev === '0' && /^[0-9πe]$/.test(token) ? token : prev + token));
  }, []);

  const handleEvaluate = useCallback(() => {
    if (!expr.trim()) return;
    const res = evaluateScientific(expr, angleMode);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    const formatted = sciNotation
      ? res.value.toExponential(6)
      : formatNumberDisplay(res.value, preferences.decimalPrecision, preferences.thousandsSeparator);
    setLastExpr(expr);
    setExpr(String(res.value));
    setError(null);
    addHistory({
      calculatorId: 'sci-trig',
      calculatorName: 'Scientific Calculator',
      category: 'scientific',
      expression: `${expr} [${angleMode}]`,
      result: formatted,
    });
  }, [expr, angleMode, sciNotation, preferences.decimalPrecision, preferences.thousandsSeparator, addHistory]);

  const btnBase =
    'calc-key flex h-12 items-center justify-center rounded-xl text-xs sm:text-sm font-semibold select-none focus:outline-none';
  const btnFn = `${btnBase} border border-[var(--border-subtle)] bg-indigo-500/10 text-indigo-300 hover:bg-indigo-500/20 hover:text-white`;
  const btnNum = `${btnBase} border border-[var(--border-subtle)] bg-white/[0.04] text-[var(--text-primary)] hover:bg-white/[0.1]`;
  const btnOp = `${btnBase} border border-violet-500/25 bg-violet-500/15 text-violet-300 hover:bg-violet-500/25 hover:text-white`;

  return (
    <div className="max-w-3xl space-y-6 pb-10">
      <PageHeader
        badge="Scientific · Safe Parser"
        title="Scientific Calculator"
        description="Trigonometry, inverse trig, log/ln, powers, roots, factorial, constants, and DEG/RAD/GRAD modes."
      />

      <div className="glass-panel rounded-3xl p-5 sm:p-6">
        {/* Top Controls */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1 rounded-xl bg-[var(--bg-input)] p-1">
            {(['DEG', 'RAD', 'GRAD'] as AngleMode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => updatePreferences({ angleUnit: m })}
                className={`rounded-lg px-3 py-1.5 text-[11px] font-bold transition ${
                  angleMode === m
                    ? 'accent-gradient text-white shadow'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSciNotation((s) => !s)}
              className={`rounded-xl border px-3 py-1.5 text-[11px] font-semibold transition ${
                sciNotation
                  ? 'border-sky-400/40 bg-sky-500/20 text-sky-300'
                  : 'border-[var(--border-subtle)] bg-white/5 text-[var(--text-secondary)]'
              }`}
              title="Toggle Scientific Notation output"
            >
              SCI
            </button>
            <button
              type="button"
              onClick={() => setInverse((v) => !v)}
              className={`rounded-xl border px-3 py-1.5 text-[11px] font-semibold transition ${
                inverse
                  ? 'border-violet-400/40 bg-violet-500/20 text-violet-300'
                  : 'border-[var(--border-subtle)] bg-white/5 text-[var(--text-secondary)]'
              }`}
            >
              2nd
            </button>
            <button
              type="button"
              onClick={() => copyWithFeedback(preview ?? expr, 'Copied result')}
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-white/5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              aria-label="Copy result"
            >
              <Copy className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => toggleFavorite('sci-trig')}
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-white/5"
              aria-label="Toggle favorite"
            >
              <Star className={`h-3.5 w-3.5 ${fav ? 'fill-amber-400 text-amber-400' : 'text-[var(--text-muted)]'}`} />
            </button>
          </div>
        </div>

        {/* Display Input */}
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-input)] p-4">
          <div className="flex min-h-[18px] items-center justify-between text-[11px] text-[var(--text-muted)]">
            <span className="font-mono">{angleMode}</span>
            <span className="truncate font-mono-num">{lastExpr ? `${lastExpr} =` : ''}</span>
          </div>
          <input
            type="text"
            value={expr}
            onChange={(e) => {
              setError(null);
              setExpr(e.target.value);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleEvaluate();
            }}
            placeholder="e.g. sin(30) + 2^5"
            className="mt-1.5 w-full bg-transparent text-right font-mono-num text-2xl font-bold text-[var(--text-primary)] focus:outline-none sm:text-3xl"
            aria-label="Scientific expression input"
          />
          <div className="mt-1.5 min-h-[22px] text-right font-mono-num text-sm">
            {error ? (
              <span className="text-rose-400">{error}</span>
            ) : preview !== null ? (
              <span className="text-violet-400">= {preview}</span>
            ) : null}
          </div>
        </div>

        {/* Scientific Keypad */}
        <div className="mt-4 grid grid-cols-5 gap-2">
          <button type="button" onClick={() => append(inverse ? 'asin(' : 'sin(')} className={btnFn}>
            {inverse ? 'sin⁻¹' : 'sin'}
          </button>
          <button type="button" onClick={() => append(inverse ? 'acos(' : 'cos(')} className={btnFn}>
            {inverse ? 'cos⁻¹' : 'cos'}
          </button>
          <button type="button" onClick={() => append(inverse ? 'atan(' : 'tan(')} className={btnFn}>
            {inverse ? 'tan⁻¹' : 'tan'}
          </button>
          <button type="button" onClick={() => append(inverse ? '10^' : 'log(')} className={btnFn}>
            {inverse ? '10ˣ' : 'log'}
          </button>
          <button type="button" onClick={() => append(inverse ? 'exp(' : 'ln(')} className={btnFn}>
            {inverse ? 'eˣ' : 'ln'}
          </button>

          <button type="button" onClick={() => append(inverse ? '^2' : 'sqrt(')} className={btnFn}>
            {inverse ? 'x²' : '√'}
          </button>
          <button type="button" onClick={() => append(inverse ? '^3' : 'cbrt(')} className={btnFn}>
            {inverse ? 'x³' : '∛'}
          </button>
          <button type="button" onClick={() => append('^')} className={btnFn}>
            xʸ
          </button>
          <button type="button" onClick={() => append('!')} className={btnFn}>
            n!
          </button>
          <button type="button" onClick={() => append('abs(')} className={btnFn}>
            |x|
          </button>

          <button type="button" onClick={() => append('(')} className={btnNum}>(</button>
          <button type="button" onClick={() => append(')')} className={btnNum}>)</button>
          <button type="button" onClick={() => append('π')} className={btnFn}>π</button>
          <button type="button" onClick={() => append('e')} className={btnFn}>e</button>
          <button
            type="button"
            onClick={() => {
              setExpr('');
              setError(null);
              setLastExpr(null);
            }}
            className={`${btnBase} border border-rose-500/25 bg-rose-500/12 text-rose-400 hover:bg-rose-500/20`}
          >
            <RotateCcw className="h-4 w-4" />
          </button>

          <button type="button" onClick={() => append('7')} className={btnNum}>7</button>
          <button type="button" onClick={() => append('8')} className={btnNum}>8</button>
          <button type="button" onClick={() => append('9')} className={btnNum}>9</button>
          <button type="button" onClick={() => append('÷')} className={btnOp}>÷</button>
          <button
            type="button"
            onClick={() => setExpr((prev) => prev.slice(0, -1))}
            className={btnNum}
            aria-label="Backspace"
          >
            <Delete className="h-4 w-4" />
          </button>

          <button type="button" onClick={() => append('4')} className={btnNum}>4</button>
          <button type="button" onClick={() => append('5')} className={btnNum}>5</button>
          <button type="button" onClick={() => append('6')} className={btnNum}>6</button>
          <button type="button" onClick={() => append('×')} className={btnOp}>×</button>
          <button type="button" onClick={() => append('%')} className={btnFn}>%</button>

          <button type="button" onClick={() => append('1')} className={btnNum}>1</button>
          <button type="button" onClick={() => append('2')} className={btnNum}>2</button>
          <button type="button" onClick={() => append('3')} className={btnNum}>3</button>
          <button type="button" onClick={() => append('-')} className={btnOp}>−</button>
          <button type="button" onClick={() => append('e+')} className={btnFn} title="Scientific exponent">
            EXP
          </button>

          <button type="button" onClick={() => append('0')} className={`${btnNum} col-span-2`}>0</button>
          <button type="button" onClick={() => append('.')} className={btnNum}>.</button>
          <button type="button" onClick={() => append('+')} className={btnOp}>+</button>
          <button
            type="button"
            onClick={handleEvaluate}
            className="calc-key accent-gradient flex h-12 items-center justify-center rounded-xl text-lg font-bold text-white shadow-lg shadow-indigo-500/25 hover:brightness-110"
          >
            =
          </button>
        </div>
      </div>
    </div>
  );
}
