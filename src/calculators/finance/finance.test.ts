import { describe, expect, it } from 'vitest';
import {
  calculateCompoundInterest,
  calculateEMI,
  calculateInflation,
  calculateInvestmentReturn,
  calculateRD,
  calculateRetirement,
  calculateSimpleInterest,
  calculateSIP,
  calculateStepUpSIP,
} from './financeEngine';

describe('financeEngine', () => {
  it('calculates EMI accurately including 0% interest', () => {
    const zero = calculateEMI(120000, 0, 12);
    expect(zero.ok).toBe(true);
    if (zero.ok) {
      expect(zero.data.emi).toBe(10000);
      expect(zero.data.totalInterest).toBe(0);
    }

    const std = calculateEMI(1000000, 10, 120);
    expect(std.ok).toBe(true);
    if (std.ok) {
      expect(std.data.emi).toBeCloseTo(13215.07, 1);
      expect(std.data.totalPayment).toBeCloseTo(std.data.emi * 120, 0);
    }
    expect(calculateEMI(0, 10, 12).ok).toBe(false);
  });

  it('calculates SIP and Step-Up SIP', () => {
    const sip = calculateSIP(10000, 12, 10);
    expect(sip.ok).toBe(true);
    if (sip.ok) {
      expect(sip.data.invested).toBe(1200000);
      expect(sip.data.futureValue).toBeGreaterThan(2200000);
    }

    const step = calculateStepUpSIP(10000, 10, 12, 10);
    expect(step.ok).toBe(true);
    if (step.ok && sip.ok) {
      expect(step.data.invested).toBeGreaterThan(sip.data.invested);
      expect(step.data.futureValue).toBeGreaterThan(sip.data.futureValue);
    }
  });

  it('calculates simple, compound interest and FD', () => {
    const si = calculateSimpleInterest(10000, 8, 5);
    expect(si.ok).toBe(true);
    if (si.ok) {
      expect(si.data.interest).toBe(4000);
      expect(si.data.totalAmount).toBe(14000);
    }

    const ci = calculateCompoundInterest(10000, 10, 2, 1);
    expect(ci.ok).toBe(true);
    if (ci.ok) {
      expect(ci.data.totalAmount).toBe(12100);
      expect(ci.data.interest).toBe(2100);
    }
  });

  it('calculates RD, retirement, inflation, and CAGR', () => {
    expect(calculateRD(5000, 7, 12).ok).toBe(true);
    const ret = calculateRetirement(30, 60, 100000, 5000, 10);
    expect(ret.ok).toBe(true);
    if (ret.ok) expect(ret.data.corpus).toBeGreaterThan(10000000);

    const inf = calculateInflation(1000, 5, 10);
    expect(inf.ok).toBe(true);
    if (inf.ok) expect(inf.data.futureCost).toBeCloseTo(1628.89, 1);

    const cagr = calculateInvestmentReturn(10000, 20000, 5);
    expect(cagr.ok).toBe(true);
    if (cagr.ok) {
      expect(cagr.data.totalReturnPercent).toBe(100);
      expect(cagr.data.cagrPercent).toBeCloseTo(14.87, 1);
    }
  });
});
