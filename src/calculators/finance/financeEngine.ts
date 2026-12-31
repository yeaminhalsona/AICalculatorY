/**
 * Pure Finance & Investment calculation engine.
 * Reusable across Web and future mobile apps.
 */

import { cleanFloatingPoint } from '../basic/expressionParser';

export type CalcResult<T> = { ok: true; data: T } | { ok: false; error: string };

export interface LoanResult {
  emi: number;
  principal: number;
  totalInterest: number;
  totalPayment: number;
}

export function calculateEMI(
  principal: number,
  annualRatePercent: number,
  tenureMonths: number,
): CalcResult<LoanResult> {
  if (!Number.isFinite(principal) || principal <= 0) {
    return { ok: false, error: 'Principal amount must be greater than 0' };
  }
  if (!Number.isFinite(annualRatePercent) || annualRatePercent < 0) {
    return { ok: false, error: 'Interest rate cannot be negative' };
  }
  if (!Number.isFinite(tenureMonths) || tenureMonths <= 0) {
    return { ok: false, error: 'Tenure must be greater than 0 months' };
  }

  const r = annualRatePercent / 12 / 100;
  let emi: number;
  if (r === 0) {
    emi = principal / tenureMonths;
  } else {
    const factor = Math.pow(1 + r, tenureMonths);
    emi = (principal * r * factor) / (factor - 1);
  }
  const totalPayment = emi * tenureMonths;
  const totalInterest = totalPayment - principal;

  return {
    ok: true,
    data: {
      emi: cleanFloatingPoint(emi),
      principal: cleanFloatingPoint(principal),
      totalInterest: cleanFloatingPoint(totalInterest),
      totalPayment: cleanFloatingPoint(totalPayment),
    },
  };
}

export interface InvestmentBreakdown {
  invested: number;
  estimatedReturns: number;
  futureValue: number;
}

export function calculateSIP(
  monthlyInvestment: number,
  annualReturnPercent: number,
  years: number,
): CalcResult<InvestmentBreakdown> {
  if (!Number.isFinite(monthlyInvestment) || monthlyInvestment <= 0) {
    return { ok: false, error: 'Monthly investment must be greater than 0' };
  }
  if (!Number.isFinite(annualReturnPercent) || annualReturnPercent < 0) {
    return { ok: false, error: 'Expected return cannot be negative' };
  }
  if (!Number.isFinite(years) || years <= 0) {
    return { ok: false, error: 'Duration must be greater than 0 years' };
  }

  const n = Math.round(years * 12);
  const i = annualReturnPercent / 12 / 100;
  const invested = monthlyInvestment * n;
  const futureValue =
    i === 0 ? invested : monthlyInvestment * (((Math.pow(1 + i, n) - 1) / i) * (1 + i));

  return {
    ok: true,
    data: {
      invested: cleanFloatingPoint(invested),
      estimatedReturns: cleanFloatingPoint(futureValue - invested),
      futureValue: cleanFloatingPoint(futureValue),
    },
  };
}

export function calculateStepUpSIP(
  initialMonthly: number,
  annualStepUpPercent: number,
  annualReturnPercent: number,
  years: number,
): CalcResult<InvestmentBreakdown> {
  if (!Number.isFinite(initialMonthly) || initialMonthly <= 0) {
    return { ok: false, error: 'Initial monthly SIP must be greater than 0' };
  }
  if (!Number.isFinite(annualStepUpPercent) || annualStepUpPercent < 0) {
    return { ok: false, error: 'Step-up percentage cannot be negative' };
  }
  if (!Number.isFinite(annualReturnPercent) || annualReturnPercent < 0) {
    return { ok: false, error: 'Expected return cannot be negative' };
  }
  if (!Number.isInteger(years) || years <= 0 || years > 100) {
    return { ok: false, error: 'Years must be a positive integer (1–100)' };
  }

  const monthlyRate = annualReturnPercent / 12 / 100;
  let invested = 0;
  let balance = 0;
  let currentMonthly = initialMonthly;

  for (let y = 0; y < years; y += 1) {
    for (let m = 0; m < 12; m += 1) {
      invested += currentMonthly;
      balance = (balance + currentMonthly) * (1 + monthlyRate);
    }
    currentMonthly *= 1 + annualStepUpPercent / 100;
  }

  return {
    ok: true,
    data: {
      invested: cleanFloatingPoint(invested),
      estimatedReturns: cleanFloatingPoint(balance - invested),
      futureValue: cleanFloatingPoint(balance),
    },
  };
}

export function calculateCompoundInterest(
  principal: number,
  annualRatePercent: number,
  years: number,
  compoundsPerYear = 1,
): CalcResult<{ principal: number; interest: number; totalAmount: number }> {
  if (!Number.isFinite(principal) || principal <= 0) {
    return { ok: false, error: 'Principal must be greater than 0' };
  }
  if (!Number.isFinite(annualRatePercent) || annualRatePercent < 0) {
    return { ok: false, error: 'Rate cannot be negative' };
  }
  if (!Number.isFinite(years) || years <= 0) {
    return { ok: false, error: 'Time period must be greater than 0' };
  }
  if (!Number.isFinite(compoundsPerYear) || compoundsPerYear <= 0) {
    return { ok: false, error: 'Compounding frequency must be greater than 0' };
  }

  const r = annualRatePercent / 100;
  const totalAmount = principal * Math.pow(1 + r / compoundsPerYear, compoundsPerYear * years);
  return {
    ok: true,
    data: {
      principal: cleanFloatingPoint(principal),
      interest: cleanFloatingPoint(totalAmount - principal),
      totalAmount: cleanFloatingPoint(totalAmount),
    },
  };
}

