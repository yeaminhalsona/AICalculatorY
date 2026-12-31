import { describe, expect, it } from 'vitest';
import { convertUnit } from './converterEngine';

describe('converterEngine', () => {
  it('converts length, weight, speed, and data accurately', () => {
    expect(convertUnit('length', 1, 'km', 'm')).toEqual({ ok: true, value: 1000 });
    expect(convertUnit('length', 1, 'mi', 'km')).toEqual({ ok: true, value: 1.609344 });
    expect(convertUnit('weight', 1, 'kg', 'g')).toEqual({ ok: true, value: 1000 });
    expect(convertUnit('speed', 36, 'kmh', 'ms')).toEqual({ ok: true, value: 10 });
    expect(convertUnit('data', 1, 'kib', 'b')).toEqual({ ok: true, value: 1024 });
  });

  it('converts temperature accurately', () => {
    expect(convertUnit('temperature', 0, 'C', 'F')).toEqual({ ok: true, value: 32 });
    expect(convertUnit('temperature', 100, 'C', 'K')).toEqual({ ok: true, value: 373.15 });
    expect(convertUnit('temperature', 212, 'F', 'C')).toEqual({ ok: true, value: 100 });
  });

  it('converts angle, pressure, energy, power, and density', () => {
    expect(convertUnit('angle', 180, 'deg', 'rad')).toEqual({ ok: true, value: 3.14159265359 });
    expect(convertUnit('pressure', 1, 'atm', 'pa')).toEqual({ ok: true, value: 101325 });
    expect(convertUnit('energy', 1, 'kwh', 'kj')).toEqual({ ok: true, value: 3600 });
    expect(convertUnit('density', 1, 'gcm3', 'kgm3')).toEqual({ ok: true, value: 1000 });
  });
});
