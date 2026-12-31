import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, ArrowLeftRight, RefreshCw, Wifi, WifiOff } from 'lucide-react';
import {
  convertCurrencyAmount,
  fetchExchangeRates,
  SUPPORTED_CURRENCIES,
  type ExchangeRatesPayload,
} from '../calculators/currency/currencyService';
import { useAppState } from '../hooks/useAppState';
import { formatNumberDisplay } from '../utils/format';
import {
  CalcCard,
  CalcError,
  calcInputClass,
  calcLabelClass,
  CalcResultBanner,
  calcSelectClass,
  PageHeader,
} from '../components/calculators/CalculatorUI';

export function CurrencyPage() {
  const { addHistory, preferences } = useAppState();
  const [fromCode, setFromCode] = useState('USD');
  const [toCode, setToCode] = useState('INR');
  const [amount, setAmount] = useState('100');
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [payload, setPayload] = useState<ExchangeRatesPayload | null>(null);

  const loadRates = useCallback(async (base: string) => {
    setLoading(true);
    setApiError(null);
    try {
      const data = await fetchExchangeRates(base);
      setPayload(data);
    } catch (err) {
      setPayload(null);
      setApiError(
        err instanceof Error
          ? err.message
          : 'Could not reach live exchange-rate API. Please check your internet connection.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRates('USD');
  }, [loadRates]);

  const fromRate = payload?.rates[fromCode];
  const toRate = payload?.rates[toCode];
  const conversion =
    fromRate && toRate ? convertCurrencyAmount(Number(amount), fromRate, toRate) : null;

  const formattedResult =
    conversion && conversion.ok
      ? `${formatNumberDisplay(conversion.value, 4, preferences.thousandsSeparator)} ${toCode}`
      : '—';

  const handleLog = () => {
    if (!conversion || !conversion.ok || !payload) return;
    addHistory({
      calculatorId: 'curr-live',
      calculatorName: `Currency (${payload.source})`,
      category: 'currency',
      expression: `${amount} ${fromCode} → ${toCode}`,
      result: formattedResult,
    });
  };

  return (
    <div className="max-w-3xl space-y-6 pb-10">
      <PageHeader
        badge="Live FX API · Transparent Status"
        title="Currency Converter"
        description="Convert USD, EUR, GBP, INR, JPY, AED, BDT, and global currencies with explicit live/cached status."
      />

      <CalcCard
        calcId="curr-live"
        title="Foreign Exchange Converter"
        description="Rates powered by open.er-api.com. Offline or cached rates are always clearly labeled."
        onReset={() => setAmount('100')}
      >
        {/* Status Bar */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-white/[0.03] px-3.5 py-2 text-xs">
          <div className="flex items-center gap-2">
            {loading ? (
              <span className="text-sky-400">Fetching latest rates...</span>
            ) : payload?.source === 'live' ? (
              <>
                <Wifi className="h-3.5 w-3.5 text-emerald-400" />
                <span className="font-semibold text-emerald-400">Live Rates</span>
                <span className="text-[var(--text-muted)]">· Updated: {payload.lastUpdated}</span>
              </>
            ) : payload?.source === 'cached' ? (
              <>
                <WifiOff className="h-3.5 w-3.5 text-amber-400" />
                <span className="font-semibold text-amber-400">Cached (Offline Fallback)</span>
                <span className="text-[var(--text-muted)]">· Last synced: {payload.lastUpdated}</span>
              </>
            ) : (
              <>
                <AlertCircle className="h-3.5 w-3.5 text-rose-400" />
                <span className="text-rose-400">Live rates unavailable</span>
              </>
            )}
          </div>
          <button
            type="button"
            onClick={() => void loadRates('USD')}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-[var(--text-primary)] hover:border-violet-500/40 disabled:opacity-50"
          >
            <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className={calcLabelClass}>Amount</label>
            <input type="number" step="any" value={amount} onChange={(e) => setAmount(e.target.value)} className={calcInputClass} />
          </div>

          <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-[1fr_auto_1fr]">
            <div>
              <label className={calcLabelClass}>From</label>
              <select value={fromCode} onChange={(e) => setFromCode(e.target.value)} className={calcSelectClass}>
                {SUPPORTED_CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} — {c.name} ({c.symbol})
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={() => {
                setFromCode(toCode);
                setToCode(fromCode);
              }}
              className="flex h-10 w-full items-center justify-center rounded-xl border border-violet-500/35 bg-violet-500/15 px-3 text-violet-300 hover:bg-violet-500/25 sm:w-10"
              aria-label="Swap currencies"
            >
              <ArrowLeftRight className="h-4 w-4" />
            </button>
            <div>
              <label className={calcLabelClass}>To</label>
              <select value={toCode} onChange={(e) => setToCode(e.target.value)} className={calcSelectClass}>
                {SUPPORTED_CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} — {c.name} ({c.symbol})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <CalcError message={apiError} />

          <button
            type="button"
            disabled={!conversion || !conversion.ok}
            onClick={handleLog}
            className="accent-gradient w-full rounded-xl py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:brightness-110 disabled:opacity-40"
          >
            Log Conversion to History
          </button>
        </div>

        <CalcResultBanner
          label={`${amount || 0} ${fromCode} =`}
          value={formattedResult}
          subtext={
            conversion && conversion.ok
              ? `1 ${fromCode} = ${conversion.unitRate} ${toCode} (${payload?.source === 'live' ? 'Live market rate' : 'Cached rate'})`
              : undefined
          }
          copyValue={conversion && conversion.ok ? String(conversion.value) : ''}
        />
      </CalcCard>
    </div>
  );
}
