import { cleanFloatingPoint } from '../basic/expressionParser';

export function calculateWaterIntake(weightKg: number, exerciseMinutes = 0): { liters: number; glasses250ml: number } {
  const baseLiters = Math.max(0, weightKg) * 0.033;
  const extraLiters = (Math.max(0, exerciseMinutes) / 30) * 0.35;
  const liters = cleanFloatingPoint(baseLiters + extraLiters);
  return { liters, glasses250ml: Math.ceil((liters * 1000) / 250) };
}

export function calculateProteinIntake(weightKg: number, goalFactor = 1.2): { gramsMin: number; gramsMax: number } {
  const min = Math.round(Math.max(0, weightKg) * Math.max(0.8, goalFactor - 0.2));
  const max = Math.round(Math.max(0, weightKg) * (goalFactor + 0.2));
  return { gramsMin: min, gramsMax: max };
}
