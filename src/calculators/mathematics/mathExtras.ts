import { factorial } from '../scientific/scientificEngine';
import { cleanFloatingPoint } from '../basic/expressionParser';

type R<T> = { ok: true; data: T } | { ok: false; error: string };

export function calculatePermutation(n: number, r: number): R<number> {
  if (!Number.isInteger(n) || !Number.isInteger(r) || n < 0 || r < 0 || r > n) {
    return { ok: false, error: 'Require integers with 0 ≤ r ≤ n' };
  }
  const num = factorial(n);
  const den = factorial(n - r);
  if (!num.ok || !den.ok) return { ok: false, error: 'Factorial overflow' };
  return { ok: true, data: cleanFloatingPoint(num.value / den.value) };
}

export function calculateCombination(n: number, r: number): R<number> {
  if (!Number.isInteger(n) || !Number.isInteger(r) || n < 0 || r < 0 || r > n) {
    return { ok: false, error: 'Require integers with 0 ≤ r ≤ n' };
  }
  const num = factorial(n);
  const d1 = factorial(r);
  const d2 = factorial(n - r);
  if (!num.ok || !d1.ok || !d2.ok) return { ok: false, error: 'Factorial overflow' };
  return { ok: true, data: cleanFloatingPoint(num.value / (d1.value * d2.value)) };
}

export function calculateProbability(favorable: number, total: number): R<{ decimal: number; percent: number }> {
  if (total <= 0 || favorable < 0 || favorable > total) {
    return { ok: false, error: 'Favorable outcomes must be between 0 and total outcomes' };
  }
  const decimal = cleanFloatingPoint(favorable / total);
  return { ok: true, data: { decimal, percent: cleanFloatingPoint(decimal * 100) } };
}
