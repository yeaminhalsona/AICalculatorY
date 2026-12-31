import { gcd } from './basicMath';
import { cleanFloatingPoint } from './expressionParser';

export function calculateHCF(numbers: number[]): { ok: true; value: number } | { ok: false; error: string } {
  const ints = numbers.filter((n) => Number.isInteger(n) && n !== 0).map(Math.abs);
  if (ints.length < 2) return { ok: false, error: 'Enter at least two non-zero integers' };
  const result = ints.reduce((acc, n) => gcd(acc, n));
  return { ok: true, value: result };
}

export function calculateLCM(numbers: number[]): { ok: true; value: number } | { ok: false; error: string } {
  const ints = numbers.filter((n) => Number.isInteger(n) && n !== 0).map(Math.abs);
  if (ints.length < 2) return { ok: false, error: 'Enter at least two non-zero integers' };
  const lcmTwo = (a: number, b: number) => (a / gcd(a, b)) * b;
  const result = ints.reduce((acc, n) => lcmTwo(acc, n));
  if (!Number.isFinite(result)) return { ok: false, error: 'Result overflow' };
  return { ok: true, value: result };
}

export function roundNumber(
  value: number,
  decimals: number,
  mode: 'nearest' | 'ceil' | 'floor' | 'trunc' = 'nearest',
): number {
  const factor = Math.pow(10, Math.max(0, Math.min(10, Math.round(decimals))));
  let scaled = value * factor;
  if (mode === 'ceil') scaled = Math.ceil(scaled);
  else if (mode === 'floor') scaled = Math.floor(scaled);
  else if (mode === 'trunc') scaled = Math.trunc(scaled);
  else scaled = Math.round(scaled);
  return cleanFloatingPoint(scaled / factor);
}
