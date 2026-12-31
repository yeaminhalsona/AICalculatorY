import { cleanFloatingPoint } from '../basic/expressionParser';

type R<T> = { ok: true; data: T } | { ok: false; error: string };

export function calculateMarksPercentage(
  obtained: number,
  total: number,
): R<{ percentage: number; grade: string }> {
  if (total <= 0 || obtained < 0 || obtained > total) {
    return { ok: false, error: 'Obtained marks must be between 0 and total marks' };
  }
  const percentage = cleanFloatingPoint((obtained / total) * 100);
  let grade = 'F';
  if (percentage >= 90) grade = 'A+';
  else if (percentage >= 80) grade = 'A';
  else if (percentage >= 70) grade = 'B+';
  else if (percentage >= 60) grade = 'B';
  else if (percentage >= 50) grade = 'C';
  else if (percentage >= 40) grade = 'D';
  return { ok: true, data: { percentage, grade } };
}

export function cgpaToPercentage(cgpa: number, scale = 10, factor = 9.5): R<{ percentage: number }> {
  if (cgpa < 0 || cgpa > scale || scale <= 0) {
    return { ok: false, error: `CGPA must be between 0 and ${scale}` };
  }
  const pct = scale === 10 ? cgpa * factor : (cgpa / scale) * 100;
  return { ok: true, data: { percentage: cleanFloatingPoint(Math.min(100, pct)) } };
}

export function calculateAttendance(
  attended: number,
  totalClasses: number,
  targetPercent = 75,
): R<{ currentPercent: number; status: 'safe' | 'short'; neededClasses: number; canSkip: number }> {
  if (totalClasses <= 0 || attended < 0 || attended > totalClasses) {
    return { ok: false, error: 'Attended classes must be between 0 and total classes' };
  }
  const currentPercent = cleanFloatingPoint((attended / totalClasses) * 100);
  const t = targetPercent / 100;
  if (currentPercent >= targetPercent) {
    const canSkip = Math.max(0, Math.floor((attended - t * totalClasses) / t));
    return { ok: true, data: { currentPercent, status: 'safe', neededClasses: 0, canSkip } };
  }
  const neededClasses = Math.max(0, Math.ceil((t * totalClasses - attended) / (1 - t)));
  return { ok: true, data: { currentPercent, status: 'short', neededClasses, canSkip: 0 } };
}

export function calculateRequiredExamMarks(
  currentScore: number,
  currentWeight: number,
  targetFinalScore: number,
  finalExamWeight: number,
): R<{ requiredScore: number; achievable: boolean }> {
  if (finalExamWeight <= 0 || finalExamWeight > 100) {
    return { ok: false, error: 'Final exam weight must be between 1% and 100%' };
  }
  const required =
    (targetFinalScore - currentScore * (currentWeight / 100)) / (finalExamWeight / 100);
  const rounded = cleanFloatingPoint(required);
  return {
    ok: true,
    data: { requiredScore: rounded, achievable: rounded <= 100 && rounded >= 0 },
  };
}
