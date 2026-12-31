import type { ReactNode } from 'react';
import { Copy, RotateCcw, Star } from 'lucide-react';
import { useAppState } from '../../hooks/useAppState';

export const calcInputClass =
  'w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3.5 py-2.5 font-mono-num text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-violet-500/60 focus:outline-none focus:ring-2 focus:ring-violet-500/20';

export const calcSelectClass =
  'w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-violet-500/60 focus:outline-none focus:ring-2 focus:ring-violet-500/20';

export const calcLabelClass = 'mb-1.5 block text-xs font-medium text-[var(--text-secondary)]';

export function CalcCard({
  calcId,
  title,
  description,
  formula,
  onReset,
  children,
}: {
  calcId: string;
  title: string;
  description: string;
  formula?: string;
  onReset?: () => void;
  children: ReactNode;
}) {
  const { isFavorite, toggleFavorite } = useAppState();
  const fav = isFavorite(calcId);

  return (
    <div className="glass-panel rounded-3xl p-5 sm:p-6">
      <div className="mb-5 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-bold text-[var(--text-primary)]">{title}</h2>
          <p className="mt-0.5 text-xs leading-relaxed text-[var(--text-secondary)]">
            {description}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {onReset && (
            <button
              type="button"
              onClick={onReset}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-white/5 text-[var(--text-secondary)] transition hover:border-violet-500/40 hover:text-[var(--text-primary)]"
              aria-label="Reset calculator"
              title="Reset"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => toggleFavorite(calcId)}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-white/5 transition hover:border-amber-400/40"
            aria-label={fav ? 'Remove from favorites' : 'Add to favorites'}
            title={fav ? 'Unfavorite' : 'Favorite'}
          >
            <Star
              className={`h-4 w-4 ${
                fav ? 'fill-amber-400 text-amber-400' : 'text-[var(--text-muted)]'
              }`}
            />
          </button>
        </div>
      </div>

      {children}

      {formula && (
        <div className="mt-5 rounded-xl border border-[var(--border-subtle)] bg-white/[0.025] px-3.5 py-2.5">
          <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Formula:{' '}
          </span>
          <span className="font-mono-num text-xs text-[var(--text-secondary)]">{formula}</span>
        </div>
      )}
    </div>
  );
}

export function CalcResultBanner({
  label,
  value,
  subtext,
  copyValue,
}: {
  label: string;
  value: string;
  subtext?: string;
  copyValue?: string;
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
        {subtext && <p className="mt-1 text-xs text-[var(--text-secondary)]">{subtext}</p>}
      </div>
      <button
        type="button"
        onClick={() => copyWithFeedback(copyValue ?? value, 'Copied result')}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-white/5 text-[var(--text-secondary)] transition hover:border-violet-500/40 hover:text-[var(--text-primary)]"
        aria-label="Copy result"
        title="Copy result"
      >
        <Copy className="h-4 w-4" />
      </button>
    </div>
  );
}

export function CalcMetricGrid({ items }: { items: { label: string; value: string }[] }) {
  return (
    <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <div
          key={item.label}
          className="rounded-xl border border-[var(--border-subtle)] bg-white/[0.03] p-3"
        >
          <div className="text-[11px] text-[var(--text-muted)]">{item.label}</div>
          <div className="mt-0.5 break-all font-mono-num text-sm font-bold text-[var(--text-primary)]">
            {item.value}
          </div>
        </div>
      ))}
    </div>
  );
}

export function CalcError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div className="mt-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-400">
      {message}
    </div>
  );
}

export function CalcSubmitButton({ label }: { label: string }) {
  return (
    <button
      type="submit"
      className="accent-gradient w-full rounded-xl py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:brightness-110"
    >
      {label}
    </button>
  );
}

export function PageHeader({
  badge,
  title,
  description,
}: {
  badge: string;
  title: string;
  description: string;
}) {
  return (
    <div>
      <span className="inline-flex items-center rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-400 ring-1 ring-emerald-500/30">
        {badge}
      </span>
      <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
        {title}
      </h1>
      <p className="mt-1 text-sm text-[var(--text-secondary)]">{description}</p>
    </div>
  );
}
