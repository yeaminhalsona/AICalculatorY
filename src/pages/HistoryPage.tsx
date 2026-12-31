import { useMemo, useState } from 'react';
import { Copy, Download, History, Search, Trash2, X } from 'lucide-react';
import { useAppState } from '../hooks/useAppState';
import { exportHistoryToCsv, formatRelativeTime } from '../utils/format';

export function HistoryPage() {
  const { history, removeHistoryItem, clearHistory, copyWithFeedback } = useAppState();
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return history;
    return history.filter(
      (item) =>
        item.calculatorName.toLowerCase().includes(q) ||
        item.expression.toLowerCase().includes(q) ||
        item.result.toLowerCase().includes(q),
    );
  }, [history, query]);

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            Calculation History
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {history.length} saved calculation{history.length === 1 ? '' : 's'} stored locally.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={history.length === 0}
            onClick={() => exportHistoryToCsv(history)}
            className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-white/5 px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] transition hover:border-violet-500/40 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5 text-violet-400" />
            Export CSV
          </button>
          <button
            type="button"
            disabled={history.length === 0}
            onClick={clearHistory}
            className="inline-flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-400 transition hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear All
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter by calculator, expression, or result..."
          className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] py-2.5 pl-10 pr-9 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-violet-500/50 focus:outline-none"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            aria-label="Clear search"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <div className="glass-panel rounded-3xl p-12 text-center">
          <History className="mx-auto mb-3 h-8 w-8 text-[var(--text-muted)]" />
          <h2 className="text-base font-bold text-[var(--text-primary)]">
            {history.length === 0 ? 'No history yet' : 'No matching entries'}
          </h2>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            {history.length === 0
              ? 'Run any calculation and it will automatically be logged here.'
              : 'Try a different search keyword.'}
          </p>
        </div>
      ) : (
        <div className="glass-panel overflow-hidden rounded-2xl">
          <ul className="divide-y divide-[var(--border-subtle)]">
            {filtered.map((item) => (
              <li
                key={item.id}
                className="flex flex-col gap-2 px-5 py-4 transition hover:bg-white/[0.02] sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-[11px] text-[var(--text-muted)]">
                    <span className="rounded-md bg-violet-500/12 px-2 py-0.5 font-semibold text-violet-400">
                      {item.calculatorName}
                    </span>
                    <span>{formatRelativeTime(item.timestamp)}</span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-baseline gap-2 font-mono-num">
                    <span className="text-sm text-[var(--text-secondary)]">{item.expression}</span>
                    <span className="text-base font-bold text-[var(--text-primary)]">
                      = {item.result}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => copyWithFeedback(item.result, 'Copied result')}
                    className="rounded-lg border border-[var(--border-subtle)] bg-white/5 p-2 text-[var(--text-secondary)] hover:border-violet-500/40 hover:text-[var(--text-primary)]"
                    aria-label="Copy result"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeHistoryItem(item.id)}
                    className="rounded-lg border border-[var(--border-subtle)] bg-white/5 p-2 text-[var(--text-muted)] hover:border-rose-500/40 hover:text-rose-400"
                    aria-label="Delete history entry"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
