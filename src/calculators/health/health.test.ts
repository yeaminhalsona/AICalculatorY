import { describe, expect, it } from 'vitest';
import {
  calculateBMI,
  calculateBMR,
  calculateBodyFat,
  calculateDailyCalories,
  calculateIdealWeight,
} from './healthEngine';

describe('healthEngine', () => {
  it('calculates BMI and classifies category', () => {
    const r = calculateBMI(70, 175);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.data.bmi).toBeCloseTo(22.86, 1);
      expect(r.data.category).toBe('Normal weight');
    }
    expect(calculateBMI(0, 175).ok).toBe(false);
  });

  it('calculates BMR and daily calories', () => {
    const bmr = calculateBMR(70, 175, 28, 'male');
    expect(bmr.ok).toBe(true);
    if (bmr.ok) {
      const cal = calculateDailyCalories(bmr.data.bmr, 1.55);
      expect(cal.ok).toBe(true);
      if (cal.ok) expect(cal.data.maintenance).toBeGreaterThan(2200);
    }
  });

  it('calculates ideal weight and body fat estimator', () => {
    expect(calculateIdealWeight(175, 'male').ok).toBe(true);
    const bf = calculateBodyFat('male', 178, 38, 86);
    expect(bf.ok).toBe(true);
    if (bf.ok) expect(bf.data.bodyFatPercent).toBeGreaterThan(5);
    expect(calculateBodyFat('male', 178, 90, 80).ok).toBe(false);
  });
});
