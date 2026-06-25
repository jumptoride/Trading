import type { Candle, Timeframe } from '../types';

const REST_BASE = 'https://api.binance.com/api/v3';
export const WS_BASE = 'wss://stream.binance.com:9443/ws';

export interface SymbolInfo {
  symbol: string;
  baseAsset: string;
  quoteAsset: string;
}

let symbolCache: SymbolInfo[] | null = null;

export async function fetchSymbols(): Promise<SymbolInfo[]> {
  if (symbolCache) return symbolCache;
  const res = await fetch(`${REST_BASE}/exchangeInfo`);
  if (!res.ok) throw new Error(`exchangeInfo failed: ${res.status}`);
  const data = await res.json();
  const usdtPairs: SymbolInfo[] = data.symbols
    .filter(
      (s: any) =>
        s.status === 'TRADING' &&
        s.quoteAsset === 'USDT' &&
        s.isSpotTradingAllowed
    )
    .map((s: any) => ({
      symbol: s.symbol,
      baseAsset: s.baseAsset,
      quoteAsset: s.quoteAsset,
    }));
  symbolCache = usdtPairs;
  return usdtPairs;
}

export async function fetchKlines(
  symbol: string,
  interval: Timeframe,
  limit = 300
): Promise<Candle[]> {
  const url = `${REST_BASE}/klines?symbol=${symbol}&interval=${interval}&limit=${limit}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`klines failed: ${res.status}`);
  const raw: any[] = await res.json();
  return raw.map((k) => ({
    time: Math.floor(k[0] / 1000),
    open: parseFloat(k[1]),
    high: parseFloat(k[2]),
    low: parseFloat(k[3]),
    close: parseFloat(k[4]),
    volume: parseFloat(k[5]),
    closed: true,
  }));
}
