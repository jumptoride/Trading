import { useEffect, useRef, useState } from 'react';
import { fetchKlines, wsUrl } from '../api/marketData';
import type { Candle, Timeframe } from '../types';

export type ConnectionStatus = 'connecting' | 'live' | 'reconnecting' | 'error';

interface KlineStreamState {
  candles: Candle[];
  status: ConnectionStatus;
  latencyMs: number | null;
}

/**
 * Loads recent history via REST, then keeps candles in sync with our
 * backend's WebSocket relay (which itself polls the upstream market data
 * provider), so the chart stays close to live without the browser hitting
 * the upstream provider directly.
 */
export function useKlineStream(symbol: string, interval: Timeframe): KlineStreamState {
  const [candles, setCandles] = useState<Candle[]>([]);
  const [status, setStatus] = useState<ConnectionStatus>('connecting');
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelledRef = useRef(false);

  useEffect(() => {
    cancelledRef.current = false;
    setStatus('connecting');
    setCandles([]);

    let socket: WebSocket | null = null;

    const connect = () => {
      if (cancelledRef.current) return;
      socket = new WebSocket(wsUrl(symbol, interval));
      wsRef.current = socket;

      socket.onopen = () => {
        if (cancelledRef.current) return;
        setStatus('live');
      };

      socket.onmessage = (event) => {
        if (cancelledRef.current) return;
        try {
          const msg = JSON.parse(event.data);
          if (msg.error) {
            setStatus('error');
            return;
          }
          const k = msg.candle;
          if (!k) return;
          setLatencyMs(Date.now() - msg.serverTime);
          const updated: Candle = {
            time: k.time,
            open: k.open,
            high: k.high,
            low: k.low,
            close: k.close,
            volume: k.volume,
            closed: k.closed,
          };
          setStatus('live');
          setCandles((prev) => {
            if (prev.length === 0) return [updated];
            const last = prev[prev.length - 1];
            if (last.time === updated.time) {
              return [...prev.slice(0, -1), updated];
            }
            if (updated.time > last.time) {
              return [...prev, updated];
            }
            return prev;
          });
        } catch {
          // ignore malformed frame
        }
      };

      socket.onerror = () => {
        if (cancelledRef.current) return;
        setStatus('error');
      };

      socket.onclose = () => {
        if (cancelledRef.current) return;
        setStatus('reconnecting');
        reconnectTimer.current = setTimeout(connect, 2000);
      };
    };

    (async () => {
      try {
        const history = await fetchKlines(symbol, interval, 300);
        if (cancelledRef.current) return;
        setCandles(history);
        connect();
      } catch {
        if (cancelledRef.current) return;
        setStatus('error');
        reconnectTimer.current = setTimeout(() => {
          fetchKlines(symbol, interval, 300)
            .then((h) => {
              if (!cancelledRef.current) {
                setCandles(h);
                connect();
              }
            })
            .catch(() => {
              if (!cancelledRef.current) setStatus('error');
            });
        }, 3000);
      }
    })();

    return () => {
      cancelledRef.current = true;
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
      if (wsRef.current) {
        wsRef.current.onclose = null;
        wsRef.current.close();
      }
      if (socket) {
        socket.onclose = null;
        socket.close();
      }
    };
  }, [symbol, interval]);

  return { candles, status, latencyMs };
}
