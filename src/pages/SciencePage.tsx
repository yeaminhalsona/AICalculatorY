import { useState } from 'react';
import {
  calcDensity,
  calcDistance,
  calcForce,
  calcKineticEnergy,
  calcOhmsCurrent,
  calcOhmsResistance,
  calcOhmsVoltage,
  calcPower,
  calcPressure,
  calcSpeed,
  calcTime,
  calcWork,
  type SciCalcOutput,
} from '../calculators/science/scienceEngine';
import { useAppState } from '../hooks/useAppState';
import { formatNumberDisplay } from '../utils/format';
import {
  CalcCard,
  CalcError,
  calcInputClass,
  calcLabelClass,
  CalcResultBanner,
  CalcSubmitButton,
  PageHeader,
} from '../components/calculators/CalculatorUI';

interface SciToolConfig {
  id: string;
  label: string;
  formula: string;
  aLabel: string;
  bLabel: string;
  aDef: string;
  bDef: string;
  run: (a: number, b: number) => { ok: true; data: SciCalcOutput } | { ok: false; error: string };
}

const TOOLS: SciToolConfig[] = [
  { id: 'speed', label: 'Speed', formula: 'v = d / t', aLabel: 'Distance (m)', bLabel: 'Time (s)', aDef: '100', bDef: '10', run: calcSpeed },
  { id: 'distance', label: 'Distance', formula: 'd = v × t', aLabel: 'Speed (m/s)', bLabel: 'Time (s)', aDef: '20', bDef: '5', run: calcDistance },
  { id: 'time', label: 'Time', formula: 't = d / v', aLabel: 'Distance (m)', bLabel: 'Speed (m/s)', aDef: '250', bDef: '25', run: calcTime },
  { id: 'force', label: 'Force', formula: 'F = m × a', aLabel: 'Mass (kg)', bLabel: 'Acceleration (m/s²)', aDef: '10', bDef: '9.8', run: calcForce },
  { id: 'work', label: 'Work', formula: 'W = F × d', aLabel: 'Force (N)', bLabel: 'Distance (m)', aDef: '50', bDef: '4', run: calcWork },
  { id: 'power', label: 'Power', formula: 'P = W / t', aLabel: 'Work (J)', bLabel: 'Time (s)', aDef: '500', bDef: '10', run: calcPower },
  { id: 'energy', label: 'Kinetic Energy', formula: 'KE = ½mv²', aLabel: 'Mass (kg)', bLabel: 'Velocity (m/s)', aDef: '5', bDef: '10', run: calcKineticEnergy },
  { id: 'density', label: 'Density', formula: 'ρ = m / V', aLabel: 'Mass (kg)', bLabel: 'Volume (m³)', aDef: '1000', bDef: '1', run: calcDensity },
  { id: 'pressure', label: 'Pressure', formula: 'P = F / A', aLabel: 'Force (N)', bLabel: 'Area (m²)', aDef: '200', bDef: '2', run: calcPressure },
  { id: 'voltage', label: 'Voltage (V)', formula: 'V = I × R', aLabel: 'Current (A)', bLabel: 'Resistance (Ω)', aDef: '2', bDef: '10', run: calcOhmsVoltage },
  { id: 'current', label: 'Current (I)', formula: 'I = V / R', aLabel: 'Voltage (V)', bLabel: 'Resistance (Ω)', aDef: '12', bDef: '4', run: calcOhmsCurrent },
  { id: 'resistance', label: 'Resistance (R)', formula: 'R = V / I', aLabel: 'Voltage (V)', bLabel: 'Current (A)', aDef: '24', bDef: '3', run: calcOhmsResistance },
];

export function SciencePage() {
  const { addHistory, preferences } = useAppState();
  const [toolId, setToolId] = useState(TOOLS[0].id);
  const tool = TOOLS.find((t) => t.id === toolId) ?? TOOLS[0];

  const [a, setA] = useState(tool.aDef);
  const [b, setB] = useState(tool.bDef);
  const [out, setOut] = useState<SciCalcOutput | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const selectTool = (next: SciToolConfig) => {
    setToolId(next.id);
    setA(next.aDef);
    setB(next.bDef);
    setOut(null);
    setErr(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = tool.run(Number(a), Number(b));
    if (!res.ok) {
      setErr(res.error);
      setOut(null);
      return;
    }
    setErr(null);
    setOut(res.data);
    const display = `${formatNumberDisplay(res.data.value, preferences.decimalPrecision, preferences.thousandsSeparator)} ${res.data.unit}`;
    addHistory({
      calculatorId: 'sci-ohms',
      calculatorName: `${tool.label} Calculator`,
      category: 'science',
      expression: res.data.steps,
      result: display,
    });
  };

  return (
    <div className="max-w-3xl space-y-6 pb-10">
      <PageHeader
        badge="Physics & Electronics"
        title="Science & Engineering Calculators"
        description="Motion, force, work, power, energy, density, pressure, and Ohm’s Law with step-by-step formulas."
      />

      <div className="flex flex-wrap gap-2">
        {TOOLS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => selectTool(t)}
            className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tool.id === t.id
                ? 'accent-gradient text-white shadow'
                : 'border border-[var(--border-subtle)] bg-white/[0.03] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <CalcCard
        calcId="sci-ohms"
        title={`${tool.label} Calculator`}
        description="Standard SI unit engineering calculator with transparent calculation steps."
        formula={tool.formula}
        onReset={() => {
          setA(tool.aDef);
          setB(tool.bDef);
          setOut(null);
          setErr(null);
        }}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={calcLabelClass}>{tool.aLabel}</label>
              <input type="number" step="any" value={a} onChange={(e) => setA(e.target.value)} className={calcInputClass} required />
            </div>
            <div>
              <label className={calcLabelClass}>{tool.bLabel}</label>
              <input type="number" step="any" value={b} onChange={(e) => setB(e.target.value)} className={calcInputClass} required />
            </div>
          </div>
          <CalcError message={err} />
          <CalcSubmitButton label={`Calculate ${tool.label}`} />
        </form>

        {out && (
          <CalcResultBanner
            label={tool.label}
            value={`${formatNumberDisplay(out.value, preferences.decimalPrecision, preferences.thousandsSeparator)} ${out.unit}`}
            subtext={`Step: ${out.steps}`}
            copyValue={String(out.value)}
          />
        )}
      </CalcCard>
    </div>
  );
}
