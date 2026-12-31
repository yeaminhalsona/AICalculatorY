import { useState } from 'react';
import { calculateFuelCost, calculateMileage } from '../calculators/daily/dailyEngine';
import { calculateEVChargingCost, calculateRunningCost } from '../calculators/automobile/automobileEngine';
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

type AutoTab = 'mileage' | 'trip' | 'ev' | 'running';

export function AutomobilePage() {
  const { addHistory, preferences } = useAppState();
  const [tab, setTab] = useState<AutoTab>('ev');
  const [a, setA] = useState('50');
  const [b, setB] = useState('20');
  const [c, setC] = useState('80');
  const [d, setD] = useState('10');
  const [err, setErr] = useState<string | null>(null);
  const [res, setRes] = useState<{ label: string; value: string; metrics?: { label: string; value: string }[] } | null>(null);

  const fmt = (n: number) => formatNumberDisplay(n, 2, preferences.thousandsSeparator);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);

    if (tab === 'mileage') {
      const out = calculateMileage(Number(a), Number(b));
      if (!out.ok) return setErr(out.error);
      const val = `${fmt(out.data.kmPerLiter)} km/L`;
      setRes({ label: 'Vehicle Mileage', value: val, metrics: [{ label: 'Consumption', value: `${fmt(out.data.litersPer100Km)} L/100km` }] });
      addHistory({ calculatorId: 'auto-suite', calculatorName: 'Vehicle Mileage', category: 'automobile', expression: `${a}km / ${b}L`, result: val });
    } else if (tab === 'trip') {
      const out = calculateFuelCost(Number(a), Number(b), Number(c));
      if (!out.ok) return setErr(out.error);
      const val = fmt(out.data.totalCost);
      setRes({
        label: 'Total Trip Fuel Cost',
        value: val,
        metrics: [
          { label: 'Fuel Needed', value: `${fmt(out.data.fuelNeeded)} L` },
          { label: 'Cost / km', value: fmt(out.data.costPerKm) },
        ],
      });
      addHistory({ calculatorId: 'auto-suite', calculatorName: 'Trip Fuel Cost', category: 'automobile', expression: `${a}km @ ${b}km/L`, result: val });
    } else if (tab === 'ev') {
      const out = calculateEVChargingCost(Number(a), Number(b), Number(c), Number(d));
      if (!out.ok) return setErr(out.error);
      const val = fmt(out.data.totalCost);
      setRes({
        label: 'EV Charging Cost (90% efficiency)',
        value: val,
        metrics: [{ label: 'Energy Drawn', value: `${fmt(out.data.energyNeededKwh)} kWh` }],
      });
      addHistory({ calculatorId: 'auto-suite', calculatorName: 'EV Charging Cost', category: 'automobile', expression: `${a}kWh (${b}%→${c}%)`, result: val });
    } else {
      const out = calculateRunningCost(Number(a), Number(b), Number(c), Number(d));
      if (!out.ok) return setErr(out.error);
      const val = `${fmt(out.data.totalMonthly)} / mo`;
      setRes({
        label: 'Monthly Running Cost',
        value: val,
        metrics: [
          { label: 'Monthly Fuel', value: fmt(out.data.monthlyFuel) },
          { label: 'Annual Total', value: fmt(out.data.annualTotal) },
          { label: 'True Cost / km', value: fmt(out.data.costPerKm) },
        ],
      });
      addHistory({ calculatorId: 'auto-suite', calculatorName: 'Vehicle Running Cost', category: 'automobile', expression: `${a}km/mo`, result: val });
    }
  };

  return (
    <div className="max-w-3xl space-y-6 pb-10">
      <PageHeader
        badge="Vehicles & EV"
        title="Automobile Calculators"
        description="Vehicle mileage, trip & fuel cost, EV charging cost & monthly ownership running cost."
      />

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'ev', label: 'EV Charging Cost' },
          { id: 'mileage', label: 'Vehicle Mileage' },
          { id: 'trip', label: 'Fuel / Trip Cost' },
          { id: 'running', label: 'Running Cost' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => { setTab(t.id as AutoTab); setRes(null); setErr(null); }}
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

      <CalcCard calcId="auto-suite" title="Automobile Calculator" description="Fuel, EV, and total ownership cost planning." onReset={() => { setRes(null); setErr(null); }}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className={`grid grid-cols-1 gap-4 ${tab === 'mileage' ? 'sm:grid-cols-2' : tab === 'trip' ? 'sm:grid-cols-3' : 'sm:grid-cols-2 lg:grid-cols-4'}`}>
            <div>
              <label className={calcLabelClass}>
                {tab === 'ev' ? 'Battery (kWh)' : tab === 'running' ? 'Monthly km' : 'Distance (km)'}
              </label>
              <input type="number" step="any" value={a} onChange={(e) => setA(e.target.value)} className={calcInputClass} required />
            </div>
            <div>
              <label className={calcLabelClass}>
                {tab === 'ev' ? 'Current Charge (%)' : tab === 'mileage' ? 'Fuel Used (L)' : tab === 'trip' ? 'Mileage (km/L)' : 'Fuel Cost / km'}
              </label>
              <input type="number" step="any" value={b} onChange={(e) => setB(e.target.value)} className={calcInputClass} required />
            </div>
            {tab !== 'mileage' && (
              <div>
                <label className={calcLabelClass}>
                  {tab === 'ev' ? 'Target Charge (%)' : tab === 'trip' ? 'Fuel Price / L' : 'Maint. / mo'}
                </label>
                <input type="number" step="any" value={c} onChange={(e) => setC(e.target.value)} className={calcInputClass} required />
              </div>
            )}
            {(tab === 'ev' || tab === 'running') && (
              <div>
                <label className={calcLabelClass}>
                  {tab === 'ev' ? 'Rate / kWh' : 'Insurance / mo'}
                </label>
                <input type="number" step="any" value={d} onChange={(e) => setD(e.target.value)} className={calcInputClass} required />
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
