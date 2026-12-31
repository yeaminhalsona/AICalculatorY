import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Check,
  Copy,
  Delete,
  RotateCcw,
  Star,
} from 'lucide-react';
import { evaluateExpression } from '../../calculators/basic';
import { useAppState } from '../../hooks/useAppState';
import { formatNumberDisplay } from '../../utils/format';

interface BasicCalculatorWidgetProps {
  compact?: boolean;
  onEvaluated?: (payload: { expression: string; result: string; rawValue: number }) => void;
}

const OPERATORS = new Set(['+', '-', '×', '÷']);

export function BasicCalculatorWidget({ compact = false, onEvaluated }: BasicCalculatorWidgetProps) {
  const {
    preferences,
    addHistory,
    copyWithFeedback,
    isFavorite,
    toggleFavorite,
    searchOpen,
    history,
  } = useAppState();

  const [expression, setExpression] = useState('0');
  const [justEvaluated, setJustEvaluated] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [lastSubmitted, setLastSubmitted] = useState<string | null>(null);

  const fav = isFavorite('basic-general');

  // Live preview of the expression when it looks evaluable
  const livePreview = useMemo(() => {
    const trimmed = expression.trim();
    if (!trimmed || trimmed === '0' || errorMsg) return null;
    const lastChar = trimmed[trimmed.length - 1];
    if (OPERATORS.has(lastChar) || lastChar === '(' || lastChar === '.') return null;
    const res = evaluateExpression(trimmed);
    if (!res.ok) return null;
    return formatNumberDisplay(
      res.value,
      preferences.decimalPrecision,
      preferences.thousandsSeparator,
    );
  }, [expression, errorMsg, preferences.decimalPrecision, preferences.thousandsSeparator]);

  const recentBasic = useMemo(
    () => history.filter((h) => h.calculatorId === 'basic-general').slice(0, 3),
    [history],
  );

  const appendDigit = useCallback(
    (digit: string) => {
      setErrorMsg(null);
      setExpression((prev) => {
        if (justEvaluated || prev === '0') {
          setJustEvaluated(false);
          return digit === '.' ? '0.' : digit;
        }
        // Prevent duplicate decimal point in the current number segment
        if (digit === '.') {
          const segments = prev.split(/[+\-×÷()]/);
          const currentSeg = segments[segments.length - 1] ?? '';
          if (currentSeg.includes('.')) return prev;
          if (currentSeg === '') return `${prev}0.`;
        }
        return prev + digit;
      });
    },
    [justEvaluated],
  );

  const appendOperator = useCallback((op: string) => {
    setErrorMsg(null);
    setJustEvaluated(false);
    setExpression((prev) => {
      const trimmed = prev.trimEnd();
      if (!trimmed) return op === '-' ? '-' : '0';
      const last = trimmed[trimmed.length - 1];
      if (OPERATORS.has(last)) {
        return trimmed.slice(0, -1) + op;
      }
      if (last === '(' && op !== '-') return trimmed;
      return `${trimmed}${op}`;
    });
  }, []);

  const appendParen = useCallback(
    (paren: '(' | ')') => {
      setErrorMsg(null);
      setExpression((prev) => {
        if (paren === '(') {
          if (justEvaluated || prev === '0') {
            setJustEvaluated(false);
            return '(';
          }
          setJustEvaluated(false);
          return `${prev}(`;
        }
        const openCount = (prev.match(/\(/g) ?? []).length;
        const closeCount = (prev.match(/\)/g) ?? []).length;
        if (openCount <= closeCount) return prev;
        setJustEvaluated(false);
        return `${prev})`;
      });
    },
    [justEvaluated],
  );

  const appendPercent = useCallback(() => {
    setErrorMsg(null);
    setJustEvaluated(false);
    setExpression((prev) => {
      if (!prev || prev === '0') return '0';
      const last = prev[prev.length - 1];
      if (OPERATORS.has(last) || last === '(') return prev;
      return `${prev}%`;
    });
  }, []);

  const toggleSign = useCallback(() => {
    setErrorMsg(null);
    setJustEvaluated(false);
    setExpression((prev) => {
      if (prev === '0' || prev === '') return '-';
      // Match trailing number (optionally negative inside parens)
      const match = prev.match(/^(.*?)(\(-[0-9.]+\)|[0-9.]+)$/);
      if (!match) {
        return prev.startsWith('-') ? prev.slice(1) : `-${prev}`;
      }
      const [, prefix, lastNum] = match;
      if (lastNum.startsWith('(-') && lastNum.endsWith(')')) {
        return `${prefix}${lastNum.slice(2, -1)}`;
      }
      if (prefix === '' && prev.startsWith('-')) {
        return prev.slice(1);
      }
      if (prefix === '') {
        return `-${lastNum}`;
      }
      return `${prefix}(-${lastNum})`;
    });
  }, []);

  const handleAllClear = useCallback(() => {
    setExpression('0');
    setErrorMsg(null);
    setJustEvaluated(false);
    setLastSubmitted(null);
  }, []);

  const handleClearEntry = useCallback(() => {
    setErrorMsg(null);
    setJustEvaluated(false);
    setExpression((prev) => {
      const match = prev.match(/^(.*[+\-×÷(])([^+\-×÷(]+)$/);
      if (match) {
        return match[1] || '0';
      }
      return '0';
    });
  }, []);

  const handleBackspace = useCallback(() => {
    setErrorMsg(null);
    if (justEvaluated) {
      setExpression('0');
      setJustEvaluated(false);
      return;
    }
    setExpression((prev) => (prev.length <= 1 ? '0' : prev.slice(0, -1)));
  }, [justEvaluated]);

  const handleEvaluate = useCallback(() => {
    const trimmed = expression.trim();
    if (!trimmed) return;
    const res = evaluateExpression(trimmed);
    if (!res.ok) {
      setErrorMsg(res.error);
      return;
    }

    const formatted = formatNumberDisplay(
      res.value,
      preferences.decimalPrecision,
      preferences.thousandsSeparator,
    );
    const plain = formatNumberDisplay(res.value, preferences.decimalPrecision, false);

    setLastSubmitted(trimmed);
    setExpression(plain);
    setErrorMsg(null);
    setJustEvaluated(true);

    addHistory({
      calculatorId: 'basic-general',
      calculatorName: 'General Calculator',
      category: 'basic',
      expression: trimmed,
      result: formatted,
    });

    onEvaluated?.({
      expression: trimmed,
      result: formatted,
      rawValue: res.value,
    });

    if (preferences.autoCopyResult) {
      void copyWithFeedback(plain, 'Auto-copied result');
    }
  }, [
    expression,
    preferences.decimalPrecision,
    preferences.thousandsSeparator,
    preferences.autoCopyResult,
    addHistory,
    onEvaluated,
    copyWithFeedback,
  ]);

  const handleCopy = async () => {
    await copyWithFeedback(expression, 'Copied to clipboard');
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  };

  // Global keyboard handler when user is not typing in an input or modal
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (searchOpen) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      const key = e.key;
      if (/^[0-9]$/.test(key)) {
        e.preventDefault();
        appendDigit(key);
      } else if (key === '.') {
        e.preventDefault();
        appendDigit('.');
      } else if (key === '+') {
        e.preventDefault();
        appendOperator('+');
      } else if (key === '-') {
        e.preventDefault();
        appendOperator('-');
      } else if (key === '*') {
        e.preventDefault();
        appendOperator('×');
      } else if (key === '/') {
        e.preventDefault();
        appendOperator('÷');
      } else if (key === '%') {
        e.preventDefault();
        appendPercent();
      } else if (key === '(' || key === ')') {
        e.preventDefault();
        appendParen(key);
      } else if (key === 'Enter' || key === '=') {
        e.preventDefault();
        handleEvaluate();
      } else if (key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (key === 'Delete') {
        e.preventDefault();
        handleAllClear();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    searchOpen,
    appendDigit,
    appendOperator,
    appendPercent,
    appendParen,
    handleEvaluate,
    handleBackspace,
    handleAllClear,
  ]);

  const btnBase =
    'calc-key flex h-13 sm:h-14 items-center justify-center rounded-2xl text-base font-semibold select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:focus-visible:ring-violet-400';
  const btnNum = `${btnBase} border border-[var(--border-subtle)] bg-white text-[var(--text-primary)] shadow-sm hover:bg-slate-50 hover:border-[var(--border-strong)] dark:bg-white/[0.04] dark:shadow-none dark:hover:bg-white/[0.09]`;
  const btnUtil = `${btnBase} border border-[var(--border-subtle)] bg-slate-100 text-[var(--text-secondary)] hover:bg-slate-200 hover:text-[var(--text-primary)] dark:bg-slate-500/10 dark:hover:bg-slate-500/20`;
  const btnOp = `${btnBase} border border-orange-300/60 bg-orange-50 text-orange-700 hover:bg-orange-100 dark:border-violet-500/25 dark:bg-violet-500/15 dark:text-violet-300 dark:hover:bg-violet-500/25 dark:hover:text-white`;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className={`glass-panel overflow-hidden rounded-3xl ${compact ? '' : 'glow-ring'}`}
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3.5">
        <div>
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
            Standard Calculator
          </h3>
          <p className="text-[11px] text-[var(--text-muted)]">
            Safe expression parser · Keyboard ready
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleCopy}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-white/5 text-[var(--text-secondary)] transition hover:border-violet-500/40 hover:text-[var(--text-primary)]"
            aria-label="Copy result"
            title="Copy result"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
          </button>
          <button
            type="button"
            onClick={() => toggleFavorite('basic-general')}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-white/5 text-[var(--text-secondary)] transition hover:border-amber-400/40"
            aria-label={fav ? 'Remove from favorites' : 'Add to favorites'}
            title={fav ? 'Unfavorite' : 'Favorite'}
          >
            <Star
              className={`h-3.5 w-3.5 ${
                fav ? 'fill-amber-400 text-amber-400' : 'text-[var(--text-muted)]'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Display Screen */}
      <div className="px-5 pb-4 pt-5">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-input)] p-4 text-right shadow-inner">
          <div className="flex min-h-[20px] items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
            <span className="rounded-md bg-violet-500/10 px-1.5 py-0.5 font-mono text-[10px] font-medium text-violet-400">
              PEMDAS
            </span>
            <span className="truncate font-mono-num">
              {lastSubmitted ? `${lastSubmitted} =` : '\u00A0'}
            </span>
          </div>

          <div
            className={`mt-1.5 min-h-[44px] overflow-x-auto whitespace-nowrap font-mono-num font-bold tracking-tight ${
              errorMsg
                ? 'text-xl text-rose-400'
                : expression.length > 16
                  ? 'text-2xl text-[var(--text-primary)]'
                  : 'text-4xl text-[var(--text-primary)]'
            }`}
            aria-live="polite"
          >
            {errorMsg ? errorMsg : expression}
          </div>

          <div className="mt-1 min-h-[20px] font-mono-num text-sm text-[var(--text-muted)]">
            {livePreview && !justEvaluated ? `= ${livePreview}` : '\u00A0'}
          </div>
        </div>

        {/* Utility Parentheses & Quick Clear Row */}
        <div className="mt-3 grid grid-cols-4 gap-2">
          <button
            type="button"
            onClick={handleAllClear}
            className="calc-key flex h-9 items-center justify-center gap-1 rounded-xl border border-rose-500/25 bg-rose-500/12 text-xs font-semibold text-rose-400 hover:bg-rose-500/20"
            title="All Clear (Delete)"
          >
            <RotateCcw className="h-3 w-3" />
            AC
          </button>
          <button
            type="button"
            onClick={handleClearEntry}
            className="calc-key flex h-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-slate-500/10 text-xs font-semibold text-[var(--text-secondary)] hover:bg-slate-500/20 hover:text-[var(--text-primary)]"
            title="Clear Entry"
          >
            CE
          </button>
          <button
            type="button"
            onClick={() => appendParen('(')}
            className="calc-key flex h-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-slate-500/10 font-mono text-xs font-semibold text-[var(--text-secondary)] hover:bg-slate-500/20 hover:text-[var(--text-primary)]"
          >
            (
          </button>
          <button
            type="button"
            onClick={() => appendParen(')')}
            className="calc-key flex h-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-slate-500/10 font-mono text-xs font-semibold text-[var(--text-secondary)] hover:bg-slate-500/20 hover:text-[var(--text-primary)]"
          >
            )
          </button>
        </div>

        {/* Main 4x5 Keypad */}
        <div className="mt-2.5 grid grid-cols-4 gap-2">
          <button type="button" onClick={handleBackspace} className={btnUtil} aria-label="Backspace">
            <Delete className="h-5 w-5" />
          </button>
          <button type="button" onClick={toggleSign} className={btnUtil} aria-label="Toggle sign">
            ±
          </button>
          <button type="button" onClick={appendPercent} className={btnUtil} aria-label="Percent">
            %
          </button>
          <button type="button" onClick={() => appendOperator('÷')} className={btnOp} aria-label="Divide">
            ÷
          </button>

          <button type="button" onClick={() => appendDigit('7')} className={btnNum}>
            7
          </button>
          <button type="button" onClick={() => appendDigit('8')} className={btnNum}>
            8
          </button>
          <button type="button" onClick={() => appendDigit('9')} className={btnNum}>
            9
          </button>
          <button type="button" onClick={() => appendOperator('×')} className={btnOp} aria-label="Multiply">
            ×
          </button>

          <button type="button" onClick={() => appendDigit('4')} className={btnNum}>
            4
          </button>
          <button type="button" onClick={() => appendDigit('5')} className={btnNum}>
            5
          </button>
          <button type="button" onClick={() => appendDigit('6')} className={btnNum}>
            6
          </button>
          <button type="button" onClick={() => appendOperator('-')} className={btnOp} aria-label="Subtract">
            −
          </button>

          <button type="button" onClick={() => appendDigit('1')} className={btnNum}>
            1
          </button>
          <button type="button" onClick={() => appendDigit('2')} className={btnNum}>
            2
          </button>
          <button type="button" onClick={() => appendDigit('3')} className={btnNum}>
            3
          </button>
          <button type="button" onClick={() => appendOperator('+')} className={btnOp} aria-label="Add">
            +
          </button>

          <button
            type="button"
            onClick={() => appendDigit('0')}
            className={`${btnNum} col-span-2`}
          >
            0
          </button>
          <button type="button" onClick={() => appendDigit('.')} className={btnNum}>
            .
          </button>
          <button
            type="button"
            onClick={handleEvaluate}
            className="calc-key accent-gradient flex h-13 sm:h-14 items-center justify-center rounded-2xl text-xl font-bold text-white shadow-lg shadow-indigo-500/30 hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
            aria-label="Equals"
          >
            =
          </button>
        </div>

        {/* Mini Recent History Strip */}
        {recentBasic.length > 0 && (
          <div className="mt-4 border-t border-[var(--border-subtle)] pt-3">
            <div className="mb-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Recent Basic
            </div>
            <div className="flex flex-wrap gap-1.5">
              {recentBasic.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setExpression(item.result.replace(/,/g, ''));
                    setLastSubmitted(item.expression);
                    setErrorMsg(null);
                    setJustEvaluated(true);
                  }}
                  className="rounded-lg border border-[var(--border-subtle)] bg-white/[0.03] px-2.5 py-1 font-mono-num text-[11px] text-[var(--text-secondary)] transition hover:border-violet-500/35 hover:text-[var(--text-primary)]"
                >
                  {item.expression} = <span className="font-semibold text-[var(--text-primary)]">{item.result}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}
