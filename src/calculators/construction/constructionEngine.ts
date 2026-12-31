import { cleanFloatingPoint } from '../basic/expressionParser';

type R<T> = { ok: true; data: T } | { ok: false; error: string };

// Concrete mix estimator (e.g., M20 = 1 : 1.5 : 3)
export function calculateConcreteMix(
  volumeM3: number,
  cementPart: number,
  sandPart: number,
  aggPart: number,
): R<{ dryVolumeM3: number; cementBags50kg: number; cementKg: number; sandM3: number; aggregateM3: number }> {
  if (volumeM3 <= 0 || cementPart <= 0 || sandPart <= 0 || aggPart <= 0) {
    return { ok: false, error: 'Volume and mix ratios must be greater than 0' };
  }
  const dryVolumeM3 = volumeM3 * 1.54; // Standard dry volume factor
  const totalParts = cementPart + sandPart + aggPart;
  const cementVol = (cementPart / totalParts) * dryVolumeM3;
  const sandM3 = (sandPart / totalParts) * dryVolumeM3;
  const aggregateM3 = (aggPart / totalParts) * dryVolumeM3;
  const cementKg = cementVol * 1440; // Density of cement ~1440 kg/m³
  const cementBags50kg = cementKg / 50;
  return {
    ok: true,
    data: {
      dryVolumeM3: cleanFloatingPoint(dryVolumeM3),
      cementBags50kg: Math.ceil(cementBags50kg * 10) / 10,
      cementKg: cleanFloatingPoint(cementKg),
      sandM3: cleanFloatingPoint(sandM3),
      aggregateM3: cleanFloatingPoint(aggregateM3),
    },
  };
}

export function calculateBricks(
  wallLengthM: number,
  wallHeightM: number,
  wallThicknessM: number,
  brickVolumeM3 = 0.002, // Standard modular brick with mortar (0.2×0.1×0.1 m)
  wastagePercent = 5,
): R<{ wallVolumeM3: number; bricksRequired: number }> {
  if (wallLengthM <= 0 || wallHeightM <= 0 || wallThicknessM <= 0 || brickVolumeM3 <= 0) {
    return { ok: false, error: 'Dimensions must be greater than 0' };
  }
  const wallVolumeM3 = wallLengthM * wallHeightM * wallThicknessM;
  const raw = wallVolumeM3 / brickVolumeM3;
  const bricksRequired = Math.ceil(raw * (1 + Math.max(0, wastagePercent) / 100));
  return { ok: true, data: { wallVolumeM3: cleanFloatingPoint(wallVolumeM3), bricksRequired } };
}

export function calculateTiles(
  floorAreaM2: number,
  tileAreaM2: number,
  wastagePercent = 10,
): R<{ tilesExact: number; tilesWithWastage: number }> {
  if (floorAreaM2 <= 0 || tileAreaM2 <= 0) {
    return { ok: false, error: 'Areas must be greater than 0' };
  }
  const tilesExact = floorAreaM2 / tileAreaM2;
  const tilesWithWastage = Math.ceil(tilesExact * (1 + Math.max(0, wastagePercent) / 100));
  return { ok: true, data: { tilesExact: cleanFloatingPoint(tilesExact), tilesWithWastage } };
}

export function calculatePaint(
  wallAreaM2: number,
  coats = 2,
  coverageM2PerLiter = 10,
): R<{ totalPaintAreaM2: number; litersRequired: number }> {
  if (wallAreaM2 <= 0 || coats <= 0 || coverageM2PerLiter <= 0) {
    return { ok: false, error: 'Area, coats, and coverage must be greater than 0' };
  }
  const totalPaintAreaM2 = wallAreaM2 * coats;
  const litersRequired = totalPaintAreaM2 / coverageM2PerLiter;
  return {
    ok: true,
    data: {
      totalPaintAreaM2: cleanFloatingPoint(totalPaintAreaM2),
      litersRequired: cleanFloatingPoint(litersRequired),
    },
  };
}

export function calculateRoofing(
  lengthM: number,
  widthM: number,
  pitchDegrees: number,
  costPerM2 = 0,
): R<{ flatAreaM2: number; slopedAreaM2: number; estimatedCost: number }> {
  if (lengthM <= 0 || widthM <= 0 || pitchDegrees < 0 || pitchDegrees >= 90) {
    return { ok: false, error: 'Dimensions must be > 0 and pitch between 0° and 89°' };
  }
  const flatAreaM2 = lengthM * widthM;
  const rad = (pitchDegrees * Math.PI) / 180;
  const slopedAreaM2 = flatAreaM2 / Math.cos(rad);
  return {
    ok: true,
    data: {
      flatAreaM2: cleanFloatingPoint(flatAreaM2),
      slopedAreaM2: cleanFloatingPoint(slopedAreaM2),
      estimatedCost: cleanFloatingPoint(slopedAreaM2 * Math.max(0, costPerM2)),
    },
  };
}
