// frontend/src/hooks/useQueries.ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useActor } from './useActor';
import type { UserProfile, TradingSignal, SupportResistanceLevel, FearGreedIndex, TTFScore } from '../backend';

// ─── Shared Types ────────────────────────────────────────────────────────────

export interface OHLCVCandle {
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface EMAResult {
  timestamp: number;
  ema: number;
}

export interface ATRResult {
  atr: number;
  timestamp: number;
}

export interface OscillatorResult {
  phase: number;
  normAmp: number;
  trend: 'up' | 'down' | 'flat';
  zone: 'zone3' | 'zone6' | 'zone9' | 'noSignal';
}

export interface PositionState {
  id: string;
  symbol: string;
  direction: 'buy' | 'sell';
  entryPrice: number;
  stopLoss: number;
  takeProfit: number;
  lotSize: number;
  entryTime: number;
  entryPhase: number;
  entryZone: 'zone3' | 'zone6' | 'zone9';
  unrealisedPnL: number;
  trailState: number;
}

export interface SignalLogEntry {
  id: string;
  timestamp: number;
  symbol: string;
  direction: 'BUY' | 'SELL' | 'EXIT';
  phase: number;
  normAmp: number;
  zone: 'zone3' | 'zone6' | 'zone9' | 'noSignal';
  price: number;
}

export interface EquityPoint {
  timestamp: number;
  equity: number;
}

export interface DashboardSettings {
  cycleLength: number;
  lookback: number;
  amplitudeThreshold: number;
  riskPercentage: number;
  stopLossPct: number;
  takeProfitPct: number;
  trailingStopPct: number;
  maxDrawdownPct: number;
  watchlist: string[];
  apiKey: string;
  timeframe: string;
}

// ─── Default Settings ─────────────────────────────────────────────────────────

export const DEFAULT_SETTINGS: DashboardSettings = {
  cycleLength: 56,
  lookback: 353,
  amplitudeThreshold: 0.15,
  riskPercentage: 1.0,
  stopLossPct: 1.5,
  takeProfitPct: 3.0,
  trailingStopPct: 0.8,
  maxDrawdownPct: 10.0,
  watchlist: ['XAUUSD', 'EURUSD', 'GBPUSD'],
  apiKey: '',
  timeframe: '1h',
};

// ─── Settings Persistence ─────────────────────────────────────────────────────

const SETTINGS_KEY = 'pure369_settings';

export function loadSettings(): DashboardSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: DashboardSettings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

// ─── Backend Hooks ────────────────────────────────────────────────────────────

export function useGetCallerUserProfile() {
  const { actor, isFetching: actorFetching } = useActor();

  const query = useQuery<UserProfile | null>({
    queryKey: ['currentUserProfile'],
    queryFn: async () => {
      if (!actor) throw new Error('Actor not available');
      return actor.getCallerUserProfile();
    },
    enabled: !!actor && !actorFetching,
    retry: false,
  });

  return {
    ...query,
    isLoading: actorFetching || query.isLoading,
    isFetched: !!actor && query.isFetched,
  };
}

export function useSaveCallerUserProfile() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (profile: UserProfile) => {
      if (!actor) throw new Error('Actor not available');
      return actor.saveCallerUserProfile(profile);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['currentUserProfile'] });
    },
  });
}

export function useGetLiveFeed() {
  const { actor, isFetching } = useActor();

  return useQuery({
    queryKey: ['liveFeed'],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getLiveFeed();
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 15000,
  });
}

export function useGetSignalHistory() {
  const { actor, isFetching } = useActor();

  return useQuery({
    queryKey: ['signalHistory'],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getSignalHistory(BigInt(50), BigInt(0));
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 30000,
  });
}

export function useGetSupportResistanceLevels() {
  const { actor, isFetching } = useActor();

  return useQuery({
    queryKey: ['supportResistanceLevels'],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getSupportResistanceLevels();
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 60000,
  });
}

export function useGetFearGreedIndex() {
  const { actor, isFetching } = useActor();

  return useQuery({
    queryKey: ['fearGreedIndex'],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getFearGreedIndex();
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 300000,
  });
}

