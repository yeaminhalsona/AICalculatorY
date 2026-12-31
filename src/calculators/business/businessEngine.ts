import { cleanFloatingPoint } from '../basic/expressionParser';

type R<T> = { ok: true; data: T } | { ok: false; error: string };

export function calculateMarginMarkup(
  cost: number,
  revenue: number,
): R<{ profit: number; marginPercent: number; markupPercent: number }> {
  if (cost <= 0 || revenue < 0) {
    return { ok: false, error: 'Cost must be > 0 and revenue cannot be negative' };
  }
  const profit = revenue - cost;
  const marginPercent = revenue === 0 ? 0 : (profit / revenue) * 100;
  const markupPercent = (profit / cost) * 100;
  return {
    ok: true,
    data: {
      profit: cleanFloatingPoint(profit),
      marginPercent: cleanFloatingPoint(marginPercent),
      markupPercent: cleanFloatingPoint(markupPercent),
    },
  };
}

export function calculateBreakEven(
  fixedCosts: number,
  sellingPricePerUnit: number,
  variableCostPerUnit: number,
): R<{ contributionMargin: number; units: number; revenue: number }> {
  if (fixedCosts < 0 || sellingPricePerUnit <= 0 || variableCostPerUnit < 0) {
    return { ok: false, error: 'Enter valid non-negative costs and positive selling price' };
  }
  const contributionMargin = sellingPricePerUnit - variableCostPerUnit;
  if (contributionMargin <= 0) {
    return { ok: false, error: 'Selling price must exceed variable cost per unit' };
  }
  const units = Math.ceil(fixedCosts / contributionMargin);
  return {
    ok: true,
    data: {
      contributionMargin: cleanFloatingPoint(contributionMargin),
      units,
      revenue: cleanFloatingPoint(units * sellingPricePerUnit),
    },
  };
}

export function calculateCommission(
  salesAmount: number,
  commissionPercent: number,
): R<{ commission: number; netAmount: number }> {
  if (salesAmount < 0 || commissionPercent < 0) {
    return { ok: false, error: 'Sales and commission rate cannot be negative' };
  }
  const commission = (salesAmount * commissionPercent) / 100;
  return {
    ok: true,
    data: {
      commission: cleanFloatingPoint(commission),
      netAmount: cleanFloatingPoint(salesAmount - commission),
    },
  };
}

export function calculateSalaryBreakdown(
  annualCtc: number,
  deductionPercent = 0,
): R<{ monthlyGross: number; monthlyDeductions: number; monthlyNet: number; annualNet: number }> {
  if (annualCtc < 0 || deductionPercent < 0 || deductionPercent > 100) {
    return { ok: false, error: 'Enter valid CTC and deduction % (0–100)' };
  }
  const monthlyGross = annualCtc / 12;
  const monthlyDeductions = monthlyGross * (deductionPercent / 100);
  const monthlyNet = monthlyGross - monthlyDeductions;
  return {
    ok: true,
    data: {
      monthlyGross: cleanFloatingPoint(monthlyGross),
      monthlyDeductions: cleanFloatingPoint(monthlyDeductions),
      monthlyNet: cleanFloatingPoint(monthlyNet),
      annualNet: cleanFloatingPoint(monthlyNet * 12),
    },
  };
}

export function calculateBusinessGrowth(
  previousRevenue: number,
  currentRevenue: number,
): R<{ difference: number; growthPercent: number }> {
  if (previousRevenue <= 0) {
    return { ok: false, error: 'Previous revenue must be greater than 0' };
  }
  const difference = currentRevenue - previousRevenue;
  const growthPercent = (difference / previousRevenue) * 100;
  return {
    ok: true,
    data: {
      difference: cleanFloatingPoint(difference),
      growthPercent: cleanFloatingPoint(growthPercent),
    },
  };
}
