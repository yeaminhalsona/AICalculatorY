/**
 * Pure Unit Converter engine covering 13 measurement domains.
 */

import { cleanFloatingPoint } from '../basic/expressionParser';

export interface UnitDef {
  id: string;
  label: string;
  symbol: string;
  toBase: number; // Multiplier to convert unit -> SI/base unit (ignored for temperature)
}

export interface ConverterCategory {
  id: string;
  label: string;
  baseUnit: string;
  units: UnitDef[];
}

export const CONVERTER_CATEGORIES: ConverterCategory[] = [
  {
    id: 'length',
    label: 'Length',
    baseUnit: 'm',
    units: [
      { id: 'mm', label: 'Millimeter', symbol: 'mm', toBase: 0.001 },
      { id: 'cm', label: 'Centimeter', symbol: 'cm', toBase: 0.01 },
      { id: 'm', label: 'Meter', symbol: 'm', toBase: 1 },
      { id: 'km', label: 'Kilometer', symbol: 'km', toBase: 1000 },
      { id: 'in', label: 'Inch', symbol: 'in', toBase: 0.0254 },
      { id: 'ft', label: 'Foot', symbol: 'ft', toBase: 0.3048 },
      { id: 'yd', label: 'Yard', symbol: 'yd', toBase: 0.9144 },
      { id: 'mi', label: 'Mile', symbol: 'mi', toBase: 1609.344 },
    ],
  },
  {
    id: 'area',
    label: 'Area',
    baseUnit: 'm²',
    units: [
      { id: 'mm2', label: 'Square mm', symbol: 'mm²', toBase: 1e-6 },
      { id: 'cm2', label: 'Square cm', symbol: 'cm²', toBase: 1e-4 },
      { id: 'm2', label: 'Square Meter', symbol: 'm²', toBase: 1 },
      { id: 'km2', label: 'Square km', symbol: 'km²', toBase: 1e6 },
      { id: 'ft2', label: 'Square Foot', symbol: 'ft²', toBase: 0.09290304 },
      { id: 'acre', label: 'Acre', symbol: 'ac', toBase: 4046.8564224 },
      { id: 'ha', label: 'Hectare', symbol: 'ha', toBase: 10000 },
    ],
  },
  {
    id: 'volume',
    label: 'Volume',
    baseUnit: 'L',
    units: [
      { id: 'ml', label: 'Milliliter', symbol: 'mL', toBase: 0.001 },
      { id: 'l', label: 'Liter', symbol: 'L', toBase: 1 },
      { id: 'm3', label: 'Cubic Meter', symbol: 'm³', toBase: 1000 },
      { id: 'gal_us', label: 'US Gallon', symbol: 'gal', toBase: 3.785411784 },
      { id: 'qt', label: 'US Quart', symbol: 'qt', toBase: 0.946352946 },
      { id: 'floz', label: 'US Fluid Ounce', symbol: 'fl oz', toBase: 0.0295735296 },
    ],
  },
  {
    id: 'weight',
    label: 'Weight',
    baseUnit: 'kg',
    units: [
      { id: 'mg', label: 'Milligram', symbol: 'mg', toBase: 1e-6 },
      { id: 'g', label: 'Gram', symbol: 'g', toBase: 0.001 },
      { id: 'kg', label: 'Kilogram', symbol: 'kg', toBase: 1 },
      { id: 't', label: 'Metric Ton', symbol: 't', toBase: 1000 },
      { id: 'oz', label: 'Ounce', symbol: 'oz', toBase: 0.028349523125 },
      { id: 'lb', label: 'Pound', symbol: 'lb', toBase: 0.45359237 },
    ],
  },
  {
    id: 'temperature',
    label: 'Temperature',
    baseUnit: 'C',
    units: [
      { id: 'C', label: 'Celsius', symbol: '°C', toBase: 1 },
      { id: 'F', label: 'Fahrenheit', symbol: '°F', toBase: 1 },
      { id: 'K', label: 'Kelvin', symbol: 'K', toBase: 1 },
    ],
  },
  {
    id: 'speed',
    label: 'Speed',
    baseUnit: 'm/s',
    units: [
      { id: 'ms', label: 'Meters/sec', symbol: 'm/s', toBase: 1 },
      { id: 'kmh', label: 'Kilometers/hr', symbol: 'km/h', toBase: 1 / 3.6 },
      { id: 'mph', label: 'Miles/hr', symbol: 'mph', toBase: 0.44704 },
      { id: 'knot', label: 'Knot', symbol: 'kn', toBase: 0.5144444444 },
    ],
  },
  {
    id: 'time',
    label: 'Time',
    baseUnit: 's',
    units: [
      { id: 'ms', label: 'Millisecond', symbol: 'ms', toBase: 0.001 },
      { id: 's', label: 'Second', symbol: 's', toBase: 1 },
      { id: 'min', label: 'Minute', symbol: 'min', toBase: 60 },
      { id: 'h', label: 'Hour', symbol: 'h', toBase: 3600 },
      { id: 'd', label: 'Day', symbol: 'd', toBase: 86400 },
      { id: 'wk', label: 'Week', symbol: 'wk', toBase: 604800 },
    ],
  },
  {
    id: 'pressure',
    label: 'Pressure',
    baseUnit: 'Pa',
    units: [
      { id: 'pa', label: 'Pascal', symbol: 'Pa', toBase: 1 },
      { id: 'kpa', label: 'Kilopascal', symbol: 'kPa', toBase: 1000 },
      { id: 'bar', label: 'Bar', symbol: 'bar', toBase: 100000 },
      { id: 'atm', label: 'Atmosphere', symbol: 'atm', toBase: 101325 },
      { id: 'psi', label: 'PSI', symbol: 'psi', toBase: 6894.757293 },
    ],
  },
  {
    id: 'power',
    label: 'Power',
    baseUnit: 'W',
    units: [
      { id: 'w', label: 'Watt', symbol: 'W', toBase: 1 },
      { id: 'kw', label: 'Kilowatt', symbol: 'kW', toBase: 1000 },
      { id: 'mw', label: 'Megawatt', symbol: 'MW', toBase: 1e6 },
      { id: 'hp', label: 'Horsepower', symbol: 'hp', toBase: 745.699872 },
    ],
  },
  {
    id: 'energy',
    label: 'Energy',
    baseUnit: 'J',
    units: [
      { id: 'j', label: 'Joule', symbol: 'J', toBase: 1 },
      { id: 'kj', label: 'Kilojoule', symbol: 'kJ', toBase: 1000 },
      { id: 'cal', label: 'Calorie', symbol: 'cal', toBase: 4.184 },
      { id: 'kcal', label: 'Kilocalorie', symbol: 'kcal', toBase: 4184 },
      { id: 'wh', label: 'Watt-hour', symbol: 'Wh', toBase: 3600 },
      { id: 'kwh', label: 'Kilowatt-hour', symbol: 'kWh', toBase: 3.6e6 },
    ],
  },
  {
    id: 'data',
    label: 'Data Storage',
    baseUnit: 'B',
    units: [
      { id: 'b', label: 'Byte', symbol: 'B', toBase: 1 },
      { id: 'kb', label: 'Kilobyte (SI)', symbol: 'KB', toBase: 1000 },
      { id: 'mb', label: 'Megabyte (SI)', symbol: 'MB', toBase: 1e6 },
      { id: 'gb', label: 'Gigabyte (SI)', symbol: 'GB', toBase: 1e9 },
      { id: 'tb', label: 'Terabyte (SI)', symbol: 'TB', toBase: 1e12 },
      { id: 'kib', label: 'Kibibyte (1024)', symbol: 'KiB', toBase: 1024 },
      { id: 'mib', label: 'Mebibyte (1024²)', symbol: 'MiB', toBase: 1024 ** 2 },
      { id: 'gib', label: 'Gibibyte (1024³)', symbol: 'GiB', toBase: 1024 ** 3 },
    ],
  },
  {
    id: 'angle',
    label: 'Angle',
    baseUnit: 'deg',
    units: [
      { id: 'deg', label: 'Degree', symbol: '°', toBase: 1 },
      { id: 'rad', label: 'Radian', symbol: 'rad', toBase: 180 / Math.PI },
      { id: 'grad', label: 'Gradian', symbol: 'grad', toBase: 0.9 },
      { id: 'turn', label: 'Full Turn', symbol: 'rev', toBase: 360 },
    ],
  },
  {
    id: 'density',
    label: 'Density',
    baseUnit: 'kg/m³',
    units: [
      { id: 'kgm3', label: 'kg/m³', symbol: 'kg/m³', toBase: 1 },
      { id: 'gcm3', label: 'g/cm³', symbol: 'g/cm³', toBase: 1000 },
      { id: 'gl', label: 'g/L', symbol: 'g/L', toBase: 1 },
      { id: 'lbft3', label: 'lb/ft³', symbol: 'lb/ft³', toBase: 16.01846337 },
    ],
  },
];

function convertTemperature(value: number, from: string, to: string): number {
  let celsius = value;
  if (from === 'F') celsius = ((value - 32) * 5) / 9;
  else if (from === 'K') celsius = value - 273.15;

  if (to === 'F') return (celsius * 9) / 5 + 32;
  if (to === 'K') return celsius + 273.15;
  return celsius;
}

export function convertUnit(
  categoryId: string,
  value: number,
  fromUnitId: string,
  toUnitId: string,
): { ok: true; value: number } | { ok: false; error: string } {
  if (!Number.isFinite(value)) return { ok: false, error: 'Enter a valid number' };
  const category = CONVERTER_CATEGORIES.find((c) => c.id === categoryId);
  if (!category) return { ok: false, error: 'Unknown category' };

  if (categoryId === 'temperature') {
    const out = convertTemperature(value, fromUnitId, toUnitId);
    return { ok: true, value: cleanFloatingPoint(out) };
  }

  const from = category.units.find((u) => u.id === fromUnitId);
  const to = category.units.find((u) => u.id === toUnitId);
  if (!from || !to) return { ok: false, error: 'Unknown unit' };

  const inBase = value * from.toBase;
  const result = inBase / to.toBase;
  return { ok: true, value: cleanFloatingPoint(result) };
}
