import { Database, Moon, RotateCcw, Sun, User } from 'lucide-react';
import { useAppState } from '../hooks/useAppState';

export function SettingsPage() {
  const { preferences, updatePreferences, toggleTheme, resetAllData, history } = useAppState();

  return (
    <div className="max-w-3xl space-y-6 pb-10">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
          Settings
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Customize appearance, precision, and local workspace preferences.
        </p>
      </div>

      {/* Appearance */}
      <section className="glass-panel rounded-2xl p-6 space-y-5">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Appearance & Layout
        </h2>

        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-semibold text-[var(--text-primary)]">Color Theme</div>
            <div className="text-xs text-[var(--text-secondary)]">
              Switch between premium dark navy and crisp light mode.
            </div>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-white/5 px-4 py-2 text-xs font-semibold text-[var(--text-primary)] transition hover:border-violet-500/40"
          >
            {preferences.theme === 'dark' ? (
              <>
                <Sun className="h-4 w-4 text-amber-400" />
                Dark Navy
              </>
            ) : (
              <>
                <Moon className="h-4 w-4 text-indigo-500" />
                Light Mode
              </>
            )}
          </button>
        </div>

        <div className="flex items-center justify-between gap-4 border-t border-[var(--border-subtle)] pt-4">
          <div>
            <div className="text-sm font-semibold text-[var(--text-primary)]">
              Show Activity Panel
            </div>
            <div className="text-xs text-[var(--text-secondary)]">
              Display history and favorites in the right sidebar on large screens.
            </div>
          </div>
          <input
            type="checkbox"
            checked={preferences.rightPanelOpen}
            onChange={(e) => updatePreferences({ rightPanelOpen: e.target.checked })}
            className="h-4 w-4 accent-violet-500"
          />
        </div>
      </section>

      {/* Calculation Engine */}
      <section className="glass-panel rounded-2xl p-6 space-y-5">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Calculation Preferences
        </h2>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="text-sm font-semibold text-[var(--text-primary)]">
              Decimal Precision ({preferences.decimalPrecision} significant digits)
            </div>
            <div className="text-xs text-[var(--text-secondary)]">
              Controls rounding precision across formatted outputs.
            </div>
          </div>
          <input
            type="range"
            min={4}
            max={12}
            value={preferences.decimalPrecision}
            onChange={(e) => updatePreferences({ decimalPrecision: Number(e.target.value) })}
            className="w-44 accent-violet-500"
          />
        </div>

        <div className="flex items-center justify-between gap-4 border-t border-[var(--border-subtle)] pt-4">
          <div>
            <div className="text-sm font-semibold text-[var(--text-primary)]">
              Thousands Separator
            </div>
            <div className="text-xs text-[var(--text-secondary)]">
              Format large numbers as 1,234,567.89.
            </div>
          </div>
          <input
            type="checkbox"
            checked={preferences.thousandsSeparator}
            onChange={(e) => updatePreferences({ thousandsSeparator: e.target.checked })}
            className="h-4 w-4 accent-violet-500"
          />
        </div>

        <div className="flex items-center justify-between gap-4 border-t border-[var(--border-subtle)] pt-4">
          <div>
            <div className="text-sm font-semibold text-[var(--text-primary)]">
              Auto-Copy Evaluated Result
            </div>
            <div className="text-xs text-[var(--text-secondary)]">
              Automatically copy the result when pressing equals (=).
            </div>
          </div>
          <input
            type="checkbox"
            checked={preferences.autoCopyResult}
            onChange={(e) => updatePreferences({ autoCopyResult: e.target.checked })}
            className="h-4 w-4 accent-violet-500"
          />
        </div>
      </section>

      {/* Account & Storage */}
      <section className="glass-panel rounded-2xl p-6 space-y-4">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Account & Storage
        </h2>

        <div className="flex items-start gap-3 rounded-xl border border-[var(--border-subtle)] bg-white/[0.03] p-4">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg accent-gradient text-white">
            <User className="h-4 w-4" />
          </div>
          <div>
            <div className="text-sm font-semibold text-[var(--text-primary)]">
              Guest Mode (Local Persistence)
            </div>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              All {history.length} history entries, favorites, and preferences are stored safely
              in your browser&apos;s LocalStorage behind a pluggable{' '}
              <code className="rounded bg-white/5 px-1 font-mono text-[11px]">
                StorageRepository
              </code>{' '}
              interface ready for future PostgreSQL + Auth sync.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
            <Database className="h-3.5 w-3.5" />
            Offline-first storage active
          </div>
          <button
            type="button"
            onClick={resetAllData}
            className="inline-flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-400 transition hover:bg-rose-500/20"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset All Local Data
          </button>
        </div>
      </section>
    </div>
  );
}