export function useGetTTFScore() {
  const { actor, isFetching } = useActor();

  return useQuery({
    queryKey: ['ttfScore'],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getCurrentTTFScore();
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 60000,
  });
}

// ─── OHLCV Fetching (Twelve Data) ─────────────────────────────────────────────

/**
 * Convert internal symbol codes to Twelve Data API format.
 * XAU/USD is the correct format for spot gold on Twelve Data.
 */
function toTwelveDataSymbol(symbol: string): string {
  const map: Record<string, string> = {
    XAUUSD: 'XAU/USD',
    EURUSD: 'EUR/USD',
    GBPUSD: 'GBP/USD',
    USDJPY: 'USD/JPY',
    BTCUSD: 'BTC/USD',
    ETHUSD: 'ETH/USD',
  };
  return map[symbol] ?? symbol;
}

function toTwelveDataInterval(timeframe: string): string {
  const map: Record<string, string> = {
    '1m': '1min',
    '5m': '5min',
    '15m': '15min',
    '30m': '30min',
    '1h': '1h',
    '4h': '4h',
    '1d': '1day',
  };
  return map[timeframe] ?? '1h';
}

export interface OHLCVError {
  type: 'no_api_key' | 'api_error' | 'network_error' | 'invalid_response';
  message: string;
  apiMessage?: string;
}

/**
 * Fetch live OHLCV data from Twelve Data for the given symbol.
 * - Requires a valid Twelve Data API key (not 'demo') for XAU/USD and forex pairs.
 * - Throws a structured OHLCVError instead of returning synthetic/fake data.
 * - No fallback mock data — errors are surfaced explicitly to the user.
 */
export function useGetOHLCV(symbol: string, timeframe: string, apiKey: string) {
  return useQuery<OHLCVCandle[], OHLCVError>({
    queryKey: ['ohlcv', symbol, timeframe, apiKey],
    queryFn: async (): Promise<OHLCVCandle[]> => {
      // Require a real API key — the 'demo' key does not support XAU/USD or forex pairs
      const trimmedKey = apiKey?.trim() ?? '';
      if (!trimmedKey || trimmedKey.toLowerCase() === 'demo') {
        const err: OHLCVError = {
          type: 'no_api_key',
          message:
            'A valid Twelve Data API key is required to fetch live XAU/USD prices. Enter your API key in Settings.',
        };
        throw err;
      }

      const tdSymbol = toTwelveDataSymbol(symbol);
      const tdInterval = toTwelveDataInterval(timeframe);
      const url = `https://api.twelvedata.com/time_series?symbol=${encodeURIComponent(tdSymbol)}&interval=${tdInterval}&outputsize=200&apikey=${trimmedKey}`;

      let res: Response;
      try {
        res = await fetch(url);
      } catch {
        const err: OHLCVError = {
          type: 'network_error',
          message: 'Network error: Unable to reach Twelve Data API. Check your internet connection.',
        };
        throw err;
      }

      if (!res.ok) {
        const err: OHLCVError = {
          type: 'network_error',
          message: `Twelve Data API returned HTTP ${res.status}. Please try again.`,
        };
        throw err;
      }

      let data: Record<string, unknown>;
      try {
        data = await res.json();
      } catch {
        const err: OHLCVError = {
          type: 'invalid_response',
          message: 'Received an invalid response from Twelve Data API.',
        };
        throw err;
      }

      // Twelve Data returns { status: 'error', message: '...' } or { code: 400, message: '...' } on errors
      if (
        data.status === 'error' ||
        (typeof data.code === 'number' && data.code >= 400)
      ) {
        const apiMsg = typeof data.message === 'string' ? data.message : 'Unknown API error';
        const err: OHLCVError = {
          type: 'api_error',
          message: `Twelve Data API error for ${tdSymbol}: ${apiMsg}`,
          apiMessage: apiMsg,
        };
        throw err;
      }

      if (!data.values || !Array.isArray(data.values) || (data.values as unknown[]).length === 0) {
        const err: OHLCVError = {
          type: 'invalid_response',
          message: `No price data returned for ${symbol} (${tdSymbol}). Verify the symbol and your API plan supports forex/metals.`,
        };
        throw err;
      }

      // Parse and return candles in chronological order (oldest → newest)
      const candles: OHLCVCandle[] = (
        data.values as Array<{
          datetime: string;
          open: string;
          high: string;
          low: string;
          close: string;
          volume?: string;
        }>
      )
        .map((v) => ({
          timestamp: new Date(v.datetime).getTime(),
          open: parseFloat(v.open),
          high: parseFloat(v.high),
          low: parseFloat(v.low),
          close: parseFloat(v.close),
          volume: v.volume ? parseFloat(v.volume) : 0,
        }))
        .reverse();

      return candles;
    },
    staleTime: 60000,
    refetchInterval: 60000,
    // Don't retry on errors — show the error immediately so the user can act
    retry: false,
  });
}

