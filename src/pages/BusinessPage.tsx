import { useState } from 'react';
import {
  calculateBreakEven,
  calculateBusinessGrowth,
  calculateCommission,
  calculateMarginMarkup,
  calculateSalaryBreakdown,
} from '../calculators/business/businessEngine';
import { useAppState } from '../hooks/useAppState';
import { formatNumberDisplay } from '../utils/format';
import {
  CalcCard,
  CalcError,
  calcInputClass,
  calcLabelClass,
  CalcMetricGrid,
  CalcResultBanner,
  CalcSubmitButton,
  PageHeader,
} from '../components/calculators/CalculatorUI';

type BizTab = 'margin' | 'breakeven' | 'commission' | 'salary' | 'growth';

export function BusinessPage() {
  const { addHistory, preferences } = useAppState();
  const [tab, setTab] = useState<BizTab>('margin');
  const [a, setA] = useState('1000');
  const [b, setB] = useState('1500');
  const [c, setC] = useState('30');
  const [err, setErr] = useState<string | null>(null);
  const [res, setRes] = useState<{ label: string; value: string; metrics?: { label: string; value: string }[] } | null>(null);

  const fmt = (n: number) => formatNumberDisplay(n, 2, preferences.thousandsSeparator);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);

    if (tab === 'margin') {
      const out = calculateMarginMarkup(Number(a), Number(b));
      if (!out.ok) return setErr(out.error);
      setRes({
        label: 'Profit Margin / Markup',
        value: `${fmt(out.data.marginPercent)}% margin`,
        metrics: [
          { label: 'Net Profit', value: fmt(out.data.profit) },
          { label: 'Markup %', value: `${fmt(out.data.markupPercent)}%` },
        ],
      });
      addHistory({ calculatorId: 'biz-suite', calculatorName: 'Margin & Markup', category: 'business', expression: `Cost ${a}, Rev ${b}`, result: `${fmt(out.data.marginPercent)}%` });
    } else if (tab === 'breakeven') {
      const out = calculateBreakEven(Number(a), Number(b), Number(c));
      if (!out.ok) return setErr(out.error);
      setRes({
        label: 'Break-Even Units',
        value: `${out.data.units} units`,
        metrics: [
          { label: 'Contribution / Unit', value: fmt(out.data.contributionMargin) },
          { label: 'Break-Even Revenue', value: fmt(out.data.revenue) },
        ],
      });
      addHistory({ calculatorId: 'biz-suite', calculatorName: 'Break-Even Point', category: 'business', expression: `FC ${a}, SP ${b}, VC ${c}`, result: `${out.data.units} units` });
    } else if (tab === 'commission') {
      const out = calculateCommission(Number(a), Number(b));
      if (!out.ok) return setErr(out.error);
      setRes({
        label: 'Commission Amount',
        value: fmt(out.data.commission),
        metrics: [{ label: 'Net After Commission', value: fmt(out.data.netAmount) }],
      });
      addHistory({ calculatorId: 'biz-suite', calculatorName: 'Commission', category: 'business', expression: `${a} × ${b}%`, result: fmt(out.data.commission) });
    } else if (tab === 'salary') {
      const out = calculateSalaryBreakdown(Number(a), Number(b));
      if (!out.ok) return setErr(out.error);
      setRes({
        label: 'Monthly Net Salary',
        value: fmt(out.data.monthlyNet),
        metrics: [
          { label: 'Monthly Gross', value: fmt(out.data.monthlyGross) },
          { label: 'Monthly Deductions', value: fmt(out.data.monthlyDeductions) },
          { label: 'Annual Net', value: fmt(out.data.annualNet) },
        ],
      });
      addHistory({ calculatorId: 'biz-suite', calculatorName: 'Salary & Payroll', category: 'business', expression: `CTC ${a} (-${b}%)`, result: fmt(out.data.monthlyNet) });
    } else {
      const out = calculateBusinessGrowth(Number(a), Number(b));
      if (!out.ok) return setErr(out.error);
      setRes({
        label: 'Revenue Growth Rate',
        value: `${out.data.growthPercent > 0 ? '+' : ''}${fmt(out.data.growthPercent)}%`,
        metrics: [{ label: 'Change Amount', value: fmt(out.data.difference) }],
      });
      addHistory({ calculatorId: 'biz-suite', calculatorName: 'Business Growth', category: 'business', expression: `${a} → ${b}`, result: `${fmt(out.data.growthPercent)}%` });
    }
  };

  return (
    <div className="max-w-3xl space-y-6 pb-10">
      <PageHeader
        badge="Commercial & Payroll"
        title="Business Calculators"
        description="Profit margin, markup, break-even point, revenue, commission, salary/payroll & business growth."
      />

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'margin', label: 'Margin & Markup' },
          { id: 'breakeven', label: 'Break-Even' },
          { id: 'commission', label: 'Commission' },
          { id: 'salary', label: 'Salary / Payroll' },
          { id: 'growth', label: 'Business Growth' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => { setTab(t.id as BizTab); setRes(null); setErr(null); }}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
              tab === t.id
                ? 'accent-gradient text-white shadow'
                : 'border border-[var(--border-subtle)] bg-white/[0.03] text-[var(--text-secondary)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <CalcCard calcId="biz-suite" title="Business Calculator" description="Commercial metrics for pricing, payroll, and revenue planning." onReset={() => { setRes(null); setErr(null); }}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className={`grid grid-cols-1 gap-4 ${tab === 'breakeven' ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}>
            <div>
              <label className={calcLabelClass}>
                {tab === 'margin' ? 'Cost Price' : tab === 'breakeven' ? 'Fixed Costs' : tab === 'commission' ? 'Sales Amount' : tab === 'salary' ? 'Annual CTC' : 'Previous Revenue'}
              </label>
              <input type="number" step="any" value={a} onChange={(e) => setA(e.target.value)} className={calcInputClass} required />
            </div>
            <div>
              <label className={calcLabelClass}>
                {tab === 'margin' ? 'Selling Price / Revenue' : tab === 'breakeven' ? 'Selling Price / Unit' : tab === 'commission' ? 'Commission (%)' : tab === 'salary' ? 'Deductions (%)' : 'Current Revenue'}
              </label>
              <input type="number" step="any" value={b} onChange={(e) => setB(e.target.value)} className={calcInputClass} required />
            </div>
            {tab === 'breakeven' && (
              <div>
                <label className={calcLabelClass}>Variable Cost / Unit</label>
                <input type="number" step="any" value={c} onChange={(e) => setC(e.target.value)} className={calcInputClass} required />
              </div>
            )}
          </div>
          <CalcError message={err} />
          <CalcSubmitButton label="Calculate" />
        </form>
        {res && (
          <>
            <CalcResultBanner label={res.label} value={res.value} />
            {res.metrics && <CalcMetricGrid items={res.metrics} />}
          </>
        )}
      </CalcCard>
    </div>
  );
}
