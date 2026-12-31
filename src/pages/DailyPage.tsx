import { useState } from 'react';
import { percentChange } from '../calculators/basic';
import {
  calculateAge,
  calculateDateDiff,
  calculateElectricityBill,
  calculateFuelCost,
  calculateMileage,
  calculateTimeAddSub,
  convertNumberBase,
  type NumberBase,
} from '../calculators/daily/dailyEngine';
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

type DailyTab = 'age' | 'date' | 'time' | 'fuel' | 'mileage' | 'electricity' | 'pct' | 'base';

export function DailyPage() {
  const { addHistory, preferences } = useAppState();
  const [tab, setTab] = useState<DailyTab>('age');

  const today = new Date().toISOString().slice(0, 10);
  const [dob, setDob] = useState('2000-01-15');
  const [dateA, setDateA] = useState(today);
  const [dateB, setDateB] = useState('2027-01-01');
  const [h1, setH1] = useState('2');
  const [m1, setM1] = useState('45');
  const [h2, setH2] = useState('1');
  const [m2, setM2] = useState('30');
  const [timeOp, setTimeOp] = useState<'add' | 'sub'>('add');
  const [dist, setDist] = useState('300');
  const [mileage, setMileage] = useState('15');
  const [price, setPrice] = useState('100');
  const [fuelUsed, setFuelUsed] = useState('20');
  const [watts, setWatts] = useState('1000');
  const [hrs, setHrs] = useState('5');
  const [days, setDays] = useState('30');
  const [kwhRate, setKwhRate] = useState('8');
  const [pFrom, setPFrom] = useState('120');
  const [pTo, setPTo] = useState('150');
  const [baseVal, setBaseVal] = useState('255');
  const [fromBase, setFromBase] = useState<NumberBase>(10);
  const [toBase, setToBase] = useState<NumberBase>(16);

  const [err, setErr] = useState<string | null>(null);
  const [res, setRes] = useState<{ label: string; value: string; subtext?: string; metrics?: { label: string; value: string }[] } | null>(null);

  const fmt = (n: number) => formatNumberDisplay(n, 2, preferences.thousandsSeparator);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);

    if (tab === 'age') {
      const out = calculateAge(dob, dateA);
      if (!out.ok) return setErr(out.error);
      const val = `${out.data.years}y ${out.data.months}m ${out.data.days}d`;
      setRes({ label: 'Exact Age', value: val, subtext: `${fmt(out.data.totalDays)} total days lived` });
      addHistory({ calculatorId: 'daily-tools', calculatorName: 'Age Calculator', category: 'daily', expression: `DOB ${dob}`, result: val });
    } else if (tab === 'date') {
      const out = calculateDateDiff(dateA, dateB);
      if (!out.ok) return setErr(out.error);
      const val = `${out.data.totalDays} days`;
      setRes({
        label: 'Date Difference',
        value: val,
        metrics: [
          { label: 'Weeks + Days', value: `${out.data.weeks}w ${out.data.remainingDays}d` },
          { label: 'Total Hours', value: fmt(out.data.hours) },
        ],
      });
      addHistory({ calculatorId: 'daily-tools', calculatorName: 'Date Difference', category: 'daily', expression: `${dateA} ↔ ${dateB}`, result: val });
    } else if (tab === 'time') {
      const out = calculateTimeAddSub(Number(h1), Number(m1), Number(h2), Number(m2), timeOp);
      const val = `${out.sign}${out.hours}h ${out.minutes}m`;
      setRes({ label: 'Time Result', value: val, subtext: `Total: ${out.totalMinutes} minutes` });
      addHistory({ calculatorId: 'daily-tools', calculatorName: 'Time Calculator', category: 'daily', expression: `${h1}h${m1}m ${timeOp} ${h2}h${m2}m`, result: val });
    } else if (tab === 'fuel') {
      const out = calculateFuelCost(Number(dist), Number(mileage), Number(price));
      if (!out.ok) return setErr(out.error);
      const val = fmt(out.data.totalCost);
      setRes({
        label: 'Estimated Trip Fuel Cost',
        value: val,
        metrics: [
          { label: 'Fuel Required', value: `${fmt(out.data.fuelNeeded)} L` },
          { label: 'Cost per km', value: fmt(out.data.costPerKm) },
        ],
      });
      addHistory({ calculatorId: 'daily-tools', calculatorName: 'Fuel Cost', category: 'daily', expression: `${dist}km @ ${mileage}km/L`, result: val });
    } else if (tab === 'mileage') {
      const out = calculateMileage(Number(dist), Number(fuelUsed));
      if (!out.ok) return setErr(out.error);
      const val = `${fmt(out.data.kmPerLiter)} km/L`;
      setRes({ label: 'Vehicle Mileage', value: val, subtext: `${fmt(out.data.litersPer100Km)} L / 100 km` });
      addHistory({ calculatorId: 'daily-tools', calculatorName: 'Mileage Calculator', category: 'daily', expression: `${dist}km / ${fuelUsed}L`, result: val });
    } else if (tab === 'electricity') {
      const out = calculateElectricityBill(Number(watts), Number(hrs), Number(days), Number(kwhRate));
      if (!out.ok) return setErr(out.error);
      const val = fmt(out.data.totalCost);
      setRes({
        label: 'Estimated Electricity Bill',
        value: val,
        metrics: [
          { label: 'Daily Usage', value: `${fmt(out.data.kwhPerDay)} kWh` },
          { label: 'Total Usage', value: `${fmt(out.data.totalKwh)} kWh` },
        ],
      });
      addHistory({ calculatorId: 'daily-tools', calculatorName: 'Electricity Bill', category: 'daily', expression: `${watts}W × ${hrs}h × ${days}d`, result: val });
    } else if (tab === 'pct') {
      const out = percentChange(Number(pFrom), Number(pTo));
      if (!out.ok) return setErr(out.error);
      const val = `${out.value > 0 ? '+' : ''}${fmt(out.value)}%`;
      setRes({ label: `Percentage ${out.direction}`, value: val, subtext: `From ${pFrom} to ${pTo}` });
      addHistory({ calculatorId: 'daily-tools', calculatorName: '% Increase/Decrease', category: 'daily', expression: `${pFrom} → ${pTo}`, result: val });
    } else {
      const out = convertNumberBase(baseVal, fromBase, toBase);
      if (!out.ok) return setErr(out.error);
      setRes({ label: `Base-${toBase} Value`, value: out.data, subtext: `From Base-${fromBase}: ${baseVal}` });
      addHistory({ calculatorId: 'daily-tools', calculatorName: 'Number Base Converter', category: 'daily', expression: `${baseVal} (base ${fromBase} → ${toBase})`, result: out.data });
    }
  };

  return (
    <div className="max-w-3xl space-y-6 pb-10">
      <PageHeader
        badge="Everyday Utilities"
        title="Daily Tools"
        description="Age, Date Difference, Time, Fuel Cost, Mileage, Electricity Bill, % Change & Number System Converter."
      />

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'age', label: 'Age' },
          { id: 'date', label: 'Date Diff' },
          { id: 'time', label: 'Time' },
          { id: 'fuel', label: 'Fuel Cost' },
          { id: 'mileage', label: 'Mileage' },
          { id: 'electricity', label: 'Electricity Bill' },
          { id: 'pct', label: '% Inc / Dec' },
          { id: 'base', label: 'Number Base' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => { setTab(t.id as DailyTab); setRes(null); setErr(null); }}
            className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === t.id
                ? 'accent-gradient text-white shadow'
                : 'border border-[var(--border-subtle)] bg-white/[0.03] text-[var(--text-secondary)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <CalcCard calcId="daily-tools" title="Daily Utility Calculator" description="Practical everyday calculations logged to your local history." onReset={() => { setRes(null); setErr(null); }}>
        <form onSubmit={handleSubmit} className="space-y-4">
          {tab === 'age' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div><label className={calcLabelClass}>Date of Birth</label><input type="date" value={dob} onChange={(e) => setDob(e.target.value)} className={calcInputClass} required /></div>
              <div><label className={calcLabelClass}>As of Date</label><input type="date" value={dateA} onChange={(e) => setDateA(e.target.value)} className={calcInputClass} required /></div>
            </div>
          )}

          {tab === 'date' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div><label className={calcLabelClass}>Start Date</label><input type="date" value={dateA} onChange={(e) => setDateA(e.target.value)} className={calcInputClass} required /></div>
              <div><label className={calcLabelClass}>End Date</label><input type="date" value={dateB} onChange={(e) => setDateB(e.target.value)} className={calcInputClass} required /></div>
            </div>
          )}

          {tab === 'time' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                <div><label className={calcLabelClass}>Hours 1</label><input type="number" value={h1} onChange={(e) => setH1(e.target.value)} className={calcInputClass} /></div>
                <div><label className={calcLabelClass}>Min 1</label><input type="number" value={m1} onChange={(e) => setM1(e.target.value)} className={calcInputClass} /></div>
                <div><label className={calcLabelClass}>Op</label><select value={timeOp} onChange={(e) => setTimeOp(e.target.value as 'add' | 'sub')} className={calcSelectClass}><option value="add">+</option><option value="sub">−</option></select></div>
                <div><label className={calcLabelClass}>Hours 2</label><input type="number" value={h2} onChange={(e) => setH2(e.target.value)} className={calcInputClass} /></div>
                <div><label className={calcLabelClass}>Min 2</label><input type="number" value={m2} onChange={(e) => setM2(e.target.value)} className={calcInputClass} /></div>
              </div>
            </div>
          )}

          {tab === 'fuel' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div><label className={calcLabelClass}>Distance (km)</label><input type="number" step="any" value={dist} onChange={(e) => setDist(e.target.value)} className={calcInputClass} required /></div>
              <div><label className={calcLabelClass}>Mileage (km/L)</label><input type="number" step="any" value={mileage} onChange={(e) => setMileage(e.target.value)} className={calcInputClass} required /></div>
              <div><label className={calcLabelClass}>Fuel Price / L</label><input type="number" step="any" value={price} onChange={(e) => setPrice(e.target.value)} className={calcInputClass} required /></div>
            </div>
          )}

          {tab === 'mileage' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div><label className={calcLabelClass}>Distance Driven (km)</label><input type="number" step="any" value={dist} onChange={(e) => setDist(e.target.value)} className={calcInputClass} required /></div>
              <div><label className={calcLabelClass}>Fuel Consumed (L)</label><input type="number" step="any" value={fuelUsed} onChange={(e) => setFuelUsed(e.target.value)} className={calcInputClass} required /></div>
            </div>
          )}

          {tab === 'electricity' && (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div><label className={calcLabelClass}>Watts (W)</label><input type="number" step="any" value={watts} onChange={(e) => setWatts(e.target.value)} className={calcInputClass} required /></div>
              <div><label className={calcLabelClass}>Hours / Day</label><input type="number" step="any" value={hrs} onChange={(e) => setHrs(e.target.value)} className={calcInputClass} required /></div>
              <div><label className={calcLabelClass}>Days</label><input type="number" step="any" value={days} onChange={(e) => setDays(e.target.value)} className={calcInputClass} required /></div>
              <div><label className={calcLabelClass}>Rate / kWh</label><input type="number" step="any" value={kwhRate} onChange={(e) => setKwhRate(e.target.value)} className={calcInputClass} required /></div>
            </div>
          )}

          {tab === 'pct' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div><label className={calcLabelClass}>Initial Value</label><input type="number" step="any" value={pFrom} onChange={(e) => setPFrom(e.target.value)} className={calcInputClass} required /></div>
              <div><label className={calcLabelClass}>New Value</label><input type="number" step="any" value={pTo} onChange={(e) => setPTo(e.target.value)} className={calcInputClass} required /></div>
            </div>
          )}

          {tab === 'base' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div><label className={calcLabelClass}>Integer Value</label><input type="text" value={baseVal} onChange={(e) => setBaseVal(e.target.value)} className={calcInputClass} required /></div>
              <div><label className={calcLabelClass}>From Base</label><select value={fromBase} onChange={(e) => setFromBase(Number(e.target.value) as NumberBase)} className={calcSelectClass}><option value="2">Binary (2)</option><option value="8">Octal (8)</option><option value="10">Decimal (10)</option><option value="16">Hex (16)</option></select></div>
              <div><label className={calcLabelClass}>To Base</label><select value={toBase} onChange={(e) => setToBase(Number(e.target.value) as NumberBase)} className={calcSelectClass}><option value="2">Binary (2)</option><option value="8">Octal (8)</option><option value="10">Decimal (10)</option><option value="16">Hex (16)</option></select></div>
            </div>
          )}

          <CalcError message={err} />
          <CalcSubmitButton label="Calculate" />
        </form>

        {res && (
          <>
            <CalcResultBanner label={res.label} value={res.value} subtext={res.subtext} />
            {res.metrics && <CalcMetricGrid items={res.metrics} />}
          </>
        )}
      </CalcCard>
    </div>
  );
}
