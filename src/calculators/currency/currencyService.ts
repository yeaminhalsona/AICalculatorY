/**
 * Live Currency Converter service using open.er-api.com (no API key required).
 * Transparently tracks whether rates are LIVE or cached/unavailable.
 * Never pretends cached rates are live.
 */

import { cleanFloatingPoint } from '../basic/expressionParser';

export interface CurrencyMeta {
  code: string;
  name: string;
  symbol: string;
}

export const SUPPORTED_CURRENCIES: CurrencyMeta[] = [
  { code: 'USD', name: 'US Dollar', symbol: '$' },
  { code: 'EUR', name: 'Euro', symbol: '€' },
  { code: 'GBP', name: 'British Pound', symbol: '£' },
  { code: 'INR', name: 'Indian Rupee', symbol: '₹' },
  { code: 'JPY', name: 'Japanese Yen', symbol: '¥' },
  { code: 'AED', name: 'UAE Dirham', symbol: 'د.إ' },
  { code: 'BDT', name: 'Bangladeshi Taka', symbol: '৳' },
  { code: 'CAD', name: 'Canadian Dollar', symbol: 'C$' },
  { code: 'AUD', name: 'Australian Dollar', symbol: 'A$' },
  { code: 'SGD', name: 'Singapore Dollar', symbol: 'S$' },
  { code: 'CHF', name: 'Swiss Franc', symbol: 'CHF' },
  { code: 'CNY', name: 'Chinese Yuan', symbol: '¥' },
  { code: 'SAR', name: 'Saudi Riyal', symbol: '﷼' },
  { code: 'MYR', name: 'Malaysian Ringgit', symbol: 'RM' },
  { code: 'KRW', name: 'South Korean Won', symbol: '₩' },
  { code: 'NZD', name: 'New Zealand Dollar', symbol: 'NZ$' },
];

export interface ExchangeRatesPayload {
  base: string;
  rates: Record<string, number>;
  lastUpdated: string;
  source: 'live' | 'cached';
}

const CACHE_PREFIX = 'calcfusion_fx_cache_v1_';

export async function fetchExchangeRates(base: string): Promise<ExchangeRatesPayload> {
  const url = `https://open.er-api.com/v6/latest/${encodeURIComponent(base)}`;
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`API returned HTTP ${res.status}`);
    const data = (await res.json()) as {
      result?: string;
      time_last_update_utc?: string;
      rates?: Record<string, number>;
    };
    if (data.result !== 'success' || !data.rates) {
      throw new Error('Invalid exchange-rate response payload');
    }

    const payload: ExchangeRatesPayload = {
      base,
      rates: data.rates,
      lastUpdated: data.time_last_update_utc ?? new Date().toUTCString(),
      source: 'live',
    };

    try {
      window.localStorage.setItem(CACHE_PREFIX + base, JSON.stringify(payload));
    } catch {
      // Ignore cache write errors
    }
    return payload;
  } catch (err) {
    // Attempt honest fallback to previously cached rates
    try {
      const cachedRaw = window.localStorage.getItem(CACHE_PREFIX + base);
      if (cachedRaw) {
        const cached = JSON.parse(cachedRaw) as ExchangeRatesPayload;
        return {
          ...cached,
          source: 'cached',
        };
      }
    } catch {
      // Ignore cache read errors
    }
    throw err instanceof Error
      ? err
      : new Error('Unable to fetch live exchange rates. Please check your connection.');
  }
}

export function convertCurrencyAmount(
  amount: number,
  fromRate: number,
  toRate: number,
): { ok: true; value: number; unitRate: number } | { ok: false; error: string } {
  if (!Number.isFinite(amount) || amount < 0) {
    return { ok: false, error: 'Amount cannot be negative' };
  }
  if (!Number.isFinite(fromRate) || fromRate <= 0 || !Number.isFinite(toRate) || toRate <= 0) {
    return { ok: false, error: 'Exchange rate unavailable for selected currency' };
  }
  const unitRate = toRate / fromRate;
  return {
    ok: true,
    value: cleanFloatingPoint(amount * unitRate),
    unitRate: cleanFloatingPoint(unitRate),
  };
}
