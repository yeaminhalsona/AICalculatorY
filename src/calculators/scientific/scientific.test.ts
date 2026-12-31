import { describe, expect, it } from 'vitest';
import { evaluateScientific, factorial } from './scientificEngine';

describe('scientificEngine (safe scientific parser)', () => {
  it('evaluates trigonometry in DEG, RAD, and GRAD modes', () => {
    expect(evaluateScientific('sin(30)', 'DEG')).toEqual({ ok: true, value: 0.5 });
    expect(evaluateScientific('cos(60)', 'DEG')).toEqual({ ok: true, value: 0.5 });
    expect(evaluateScientific('tan(45)', 'DEG')).toEqual({ ok: true, value: 1 });
    expect(evaluateScientific('sin(pi/2)', 'RAD')).toEqual({ ok: true, value: 1 });
    expect(evaluateScientific('sin(100)', 'GRAD')).toEqual({ ok: true, value: 1 });
    expect(evaluateScientific('tan(90)', 'DEG').ok).toBe(false);
  });

  it('evaluates inverse trig and validates domain', () => {
    expect(evaluateScientific('asin(0.5)', 'DEG')).toEqual({ ok: true, value: 30 });
    expect(evaluateScientific('acos(0.5)', 'DEG')).toEqual({ ok: true, value: 60 });
    expect(evaluateScientific('atan(1)', 'DEG')).toEqual({ ok: true, value: 45 });
    expect(evaluateScientific('asin(2)', 'DEG').ok).toBe(false);
  });

  it('evaluates log, ln, roots, powers, constants, and factorial', () => {
    expect(evaluateScientific('log(1000)')).toEqual({ ok: true, value: 3 });
    expect(evaluateScientific('ln(e)')).toEqual({ ok: true, value: 1 });
    expect(evaluateScientific('sqrt(81)')).toEqual({ ok: true, value: 9 });
    expect(evaluateScientific('cbrt(27)')).toEqual({ ok: true, value: 3 });
    expect(evaluateScientific('2^3^2')).toEqual({ ok: true, value: 512 });
    expect(evaluateScientific('5!')).toEqual({ ok: true, value: 120 });
    expect(evaluateScientific('0!')).toEqual({ ok: true, value: 1 });
    expect(factorial(-2).ok).toBe(false);
    expect(factorial(171).ok).toBe(false);
  });

  it('handles implicit multiplication and errors safely', () => {
    expect(evaluateScientific('2(3+4)')).toEqual({ ok: true, value: 14 });
    expect(evaluateScientific('log(0)').ok).toBe(false);
    expect(evaluateScientific('sqrt(-9)').ok).toBe(false);
    expect(evaluateScientific('10/0').ok).toBe(false);
    expect(evaluateScientific('alert(1)').ok).toBe(false);
  });

  it('supports scientific notation', () => {
    expect(evaluateScientific('1.5e3 + 500')).toEqual({ ok: true, value: 2000 });
  });
});
