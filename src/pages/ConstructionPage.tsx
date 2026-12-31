import { useState } from 'react';
import {
  calculateBricks,
  calculateConcreteMix,
  calculatePaint,
  calculateRoofing,
  calculateTiles,
} from '../calculators/construction/constructionEngine';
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

type ConstTab = 'concrete' | 'brick' | 'tile' | 'paint' | 'roof';

export function ConstructionPage() {
  const { addHistory, preferences } = useAppState();
  const [tab, setTab] = useState<ConstTab>('concrete');
  const [vol, setVol] = useState('1');
  const [cPart, setCPart] = useState('1');
  const [sPart, setSPart] = useState('1.5');
  const [aPart, setAPart] = useState('3');
  const [len, setLen] = useState('10');
  const [ht, setHt] = useState('3');
  const [thick, setThick] = useState('0.23');
  const [area, setArea] = useState('40');
  const [tileArea, setTileArea] = useState('0.36');
  const [coats, setCoats] = useState('2');
  const [cov, setCov] = useState('10');
  const [pitch, setPitch] = useState('25');
  const [costM2, setCostM2] = useState('500');
  const [err, setErr] = useState<string | null>(null);
  const [res, setRes] = useState<{ label: string; value: string; metrics: { label: string; value: string }[] } | null>(null);

  const fmt = (n: number) => formatNumberDisplay(n, 2, preferences.thousandsSeparator);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);

    if (tab === 'concrete') {
      const out = calculateConcreteMix(Number(vol), Number(cPart), Number(sPart), Number(aPart));
      if (!out.ok) return setErr(out.error);
      const val = `${out.data.cementBags50kg} bags cement`;
      setRes({
        label: 'Concrete Mix Quantities',
        value: val,
        metrics: [
          { label: 'Cement (kg)', value: `${fmt(out.data.cementKg)} kg` },
          { label: 'Sand Volume', value: `${fmt(out.data.sandM3)} m³` },
          { label: 'Aggregate Volume', value: `${fmt(out.data.aggregateM3)} m³` },
        ],
      });
      addHistory({ calculatorId: 'const-suite', calculatorName: 'Concrete Mix', category: 'construction', expression: `${vol} m³ (${cPart}:${sPart}:${aPart})`, result: val });
    } else if (tab === 'brick') {
      const out = calculateBricks(Number(len), Number(ht), Number(thick));
      if (!out.ok) return setErr(out.error);
      const val = `${out.data.bricksRequired} bricks`;
      setRes({
        label: 'Estimated Bricks (incl. 5% wastage)',
        value: val,
        metrics: [{ label: 'Wall Volume', value: `${fmt(out.data.wallVolumeM3)} m³` }],
      });
      addHistory({ calculatorId: 'const-suite', calculatorName: 'Brick Quantity', category: 'construction', expression: `${len}×${ht}×${thick} m`, result: val });
    } else if (tab === 'tile') {
      const out = calculateTiles(Number(area), Number(tileArea));
      if (!out.ok) return setErr(out.error);
      const val = `${out.data.tilesWithWastage} tiles`;
      setRes({
        label: 'Tiles Needed (incl. 10% wastage)',
        value: val,
        metrics: [{ label: 'Exact Count', value: fmt(out.data.tilesExact) }],
      });
      addHistory({ calculatorId: 'const-suite', calculatorName: 'Tile / Flooring', category: 'construction', expression: `${area} m² / ${tileArea} m²`, result: val });
    } else if (tab === 'paint') {
      const out = calculatePaint(Number(area), Number(coats), Number(cov));
      if (!out.ok) return setErr(out.error);
      const val = `${fmt(out.data.litersRequired)} L`;
      setRes({
        label: 'Paint Quantity Required',
        value: val,
        metrics: [{ label: 'Total Coat Area', value: `${fmt(out.data.totalPaintAreaM2)} m²` }],
      });
      addHistory({ calculatorId: 'const-suite', calculatorName: 'Paint Quantity', category: 'construction', expression: `${area} m² × ${coats} coats`, result: val });
    } else {
      const out = calculateRoofing(Number(len), Number(ht), Number(pitch), Number(costM2));
      if (!out.ok) return setErr(out.error);
      const val = `${fmt(out.data.slopedAreaM2)} m²`;
      setRes({
        label: 'Sloped Roofing Area',
        value: val,
        metrics: [
          { label: 'Flat Footprint', value: `${fmt(out.data.flatAreaM2)} m²` },
          { label: 'Est. Material Cost', value: fmt(out.data.estimatedCost) },
        ],
      });
      addHistory({ calculatorId: 'const-suite', calculatorName: 'Roofing Calculator', category: 'construction', expression: `${len}×${ht} m @ ${pitch}°`, result: val });
    }
  };

  return (
    <div className="max-w-3xl space-y-6 pb-10">
      <PageHeader
        badge="Civil & Site Estimation"
        title="Construction Calculators"
        description="Cement, sand, aggregate, concrete mix, brick quantity, tiles, flooring, paint & roofing estimators."
      />

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'concrete', label: 'Concrete / Cement / Sand / Agg' },
          { id: 'brick', label: 'Brick Quantity' },
          { id: 'tile', label: 'Tile / Flooring' },
          { id: 'paint', label: 'Paint Quantity' },
          { id: 'roof', label: 'Roofing' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => { setTab(t.id as ConstTab); setRes(null); setErr(null); }}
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

      <CalcCard calcId="const-suite" title="Construction Estimator" description="Standard civil estimation formulas with wastage allowances." onReset={() => { setRes(null); setErr(null); }}>
        <form onSubmit={handleSubmit} className="space-y-4">
          {tab === 'concrete' && (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div><label className={calcLabelClass}>Volume (m³)</label><input type="number" step="any" value={vol} onChange={(e) => setVol(e.target.value)} className={calcInputClass} required /></div>
              <div><label className={calcLabelClass}>Cement Part</label><input type="number" step="any" value={cPart} onChange={(e) => setCPart(e.target.value)} className={calcInputClass} required /></div>
              <div><label className={calcLabelClass}>Sand Part</label><input type="number" step="any" value={sPart} onChange={(e) => setSPart(e.target.value)} className={calcInputClass} required /></div>
              <div><label className={calcLabelClass}>Aggregate Part</label><input type="number" step="any" value={aPart} onChange={(e) => setAPart(e.target.value)} className={calcInputClass} required /></div>
            </div>
          )}
          {tab === 'brick' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div><label className={calcLabelClass}>Wall Length (m)</label><input type="number" step="any" value={len} onChange={(e) => setLen(e.target.value)} className={calcInputClass} required /></div>
              <div><label className={calcLabelClass}>Wall Height (m)</label><input type="number" step="any" value={ht} onChange={(e) => setHt(e.target.value)} className={calcInputClass} required /></div>
              <div><label className={calcLabelClass}>Thickness (m)</label><input type="number" step="any" value={thick} onChange={(e) => setThick(e.target.value)} className={calcInputClass} required /></div>
            </div>
          )}
          {tab === 'tile' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div><label className={calcLabelClass}>Floor Area (m²)</label><input type="number" step="any" value={area} onChange={(e) => setArea(e.target.value)} className={calcInputClass} required /></div>
              <div><label className={calcLabelClass}>Single Tile Area (m²)</label><input type="number" step="any" value={tileArea} onChange={(e) => setTileArea(e.target.value)} className={calcInputClass} required /></div>
            </div>
          )}
          {tab === 'paint' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div><label className={calcLabelClass}>Wall Area (m²)</label><input type="number" step="any" value={area} onChange={(e) => setArea(e.target.value)} className={calcInputClass} required /></div>
              <div><label className={calcLabelClass}>Number of Coats</label><input type="number" step="1" value={coats} onChange={(e) => setCoats(e.target.value)} className={calcInputClass} required /></div>
              <div><label className={calcLabelClass}>Coverage (m²/L)</label><input type="number" step="any" value={cov} onChange={(e) => setCov(e.target.value)} className={calcInputClass} required /></div>
            </div>
          )}
          {tab === 'roof' && (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div><label className={calcLabelClass}>Length (m)</label><input type="number" step="any" value={len} onChange={(e) => setLen(e.target.value)} className={calcInputClass} required /></div>
              <div><label className={calcLabelClass}>Width (m)</label><input type="number" step="any" value={ht} onChange={(e) => setHt(e.target.value)} className={calcInputClass} required /></div>
              <div><label className={calcLabelClass}>Pitch (°)</label><input type="number" step="any" value={pitch} onChange={(e) => setPitch(e.target.value)} className={calcInputClass} required /></div>
              <div><label className={calcLabelClass}>Cost / m²</label><input type="number" step="any" value={costM2} onChange={(e) => setCostM2(e.target.value)} className={calcInputClass} /></div>
            </div>
          )}

          <CalcError message={err} />
          <CalcSubmitButton label="Estimate Quantity" />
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