export function calculateSimpleInterest(
  principal: number,
  annualRatePercent: number,
  years: number,
): CalcResult<{ principal: number; interest: number; totalAmount: number }> {
  if (!Number.isFinite(principal) || principal <= 0) {
    return { ok: false, error: 'Principal must be greater than 0' };
  }
  if (!Number.isFinite(annualRatePercent) || annualRatePercent < 0) {
    return { ok: false, error: 'Rate cannot be negative' };
  }
  if (!Number.isFinite(years) || years <= 0) {
    return { ok: false, error: 'Time period must be greater than 0' };
  }

  const interest = (principal * annualRatePercent * years) / 100;
  return {
    ok: true,
    data: {
      principal: cleanFloatingPoint(principal),
      interest: cleanFloatingPoint(interest),
      totalAmount: cleanFloatingPoint(principal + interest),
    },
  };
}

// RD (Recurring Deposit) compounded quarterly (standard banking formula)
export function calculateRD(
  monthlyDeposit: number,
  annualRatePercent: number,
  months: number,
): CalcResult<InvestmentBreakdown> {
  if (!Number.isFinite(monthlyDeposit) || monthlyDeposit <= 0) {
    return { ok: false, error: 'Monthly deposit must be greater than 0' };
  }
  if (!Number.isFinite(annualRatePercent) || annualRatePercent < 0) {
    return { ok: false, error: 'Interest rate cannot be negative' };
  }
  if (!Number.isInteger(months) || months <= 0) {
    return { ok: false, error: 'Tenure must be a positive number of months' };
  }

  const r = annualRatePercent / 100;
  let futureValue = 0;
  for (let m = 0; m < months; m += 1) {
    const remainingQuarters = (months - m) / 3;
    futureValue += monthlyDeposit * Math.pow(1 + r / 4, remainingQuarters);
  }
  const invested = monthlyDeposit * months;
  return {
    ok: true,
    data: {
      invested: cleanFloatingPoint(invested),
      estimatedReturns: cleanFloatingPoint(futureValue - invested),
      futureValue: cleanFloatingPoint(futureValue),
    },
  };
}

export function calculateRetirement(
  currentAge: number,
  retirementAge: number,
  currentSavings: number,
  monthlyContribution: number,
  annualReturnPercent: number,
): CalcResult<{ yearsToGrow: number; totalInvested: number; totalReturns: number; corpus: number }> {
  const years = retirementAge - currentAge;
  if (!Number.isFinite(years) || years <= 0) {
    return { ok: false, error: 'Retirement age must be greater than current age' };
  }
  if (currentSavings < 0 || monthlyContribution < 0) {
    return { ok: false, error: 'Savings and contributions cannot be negative' };
  }
  if (annualReturnPercent < 0) {
    return { ok: false, error: 'Expected return cannot be negative' };
  }

  const n = Math.round(years * 12);
  const r = annualReturnPercent / 12 / 100;
  const fvSavings = currentSavings * Math.pow(1 + r, n);
  const fvContrib =
    r === 0 ? monthlyContribution * n : monthlyContribution * ((Math.pow(1 + r, n) - 1) / r);
  const corpus = fvSavings + fvContrib;
  const totalInvested = currentSavings + monthlyContribution * n;

  return {
    ok: true,
    data: {
      yearsToGrow: years,
      totalInvested: cleanFloatingPoint(totalInvested),
      totalReturns: cleanFloatingPoint(corpus - totalInvested),
      corpus: cleanFloatingPoint(corpus),
    },
  };
}

export function calculateInflation(
  presentValue: number,
  annualInflationPercent: number,
  years: number,
): CalcResult<{ futureCost: number; purchasingPowerLoss: number; realValueOfTodayMoney: number }> {
  if (!Number.isFinite(presentValue) || presentValue <= 0) {
    return { ok: false, error: 'Amount must be greater than 0' };
  }
  if (!Number.isFinite(annualInflationPercent) || annualInflationPercent < 0) {
    return { ok: false, error: 'Inflation rate cannot be negative' };
  }
  if (!Number.isFinite(years) || years <= 0) {
    return { ok: false, error: 'Years must be greater than 0' };
  }

  const factor = Math.pow(1 + annualInflationPercent / 100, years);
  const futureCost = presentValue * factor;
  const realValueOfTodayMoney = presentValue / factor;
  return {
    ok: true,
    data: {
      futureCost: cleanFloatingPoint(futureCost),
      purchasingPowerLoss: cleanFloatingPoint(presentValue - realValueOfTodayMoney),
      realValueOfTodayMoney: cleanFloatingPoint(realValueOfTodayMoney),
    },
  };
}

export function calculateInvestmentReturn(
  initialAmount: number,
  finalAmount: number,
  years: number,
): CalcResult<{ absoluteGain: number; totalReturnPercent: number; cagrPercent: number }> {
  if (!Number.isFinite(initialAmount) || initialAmount <= 0) {
    return { ok: false, error: 'Initial investment must be greater than 0' };
  }
  if (!Number.isFinite(finalAmount) || finalAmount < 0) {
    return { ok: false, error: 'Final value cannot be negative' };
  }
  if (!Number.isFinite(years) || years <= 0) {
    return { ok: false, error: 'Duration must be greater than 0 years' };
  }

  const absoluteGain = finalAmount - initialAmount;
  const totalReturnPercent = (absoluteGain / initialAmount) * 100;
  const cagrPercent = (Math.pow(finalAmount / initialAmount, 1 / years) - 1) * 100;

  return {
    ok: true,
    data: {
      absoluteGain: cleanFloatingPoint(absoluteGain),
      totalReturnPercent: cleanFloatingPoint(totalReturnPercent),
      cagrPercent: cleanFloatingPoint(cagrPercent),
    },
  };
}
