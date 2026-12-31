import type { CalculationRecord } from '../types/calculator';

export function formatRelativeTime(timestamp: number): string {
  const diffMs = Date.now() - timestamp;
  const seconds = Math.floor(diffMs / 1000);
  if (seconds < 10) return 'Just now';
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(timestamp).toLocaleDateString();
}

export function formatNumberDisplay(
  value: number,
  precision = 10,
  thousandsSeparator = true,
): string {
  if (!Number.isFinite(value)) return 'Error';
  // Clean floating-point noise like 0.30000000000000004
  const rounded = Number(value.toPrecision(Math.min(Math.max(precision, 2), 14)));
  const normalized = Object.is(rounded, -0) ? 0 : rounded;

  if (Math.abs(normalized) >= 1e14 || (Math.abs(normalized) > 0 && Math.abs(normalized) < 1e-8)) {
    return normalized.toExponential(Math.min(precision, 8)).replace(/\.?0+e/, 'e');
  }

  if (!thousandsSeparator) {
    return String(normalized);
  }

  const [intPart, decPart] = String(normalized).split('.');
  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return decPart !== undefined ? `${formattedInt}.${decPart}` : formattedInt;
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function exportHistoryToCsv(records: CalculationRecord[]): void {
  const header = ['Timestamp', 'Calculator', 'Category', 'Expression', 'Result'];
  const escapeCsv = (val: string) => `"${val.replace(/"/g, '""')}"`;

  const rows = records.map((r) => [
    escapeCsv(new Date(r.timestamp).toISOString()),
    escapeCsv(r.calculatorName),
    escapeCsv(r.category),
    escapeCsv(r.expression),
    escapeCsv(r.result),
  ]);

  const csvContent = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `calcfusion-history-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
