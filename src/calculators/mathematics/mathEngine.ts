/**
 * Pure Mathematics engine: Matrices, Linear & Quadratic Equations, Statistics.
 */

import { cleanFloatingPoint } from '../basic/expressionParser';

export type Matrix = number[][];
type R<T> = { ok: true; data: T } | { ok: false; error: string };

export function matrixAdd(a: Matrix, b: Matrix): R<Matrix> {
  if (a.length !== b.length || a[0].length !== b[0].length) {
    return { ok: false, error: 'Matrices must have the same dimensions for addition' };
  }
  return {
    ok: true,
    data: a.map((row, i) => row.map((v, j) => cleanFloatingPoint(v + b[i][j]))),
  };
}

export function matrixSub(a: Matrix, b: Matrix): R<Matrix> {
  if (a.length !== b.length || a[0].length !== b[0].length) {
    return { ok: false, error: 'Matrices must have the same dimensions for subtraction' };
  }
  return {
    ok: true,
    data: a.map((row, i) => row.map((v, j) => cleanFloatingPoint(v - b[i][j]))),
  };
}

export function matrixMul(a: Matrix, b: Matrix): R<Matrix> {
  if (a[0].length !== b.length) {
    return { ok: false, error: 'Columns of Matrix A must equal rows of Matrix B' };
  }
  const rows = a.length;
  const cols = b[0].length;
  const shared = a[0].length;
  const out: Matrix = Array.from({ length: rows }, () => Array(cols).fill(0));
  for (let i = 0; i < rows; i += 1) {
    for (let j = 0; j < cols; j += 1) {
      let sum = 0;
      for (let k = 0; k < shared; k += 1) sum += a[i][k] * b[k][j];
      out[i][j] = cleanFloatingPoint(sum);
    }
  }
  return { ok: true, data: out };
}

export function matrixTranspose(a: Matrix): Matrix {
  return a[0].map((_, j) => a.map((row) => cleanFloatingPoint(row[j])));
}

function minorMatrix(m: Matrix, skipRow: number, skipCol: number): Matrix {
  return m
    .filter((_, r) => r !== skipRow)
    .map((row) => row.filter((_, c) => c !== skipCol));
}

export function matrixDeterminant(m: Matrix): R<number> {
  const n = m.length;
  if (n === 0 || m.some((r) => r.length !== n)) {
    return { ok: false, error: 'Determinant requires a square matrix' };
  }
  if (n === 1) return { ok: true, data: cleanFloatingPoint(m[0][0]) };
  if (n === 2) {
    return { ok: true, data: cleanFloatingPoint(m[0][0] * m[1][1] - m[0][1] * m[1][0]) };
  }
  let det = 0;
  for (let j = 0; j < n; j += 1) {
    const sub = matrixDeterminant(minorMatrix(m, 0, j));
    if (!sub.ok) return sub;
    det += (j % 2 === 0 ? 1 : -1) * m[0][j] * sub.data;
  }
  return { ok: true, data: cleanFloatingPoint(det) };
}

export function matrixAdjoint(m: Matrix): R<Matrix> {
  const n = m.length;
  if (n === 0 || m.some((r) => r.length !== n)) {
    return { ok: false, error: 'Adjoint requires a square matrix' };
  }
  if (n === 1) return { ok: true, data: [[1]] };
  const cofactors: Matrix = Array.from({ length: n }, () => Array(n).fill(0));
  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j < n; j += 1) {
      const sub = matrixDeterminant(minorMatrix(m, i, j));
      if (!sub.ok) return sub;
      cofactors[i][j] = cleanFloatingPoint(((i + j) % 2 === 0 ? 1 : -1) * sub.data);
    }
  }
  return { ok: true, data: matrixTranspose(cofactors) };
}

