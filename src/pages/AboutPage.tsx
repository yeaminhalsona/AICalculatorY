import { CheckCircle2, Code2, Cpu, Layers, Smartphone } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';

export function AboutPage() {
  return (
    <div className="max-w-3xl space-y-6 pb-10">
      <div className="glass-panel rounded-3xl p-6 sm:p-8">
        <BrandLogo size="lg" />
        <h1 className="mt-5 text-2xl font-extrabold text-[var(--text-primary)] sm:text-3xl">
          All Calculations in One Place.
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
          AI Calculator Y is an international all-in-one calculation platform combining 14 specialized calculator domains with a context-aware Gemini AI assistant. Mathematical logic is strictly decoupled from React UI components so the same verified calculation engine can power future Android and iOS mobile apps.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {[
            { icon: Code2, title: 'TypeScript + React 19 + Vite', desc: 'Fast HMR, strict types, and clean modular architecture.' },
            { icon: Cpu, title: 'Safe Expression Engine', desc: 'Custom recursive-descent parser with zero eval() usage.' },
            { icon: Layers, title: 'Pluggable Persistence', desc: 'LocalStorage guest repository ready for PostgreSQL sync.' },
            { icon: Smartphone, title: 'Mobile-App Ready', desc: 'Pure math modules with zero DOM/React dependencies.' },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="rounded-2xl border border-[var(--border-subtle)] bg-white/[0.03] p-4">
                <Icon className="h-5 w-5 text-violet-400" />
                <h2 className="mt-2 text-sm font-bold text-[var(--text-primary)]">{item.title}</h2>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">{item.desc}</p>
              </div>
            );
          })}
        </div>

        <div className="mt-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-input)] p-5">
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Delivery Status
          </h2>
          <ul className="space-y-2 text-xs text-[var(--text-secondary)]">
            <li className="flex items-center gap-2 text-emerald-400">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>Dashboard shell, dark/light themes, Ctrl+K search, history, CSV export & favorites</span>
            </li>
            <li className="flex items-center gap-2 text-emerald-400">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>All 14 calculator categories live: Basic, Scientific, Finance, Tax, Converters, Engineering, Math, Health, Daily, Currency, Construction, Education, Business & Automobile</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
