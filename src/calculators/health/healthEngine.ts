/**
 * Pure Health & Lifestyle calculation engine.
 * Informational estimates only — not medical advice.
 */

import { cleanFloatingPoint } from '../basic/expressionParser';

export type Sex = 'male' | 'female';
type R<T> = { ok: true; data: T } | { ok: false; error: string };

export function calculateBMI(weightKg: number, heightCm: number): R<{ bmi: number; category: string }> {
  if (weightKg <= 0 || heightCm <= 0) {
    return { ok: false, error: 'Weight and height must be greater than 0' };
  }
  const hM = heightCm / 100;
  const bmi = cleanFloatingPoint(weightKg / (hM * hM));
  let category = 'Normal weight';
  if (bmi < 18.5) category = 'Underweight';
  else if (bmi >= 25 && bmi < 30) category = 'Overweight';
  else if (bmi >= 30) category = 'Obesity';
  return { ok: true, data: { bmi, category } };
}

// Mifflin-St Jeor Equation
export function calculateBMR(weightKg: number, heightCm: number, age: number, sex: Sex): R<{ bmr: number }> {
  if (weightKg <= 0 || heightCm <= 0 || age <= 0) {
    return { ok: false, error: 'Weight, height, and age must be greater than 0' };
  }
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  const bmr = cleanFloatingPoint(sex === 'male' ? base + 5 : base - 161);
  return { ok: true, data: { bmr } };
}

export function calculateDailyCalories(bmr: number, activityMultiplier: number): R<{ maintenance: number; mildLoss: number; mildGain: number }> {
  if (bmr <= 0 || activityMultiplier <= 0) {
    return { ok: false, error: 'Invalid BMR or activity factor' };
  }
  const maintenance = Math.round(bmr * activityMultiplier);
  return {
    ok: true,
    data: {
      maintenance,
      mildLoss: Math.max(1200, maintenance - 300),
      mildGain: maintenance + 300,
    },
  };
}

// Devine Formula
export function calculateIdealWeight(heightCm: number, sex: Sex): R<{ idealKg: number; rangeLowKg: number; rangeHighKg: number }> {
  if (heightCm <= 120) {
    return { ok: false, error: 'Enter a valid adult height (> 120 cm)' };
  }
  const inchesOver5Ft = heightCm / 2.54 - 60;
  const base = sex === 'male' ? 50 : 45.5;
  const idealKg = cleanFloatingPoint(Math.max(35, base + 2.3 * inchesOver5Ft));
  const hM = heightCm / 100;
  return {
    ok: true,
    data: {
      idealKg,
      rangeLowKg: cleanFloatingPoint(18.5 * hM * hM),
      rangeHighKg: cleanFloatingPoint(24.9 * hM * hM),
    },
  };
}

// US Navy Body Fat formula (metric cm)
export function calculateBodyFat(
  sex: Sex,
  heightCm: number,
  neckCm: number,
  waistCm: number,
  hipCm = 0,
): R<{ bodyFatPercent: number }> {
  if (heightCm <= 0 || neckCm <= 0 || waistCm <= 0) {
    return { ok: false, error: 'All measurements must be greater than 0' };
  }
  let bf: number;
  if (sex === 'male') {
    if (waistCm <= neckCm) return { ok: false, error: 'Waist must be larger than neck' };
    bf = 495 / (1.0324 - 0.19077 * Math.log10(waistCm - neckCm) + 0.15456 * Math.log10(heightCm)) - 450;
  } else {
    if (hipCm <= 0 || waistCm + hipCm <= neckCm) {
      return { ok: false, error: 'Valid hip, waist, and neck measurements required' };
    }
    bf = 495 / (1.29579 - 0.35004 * Math.log10(waistCm + hipCm - neckCm) + 0.221 * Math.log10(heightCm)) - 450;
  }
  if (!Number.isFinite(bf) || bf < 2 || bf > 75) {
    return { ok: false, error: 'Measurements produced an out-of-range estimate' };
  }
  return { ok: true, data: { bodyFatPercent: cleanFloatingPoint(Number(bf.toFixed(1))) } };
}
