/**
 * Pure basic calculation engine.
 * Zero React/DOM dependencies so it can be reused directly in Android/iOS apps.
 */

import { cleanFloatingPoint } from './expressionParser';

export function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const temp = y;
    y = x % y;
    x = temp;
  }
  return x || 1;
}

// 1. Percentage Calculations
export function percentOf(percent: number, total: number): number {
  return cleanFloatingPoint((percent / 100) * total);
}

export function whatPercentIs(part: number, total: number): { ok: true; value: number } | { ok: false; error: string } {
  if (total === 0) {
    return { ok: false, error: 'Total cannot be zero' };
  }
  return { ok: true, value: cleanFloatingPoint((part / total) * 100) };
}

export function percentChange(fromValue: number, toValue: number): { ok: true; value: number; direction: 'increase' | 'decrease' | 'none' } | { ok: false; error: string } {
  if (fromValue === 0) {
    return { ok: false, error: 'Starting value cannot be zero' };
  }
  const change = cleanFloatingPoint(((toValue - fromValue) / Math.abs(fromValue)) * 100);
  const direction = change > 0 ? 'increase' : change < 0 ? 'decrease' : 'none';
  return { ok: true, value: change, direction };
}

// 2. Ratio Calculations
export function simplifyRatio(a: number, b: number): { ok: true; a: number; b: number; divisor: number; decimal: number } | { ok: false; error: string } {
  if (!Number.isFinite(a) || !Number.isFinite(b)) {
    return { ok: false, error: 'Enter valid numbers' };
  }
  if (b === 0) {
    return { ok: false, error: 'Second term cannot be zero' };
  }
  // Support up to 4 decimal places by scaling
  const scale = 10000;
  const scaledA = Math.round(a * scale);
  const scaledB = Math.round(b * scale);
  const divisor = gcd(scaledA, scaledB);
  const simpA = scaledA / divisor;
  const simpB = scaledB / divisor;
  return {
    ok: true,
    a: simpA,
    b: simpB,
    divisor: divisor / scale,
    decimal: cleanFloatingPoint(a / b),
  };
}

export function solveProportion(a: number, b: number, c: number): { ok: true; d: number } | { ok: false; error: string } {
  if (a === 0) {
    return { ok: false, error: 'First term (A) cannot be zero' };
  }
  return { ok: true, d: cleanFloatingPoint((b * c) / a) };
}

// 3. Average Calculator
export interface AverageResult {
  count: number;
  sum: number;
  mean: number;
  min: number;
  max: number;
  range: number;
}

export function parseNumberList(raw: string): number[] {
  return raw
    .split(/[\s,;]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0)
    .map((s) => Number(s))
    .filter((n) => Number.isFinite(n));
}

export function calculateAverage(values: number[]): { ok: true; data: AverageResult } | { ok: false; error: string } {
  if (values.length === 0) {
    return { ok: false, error: 'Enter at least one valid number' };
  }
  const sum = values.reduce((acc, v) => acc + v, 0);
  const min = Math.min(...values);
  const max = Math.max(...values);
  return {
    ok: true,
    data: {
      count: values.length,
      sum: cleanFloatingPoint(sum),
      mean: cleanFloatingPoint(sum / values.length),
      min: cleanFloatingPoint(min),
      max: cleanFloatingPoint(max),
      range: cleanFloatingPoint(max - min),
    },
  };
}

// 4. Fraction Calculator
export type FractionOp = '+' | '-' | '*' | '/';

export interface FractionResult {
  numerator: number;
  denominator: number;
  decimal: number;
  mixed: string;
  simplified: string;
}

export function simplifyFraction(numerator: number, denominator: number): { ok: true; data: FractionResult } | { ok: false; error: string } {
  if (!Number.isInteger(numerator) || !Number.isInteger(denominator)) {
    return { ok: false, error: 'Use whole integers for numerator and denominator' };
  }
  if (denominator === 0) {
    return { ok: false, error: 'Denominator cannot be zero' };
  }
  if (numerator === 0) {
    return {
      ok: true,
      data: {
        numerator: 0,
        denominator: 1,
        decimal: 0,
        mixed: '0',
        simplified: '0',
      },
    };
  }

  const sign = (numerator < 0) !== (denominator < 0) ? -1 : 1;
  const absN = Math.abs(numerator);
  const absD = Math.abs(denominator);
  const d = gcd(absN, absD);
  const simpN = (absN / d) * sign;
  const simpD = absD / d;

  const whole = Math.trunc(simpN / simpD);
  const rem = Math.abs(simpN % simpD);
  const mixed =
    rem === 0
      ? `${whole}`
      : whole === 0
        ? `${simpN}/${simpD}`
        : `${whole} ${rem}/${simpD}`;

  return {
    ok: true,
    data: {
      numerator: simpN,
      denominator: simpD,
      decimal: cleanFloatingPoint(simpN / simpD),
      mixed,
      simplified: simpD === 1 ? `${simpN}` : `${simpN}/${simpD}`,
    },
  };
}

export function calculateFractions(
  n1: number,
  d1: number,
  op: FractionOp,
  n2: number,
  d2: number,
): { ok: true; data: FractionResult } | { ok: false; error: string } {
  if (d1 === 0 || d2 === 0) {
    return { ok: false, error: 'Denominator cannot be zero' };
  }
  let resN = 0;
  let resD = 1;

  switch (op) {
    case '+':
      resN = n1 * d2 + n2 * d1;
      resD = d1 * d2;
      break;
    case '-':
      resN = n1 * d2 - n2 * d1;
      resD = d1 * d2;
      break;
    case '*':
      resN = n1 * n2;
      resD = d1 * d2;
      break;
    case '/':
      if (n2 === 0) {
        return { ok: false, error: 'Cannot divide by a zero fraction' };
      }
      resN = n1 * d2;
      resD = d1 * n2;
      break;
  }

  return simplifyFraction(resN, resD);
}

// 5. Square & Cube Calculators
export interface SquareResult {
  input: number;
  square: number;
  squareRoot: number | null;
  double: number;
  reciprocal: number | null;
}

export function calculateSquare(x: number): SquareResult {
  return {
    input: x,
    square: cleanFloatingPoint(x * x),
    squareRoot: x >= 0 ? cleanFloatingPoint(Math.sqrt(x)) : null,
    double: cleanFloatingPoint(x * 2),
    reciprocal: x !== 0 ? cleanFloatingPoint(1 / x) : null,
  };
}

export interface CubeResult {
  input: number;
  cube: number;
  cubeRoot: number;
  surfaceAreaOfCube: number;
}

export function calculateCube(x: number): CubeResult {
  return {
    input: x,
    cube: cleanFloatingPoint(x * x * x),
    cubeRoot: cleanFloatingPoint(Math.cbrt(x)),
    surfaceAreaOfCube: cleanFloatingPoint(6 * x * x),
  };
}
