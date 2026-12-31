import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Clock, Search, Sparkles, Star, X } from 'lucide-react';
import { CALCULATORS, CATEGORIES, getCategoryById } from '../data/catalog';
import { useAppState } from '../hooks/useAppState';
import { CategoryIcon } from './CategoryIcon';

export function GlobalSearchModal() {
  const { searchOpen, setSearchOpen, navigate, isFavorite, trackRecent } = useAppState();
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (searchOpen) {
      setQuery('');
      setSelectedIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [searchOpen]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return CALCULATORS;
    }
    return CALCULATORS.filter((calc) => {
      const cat = getCategoryById(calc.category);
      return (
        calc.name.toLowerCase().includes(q) ||
        calc.shortDescription.toLowerCase().includes(q) ||
        calc.keywords.some((k) => k.toLowerCase().includes(q)) ||
        (cat?.title.toLowerCase().includes(q) ?? false)
      );
    });
  }, [query]);

  const matchingCategories = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return CATEGORIES.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q),
    );
  }, [query]);

  const handleSelectCalculator = (id: string) => {
    const calc = CALCULATORS.find((c) => c.id === id);
    if (!calc) return;
    trackRecent(calc.id);
    navigate(calc.route, calc.subTab);
    setSearchOpen(false);
  };

  useEffect(() => {
    if (!searchOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => Math.min(prev + 1, Math.max(results.length - 1, 0)));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => Math.max(prev - 1, 0));
      } else if (e.key === 'Enter' && results[selectedIndex]) {
        e.preventDefault();
        handleSelectCalculator(results[selectedIndex].id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <AnimatePresence>
      {searchOpen && (
        <div
          className="fixed inset-0 z-[90] flex items-start justify-center px-4 pt-[12vh]"
          role="dialog"
          aria-modal="true"
          aria-label="Global Calculator Search"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSearchOpen(false)}
            className="absolute inset-0 bg-slate-950/65 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, y: -14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.97 }}
            transition={{ duration: 0.16 }}
            className="glass-panel-elevated relative z-10 w-full max-w-2xl overflow-hidden rounded-2xl shadow-2xl"
          >
            {/* Search Input */}
            <div className="flex items-center gap-3 border-b border-[var(--border-subtle)] px-4 py-3.5">
              <Search className="h-5 w-5 shrink-0 text-violet-400" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSelectedIndex(0);
                }}
                placeholder="Search calculators, formulas, or categories (e.g. percentage, EMI, GST)..."
                className="w-full bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="rounded-lg p-1 text-[var(--text-muted)] transition hover:bg-white/10 hover:text-[var(--text-primary)]"
                aria-label="Close search"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Results */}
            <div className="max-h-[58vh] overflow-y-auto p-2.5">
              {matchingCategories.length > 0 && (
                <div className="mb-3">
                  <div className="px-2.5 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Categories
                  </div>
                  <div className="flex flex-wrap gap-2 px-2">
                    {matchingCategories.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          navigate(cat.id);
                          setSearchOpen(false);
                        }}
                        className="flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-white/5 px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] transition hover:border-violet-500/40 hover:bg-violet-500/10"
                      >
                        <CategoryIcon name={cat.icon} className="h-3.5 w-3.5 text-violet-400" />
                        <span>{cat.title}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="px-2.5 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                {query ? `Matches (${results.length})` : 'All Calculators'}
              </div>

              {results.length === 0 ? (
                <div className="py-10 text-center">
                  <Sparkles className="mx-auto mb-2 h-6 w-6 text-[var(--text-muted)]" />
                  <p className="text-sm font-medium text-[var(--text-secondary)]">
                    No calculators match “{query}”
                  </p>
                  <p className="mt-1 text-xs text-[var(--text-muted)]">
                    Try searching for percentage, fraction, EMI, GST, or matrix.
                  </p>
                </div>
              ) : (
                <ul className="space-y-1">
                  {results.map((calc, idx) => {
                    const cat = getCategoryById(calc.category);
                    const active = idx === selectedIndex;
                    return (
                      <li key={calc.id}>
                        <button
                          type="button"
                          onMouseEnter={() => setSelectedIndex(idx)}
                          onClick={() => handleSelectCalculator(calc.id)}
                          className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                            active
                              ? 'bg-gradient-to-r from-violet-500/20 to-blue-500/15 ring-1 ring-violet-500/35'
                              : 'hover:bg-white/5'
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-500/15 text-violet-400">
                              <CategoryIcon name={calc.icon} className="h-4 w-4" />
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="truncate text-sm font-semibold text-[var(--text-primary)]">
                                  {calc.name}
                                </span>
                                {isFavorite(calc.id) && (
                                  <Star className="h-3.5 w-3.5 shrink-0 fill-amber-400 text-amber-400" />
                                )}
                                {calc.status === 'ready' ? (
                                  <span className="rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-400">
                                    Live
                                  </span>
                                ) : (
                                  <span className="flex items-center gap-1 rounded-full bg-slate-500/15 px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-muted)]">
                                    <Clock className="h-2.5 w-2.5" />
                                    Phase {calc.phase}
                                  </span>
                                )}
                              </div>
                              <p className="truncate text-xs text-[var(--text-secondary)]">
                                {cat?.shortTitle} · {calc.shortDescription}
                              </p>
                            </div>
                          </div>
                          <ArrowRight
                            className={`h-4 w-4 shrink-0 transition ${
                              active ? 'translate-x-0.5 text-violet-400' : 'text-[var(--text-muted)]'
                            }`}
                          />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* Footer Hints */}
            <div className="flex items-center justify-between border-t border-[var(--border-subtle)] px-4 py-2 text-[11px] text-[var(--text-muted)]">
              <div className="flex items-center gap-3">
                <span>
                  <kbd className="rounded border border-[var(--border-strong)] bg-white/5 px-1.5 py-0.5 font-mono text-[10px]">
                    ↑↓
                  </kbd>{' '}
                  Navigate
                </span>
                <span>
                  <kbd className="rounded border border-[var(--border-strong)] bg-white/5 px-1.5 py-0.5 font-mono text-[10px]">
                    ↵
                  </kbd>{' '}
                  Open
                </span>
              </div>
              <span>
                <kbd className="rounded border border-[var(--border-strong)] bg-white/5 px-1.5 py-0.5 font-mono text-[10px]">
                  Esc
                </kbd>{' '}
                Close
              </span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
