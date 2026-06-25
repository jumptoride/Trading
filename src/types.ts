export interface Candle {
  time: number; // seconds, UTC, candle open time
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  closed: boolean;
}

export type Timeframe = '1m' | '5m' | '15m' | '1h' | '4h' | '1d';

export const TIMEFRAMES: Timeframe[] = ['1m', '5m', '15m', '1h', '4h', '1d'];

export const TIMEFRAME_LABEL_KM: Record<Timeframe, string> = {
  '1m': '1 នាទី',
  '5m': '5 នាទី',
  '15m': '15 នាទី',
  '1h': '1 ម៉ោង',
  '4h': '4 ម៉ោង',
  '1d': '1 ថ្ងៃ',
};

export type SignalDirection = 'BUY' | 'SELL' | 'HOLD';

export interface SignalReason {
  label: string;
  weight: number; // positive = bullish, negative = bearish
}

export interface SignalResult {
  timeframe: Timeframe;
  direction: SignalDirection;
  score: number; // -100..100
  confidence: number; // 0..100
  reasons: SignalReason[];
}
