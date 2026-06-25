import type { Candle, Timeframe } from '../types';

export interface SymbolInfo {
  symbol: string;
  label: string;
}

let symbolCache: SymbolInfo[] | null = null;

export async function fetchSymbols(): Promise<SymbolInfo[]> {
  if (symbolCache) return symbolCache;
  const res = await fetch('/api/symbols');
  if (!res.ok) throw new Error(`symbols failed: ${res.status}`);
  symbolCache = await res.json();
  return symbolCache!;
}

export async function fetchKlines(
  symbol: string,
  interval: Timeframe,
  limit = 300
): Promise<Candle[]> {
  const res = await fetch(`/api/klines?symbol=${symbol}&interval=${interval}&limit=${limit}`);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `klines failed: ${res.status}`);
  }
  return res.json();
}

export function wsUrl(symbol: string, interval: Timeframe): string {
  const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws';
  return `${protocol}://${window.location.host}/ws?symbol=${symbol}&interval=${interval}`;
}