// ─── EMA Computation ──────────────────────────────────────────────────────────

export function computeEMA(candles: OHLCVCandle[], period: number): EMAResult[] {
  if (candles.length < period) return [];
  const k = 2 / (period + 1);
  const results: EMAResult[] = [];
  let ema = candles.slice(0, period).reduce((s, c) => s + c.close, 0) / period;
  results.push({ timestamp: candles[period - 1].timestamp, ema });
  for (let i = period; i < candles.length; i++) {
    ema = candles[i].close * k + ema * (1 - k);
    results.push({ timestamp: candles[i].timestamp, ema });
  }
  return results;
}

// ─── ATR Computation ──────────────────────────────────────────────────────────

export function computeATR(candles: OHLCVCandle[], period = 14): ATRResult[] {
  if (candles.length < period + 1) return [];
  const trs: number[] = [];
  for (let i = 1; i < candles.length; i++) {
    const hl = candles[i].high - candles[i].low;
    const hc = Math.abs(candles[i].high - candles[i - 1].close);
    const lc = Math.abs(candles[i].low - candles[i - 1].close);
    trs.push(Math.max(hl, hc, lc));
  }
  const results: ATRResult[] = [];
  let atr = trs.slice(0, period).reduce((s, v) => s + v, 0) / period;
  results.push({ atr, timestamp: candles[period].timestamp });
  for (let i = period; i < trs.length; i++) {
    atr = (atr * (period - 1) + trs[i]) / period;
    results.push({ atr, timestamp: candles[i + 1].timestamp });
  }
  return results;
}

// ─── 369 Oscillator (DFT-based) ───────────────────────────────────────────────

export function compute369Oscillator(
  candles: OHLCVCandle[],
  cycleLength: number,
  lookback: number,
  amplitudeThreshold: number
): OscillatorResult {
  if (candles.length < lookback) {
    return { phase: 0, normAmp: 0, trend: 'flat', zone: 'noSignal' };
  }

  const prices = candles.slice(-lookback).map(c => c.close);
  const n = prices.length;

  // Detrend
  const mean = prices.reduce((s, v) => s + v, 0) / n;
  const detrended = prices.map(v => v - mean);

  // DFT at target frequency
  const freq = 1 / cycleLength;
  let re = 0, im = 0;
  for (let i = 0; i < n; i++) {
    re += detrended[i] * Math.cos(2 * Math.PI * freq * i);
    im += detrended[i] * Math.sin(2 * Math.PI * freq * i);
  }
  re /= n;
  im /= n;

  const amplitude = Math.sqrt(re * re + im * im);
  const phase = Math.atan2(im, re);

  // Normalise amplitude against recent std-dev
  const std = Math.sqrt(detrended.reduce((s, v) => s + v * v, 0) / n);
  const normAmp = std > 0 ? amplitude / std : 0;

  // Trend from last 3 closes
  const last3 = prices.slice(-3);
  const trend: 'up' | 'down' | 'flat' =
    last3[2] > last3[0] ? 'up' : last3[2] < last3[0] ? 'down' : 'flat';

  // Zone classification
  const phaseNorm = ((phase / Math.PI) + 1) / 2; // 0..1
  let zone: 'zone3' | 'zone6' | 'zone9' | 'noSignal' = 'noSignal';
  if (normAmp >= amplitudeThreshold) {
    if (phaseNorm < 0.33) zone = 'zone3';
    else if (phaseNorm < 0.67) zone = 'zone6';
    else zone = 'zone9';
  }

  return { phase, normAmp, trend, zone };
}
