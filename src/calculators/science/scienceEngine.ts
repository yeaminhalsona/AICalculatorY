/**
 * Pure Science & Engineering calculation engine (Physics + Ohm's Law).
 */

import { cleanFloatingPoint } from '../basic/expressionParser';

export interface SciCalcOutput {
  value: number;
  unit: string;
  formula: string;
  steps: string;
}

type R = { ok: true; data: SciCalcOutput } | { ok: false; error: string };

export function calcSpeed(distance: number, time: number): R {
  if (time <= 0) return { ok: false, error: 'Time must be greater than 0' };
  const v = cleanFloatingPoint(distance / time);
  return { ok: true, data: { value: v, unit: 'm/s', formula: 'v = d / t', steps: `${distance} / ${time} = ${v} m/s` } };
}

export function calcDistance(speed: number, time: number): R {
  if (time < 0) return { ok: false, error: 'Time cannot be negative' };
  const d = cleanFloatingPoint(speed * time);
  return { ok: true, data: { value: d, unit: 'm', formula: 'd = v × t', steps: `${speed} × ${time} = ${d} m` } };
}

export function calcTime(distance: number, speed: number): R {
  if (speed <= 0) return { ok: false, error: 'Speed must be greater than 0' };
  const t = cleanFloatingPoint(distance / speed);
  return { ok: true, data: { value: t, unit: 's', formula: 't = d / v', steps: `${distance} / ${speed} = ${t} s` } };
}

export function calcForce(mass: number, acceleration: number): R {
  if (mass < 0) return { ok: false, error: 'Mass cannot be negative' };
  const f = cleanFloatingPoint(mass * acceleration);
  return { ok: true, data: { value: f, unit: 'N', formula: 'F = m × a', steps: `${mass} × ${acceleration} = ${f} N` } };
}

export function calcWork(force: number, distance: number): R {
  const w = cleanFloatingPoint(force * distance);
  return { ok: true, data: { value: w, unit: 'J', formula: 'W = F × d', steps: `${force} × ${distance} = ${w} J` } };
}

export function calcPower(work: number, time: number): R {
  if (time <= 0) return { ok: false, error: 'Time must be greater than 0' };
  const p = cleanFloatingPoint(work / time);
  return { ok: true, data: { value: p, unit: 'W', formula: 'P = W / t', steps: `${work} / ${time} = ${p} W` } };
}

export function calcKineticEnergy(mass: number, velocity: number): R {
  if (mass < 0) return { ok: false, error: 'Mass cannot be negative' };
  const ke = cleanFloatingPoint(0.5 * mass * velocity * velocity);
  return { ok: true, data: { value: ke, unit: 'J', formula: 'KE = ½ × m × v²', steps: `0.5 × ${mass} × ${velocity}² = ${ke} J` } };
}

export function calcDensity(mass: number, volume: number): R {
  if (volume <= 0) return { ok: false, error: 'Volume must be greater than 0' };
  const rho = cleanFloatingPoint(mass / volume);
  return { ok: true, data: { value: rho, unit: 'kg/m³', formula: 'ρ = m / V', steps: `${mass} / ${volume} = ${rho} kg/m³` } };
}

export function calcPressure(force: number, area: number): R {
  if (area <= 0) return { ok: false, error: 'Area must be greater than 0' };
  const p = cleanFloatingPoint(force / area);
  return { ok: true, data: { value: p, unit: 'Pa', formula: 'P = F / A', steps: `${force} / ${area} = ${p} Pa` } };
}

export function calcOhmsVoltage(current: number, resistance: number): R {
  const v = cleanFloatingPoint(current * resistance);
  return { ok: true, data: { value: v, unit: 'V', formula: 'V = I × R', steps: `${current} × ${resistance} = ${v} V` } };
}

export function calcOhmsCurrent(voltage: number, resistance: number): R {
  if (resistance <= 0) return { ok: false, error: 'Resistance must be greater than 0' };
  const i = cleanFloatingPoint(voltage / resistance);
  return { ok: true, data: { value: i, unit: 'A', formula: 'I = V / R', steps: `${voltage} / ${resistance} = ${i} A` } };
}

export function calcOhmsResistance(voltage: number, current: number): R {
  if (current === 0) return { ok: false, error: 'Current cannot be 0' };
  const r = cleanFloatingPoint(voltage / current);
  return { ok: true, data: { value: r, unit: 'Ω', formula: 'R = V / I', steps: `${voltage} / ${current} = ${r} Ω` } };
}