export function matrixInverse(m: Matrix): R<Matrix> {
  const detRes = matrixDeterminant(m);
  if (!detRes.ok) return detRes;
  if (Math.abs(detRes.data) < 1e-12) {
    return { ok: false, error: 'Matrix is singular (determinant is 0) and has no inverse' };
  }
  const adjRes = matrixAdjoint(m);
  if (!adjRes.ok) return adjRes;
  return {
    ok: true,
    data: adjRes.data.map((row) => row.map((v) => cleanFloatingPoint(v / detRes.data))),
  };
}

export function solveLinear(a: number, b: number, c: number): R<{ x: number }> {
  if (a === 0) return { ok: false, error: 'Coefficient a cannot be 0' };
  return { ok: true, data: { x: cleanFloatingPoint((c - b) / a) } };
}

export interface QuadraticSolution {
  discriminant: number;
  nature: 'two-real' | 'one-real' | 'complex';
  root1: string;
  root2: string;
}

export function solveQuadratic(a: number, b: number, c: number): R<QuadraticSolution> {
  if (a === 0) return { ok: false, error: 'Coefficient a cannot be 0 for a quadratic equation' };
  const d = cleanFloatingPoint(b * b - 4 * a * c);
  if (d > 0) {
    const r1 = cleanFloatingPoint((-b + Math.sqrt(d)) / (2 * a));
    const r2 = cleanFloatingPoint((-b - Math.sqrt(d)) / (2 * a));
    return { ok: true, data: { discriminant: d, nature: 'two-real', root1: String(r1), root2: String(r2) } };
  }
  if (d === 0) {
    const r = cleanFloatingPoint(-b / (2 * a));
    return { ok: true, data: { discriminant: 0, nature: 'one-real', root1: String(r), root2: String(r) } };
  }
  const real = cleanFloatingPoint(-b / (2 * a));
  const imag = cleanFloatingPoint(Math.sqrt(-d) / (2 * a));
  return {
    ok: true,
    data: {
      discriminant: d,
      nature: 'complex',
      root1: `${real} + ${imag}i`,
      root2: `${real} - ${imag}i`,
    },
  };
}

export interface StatisticsResult {
  count: number;
  sum: number;
  mean: number;
  median: number;
  mode: string;
  varianceSample: number;
  variancePopulation: number;
  stdDevSample: number;
  stdDevPopulation: number;
  min: number;
  max: number;
}

export function calculateStatistics(values: number[]): R<StatisticsResult> {
  if (values.length === 0) return { ok: false, error: 'Enter at least one valid number' };
  const sorted = [...values].sort((x, y) => x - y);
  const n = sorted.length;
  const sum = sorted.reduce((acc, v) => acc + v, 0);
  const mean = sum / n;
  const median =
    n % 2 === 1 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;

  const freq = new Map<number, number>();
  let maxFreq = 0;
  for (const v of sorted) {
    const count = (freq.get(v) ?? 0) + 1;
    freq.set(v, count);
    if (count > maxFreq) maxFreq = count;
  }
  const modes = Array.from(freq.entries())
    .filter(([, count]) => count === maxFreq)
    .map(([v]) => v);
  const mode = maxFreq === 1 && n > 1 ? 'No mode' : modes.join(', ');

  const sqDiffSum = sorted.reduce((acc, v) => acc + (v - mean) ** 2, 0);
  const varPop = sqDiffSum / n;
  const varSample = n > 1 ? sqDiffSum / (n - 1) : 0;

  return {
    ok: true,
    data: {
      count: n,
      sum: cleanFloatingPoint(sum),
      mean: cleanFloatingPoint(mean),
      median: cleanFloatingPoint(median),
      mode,
      variancePopulation: cleanFloatingPoint(varPop),
      varianceSample: cleanFloatingPoint(varSample),
      stdDevPopulation: cleanFloatingPoint(Math.sqrt(varPop)),
      stdDevSample: cleanFloatingPoint(Math.sqrt(varSample)),
      min: sorted[0],
      max: sorted[n - 1],
    },
  };
}
