import { useState } from 'react';
import {
  calculateCompoundInterest,
  calculateEMI,
  calculateInflation,
  calculateInvestmentReturn,
  calculateRD,
  calculateRetirement,
  calculateSimpleInterest,
  calculateSIP,
  calculateStepUpSIP,
} from '../calculators/finance/financeEngine';
import { useAppState } from '../hooks/useAppState';
import { formatNumberDisplay } from '../utils/format';
import {
  CalcCard,
  CalcError,
  calcInputClass,
  calcLabelClass,
  CalcMetricGrid,
  CalcResultBanner,
  calcSelectClass,
  CalcSubmitButton,
  PageHeader,
} from '../components/calculators/CalculatorUI';

type FinTab =
  | 'emi'
  | 'sip'
  | 'stepup'
  | 'fd'
  | 'rd'
  | 'compound'
  | 'simple'
  | 'retirement'
  | 'inflation'
  | 'return';

const TABS: { id: FinTab; label: string }[] = [
  { id: 'emi', label: 'Loan / EMI' },
  { id: 'sip', label: 'SIP' },
  { id: 'stepup', label: 'Step-up SIP' },
  { id: 'fd', label: 'FD' },
  { id: 'rd', label: 'RD' },
  { id: 'compound', label: 'Compound' },
  { id: 'simple', label: 'Simple' },
  { id: 'retirement', label: 'Retirement' },
  { id: 'inflation', label: 'Inflation' },
  { id: 'return', label: 'Return / CAGR' },
];

