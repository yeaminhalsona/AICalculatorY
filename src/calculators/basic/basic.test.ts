import { describe, expect, it } from 'vitest';
import { evaluateExpression } from './expressionParser';
import {
  calculateAverage,
  calculateCube,
  calculateFractions,
  calculateSquare,
  parseNumberList,
  percentChange,
  percentOf,
  simplifyFraction,
  simplifyRatio,
  solveProportion,
  whatPercentIs,
} from './basicMath';

describe('evaluateExpression (safe recursive-descent parser)', () => {
  it('respects standard operator precedence', () => {
    expect(evaluateExpression('2 + 3 * 4')).toEqual({ ok: true, value: 14 });
    expect(evaluateExpression('10 - 6 / 2')).toEqual({ ok: true, value: 7 });
    expect(evaluateExpression('(2 + 3) * 4')).toEqual({ ok: true, value: 20 });
    expect(evaluateExpression('((10 + 5) × 2) ÷ 3')).toEqual({ ok: true, value: 10 });
  });

  it('handles floating point precision cleanly', () => {
    expect(evaluateExpression('0.1 + 0.2')).toEqual({ ok: true, value: 0.3 });
    expect(evaluateExpression('0.3 - 0.1')).toEqual({ ok: true, value: 0.2 });
  });

  it('supports unary operators and nested negatives', () => {
    expect(evaluateExpression('-5 + 8')).toEqual({ ok: true, value: 3 });
    expect(evaluateExpression('10 + (-4)')).toEqual({ ok: true, value: 6 });
    expect(evaluateExpression('--7')).toEqual({ ok: true, value: 7 });
  });

  it('supports implicit multiplication', () => {
    expect(evaluateExpression('2(3 + 4)')).toEqual({ ok: true, value: 14 });
    expect(evaluateExpression('(2 + 3)(4 + 1)')).toEqual({ ok: true, value: 25 });
  });

  it('supports calculator-style percentage semantics', () => {
    expect(evaluateExpression('50%')).toEqual({ ok: true, value: 0.5 });
    expect(evaluateExpression('200 + 10%')).toEqual({ ok: true, value: 220 });
    expect(evaluateExpression('200 - 10%')).toEqual({ ok: true, value: 180 });
    expect(evaluateExpression('200 * 10%')).toEqual({ ok: true, value: 20 });
  });

  it('protects against division by zero', () => {
    const res = evaluateExpression('10 / 0');
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.toLowerCase()).toContain('divide by zero');
    }
  });

  it('rejects unsafe/invalid inputs gracefully', () => {
    expect(evaluateExpression('').ok).toBe(false);
    expect(evaluateExpression('alert(1)').ok).toBe(false);
    expect(evaluateExpression('2 + (3 * 4').ok).toBe(false);
    expect(evaluateExpression('1..2 + 3').ok).toBe(false);
  });
});

describe('basicMath pure calculation functions', () => {
  it('computes percentage operations accurately', () => {
    expect(percentOf(15, 240)).toBe(36);
    expect(whatPercentIs(45, 90)).toEqual({ ok: true, value: 50 });
    expect(whatPercentIs(10, 0).ok).toBe(false);
    expect(percentChange(100, 125)).toEqual({ ok: true, value: 25, direction: 'increase' });
    expect(percentChange(200, 150)).toEqual({ ok: true, value: -25, direction: 'decrease' });
    expect(percentChange(0, 50).ok).toBe(false);
  });

  it('simplifies ratios and solves proportions', () => {
    const r = simplifyRatio(16, 24);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.a).toBe(2);
      expect(r.b).toBe(3);
    }
    expect(simplifyRatio(5, 0).ok).toBe(false);
    expect(solveProportion(2, 3, 10)).toEqual({ ok: true, d: 15 });
    expect(solveProportion(0, 3, 10).ok).toBe(false);
  });

  it('parses number lists and computes average stats', () => {
    const nums = parseNumberList('10, 20; 30 40\n50');
    expect(nums).toEqual([10, 20, 30, 40, 50]);
    const avg = calculateAverage(nums);
    expect(avg.ok).toBe(true);
    if (avg.ok) {
      expect(avg.data).toEqual({
        count: 5,
        sum: 150,
        mean: 30,
        min: 10,
        max: 50,
        range: 40,
      });
    }
    expect(calculateAverage([]).ok).toBe(false);
  });

  it('performs fraction arithmetic and simplification', () => {
    const add = calculateFractions(3, 4, '+', 2, 5);
    expect(add.ok).toBe(true);
    if (add.ok) {
      expect(add.data.simplified).toBe('23/20');
      expect(add.data.mixed).toBe('1 3/20');
      expect(add.data.decimal).toBe(1.15);
    }

    const divZero = calculateFractions(1, 2, '/', 0, 5);
    expect(divZero.ok).toBe(false);

    const simp = simplifyFraction(8, 12);
    expect(simp.ok).toBe(true);
    if (simp.ok) {
      expect(simp.data.simplified).toBe('2/3');
    }
  });

  it('computes square and cube metrics', () => {
    const sq = calculateSquare(9);
    expect(sq.square).toBe(81);
    expect(sq.squareRoot).toBe(3);
    expect(calculateSquare(-4).squareRoot).toBeNull();
    expect(calculateSquare(0).reciprocal).toBeNull();

    const cb = calculateCube(3);
    expect(cb.cube).toBe(27);
    expect(cb.surfaceAreaOfCube).toBe(54);
    expect(calculateCube(27).cubeRoot).toBe(3);
  });
});
