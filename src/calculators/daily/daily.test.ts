import { describe, expect, it } from 'vitest';
import {
  calculateAge,
  calculateDateDiff,
  calculateElectricityBill,
  calculateFuelCost,
  calculateMileage,
  calculateTimeAddSub,
  convertNumberBase,
} from './dailyEngine';

describe('dailyEngine', () => {
  it('calculates age and date difference accurately', () => {
    const age = calculateAge('2000-01-15', '2026-01-15');
    expect(age.ok).toBe(true);
    if (age.ok) expect(age.data.years).toBe(26);

    const diff = calculateDateDiff('2026-01-01', '2026-01-16');
    expect(diff.ok).toBe(true);
    if (diff.ok) {
      expect(diff.data.totalDays).toBe(15);
      expect(diff.data.weeks).toBe(2);
      expect(diff.data.remainingDays).toBe(1);
    }
  });

  it('calculates time add/sub, fuel cost, mileage & electricity bill', () => {
    expect(calculateTimeAddSub(2, 45, 1, 30, 'add')).toEqual({
      hours: 4,
      minutes: 15,
      totalMinutes: 255,
      sign: '',
    });
    expect(calculateFuelCost(300, 15, 100)).toMatchObject({
      ok: true,
      data: { fuelNeeded: 20, totalCost: 2000 },
    });
    expect(calculateMileage(450, 30)).toMatchObject({
      ok: true,
      data: { kmPerLiter: 15 },
    });
    expect(calculateElectricityBill(1000, 5, 30, 8)).toMatchObject({
      ok: true,
      data: { totalKwh: 150, totalCost: 1200 },
    });
  });

  it('converts number systems accurately', () => {
    expect(convertNumberBase('255', 10, 16)).toEqual({ ok: true, data: 'FF' });
    expect(convertNumberBase('1010', 2, 10)).toEqual({ ok: true, data: '10' });
    expect(convertNumberBase('77', 8, 2)).toEqual({ ok: true, data: '111111' });
    expect(convertNumberBase('102', 2, 10).ok).toBe(false);
  });
});
