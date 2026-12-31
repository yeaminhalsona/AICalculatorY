import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import {
  calculateBMI,
  calculateBMR,
  calculateBodyFat,
  calculateDailyCalories,
  calculateIdealWeight,
  type Sex,
} from '../calculators/health/healthEngine';
import { calculateProteinIntake, calculateWaterIntake } from '../calculators/health/healthExtras';
import { useAppState } from '../hooks/useAppState';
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

type HealthTab = 'bmi' | 'bmr' | 'calorie' | 'ideal' | 'bodyfat' | 'water' | 'protein';

export function HealthPage() {
  const { addHistory } = useAppState();
  const [tab, setTab] = useState<HealthTab>('bmi');
  const [unit, setUnit] = useState<'metric' | 'imperial'>('metric');
  const [sex, setSex] = useState<Sex>('male');
  const [weight, setWeight] = useState('70');
  const [height, setHeight] = useState('175');
  const [age, setAge] = useState('28');
  const [activity, setActivity] = useState('1.55');
  const [neck, setNeck] = useState('38');
  const [waist, setWaist] = useState('84');
  const [hip, setHip] = useState('94');
  const [err, setErr] = useState<string | null>(null);
  const [res, setRes] = useState<{ label: string; value: string; subtext?: string; metrics?: { label: string; value: string }[] } | null>(null);

  const toKg = (val: number) => (unit === 'imperial' ? val * 0.45359237 : val);
  const toCm = (val: number) => (unit === 'imperial' ? val * 2.54 : val);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    const kg = toKg(Number(weight));
    const cm = toCm(Number(height));

    if (tab === 'bmi') {
      const out = calculateBMI(kg, cm);
      if (!out.ok) return setErr(out.error);
      setRes({ label: 'Body Mass Index (BMI)', value: String(out.data.bmi), subtext: out.data.category });
      addHistory({ calculatorId: 'health-bmi', calculatorName: 'BMI Calculator', category: 'health', expression: `${kg.toFixed(1)}kg, ${cm.toFixed(1)}cm`, result: `${out.data.bmi} (${out.data.category})` });
    } else if (tab === 'bmr') {
      const out = calculateBMR(kg, cm, Number(age), sex);
      if (!out.ok) return setErr(out.error);
      setRes({ label: 'Basal Metabolic Rate (BMR)', value: `${Math.round(out.data.bmr)} kcal/day`, subtext: 'Mifflin-St Jeor equation' });
      addHistory({ calculatorId: 'health-bmi', calculatorName: 'BMR Calculator', category: 'health', expression: `${sex}, ${age}y, ${kg.toFixed(1)}kg`, result: `${Math.round(out.data.bmr)} kcal` });
    } else if (tab === 'calorie') {
      const bmr = calculateBMR(kg, cm, Number(age), sex);
      if (!bmr.ok) return setErr(bmr.error);
      const out = calculateDailyCalories(bmr.data.bmr, Number(activity));
      if (!out.ok) return setErr(out.error);
      setRes({
        label: 'Daily Maintenance Calories',
        value: `${out.data.maintenance} kcal/day`,
        metrics: [
          { label: 'Mild Loss (-300)', value: `${out.data.mildLoss} kcal` },
          { label: 'Maintenance', value: `${out.data.maintenance} kcal` },
          { label: 'Mild Gain (+300)', value: `${out.data.mildGain} kcal` },
        ],
      });
      addHistory({ calculatorId: 'health-bmi', calculatorName: 'Daily Calorie', category: 'health', expression: `TDEE (${activity}×)`, result: `${out.data.maintenance} kcal/day` });
    } else if (tab === 'ideal') {
      const out = calculateIdealWeight(cm, sex);
      if (!out.ok) return setErr(out.error);
      setRes({
        label: 'Estimated Ideal Weight',
        value: `${out.data.idealKg} kg`,
        metrics: [
          { label: 'Healthy Min (BMI 18.5)', value: `${out.data.rangeLowKg} kg` },
          { label: 'Healthy Max (BMI 24.9)', value: `${out.data.rangeHighKg} kg` },
        ],
      });
      addHistory({ calculatorId: 'health-bmi', calculatorName: 'Ideal Weight', category: 'health', expression: `${sex}, ${cm.toFixed(1)}cm`, result: `${out.data.idealKg} kg` });
    } else if (tab === 'water') {
      const out = calculateWaterIntake(kg, 30);
      setRes({ label: 'Estimated Daily Water Intake', value: `${out.liters} L / day`, subtext: `Approx. ${out.glasses250ml} glasses (250 ml each)` });
      addHistory({ calculatorId: 'health-bmi', calculatorName: 'Water Intake', category: 'health', expression: `${kg.toFixed(1)}kg`, result: `${out.liters} L` });
    } else if (tab === 'protein') {
      const out = calculateProteinIntake(kg, Number(activity) > 1.5 ? 1.6 : 1.1);
      setRes({ label: 'Estimated Daily Protein Intake', value: `${out.gramsMin}–${out.gramsMax} g / day`, subtext: 'General fitness estimate' });
      addHistory({ calculatorId: 'health-bmi', calculatorName: 'Protein Intake', category: 'health', expression: `${kg.toFixed(1)}kg`, result: `${out.gramsMin}-${out.gramsMax} g` });
    } else {
      const out = calculateBodyFat(sex, cm, toCm(Number(neck)), toCm(Number(waist)), toCm(Number(hip)));
      if (!out.ok) return setErr(out.error);
      setRes({ label: 'Estimated Body Fat', value: `${out.data.bodyFatPercent}%`, subtext: 'US Navy circumference method' });
      addHistory({ calculatorId: 'health-bmi', calculatorName: 'Body Fat Estimator', category: 'health', expression: `${sex}, waist ${waist}`, result: `${out.data.bodyFatPercent}%` });
    }
  };

  return (
    <div className="max-w-3xl space-y-6 pb-10">
      <PageHeader
        badge="Wellness Estimates"
        title="Health & Lifestyle Calculators"
        description="BMI, BMR, Daily Calories (TDEE), Ideal Weight, and Body Fat Estimator with metric/imperial units."
      />

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'bmi', label: 'BMI' },
          { id: 'bmr', label: 'BMR' },
          { id: 'calorie', label: 'Daily Calories' },
          { id: 'ideal', label: 'Ideal Weight' },
          { id: 'bodyfat', label: 'Body Fat' },
          { id: 'water', label: 'Water Intake' },
          { id: 'protein', label: 'Protein Intake' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => { setTab(t.id as HealthTab); setRes(null); setErr(null); }}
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

      <CalcCard calcId="health-bmi" title="Health Calculator" description="Switch between Metric (kg, cm) and Imperial (lb, in) units." onReset={() => { setRes(null); setErr(null); }}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-[var(--bg-input)] p-1">
            <button type="button" onClick={() => setUnit('metric')} className={`rounded-lg py-2 text-xs font-semibold ${unit === 'metric' ? 'accent-gradient text-white' : 'text-[var(--text-secondary)]'}`}>Metric (kg / cm)</button>
            <button type="button" onClick={() => setUnit('imperial')} className={`rounded-lg py-2 text-xs font-semibold ${unit === 'imperial' ? 'accent-gradient text-white' : 'text-[var(--text-secondary)]'}`}>Imperial (lb / in)</button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {tab !== 'bmi' && (
              <div>
                <label className={calcLabelClass}>Sex</label>
                <select value={sex} onChange={(e) => setSex(e.target.value as Sex)} className={calcSelectClass}>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                </select>
              </div>
            )}
            {(tab === 'bmi' || tab === 'bmr' || tab === 'calorie') && (
              <div>
                <label className={calcLabelClass}>Weight ({unit === 'metric' ? 'kg' : 'lb'})</label>
                <input type="number" step="any" value={weight} onChange={(e) => setWeight(e.target.value)} className={calcInputClass} required />
              </div>
            )}
            <div>
              <label className={calcLabelClass}>Height ({unit === 'metric' ? 'cm' : 'in'})</label>
              <input type="number" step="any" value={height} onChange={(e) => setHeight(e.target.value)} className={calcInputClass} required />
            </div>
            {(tab === 'bmr' || tab === 'calorie') && (
              <div>
                <label className={calcLabelClass}>Age (years)</label>
                <input type="number" step="1" value={age} onChange={(e) => setAge(e.target.value)} className={calcInputClass} required />
              </div>
            )}
            {tab === 'calorie' && (
              <div>
                <label className={calcLabelClass}>Activity Level</label>
                <select value={activity} onChange={(e) => setActivity(e.target.value)} className={calcSelectClass}>
                  <option value="1.2">Sedentary (little exercise)</option>
                  <option value="1.375">Light (1–3 days/week)</option>
                  <option value="1.55">Moderate (3–5 days/week)</option>
                  <option value="1.725">Active (6–7 days/week)</option>
                  <option value="1.9">Very Active (physical job)</option>
                </select>
              </div>
            )}
            {tab === 'bodyfat' && (
              <>
                <div><label className={calcLabelClass}>Neck ({unit === 'metric' ? 'cm' : 'in'})</label><input type="number" step="any" value={neck} onChange={(e) => setNeck(e.target.value)} className={calcInputClass} required /></div>
                <div><label className={calcLabelClass}>Waist ({unit === 'metric' ? 'cm' : 'in'})</label><input type="number" step="any" value={waist} onChange={(e) => setWaist(e.target.value)} className={calcInputClass} required /></div>
                {sex === 'female' && (
                  <div><label className={calcLabelClass}>Hip ({unit === 'metric' ? 'cm' : 'in'})</label><input type="number" step="any" value={hip} onChange={(e) => setHip(e.target.value)} className={calcInputClass} required /></div>
                )}
              </>
            )}
          </div>

          <CalcError message={err} />
          <CalcSubmitButton label="Calculate" />
        </form>

        {res && (
          <>
            <CalcResultBanner label={res.label} value={res.value} subtext={res.subtext} />
            {res.metrics && <CalcMetricGrid items={res.metrics} />}
          </>
        )}

        <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-amber-500/25 bg-amber-500/10 p-3 text-xs text-amber-300">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            <strong>Health Disclaimer:</strong> These calculators provide general informational estimates only and are not a substitute for professional medical advice, diagnosis, or treatment.
          </span>
        </div>
      </CalcCard>
    </div>
  );
}
