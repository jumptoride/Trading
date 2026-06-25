import type { Candle, SignalReason, SignalResult, Timeframe } from '../types';
import { bollingerBands, closes, ema, macd, rsi } from '../indicators/indicators';
import { detectPatterns } from '../patterns/candlePatterns';

/**
 * Combines trend (EMA cross), momentum (RSI, MACD), volatility (Bollinger)
 * and candlestick pattern recognition into one weighted score from -100
 * (strong sell) to +100 (strong buy).
 */
export function computeSignal(candles: Candle[], timeframe: Timeframe): SignalResult | null {
  if (candles.length < 35) return null;

  const closePrices = closes(candles);
  const last = closePrices.length - 1;

  const ema9 = ema(closePrices, 9);
  const ema21 = ema(closePrices, 21);
  const rsi14 = rsi(closePrices, 14);
  const macdRes = macd(closePrices);
  const bb = bollingerBands(closePrices, 20, 2);

  const reasons: SignalReason[] = [];
  let score = 0;

  // Trend: EMA9 vs EMA21 crossover
  const emaDiff = ema9[last] - ema21[last];
  const emaDiffPrev = ema9[last - 1] - ema21[last - 1];
  if (emaDiff > 0 && emaDiffPrev <= 0) {
    reasons.push({ label: 'EMA9 កាត់ឡើងលើ EMA21 (Golden Cross)', weight: 30 });
    score += 30;
  } else if (emaDiff < 0 && emaDiffPrev >= 0) {
    reasons.push({ label: 'EMA9 កាត់ចុះក្រោម EMA21 (Death Cross)', weight: -30 });
    score -= 30;
  } else if (emaDiff > 0) {
    reasons.push({ label: 'និន្នាការ Trend ឡើង (EMA9 > EMA21)', weight: 12 });
    score += 12;
  } else if (emaDiff < 0) {
    reasons.push({ label: 'និន្នាការ Trend ចុះ (EMA9 < EMA21)', weight: -12 });
    score -= 12;
  }

  // Momentum: RSI
  const rsiVal = rsi14[last];
  if (!Number.isNaN(rsiVal)) {
    if (rsiVal < 30) {
      reasons.push({ label: `RSI ${rsiVal.toFixed(1)} - Oversold`, weight: 20 });
      score += 20;
    } else if (rsiVal > 70) {
      reasons.push({ label: `RSI ${rsiVal.toFixed(1)} - Overbought`, weight: -20 });
      score -= 20;
    } else if (rsiVal > 50) {
      reasons.push({ label: `RSI ${rsiVal.toFixed(1)} - លើស 50 (Bullish)`, weight: 6 });
      score += 6;
    } else {
      reasons.push({ label: `RSI ${rsiVal.toFixed(1)} - ក្រោម 50 (Bearish)`, weight: -6 });
      score -= 6;
    }
  }

  // Momentum: MACD histogram direction
  const hist = macdRes.histogram[last];
  const histPrev = macdRes.histogram[last - 1];
  if (!Number.isNaN(hist) && !Number.isNaN(histPrev)) {
    if (hist > 0 && histPrev <= 0) {
      reasons.push({ label: 'MACD Histogram កាត់ឡើងលើសូន្យ', weight: 20 });
      score += 20;
    } else if (hist < 0 && histPrev >= 0) {
      reasons.push({ label: 'MACD Histogram កាត់ចុះក្រោមសូន្យ', weight: -20 });
      score -= 20;
    } else if (hist > histPrev) {
      reasons.push({ label: 'MACD Momentum កំពុងកើនឡើង', weight: 8 });
      score += 8;
    } else if (hist < histPrev) {
      reasons.push({ label: 'MACD Momentum កំពុងថយចុះ', weight: -8 });
      score -= 8;
    }
  }

  // Volatility: Bollinger Bands position
  const price = closePrices[last];
  if (!Number.isNaN(bb.upper[last]) && !Number.isNaN(bb.lower[last])) {
    if (price <= bb.lower[last]) {
      reasons.push({ label: 'តម្លៃប៉ះក្រុម Bollinger ខាងក្រោម', weight: 15 });
      score += 15;
    } else if (price >= bb.upper[last]) {
      reasons.push({ label: 'តម្លៃប៉ះក្រុម Bollinger ខាងលើ', weight: -15 });
      score -= 15;
    }
  }

  // Candlestick pattern recognition
  const patterns = detectPatterns(candles);
  for (const p of patterns) {
    const w = Math.round(p.weight * 25) * (p.bullish ? 1 : -1);
    reasons.push({ label: p.nameKm, weight: w });
    score += w;
  }

  score = Math.max(-100, Math.min(100, score));
  const confidence = Math.min(100, Math.round(Math.abs(score)));

  let direction: SignalResult['direction'] = 'HOLD';
  if (score >= 20) direction = 'BUY';
  else if (score <= -20) direction = 'SELL';

  reasons.sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight));

  return { timeframe, direction, score, confidence, reasons };
}
