import { cleanFloatingPoint } from '../basic/expressionParser';

type R<T> = { ok: true; data: T } | { ok: false; error: string };

export function calculateEVChargingCost(
  batteryCapacityKwh: number,
  currentSocPercent: number,
  targetSocPercent: number,
  ratePerKwh: number,
  chargingEfficiency = 0.9,
): R<{ energyNeededKwh: number; totalCost: number }> {
  if (batteryCapacityKwh <= 0 || ratePerKwh < 0 || chargingEfficiency <= 0) {
    return { ok: false, error: 'Battery capacity must be > 0 and rate cannot be negative' };
  }
  if (currentSocPercent < 0 || targetSocPercent > 100 || targetSocPercent <= currentSocPercent) {
    return { ok: false, error: 'Target charge % must be greater than current % (0–100)' };
  }
  const netKwh = batteryCapacityKwh * ((targetSocPercent - currentSocPercent) / 100);
  const energyNeededKwh = netKwh / chargingEfficiency;
  return {
    ok: true,
    data: {
      energyNeededKwh: cleanFloatingPoint(energyNeededKwh),
      totalCost: cleanFloatingPoint(energyNeededKwh * ratePerKwh),
    },
  };
}

export function calculateRunningCost(
  monthlyKm: number,
  fuelCostPerKm: number,
  monthlyMaintenance: number,
  monthlyInsurance: number,
): R<{ monthlyFuel: number; totalMonthly: number; annualTotal: number; costPerKm: number }> {
  if (monthlyKm <= 0 || fuelCostPerKm < 0 || monthlyMaintenance < 0 || monthlyInsurance < 0) {
    return { ok: false, error: 'Monthly distance must be > 0 and costs cannot be negative' };
  }
  const monthlyFuel = monthlyKm * fuelCostPerKm;
  const totalMonthly = monthlyFuel + monthlyMaintenance + monthlyInsurance;
  return {
    ok: true,
    data: {
      monthlyFuel: cleanFloatingPoint(monthlyFuel),
      totalMonthly: cleanFloatingPoint(totalMonthly),
      annualTotal: cleanFloatingPoint(totalMonthly * 12),
      costPerKm: cleanFloatingPoint(totalMonthly / monthlyKm),
    },
  };
}
