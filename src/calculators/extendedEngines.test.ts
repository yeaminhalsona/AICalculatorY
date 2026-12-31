import { describe, expect, it } from 'vitest';
import { calculateHCF, calculateLCM, roundNumber } from './basic/basicExtras';
import { calculateBricks, calculateConcreteMix, calculatePaint, calculateRoofing, calculateTiles } from './construction/constructionEngine';
import { calculateAttendance, calculateMarksPercentage, calculateRequiredExamMarks, cgpaToPercentage } from './education/educationEngine';
import { calculateBreakEven, calculateBusinessGrowth, calculateCommission, calculateMarginMarkup, calculateSalaryBreakdown } from './business/businessEngine';
import { calculateEVChargingCost, calculateRunningCost } from './automobile/automobileEngine';
import { calculateProteinIntake, calculateWaterIntake } from './health/healthExtras';
import { calculateCombination, calculatePermutation, calculateProbability } from './mathematics/mathExtras';

describe('AI Calculator Y extended engines', () => {
  it('computes HCF, LCM, and Rounding', () => {
    expect(calculateHCF([12, 18, 24])).toEqual({ ok: true, value: 6 });
    expect(calculateLCM([4, 6, 8])).toEqual({ ok: true, value: 24 });
    expect(roundNumber(3.14159, 2)).toBe(3.14);
    expect(roundNumber(3.12, 1, 'ceil')).toBe(3.2);
  });

  it('computes construction estimates', () => {
    expect(calculateConcreteMix(1, 1, 1.5, 3).ok).toBe(true);
    expect(calculateBricks(10, 3, 0.23).ok).toBe(true);
    expect(calculateTiles(20, 0.36).ok).toBe(true);
    expect(calculatePaint(50, 2, 10)).toEqual({ ok: true, data: { totalPaintAreaM2: 100, litersRequired: 10 } });
    expect(calculateRoofing(10, 8, 30, 100).ok).toBe(true);
  });

  it('computes education tools', () => {
    expect(calculateMarksPercentage(425, 500)).toEqual({ ok: true, data: { percentage: 85, grade: 'A' } });
    expect(cgpaToPercentage(8.4)).toEqual({ ok: true, data: { percentage: 79.8 } });
    expect(calculateAttendance(30, 40, 75)).toMatchObject({ ok: true, data: { currentPercent: 75, status: 'safe' } });
    expect(calculateRequiredExamMarks(80, 60, 85, 40)).toEqual({ ok: true, data: { requiredScore: 92.5, achievable: true } });
  });

  it('computes business tools', () => {
    expect(calculateMarginMarkup(100, 150)).toEqual({ ok: true, data: { profit: 50, marginPercent: 33.3333333333, markupPercent: 50 } });
    expect(calculateBreakEven(10000, 50, 30)).toEqual({ ok: true, data: { contributionMargin: 20, units: 500, revenue: 25000 } });
    expect(calculateCommission(10000, 5)).toEqual({ ok: true, data: { commission: 500, netAmount: 9500 } });
    expect(calculateSalaryBreakdown(1200000, 10)).toMatchObject({ ok: true, data: { monthlyGross: 100000, monthlyNet: 90000 } });
    expect(calculateBusinessGrowth(200, 250)).toEqual({ ok: true, data: { difference: 50, growthPercent: 25 } });
  });

  it('computes automobile, health extras, and math combinatorics', () => {
    expect(calculateEVChargingCost(50, 20, 80, 10).ok).toBe(true);
    expect(calculateRunningCost(1000, 6, 1500, 1000)).toMatchObject({ ok: true, data: { totalMonthly: 8500 } });
    expect(calculateWaterIntake(70, 30).liters).toBeGreaterThan(2.5);
    expect(calculateProteinIntake(70, 1.4).gramsMax).toBeGreaterThan(90);
    expect(calculatePermutation(5, 2)).toEqual({ ok: true, data: 20 });
    expect(calculateCombination(5, 2)).toEqual({ ok: true, data: 10 });
    expect(calculateProbability(1, 4)).toEqual({ ok: true, data: { decimal: 0.25, percent: 25 } });
  });
});
