import { ArrowRight, Star } from 'lucide-react';
import { getCalculatorById } from '../data/catalog';
import { useAppState } from '../hooks/useAppState';
import { CategoryIcon } from '../components/CategoryIcon';

export function FavoritesPage() {
  const { favorites, toggleFavorite, navigate } = useAppState();
  const items = favorites
    .map((id) => getCalculatorById(id))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  return (
    <div className="space-y-6 pb-10">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
          Favorite Calculators
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Quickly access your pinned tools. Saved automatically on this device.
        </p>
      </div>

      {items.length === 0 ? (
        <div className="glass-panel rounded-3xl p-12 text-center">
          <Star className="mx-auto mb-3 h-8 w-8 text-amber-400/70" />
          <h2 className="text-base font-bold text-[var(--text-primary)]">No favorites yet</h2>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Click the star icon on any calculator to pin it here and in your right sidebar.
          </p>
          <button
            type="button"
            onClick={() => navigate('basic', 'general')}
            className="accent-gradient mt-5 rounded-xl px-5 py-2 text-xs font-semibold text-white"
          >
            Explore Basic Calculators
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((calc) => (
            <div key={calc.id} className="glass-panel flex flex-col justify-between rounded-2xl p-5">
              <div>
                <div className="flex items-start justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/15 text-violet-400">
                    <CategoryIcon name={calc.icon} className="h-5 w-5" />
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleFavorite(calc.id)}
                    className="rounded-lg p-1.5 hover:bg-white/10"
                    aria-label="Remove from favorites"
                  >
                    <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                  </button>
                </div>
                <h3 className="mt-3 text-sm font-bold text-[var(--text-primary)]">{calc.name}</h3>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">{calc.shortDescription}</p>
              </div>
              <button
                type="button"
                onClick={() => navigate(calc.route, calc.subTab)}
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-violet-400 hover:text-violet-300"
              >
                Open calculator
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
