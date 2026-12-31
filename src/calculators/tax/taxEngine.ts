/**
 * Pure GST, VAT, Discount, and Profit & Loss calculation engine.
 */

import { cleanFloatingPoint } from '../basic/expressionParser';

export interface GstResult {
  baseAmount: number;
  gstAmount: number;
  cgst: number;
  sgst: number;
  igst: number;
  totalAmount: number;
}

export function calculateGST(
  amount: number,
  ratePercent: number,
  mode: 'add' | 'remove',
): { ok: true; data: GstResult } | { ok: false; error: string } {
  if (!Number.isFinite(amount) || amount < 0) {
    return { ok: false, error: 'Amount cannot be negative' };
  }
  if (!Number.isFinite(ratePercent) || ratePercent < 0) {
    return { ok: false, error: 'Tax rate cannot be negative' };
  }

  let baseAmount: number;
  let gstAmount: number;
  let totalAmount: number;

  if (mode === 'add') {
    baseAmount = amount;
    gstAmount = (amount * ratePercent) / 100;
    totalAmount = baseAmount + gstAmount;
  } else {
    totalAmount = amount;
    baseAmount = amount / (1 + ratePercent / 100);
    gstAmount = totalAmount - baseAmount;
  }

  return {
    ok: true,
    data: {
      baseAmount: cleanFloatingPoint(baseAmount),
      gstAmount: cleanFloatingPoint(gstAmount),
      cgst: cleanFloatingPoint(gstAmount / 2),
      sgst: cleanFloatingPoint(gstAmount / 2),
      igst: cleanFloatingPoint(gstAmount),
      totalAmount: cleanFloatingPoint(totalAmount),
    },
  };
}

export function calculateDiscount(
  originalPrice: number,
  discountPercent: number,
): { ok: true; data: { savings: number; finalPrice: number } } | { ok: false; error: string } {
  if (!Number.isFinite(originalPrice) || originalPrice < 0) {
    return { ok: false, error: 'Price cannot be negative' };
  }
  if (!Number.isFinite(discountPercent) || discountPercent < 0 || discountPercent > 100) {
    return { ok: false, error: 'Discount must be between 0% and 100%' };
  }
  const savings = (originalPrice * discountPercent) / 100;
  return {
    ok: true,
    data: {
      savings: cleanFloatingPoint(savings),
      finalPrice: cleanFloatingPoint(originalPrice - savings),
    },
  };
}

export function calculateProfitLoss(
  costPrice: number,
  sellingPrice: number,
): {
  ok: true;
  data: { difference: number; percent: number; status: 'profit' | 'loss' | 'breakeven'; marginPercent: number };
} | { ok: false; error: string } {
  if (!Number.isFinite(costPrice) || costPrice <= 0) {
    return { ok: false, error: 'Cost price must be greater than 0' };
  }
  if (!Number.isFinite(sellingPrice) || sellingPrice < 0) {
    return { ok: false, error: 'Selling price cannot be negative' };
  }
  const diff = sellingPrice - costPrice;
  const percent = (diff / costPrice) * 100;
  const marginPercent = sellingPrice === 0 ? 0 : (diff / sellingPrice) * 100;
  const status = diff > 0 ? 'profit' : diff < 0 ? 'loss' : 'breakeven';
  return {
    ok: true,
    data: {
      difference: cleanFloatingPoint(Math.abs(diff)),
      percent: cleanFloatingPoint(Math.abs(percent)),
      marginPercent: cleanFloatingPoint(marginPercent),
      status,
    },
  };
}
