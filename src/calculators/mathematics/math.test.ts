import { describe, expect, it } from 'vitest';
import {
  calculateStatistics,
  matrixAdd,
  matrixAdjoint,
  matrixDeterminant,
  matrixInverse,
  matrixMul,
  matrixSub,
  matrixTranspose,
  solveLinear,
  solveQuadratic,
} from './mathEngine';

describe('mathEngine', () => {
  const A = [
    [1, 2],
    [3, 4],
  ];
  const B = [
    [5, 6],
    [7, 8],
  ];

  it('performs matrix arithmetic and rejects incompatible shapes', () => {
    expect(matrixAdd(A, B)).toEqual({ ok: true, data: [[6, 8], [10, 12]] });
    expect(matrixSub(B, A)).toEqual({ ok: true, data: [[4, 4], [4, 4]] });
    expect(matrixMul(A, B)).toEqual({ ok: true, data: [[19, 22], [43, 50]] });
    expect(matrixTranspose(A)).toEqual([[1, 3], [2, 4]]);
    expect(matrixAdd(A, [[1, 2, 3]]).ok).toBe(false);
    expect(matrixMul(A, [[1], [2], [3]]).ok).toBe(false);
  });

  it('computes determinant, adjoint, and inverse', () => {
    expect(matrixDeterminant(A)).toEqual({ ok: true, data: -2 });
    expect(matrixAdjoint(A)).toEqual({ ok: true, data: [[4, -2], [-3, 1]] });
    expect(matrixInverse(A)).toEqual({ ok: true, data: [[-2, 1], [1.5, -0.5]] });
    expect(matrixInverse([[1, 2], [2, 4]]).ok).toBe(false);
  });

  it('solves linear and quadratic equations', () => {
    expect(solveLinear(2, 4, 10)).toEqual({ ok: true, data: { x: 3 } });
    expect(solveLinear(0, 4, 10).ok).toBe(false);

    const qReal = solveQuadratic(1, -5, 6);
    expect(qReal).toEqual({
      ok: true,
      data: { discriminant: 1, nature: 'two-real', root1: '3', root2: '2' },
    });

    const qComplex = solveQuadratic(1, 0, 4);
    expect(qComplex.ok).toBe(true);
    if (qComplex.ok) expect(qComplex.data.nature).toBe('complex');
  });

  it('computes statistics accurately', () => {
    const s = calculateStatistics([2, 4, 4, 4, 5, 5, 7, 9]);
    expect(s.ok).toBe(true);
    if (s.ok) {
      expect(s.data.mean).toBe(5);
      expect(s.data.median).toBe(4.5);
      expect(s.data.mode).toBe('4');
      expect(s.data.variancePopulation).toBe(4);
      expect(s.data.stdDevPopulation).toBe(2);
    }
  });
});
