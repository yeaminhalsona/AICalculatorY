import { CheckCircle2 } from 'lucide-react';
import { useAppState } from '../hooks/useAppState';
import { PageHeader } from '../components/calculators/CalculatorUI';

export function PricingPage() {
  const { navigate } = useAppState();

  return (
    <div className="max-w-2xl space-y-6 pb-12">
      <PageHeader
        badge="Free Plan Active"
        title="Subscriptions Temporarily Paused"
        description="Pro and Pro Plus upgrades are temporarily disabled. All users currently enjoy Free Plan access with zero payment required."
      />

      <div className="glass-panel rounded-3xl p-6 sm:p-8">
        <h2 className="text-lg font-extrabold text-[var(--text-primary)]">
          Your Free Plan Includes
        </h2>
        <ul className="mt-4 space-y-2.5 text-sm text-[var(--text-secondary)]">
          {[
            'Access to all 14 calculator categories',
            'AI Calculator Y AI Assistant & floating helper',
            'Up to 5 saved calculation history entries',
            'Favourites, search & Light/Dark themes',
          ].map((item) => (
            <li key={item} className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
              <span>{item}</span>
            </li>
          ))}
        </ul>

        <button
          type="button"
          onClick={() => navigate('home')}
          className="accent-gradient mt-6 rounded-xl px-5 py-2.5 text-sm font-semibold text-white shadow-md"
        >
          Back to Calculators
        </button>
      </div>
    </div>
  );
}
