import type { Candle } from '../types';

export interface PatternMatch {
  name: string;
  nameKm: string;
  bullish: boolean; // true = bullish signal, false = bearish
  weight: number; // 0..1 strength
}

function body(c: Candle) {
  return Math.abs(c.close - c.open);
}
function range(c: Candle) {
  return c.high - c.low || 1e-9;
}
function upperWick(c: Candle) {
  return c.high - Math.max(c.open, c.close);
}
function lowerWick(c: Candle) {
  return Math.min(c.open, c.close) - c.low;
}
function isBullish(c: Candle) {
  return c.close > c.open;
}
function isBearish(c: Candle) {
  return c.close < c.open;
}

/**
 * Detects patterns using the last 1-3 candles. Returns all matches found
 * on the most recent (just-closed) candle.
 */
export function detectPatterns(candles: Candle[]): PatternMatch[] {
  const matches: PatternMatch[] = [];
  const n = candles.length;
  if (n < 3) return matches;

  const c0 = candles[n - 1]; // most recent
  const c1 = candles[n - 2];
  const c2 = candles[n - 3];

  const bodyRatio = body(c0) / range(c0);

  // Doji: tiny body relative to range
  if (bodyRatio < 0.1) {
    matches.push({ name: 'Doji', nameKm: 'Doji (មិនច្បាស់ទិស)', bullish: isBullish(c1), weight: 0.3 });
  }

  // Hammer: small body, long lower wick, little upper wick, after a downtrend
  if (
    bodyRatio < 0.35 &&
    lowerWick(c0) > body(c0) * 2 &&
    upperWick(c0) < body(c0) &&
    c1.close < c2.close
  ) {
    matches.push({ name: 'Hammer', nameKm: 'Hammer (ដំញឹក ឡើង)', bullish: true, weight: 0.6 });
  }

  // Shooting Star: small body, long upper wick, after an uptrend
  if (
    bodyRatio < 0.35 &&
    upperWick(c0) > body(c0) * 2 &&
    lowerWick(c0) < body(c0) &&
    c1.close > c2.close
  ) {
    matches.push({ name: 'Shooting Star', nameKm: 'Shooting Star (ដំញឹក ចុះ)', bullish: false, weight: 0.6 });
  }

  // Bullish Engulfing
  if (
    isBearish(c1) &&
    isBullish(c0) &&
    c0.close >= c1.open &&
    c0.open <= c1.close
  ) {
    matches.push({ name: 'Bullish Engulfing', nameKm: 'Bullish Engulfing (លេបឡើង)', bullish: true, weight: 0.7 });
  }

  // Bearish Engulfing
  if (
    isBullish(c1) &&
    isBearish(c0) &&
    c0.open >= c1.close &&
    c0.close <= c1.open
  ) {
    matches.push({ name: 'Bearish Engulfing', nameKm: 'Bearish Engulfing (លេបចុះ)', bullish: false, weight: 0.7 });
  }

  // Morning Star: bearish, small body (gap down), bullish closing above midpoint of first
  if (
    isBearish(c2) &&
    body(c1) / range(c1) < 0.4 &&
    isBullish(c0) &&
    c0.close > (c2.open + c2.close) / 2
  ) {
    matches.push({ name: 'Morning Star', nameKm: 'Morning Star (ផ្កាយព្រឹក)', bullish: true, weight: 0.8 });
  }

  // Evening Star: bullish, small body, bearish closing below midpoint of first
  if (
    isBullish(c2) &&
    body(c1) / range(c1) < 0.4 &&
    isBearish(c0) &&
    c0.close < (c2.open + c2.close) / 2
  ) {
    matches.push({ name: 'Evening Star', nameKm: 'Evening Star (ផ្កាយល្ងាច)', bullish: false, weight: 0.8 });
  }

  // Three White Soldiers
  if (
    isBullish(c2) &&
    isBullish(c1) &&
    isBullish(c0) &&
    c1.close > c2.close &&
    c0.close > c1.close &&
    c1.open > c2.open &&
    c0.open > c1.open
  ) {
    matches.push({ name: 'Three White Soldiers', nameKm: 'ទាហានបី (ឡើង)', bullish: true, weight: 0.7 });
  }

  // Three Black Crows
  if (
    isBearish(c2) &&
    isBearish(c1) &&
    isBearish(c0) &&
    c1.close < c2.close &&
    c0.close < c1.close &&
    c1.open < c2.open &&
    c0.open < c1.open
  ) {
    matches.push({ name: 'Three Black Crows', nameKm: 'ត្មោងបី (ចុះ)', bullish: false, weight: 0.7 });
  }

  return matches;
}
