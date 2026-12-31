import { describe, expect, it } from 'vitest';
import { convertCurrencyAmount } from './currencyService';

describe('currencyService', () => {
  it('converts currencies cleanly using exchange rate ratios', () => {
    const r = convertCurrencyAmount(100, 1, 83.5);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.value).toBe(8350);
      expect(r.unitRate).toBe(83.5);
    }

    const cross = convertCurrencyAmount(100, 0.92, 1.0);
    expect(cross.ok).toBe(true);
    if (cross.ok) expect(cross.value).toBeCloseTo(108.7, 1);
  });

  it('rejects negative amounts and invalid rates', () => {
    expect(convertCurrencyAmount(-10, 1, 83).ok).toBe(false);
    expect(convertCurrencyAmount(10, 0, 83).ok).toBe(false);
  });
});
