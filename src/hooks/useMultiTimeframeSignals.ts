import { useEffect, useRef, useState } from 'react';
import { fetchKlines } from '../api/marketData';
import { computeSignal } from '../signals/signalEngine';
import { TIMEFRAMES, type SignalResult, type Timeframe } from '../types';

const REFRESH_MS = 20_000;

/**
 * Polls every timeframe's recent candles via REST and computes a signal for
 * each, so the user gets a cross-timeframe view alongside the live chart.
 */
export function useMultiTimeframeSignals(symbol: string) {
  const [signals, setSignals] = useState<Partial<Record<Timeframe, SignalResult | null>>>({});
  const cancelledRef = useRef(false);

  useEffect(() => {
    cancelledRef.current = false;
    setSignals({});

    const loadAll = async () => {
      const results = await Promise.allSettled(
        TIMEFRAMES.map((tf) => fetchKlines(symbol, tf, 150))
      );
      if (cancelledRef.current) return;
      const next: Partial<Record<Timeframe, SignalResult | null>> = {};
      results.forEach((res, i) => {
        const tf = TIMEFRAMES[i];
        next[tf] = res.status === 'fulfilled' ? computeSignal(res.value, tf) : null;
      });
      setSignals(next);
    };

    loadAll();
    const id = setInterval(loadAll, REFRESH_MS);
    return () => {
      cancelledRef.current = true;
      clearInterval(id);
    };
  }, [symbol]);

  return signals;
}
