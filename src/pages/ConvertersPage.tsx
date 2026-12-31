import { useMemo, useState } from 'react';
import { ArrowLeftRight } from 'lucide-react';
import { CONVERTER_CATEGORIES, convertUnit } from '../calculators/converters/converterEngine';
import { useAppState } from '../hooks/useAppState';
import { formatNumberDisplay } from '../utils/format';
import {
  CalcCard,
  calcInputClass,
  calcLabelClass,
  CalcResultBanner,
  calcSelectClass,
  PageHeader,
} from '../components/calculators/CalculatorUI';

export function ConvertersPage() {
  const { addHistory, preferences } = useAppState();
  const [catId, setCatId] = useState('length');
  const category = useMemo(
    () => CONVERTER_CATEGORIES.find((c) => c.id === catId) ?? CONVERTER_CATEGORIES[0],
    [catId],
  );

  const [fromId, setFromId] = useState(category.units[2].id);
  const [toId, setToId] = useState(category.units[3].id);
  const [inputVal, setInputVal] = useState('1');

  const switchCategory = (nextId: string) => {
    const next = CONVERTER_CATEGORIES.find((c) => c.id === nextId) ?? CONVERTER_CATEGORIES[0];
    setCatId(next.id);
    setFromId(next.units[0].id);
    setToId(next.units[1]?.id ?? next.units[0].id);
    setInputVal('1');
  };

  const num = Number(inputVal);
  const converted =
    inputVal.trim() !== '' && Number.isFinite(num)
      ? convertUnit(catId, num, fromId, toId)
      : null;

  const fromUnit = category.units.find((u) => u.id === fromId);
  const toUnit = category.units.find((u) => u.id === toId);

  const formattedOut =
    converted && converted.ok
      ? `${formatNumberDisplay(converted.value, preferences.decimalPrecision, preferences.thousandsSeparator)} ${toUnit?.symbol ?? ''}`
      : '—';

  const handleSwap = () => {
    setFromId(toId);
    setToId(fromId);
  };

  const saveToHistory = () => {
    if (!converted || !converted.ok) return;
    addHistory({
      calculatorId: 'conv-units',
      calculatorName: `${category.label} Converter`,
      category: 'converters',
      expression: `${inputVal} ${fromUnit?.symbol ?? fromId} → ${toUnit?.symbol ?? toId}`,
      result: formattedOut,
    });
  };

  return (
    <div className="max-w-3xl space-y-6 pb-10">
      <PageHeader
        badge="13 Domains · Live"
        title="Unit Converters"
        description="Convert length, area, volume, weight, temperature, speed, time, pressure, power, energy, data, angle & density."
      />

      <div className="flex flex-wrap gap-2">
        {CONVERTER_CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => switchCategory(c.id)}
            className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              catId === c.id
                ? 'accent-gradient text-white shadow'
                : 'border border-[var(--border-subtle)] bg-white/[0.03] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      <CalcCard
        calcId="conv-units"
        title={`${category.label} Converter`}
        description="Instant unit conversion with one-click unit swap."
        onReset={() => setInputVal('1')}
      >
        <div className="space-y-4">
          <div>
            <label className={calcLabelClass}>Value to Convert</label>
            <input
              type="number"
              step="any"
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              className={calcInputClass}
            />
          </div>

          <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-[1fr_auto_1fr]">
            <div>
              <label className={calcLabelClass}>From Unit</label>
              <select value={fromId} onChange={(e) => setFromId(e.target.value)} className={calcSelectClass}>
                {category.units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.label} ({u.symbol})
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handleSwap}
              className="flex h-10 w-full items-center justify-center rounded-xl border border-violet-500/35 bg-violet-500/15 px-3 text-violet-300 transition hover:bg-violet-500/25 sm:w-10"
              aria-label="Swap units"
              title="Swap units"
            >
              <ArrowLeftRight className="h-4 w-4" />
            </button>

            <div>
              <label className={calcLabelClass}>To Unit</label>
              <select value={toId} onChange={(e) => setToId(e.target.value)} className={calcSelectClass}>
                {category.units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.label} ({u.symbol})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="button"
            onClick={saveToHistory}
            className="accent-gradient w-full rounded-xl py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:brightness-110"
          >
            Log Conversion to History
          </button>
        </div>

        <CalcResultBanner
          label={`${inputVal || 0} ${fromUnit?.symbol ?? ''} equals`}
          value={formattedOut}
          copyValue={converted && converted.ok ? String(converted.value) : ''}
        />
      </CalcCard>
    </div>
  );
}
