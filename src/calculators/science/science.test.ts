import { describe, expect, it } from 'vitest';
import {
  calcDensity,
  calcDistance,
  calcForce,
  calcKineticEnergy,
  calcOhmsCurrent,
  calcOhmsResistance,
  calcOhmsVoltage,
  calcPower,
  calcPressure,
  calcSpeed,
  calcTime,
  calcWork,
} from './scienceEngine';

describe('scienceEngine', () => {
  it('solves kinematics and mechanics formulas', () => {
    expect(calcSpeed(100, 10).ok).toBe(true);
    expect(calcDistance(20, 5)).toMatchObject({ ok: true, data: { value: 100 } });
    expect(calcTime(100, 0).ok).toBe(false);
    expect(calcForce(10, 9.8)).toMatchObject({ ok: true, data: { value: 98 } });
    expect(calcWork(50, 4)).toMatchObject({ ok: true, data: { value: 200 } });
    expect(calcPower(200, 4)).toMatchObject({ ok: true, data: { value: 50 } });
    expect(calcKineticEnergy(2, 5)).toMatchObject({ ok: true, data: { value: 25 } });
    expect(calcDensity(1000, 1)).toMatchObject({ ok: true, data: { value: 1000 } });
    expect(calcPressure(500, 0).ok).toBe(false);
  });

  it("solves Ohm's Law accurately", () => {
    expect(calcOhmsVoltage(2, 6)).toMatchObject({ ok: true, data: { value: 12 } });
    expect(calcOhmsCurrent(12, 4)).toMatchObject({ ok: true, data: { value: 3 } });
    expect(calcOhmsResistance(12, 3)).toMatchObject({ ok: true, data: { value: 4 } });
    expect(calcOhmsCurrent(12, 0).ok).toBe(false);
    expect(calcOhmsResistance(12, 0).ok).toBe(false);
  });
});
