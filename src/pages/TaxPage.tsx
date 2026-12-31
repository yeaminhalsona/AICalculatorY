import { useState } from 'react';
import { calculateDiscount, calculateGST, calculateProfitLoss } from '../calculators/tax/taxEngine';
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

type TaxTab = 'gst' | 'vat' | 'discount' | 'profit';
const GST_SLABS = [0, 5, 12, 18, 28];

export function TaxPage() {
  const { addHistory, preferences } = useAppState();
  const [tab, setTab] = useState<TaxTab>('gst');
  const [mode, setMode] = useState<'add' | 'remove'>('add');
  const [amount, setAmount] = useState('1000');
  const [rate, setRate] = useState('18');
  const [discount, setDiscount] = useState('15');
  const [cp, setCp] = useState('800');
  const [sp, setSp] = useState('1000');
  const [err, setErr] = useState<string | null>(null);
  const [res, setRes] = useState<{ label: string; value: string; metrics: { label: string; value: string }[] } | null>(null);

  const fmt = (n: number) => formatNumberDisplay(n, 2, preferences.thousandsSeparator);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);

    if (tab === 'gst' || tab === 'vat') {
      const out = calculateGST(Number(amount), Number(rate), mode);
      if (!out.ok) return setErr(out.error);
      const val = fmt(out.data.totalAmount);
      const metrics =
        tab === 'gst'
          ? [
              { label: 'Base Price (Excl. GST)', value: fmt(out.data.baseAmount) },
              { label: 'Total GST', value: fmt(out.data.gstAmount) },
              { label: 'CGST (50%)', value: fmt(out.data.cgst) },
              { label: 'SGST (50%)', value: fmt(out.data.sgst) },
              { label: 'IGST (100%)', value: fmt(out.data.igst) },
            ]
          : [
              { label: 'Net Price (Excl. VAT)', value: fmt(out.data.baseAmount) },
              { label: `VAT (${rate}%)`, value: fmt(out.data.gstAmount) },
              { label: 'Gross Total', value: fmt(out.data.totalAmount) },
            ];
      setRes({
        label: mode === 'add' ? `Total (Incl. ${tab.toUpperCase()})` : `Base Amount (${tab.toUpperCase()} Removed)`,
        value: mode === 'add' ? val : fmt(out.data.baseAmount),
        metrics,
      });
      addHistory({
        calculatorId: 'tax-gst',
        calculatorName: `${tab.toUpperCase()} Calculator`,
        category: 'tax',
        expression: `${mode === 'add' ? '+' : '-'}${rate}% ${tab.toUpperCase()} on ${amount}`,
        result: mode === 'add' ? val : fmt(out.data.baseAmount),
      });
    } else if (tab === 'discount') {
      const out = calculateDiscount(Number(amount), Number(discount));
      if (!out.ok) return setErr(out.error);
      const val = fmt(out.data.finalPrice);
      setRes({
        label: 'Final Price After Discount',
        value: val,
        metrics: [
          { label: 'Original Price', value: fmt(Number(amount)) },
          { label: 'You Save', value: fmt(out.data.savings) },
          { label: 'Discount %', value: `${discount}%` },
        ],
      });
      addHistory({
        calculatorId: 'tax-gst',
        calculatorName: 'Discount Calculator',
        category: 'tax',
        expression: `${amount} - ${discount}%`,
        result: val,
      });
    } else {
      const out = calculateProfitLoss(Number(cp), Number(sp));
      if (!out.ok) return setErr(out.error);
      const val = `${out.data.status.toUpperCase()}: ${fmt(out.data.difference)}`;
      setRes({
        label: out.data.status === 'profit' ? 'Net Profit' : out.data.status === 'loss' ? 'Net Loss' : 'Break-Even',
        value: fmt(out.data.difference),
        metrics: [
          { label: `${out.data.status === 'loss' ? 'Loss' : 'Profit'} % (on CP)`, value: `${fmt(out.data.percent)}%` },
          { label: 'Margin % (on SP)', value: `${fmt(out.data.marginPercent)}%` },
          { label: 'Status', value: out.data.status.toUpperCase() },
        ],
      });
      addHistory({
        calculatorId: 'tax-gst',
        calculatorName: 'Profit & Loss',
        category: 'tax',
        expression: `CP ${cp} → SP ${sp}`,
        result: val,
      });
    }
  };

  return (
    <div className="max-w-3xl space-y-6 pb-10">
      <PageHeader
        badge="Tax & Business"
        title="GST & Tax Calculators"
        description="Add or remove GST with CGST/SGST/IGST breakdown, VAT, Discount, and Profit & Loss."
      />

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'gst', label: 'GST (CGST/SGST/IGST)' },
          { id: 'vat', label: 'VAT' },
          { id: 'discount', label: 'Discount' },
          { id: 'profit', label: 'Profit & Loss' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setTab(t.id as TaxTab);
              setRes(null);
              setErr(null);
            }}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
              tab === t.id
                ? 'accent-gradient text-white shadow'
                : 'border border-[var(--border-subtle)] bg-white/[0.03] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <CalcCard
        calcId="tax-gst"
        title={tab === 'gst' ? 'GST Calculator' : tab === 'vat' ? 'VAT Calculator' : tab === 'discount' ? 'Discount Calculator' : 'Profit & Loss Calculator'}
        description="Switch between inclusive and exclusive tax calculations cleanly."
        onReset={() => {
          setRes(null);
          setErr(null);
        }}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {(tab === 'gst' || tab === 'vat') && (
            <>
              <div className="grid grid-cols-2 gap-2 rounded-xl bg-[var(--bg-input)] p-1">
                <button
                  type="button"
                  onClick={() => setMode('add')}
                  className={`rounded-lg py-2 text-xs font-semibold transition ${
                    mode === 'add' ? 'accent-gradient text-white' : 'text-[var(--text-secondary)]'
                  }`}
                >
                  Add {tab.toUpperCase()} (Exclusive)
                </button>
                <button
                  type="button"
                  onClick={() => setMode('remove')}
                  className={`rounded-lg py-2 text-xs font-semibold transition ${
                    mode === 'remove' ? 'accent-gradient text-white' : 'text-[var(--text-secondary)]'
                  }`}
                >
                  Remove {tab.toUpperCase()} (Inclusive)
                </button>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className={calcLabelClass}>Amount</label>
                  <input type="number" step="any" value={amount} onChange={(e) => setAmount(e.target.value)} className={calcInputClass} required />
                </div>
                <div>
                  <label className={calcLabelClass}>{tab.toUpperCase()} Rate (%)</label>
                  <input type="number" step="any" value={rate} onChange={(e) => setRate(e.target.value)} className={calcInputClass} required />
                </div>
              </div>
              {tab === 'gst' && (
                <div className="flex flex-wrap gap-2">
                  {GST_SLABS.map((slab) => (
                    <button
                      key={slab}
                      type="button"
                      onClick={() => setRate(String(slab))}
                      className={`rounded-lg border px-3 py-1 text-xs font-semibold transition ${
                        Number(rate) === slab
                          ? 'border-violet-400 bg-violet-500/20 text-violet-300'
                          : 'border-[var(--border-subtle)] bg-white/5 text-[var(--text-secondary)]'
                      }`}
                    >
                      {slab}%
                    </button>
                  ))}
                </div>
              )}
            </>
          )}

          {tab === 'discount' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className={calcLabelClass}>Original Price</label>
                <input type="number" step="any" value={amount} onChange={(e) => setAmount(e.target.value)} className={calcInputClass} required />
              </div>
              <div>
                <label className={calcLabelClass}>Discount (%)</label>
                <input type="number" step="any" value={discount} onChange={(e) => setDiscount(e.target.value)} className={calcInputClass} required />
              </div>
            </div>
          )}

          {tab === 'profit' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className={calcLabelClass}>Cost Price (CP)</label>
                <input type="number" step="any" value={cp} onChange={(e) => setCp(e.target.value)} className={calcInputClass} required />
              </div>
              <div>
                <label className={calcLabelClass}>Selling Price (SP)</label>
                <input type="number" step="any" value={sp} onChange={(e) => setSp(e.target.value)} className={calcInputClass} required />
              </div>
            </div>
          )}

          <CalcError message={err} />
          <CalcSubmitButton label="Calculate" />
        </form>

        {res && (
          <>
            <CalcResultBanner label={res.label} value={res.value} />
            <CalcMetricGrid items={res.metrics} />
          </>
        )}
      </CalcCard>
    </div>
  );
}
