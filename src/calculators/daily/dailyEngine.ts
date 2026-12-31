/**
 * Pure Daily Tools calculation engine.
 */

import { cleanFloatingPoint } from '../basic/expressionParser';

type R<T> = { ok: true; data: T } | { ok: false; error: string };

export function calculateAge(dobIso: string, refIso?: string): R<{ years: number; months: number; days: number; totalDays: number }> {
  const dob = new Date(`${dobIso}T00:00:00`);
  const ref = refIso ? new Date(`${refIso}T00:00:00`) : new Date();
  if (Number.isNaN(dob.getTime()) || Number.isNaN(ref.getTime())) {
    return { ok: false, error: 'Enter valid dates' };
  }
  if (dob > ref) return { ok: false, error: 'Date of birth cannot be in the future' };

  let years = ref.getFullYear() - dob.getFullYear();
  let months = ref.getMonth() - dob.getMonth();
  let days = ref.getDate() - dob.getDate();

  if (days < 0) {
    months -= 1;
    const prevMonth = new Date(ref.getFullYear(), ref.getMonth(), 0);
    days += prevMonth.getDate();
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  const totalDays = Math.floor((ref.getTime() - dob.getTime()) / 86_400_000);
  return { ok: true, data: { years, months, days, totalDays } };
}

export function calculateDateDiff(startIso: string, endIso: string): R<{ totalDays: number; weeks: number; remainingDays: number; hours: number }> {
  const a = new Date(`${startIso}T00:00:00`);
  const b = new Date(`${endIso}T00:00:00`);
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) {
    return { ok: false, error: 'Enter valid start and end dates' };
  }
  const totalDays = Math.round(Math.abs(b.getTime() - a.getTime()) / 86_400_000);
  return {
    ok: true,
    data: {
      totalDays,
      weeks: Math.floor(totalDays / 7),
      remainingDays: totalDays % 7,
      hours: totalDays * 24,
    },
  };
}

export function calculateTimeAddSub(
  h1: number,
  m1: number,
  h2: number,
  m2: number,
  op: 'add' | 'sub',
): { hours: number; minutes: number; totalMinutes: number; sign: string } {
  const t1 = h1 * 60 + m1;
  const t2 = h2 * 60 + m2;
  const raw = op === 'add' ? t1 + t2 : t1 - t2;
  const sign = raw < 0 ? '-' : '';
  const abs = Math.abs(raw);
  return { hours: Math.floor(abs / 60), minutes: abs % 60, totalMinutes: raw, sign };
}

export function calculateFuelCost(distanceKm: number, mileageKmPerL: number, fuelPricePerL: number): R<{ fuelNeeded: number; totalCost: number; costPerKm: number }> {
  if (distanceKm < 0 || mileageKmPerL <= 0 || fuelPricePerL < 0) {
    return { ok: false, error: 'Distance and price cannot be negative; mileage must be > 0' };
  }
  const fuelNeeded = distanceKm / mileageKmPerL;
  const totalCost = fuelNeeded * fuelPricePerL;
  const costPerKm = distanceKm === 0 ? 0 : totalCost / distanceKm;
  return {
    ok: true,
    data: {
      fuelNeeded: cleanFloatingPoint(fuelNeeded),
      totalCost: cleanFloatingPoint(totalCost),
      costPerKm: cleanFloatingPoint(costPerKm),
    },
  };
}

export function calculateMileage(distanceKm: number, fuelLiters: number): R<{ kmPerLiter: number; litersPer100Km: number }> {
  if (distanceKm <= 0 || fuelLiters <= 0) {
    return { ok: false, error: 'Distance and fuel used must be greater than 0' };
  }
  const kmPerLiter = distanceKm / fuelLiters;
  const litersPer100Km = (fuelLiters / distanceKm) * 100;
  return {
    ok: true,
    data: {
      kmPerLiter: cleanFloatingPoint(kmPerLiter),
      litersPer100Km: cleanFloatingPoint(litersPer100Km),
    },
  };
}

export function calculateElectricityBill(
  watts: number,
  hoursPerDay: number,
  days: number,
  ratePerKwh: number,
): R<{ kwhPerDay: number; totalKwh: number; totalCost: number }> {
  if (watts < 0 || hoursPerDay < 0 || days < 0 || ratePerKwh < 0) {
    return { ok: false, error: 'Values cannot be negative' };
  }
  const kwhPerDay = (watts * hoursPerDay) / 1000;
  const totalKwh = kwhPerDay * days;
  const totalCost = totalKwh * ratePerKwh;
  return {
    ok: true,
    data: {
      kwhPerDay: cleanFloatingPoint(kwhPerDay),
      totalKwh: cleanFloatingPoint(totalKwh),
      totalCost: cleanFloatingPoint(totalCost),
    },
  };
}

export type NumberBase = 2 | 8 | 10 | 16;

export function convertNumberBase(
  raw: string,
  fromBase: NumberBase,
  toBase: NumberBase,
): R<string> {
  const cleaned = raw.trim().replace(/\s+/g, '');
  if (!cleaned) return { ok: false, error: 'Enter a number to convert' };

  const patterns: Record<NumberBase, RegExp> = {
    2: /^[+-]?[01]+$/,
    8: /^[+-]?[0-7]+$/,
    10: /^[+-]?[0-9]+$/,
    16: /^[+-]?[0-9a-fA-F]+$/,
  };

  if (!patterns[fromBase].test(cleaned)) {
    return { ok: false, error: `Invalid base-${fromBase} integer` };
  }

  const parsed = parseInt(cleaned, fromBase);
  if (!Number.isSafeInteger(parsed)) {
    return { ok: false, error: 'Number is too large for exact conversion' };
  }
  return { ok: true, data: parsed.toString(toBase).toUpperCase() };
}