export function FinancePage() {
  const { addHistory, preferences } = useAppState();
  const [tab, setTab] = useState<FinTab>('emi');
  const fmt = (n: number) => formatNumberDisplay(n, 2, preferences.thousandsSeparator);

  // Shared inputs per tab
  const [principal, setPrincipal] = useState('500000');
  const [rate, setRate] = useState('9.5');
  const [tenure, setTenure] = useState('60');
  const [years, setYears] = useState('10');
  const [monthly, setMonthly] = useState('10000');
  const [stepUp, setStepUp] = useState('10');
  const [freq, setFreq] = useState('4');
  const [currAge, setCurrAge] = useState('28');
  const [retAge, setRetAge] = useState('60');
  const [finalVal, setFinalVal] = useState('250000');

  const [err, setErr] = useState<string | null>(null);
  const [result, setResult] = useState<{
    label: string;
    value: string;
    subtext?: string;
    metrics: { label: string; value: string }[];
  } | null>(null);

  const switchTab = (next: FinTab) => {
    setTab(next);
    setErr(null);
    setResult(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);

    if (tab === 'emi') {
      const res = calculateEMI(Number(principal), Number(rate), Number(tenure));
      if (!res.ok) return setErr(res.error);
      const val = fmt(res.data.emi);
      setResult({
        label: 'Monthly EMI',
        value: val,
        subtext: `Over ${tenure} months at ${rate}% p.a.`,
        metrics: [
          { label: 'Principal', value: fmt(res.data.principal) },
          { label: 'Total Interest', value: fmt(res.data.totalInterest) },
          { label: 'Total Payable', value: fmt(res.data.totalPayment) },
        ],
      });
      addHistory({ calculatorId: 'fin-emi', calculatorName: 'EMI / Loan Calculator', category: 'finance', expression: `${principal} @ ${rate}% × ${tenure}m`, result: val });
    } else if (tab === 'sip') {
      const res = calculateSIP(Number(monthly), Number(rate), Number(years));
      if (!res.ok) return setErr(res.error);
      const val = fmt(res.data.futureValue);
      setResult({
        label: 'Future Value',
        value: val,
        metrics: [
          { label: 'Total Invested', value: fmt(res.data.invested) },
          { label: 'Est. Returns', value: fmt(res.data.estimatedReturns) },
          { label: 'Wealth Gain', value: `${fmt((res.data.estimatedReturns / res.data.invested) * 100)}%` },
        ],
      });
      addHistory({ calculatorId: 'fin-sip', calculatorName: 'SIP Calculator', category: 'finance', expression: `${monthly}/mo @ ${rate}% for ${years}y`, result: val });
    } else if (tab === 'stepup') {
      const res = calculateStepUpSIP(Number(monthly), Number(stepUp), Number(rate), Number(years));
      if (!res.ok) return setErr(res.error);
      const val = fmt(res.data.futureValue);
      setResult({
        label: 'Step-Up Future Value',
        value: val,
        metrics: [
          { label: 'Total Invested', value: fmt(res.data.invested) },
          { label: 'Est. Returns', value: fmt(res.data.estimatedReturns) },
          { label: 'Annual Step-up', value: `${stepUp}%` },
        ],
      });
      addHistory({ calculatorId: 'fin-sip', calculatorName: 'Step-up SIP', category: 'finance', expression: `${monthly}/mo (+${stepUp}%/y) @ ${rate}% × ${years}y`, result: val });
    } else if (tab === 'fd' || tab === 'compound') {
      const res = calculateCompoundInterest(Number(principal), Number(rate), Number(years), Number(freq));
      if (!res.ok) return setErr(res.error);
      const val = fmt(res.data.totalAmount);
      setResult({
        label: tab === 'fd' ? 'FD Maturity Value' : 'Compound Total',
        value: val,
        metrics: [
          { label: 'Principal', value: fmt(res.data.principal) },
          { label: 'Total Interest', value: fmt(res.data.interest) },
          { label: 'Compounding / yr', value: `${freq}×` },
        ],
      });
      addHistory({ calculatorId: 'fin-compound', calculatorName: tab === 'fd' ? 'FD Calculator' : 'Compound Interest', category: 'finance', expression: `${principal} @ ${rate}% for ${years}y`, result: val });
    } else if (tab === 'rd') {
      const res = calculateRD(Number(monthly), Number(rate), Number(tenure));
      if (!res.ok) return setErr(res.error);
      const val = fmt(res.data.futureValue);
      setResult({
        label: 'RD Maturity Value',
        value: val,
        subtext: 'Quarterly compounded recurring deposit',
        metrics: [
          { label: 'Total Deposited', value: fmt(res.data.invested) },
          { label: 'Interest Earned', value: fmt(res.data.estimatedReturns) },
          { label: 'Tenure', value: `${tenure} months` },
        ],
      });
      addHistory({ calculatorId: 'fin-compound', calculatorName: 'RD Calculator', category: 'finance', expression: `${monthly}/mo @ ${rate}% × ${tenure}m`, result: val });
    } else if (tab === 'simple') {
      const res = calculateSimpleInterest(Number(principal), Number(rate), Number(years));
      if (!res.ok) return setErr(res.error);
      const val = fmt(res.data.totalAmount);
      setResult({
        label: 'Total Amount',
        value: val,
        metrics: [
          { label: 'Principal', value: fmt(res.data.principal) },
          { label: 'Simple Interest', value: fmt(res.data.interest) },
          { label: 'Time', value: `${years} yrs` },
        ],
      });
      addHistory({ calculatorId: 'fin-compound', calculatorName: 'Simple Interest', category: 'finance', expression: `${principal} @ ${rate}% for ${years}y`, result: val });
    } else if (tab === 'retirement') {
      const res = calculateRetirement(Number(currAge), Number(retAge), Number(principal), Number(monthly), Number(rate));
      if (!res.ok) return setErr(res.error);
      const val = fmt(res.data.corpus);
      setResult({
        label: 'Projected Retirement Corpus',
        value: val,
        subtext: `Over ${res.data.yearsToGrow} years`,
        metrics: [
          { label: 'Total Contributed', value: fmt(res.data.totalInvested) },
          { label: 'Investment Growth', value: fmt(res.data.totalReturns) },
          { label: 'Years to Grow', value: `${res.data.yearsToGrow}` },
        ],
      });
      addHistory({ calculatorId: 'fin-sip', calculatorName: 'Retirement Calculator', category: 'finance', expression: `Age ${currAge}→${retAge} @ ${rate}%`, result: val });
    } else if (tab === 'inflation') {
      const res = calculateInflation(Number(principal), Number(rate), Number(years));
      if (!res.ok) return setErr(res.error);
      const val = fmt(res.data.futureCost);
      setResult({
        label: 'Inflation-Adjusted Future Cost',
        value: val,
        metrics: [
          { label: 'Today’s Cost', value: fmt(Number(principal)) },
          { label: 'Future Purchasing Value', value: fmt(res.data.realValueOfTodayMoney) },
          { label: 'Value Eroded', value: fmt(res.data.purchasingPowerLoss) },
        ],
      });
      addHistory({ calculatorId: 'fin-compound', calculatorName: 'Inflation Calculator', category: 'finance', expression: `${principal} @ ${rate}% for ${years}y`, result: val });
    } else if (tab === 'return') {
      const res = calculateInvestmentReturn(Number(principal), Number(finalVal), Number(years));
      if (!res.ok) return setErr(res.error);
      const val = `${fmt(res.data.cagrPercent)}% / yr`;
      setResult({
        label: 'Annualized Return (CAGR)',
        value: val,
        metrics: [
          { label: 'Absolute Gain / Loss', value: fmt(res.data.absoluteGain) },
          { label: 'Total Return', value: `${fmt(res.data.totalReturnPercent)}%` },
          { label: 'Duration', value: `${years} yrs` },
        ],
      });
      addHistory({ calculatorId: 'fin-compound', calculatorName: 'Investment Return (CAGR)', category: 'finance', expression: `${principal} → ${finalVal} (${years}y)`, result: val });
    }
  };

  return (
    <div className="max-w-3xl space-y-6 pb-10">
      <PageHeader
        badge="Finance & Investment"
        title="Finance & Investment Calculators"
        description="Loan, EMI, SIP, Step-up SIP, FD, RD, Simple & Compound Interest, Retirement, Inflation & CAGR."
      />

      <div className="flex gap-2 overflow-x-auto pb-1">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => switchTab(t.id)}
            className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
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
        calcId={tab === 'emi' ? 'fin-emi' : tab === 'sip' || tab === 'stepup' ? 'fin-sip' : 'fin-compound'}
        title={TABS.find((t) => t.id === tab)?.label + ' Calculator'}
        description="Enter your values below for a verified financial breakdown."
        onReset={() => {
          setErr(null);
          setResult(null);
        }}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {(tab === 'emi' || tab === 'fd' || tab === 'compound' || tab === 'simple' || tab === 'inflation' || tab === 'return' || tab === 'retirement') && (
              <div>
                <label className={calcLabelClass}>
                  {tab === 'retirement' ? 'Current Savings' : tab === 'inflation' ? 'Current Amount / Cost' : 'Principal Amount'}
                </label>
                <input type="number" step="any" value={principal} onChange={(e) => setPrincipal(e.target.value)} className={calcInputClass} required />
              </div>
            )}

            {(tab === 'sip' || tab === 'stepup' || tab === 'rd' || tab === 'retirement') && (
              <div>
                <label className={calcLabelClass}>Monthly Contribution / Deposit</label>
                <input type="number" step="any" value={monthly} onChange={(e) => setMonthly(e.target.value)} className={calcInputClass} required />
              </div>
            )}

            {tab === 'stepup' && (
              <div>
                <label className={calcLabelClass}>Annual Step-up (%)</label>
                <input type="number" step="any" value={stepUp} onChange={(e) => setStepUp(e.target.value)} className={calcInputClass} required />
              </div>
            )}

            {tab === 'return' && (
              <div>
                <label className={calcLabelClass}>Final Investment Value</label>
                <input type="number" step="any" value={finalVal} onChange={(e) => setFinalVal(e.target.value)} className={calcInputClass} required />
              </div>
            )}

            {tab !== 'return' && (
              <div>
                <label className={calcLabelClass}>
                  {tab === 'inflation' ? 'Annual Inflation Rate (%)' : 'Annual Interest / Return Rate (%)'}
                </label>
                <input type="number" step="any" value={rate} onChange={(e) => setRate(e.target.value)} className={calcInputClass} required />
              </div>
            )}

            {(tab === 'emi' || tab === 'rd') && (
              <div>
                <label className={calcLabelClass}>Tenure (Months)</label>
                <input type="number" step="1" value={tenure} onChange={(e) => setTenure(e.target.value)} className={calcInputClass} required />
              </div>
            )}

            {(tab === 'sip' || tab === 'stepup' || tab === 'fd' || tab === 'compound' || tab === 'simple' || tab === 'inflation' || tab === 'return') && (
              <div>
                <label className={calcLabelClass}>Duration (Years)</label>
                <input type="number" step="any" value={years} onChange={(e) => setYears(e.target.value)} className={calcInputClass} required />
              </div>
            )}

            {(tab === 'fd' || tab === 'compound') && (
              <div>
                <label className={calcLabelClass}>Compounding Frequency</label>
                <select value={freq} onChange={(e) => setFreq(e.target.value)} className={calcSelectClass}>
                  <option value="1">Annually (1×/yr)</option>
                  <option value="2">Semi-Annually (2×/yr)</option>
                  <option value="4">Quarterly (4×/yr)</option>
                  <option value="12">Monthly (12×/yr)</option>
                  <option value="365">Daily (365×/yr)</option>
                </select>
              </div>
            )}

            {tab === 'retirement' && (
              <>
                <div>
                  <label className={calcLabelClass}>Current Age</label>
                  <input type="number" step="1" value={currAge} onChange={(e) => setCurrAge(e.target.value)} className={calcInputClass} required />
                </div>
                <div>
                  <label className={calcLabelClass}>Retirement Age</label>
                  <input type="number" step="1" value={retAge} onChange={(e) => setRetAge(e.target.value)} className={calcInputClass} required />
                </div>
              </>
            )}
          </div>

          <CalcError message={err} />
          <CalcSubmitButton label="Calculate Breakdown" />
        </form>

        {result && (
          <>
            <CalcResultBanner label={result.label} value={result.value} subtext={result.subtext} />
            <CalcMetricGrid items={result.metrics} />
          </>
        )}
      </CalcCard>
    </div>
  );
}
