import { describe, expect, it } from 'vitest';
import { calculateDiscount, calculateGST, calculateProfitLoss } from './taxEngine';

describe('taxEngine', () => {
  it('adds and removes GST with CGST/SGST/IGST breakdown', () => {
    const add = calculateGST(1000, 18, 'add');
    expect(add.ok).toBe(true);
    if (add.ok) {
      expect(add.data.baseAmount).toBe(1000);
      expect(add.data.gstAmount).toBe(180);
      expect(add.data.cgst).toBe(90);
      expect(add.data.sgst).toBe(90);
      expect(add.data.igst).toBe(180);
      expect(add.data.totalAmount).toBe(1180);
    }

    const rem = calculateGST(1180, 18, 'remove');
    expect(rem.ok).toBe(true);
    if (rem.ok) {
      expect(rem.data.baseAmount).toBe(1000);
      expect(rem.data.gstAmount).toBe(180);
    }
  });

  it('calculates discount and validates bounds', () => {
    const d = calculateDiscount(2000, 25);
    expect(d.ok).toBe(true);
    if (d.ok) {
      expect(d.data.savings).toBe(500);
      expect(d.data.finalPrice).toBe(1500);
    }
    expect(calculateDiscount(100, 150).ok).toBe(false);
  });

  it('calculates profit, loss, and breakeven', () => {
    const p = calculateProfitLoss(100, 150);
    expect(p.ok).toBe(true);
    if (p.ok) {
      expect(p.data.status).toBe('profit');
      expect(p.data.difference).toBe(50);
      expect(p.data.percent).toBe(50);
    }
    const l = calculateProfitLoss(200, 150);
    expect(l.ok).toBe(true);
    if (l.ok) {
      expect(l.data.status).toBe('loss');
      expect(l.data.percent).toBe(25);
    }
  });
});
