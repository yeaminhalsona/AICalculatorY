import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useAppState } from '../hooks/useAppState';
import { BasicCalculatorWidget } from '../components/calculators/BasicCalculatorWidget';
import {
  AverageCalculator,
  CubeCalculator,
  FractionCalculator,
  PercentageCalculator,
  RatioCalculator,
  SquareCalculator,
} from '../components/calculators/BasicToolsPanel';
import { calculateHCF, calculateLCM, roundNumber } from '../calculators/basic/basicExtras';
import { parseNumberList } from '../calculators/basic';
import {
  CalcCard,
  CalcError,
  calcInputClass,
  calcLabelClass,
  CalcResultBanner,
  calcSelectClass,
  CalcSubmitButton,
} from '../components/calculators/CalculatorUI';
import { CategoryIcon } from '../components/CategoryIcon';

type TabId = 'general' | 'percentage' | 'ratio' | 'average' | 'fraction' | 'square' | 'cube' | 'hcflcm' | 'rounding';

const TABS: { id: TabId; label: string; icon: string }[] = [
  { id: 'general', label: 'General', icon: 'Calculator' },
  { id: 'percentage', label: 'Percentage', icon: 'Percent' },
  { id: 'ratio', label: 'Ratio', icon: 'Scale' },
  { id: 'average', label: 'Average', icon: 'BarChart3' },
  { id: 'fraction', label: 'Fraction', icon: 'Divide' },
  { id: 'square', label: 'Square', icon: 'Square' },
  { id: 'cube', label: 'Cube', icon: 'Box' },
  { id: 'hcflcm', label: 'HCF & LCM', icon: 'Sigma' },
  { id: 'rounding', label: 'Rounding', icon: 'Scale' },
];

function HcfLcmTool() {
  const { addHistory } = useAppState();
  const [raw, setRaw] = useState('12, 18, 24');
  const [err, setErr] = useState<string | null>(null);
  const [out, setOut] = useState<{ hcf: number; lcm: number } | null>(null);

  const run = (e: React.FormEvent) => {
    e.preventDefault();
    const nums = parseNumberList(raw);
    const h = calculateHCF(nums);
    const l = calculateLCM(nums);
    if (!h.ok) return setErr(h.error);
    if (!l.ok) return setErr(l.error);
    setErr(null);
    setOut({ hcf: h.value, lcm: l.value });
    addHistory({ calculatorId: 'basic-general', calculatorName: 'HCF & LCM', category: 'basic', expression: `HCF/LCM(${nums.join(', ')})`, result: `HCF ${h.value}, LCM ${l.value}` });
  };

  return (
    <CalcCard calcId="basic-general" title="HCF & LCM Calculator" description="Find Highest Common Factor (GCD) and Least Common Multiple for integers.">
      <form onSubmit={run} className="space-y-4">
        <div>
          <label className={calcLabelClass}>Integers (comma or space separated)</label>
          <input type="text" value={raw} onChange={(e) => setRaw(e.target.value)} className={calcInputClass} required />
        </div>
        <CalcError message={err} />
        <CalcSubmitButton label="Calculate HCF & LCM" />
      </form>
      {out && <CalcResultBanner label="HCF / LCM" value={`HCF = ${out.hcf}  |  LCM = ${out.lcm}`} />}
    </CalcCard>
  );
}

function RoundingTool() {
  const [val, setVal] = useState('3.14159');
  const [dec, setDec] = useState('2');
  const [mode, setMode] = useState<'nearest' | 'ceil' | 'floor' | 'trunc'>('nearest');
  const num = Number(val);
  const valid = val.trim() !== '' && Number.isFinite(num);
  const rounded = valid ? roundNumber(num, Number(dec), mode) : null;

  return (
    <CalcCard calcId="basic-general" title="Rounding Calculator" description="Round decimals to nearest, ceiling, floor, or truncated value.">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div><label className={calcLabelClass}>Number</label><input type="number" step="any" value={val} onChange={(e) => setVal(e.target.value)} className={calcInputClass} /></div>
        <div><label className={calcLabelClass}>Decimal Places</label><input type="number" min="0" max="10" value={dec} onChange={(e) => setDec(e.target.value)} className={calcInputClass} /></div>
        <div><label className={calcLabelClass}>Mode</label><select value={mode} onChange={(e) => setMode(e.target.value as 'nearest' | 'ceil' | 'floor' | 'trunc')} className={calcSelectClass}><option value="nearest">Nearest</option><option value="ceil">Round Up (Ceil)</option><option value="floor">Round Down (Floor)</option><option value="trunc">Truncate</option></select></div>
      </div>
      {rounded !== null && <CalcResultBanner label="Rounded Value" value={String(rounded)} />}
    </CalcCard>
  );
}

export function BasicCalculatorsPage() {
  const { activeSubTab, trackRecent } = useAppState();
  const [tab, setTab] = useState<TabId>('general');

  useEffect(() => {
    if (activeSubTab && TABS.some((t) => t.id === activeSubTab)) {
      setTab(activeSubTab as TabId);
    }
  }, [activeSubTab]);

  const handleSelect = (id: TabId) => {
    setTab(id);
    trackRecent(`basic-${id}`);
  };

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-flex items-center rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-400 ring-1 ring-emerald-500/30">
            Phase 2 · Fully Functional
          </span>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            Basic Calculators
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Every basic tool runs on a pure, tested TypeScript calculation engine with zero{' '}
            <code className="rounded bg-white/5 px-1.5 py-0.5 font-mono text-xs">eval()</code>.
          </p>
        </div>
      </div>

      {/* Category Sub-Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {TABS.map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                active
                  ? 'accent-gradient text-white shadow-lg shadow-indigo-500/25'
                  : 'border border-[var(--border-subtle)] bg-white/[0.03] text-[var(--text-secondary)] hover:border-violet-500/35 hover:text-[var(--text-primary)]'
              }`}
            >
              <CategoryIcon name={item.icon} className="h-3.5 w-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Active Tool */}
      <motion.div
        key={tab}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.18 }}
        className={tab === 'general' ? 'max-w-lg' : 'max-w-2xl'}
      >
        {tab === 'general' && <BasicCalculatorWidget />}
        {tab === 'percentage' && <PercentageCalculator />}
        {tab === 'ratio' && <RatioCalculator />}
        {tab === 'average' && <AverageCalculator />}
        {tab === 'fraction' && <FractionCalculator />}
        {tab === 'square' && <SquareCalculator />}
        {tab === 'cube' && <CubeCalculator />}
        {tab === 'hcflcm' && <HcfLcmTool />}
        {tab === 'rounding' && <RoundingTool />}
      </motion.div>
    </div>
  );
}
