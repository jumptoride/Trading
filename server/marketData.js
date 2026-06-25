const YAHOO_BASE = 'https://query1.finance.yahoo.com/v8/finance/chart';

// Curated forex / metals pairs, focused on Gold (XAUUSD) as the primary instrument.
export const SYMBOLS = [
  { symbol: 'XAUUSD', label: 'Gold / USD', yahoo: 'XAUUSD=X' },
  { symbol: 'XAGUSD', label: 'Silver / USD', yahoo: 'XAGUSD=X' },
  { symbol: 'EURUSD', label: 'Euro / USD', yahoo: 'EURUSD=X' },
  { symbol: 'GBPUSD', label: 'British Pound / USD', yahoo: 'GBPUSD=X' },
  { symbol: 'USDJPY', label: 'USD / Japanese Yen', yahoo: 'USDJPY=X' },
  { symbol: 'BTCUSD', label: 'Bitcoin / USD', yahoo: 'BTC-USD' },
];

const SYMBOL_TO_YAHOO = new Map(SYMBOLS.map((s) => [s.symbol, s.yahoo]));

// Yahoo has no native 4h bucket; it is built by aggregating 60m candles.
const TIMEFRAME_CONFIG = {
  '1m': { yahooInterval: '1m', range: '5d' },
  '5m': { yahooInterval: '5m', range: '1mo' },
  '15m': { yahooInterval: '15m', range: '1mo' },
  '1h': { yahooInterval: '60m', range: '3mo' },
  '4h': { yahooInterval: '60m', range: '3mo', aggregateHours: 4 },
  '1d': { yahooInterval: '1d', range: '2y' },
};

export function isSupportedSymbol(symbol) {
  return SYMBOL_TO_YAHOO.has(symbol);
}

export function isSupportedTimeframe(timeframe) {
  return Object.prototype.hasOwnProperty.call(TIMEFRAME_CONFIG, timeframe);
}

async function fetchYahooChart(yahooTicker, yahooInterval, range) {
  const url = `${YAHOO_BASE}/${encodeURIComponent(yahooTicker)}?interval=${yahooInterval}&range=${range}`;
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (market-signal-app)' },
  });
  if (!res.ok) {
    throw new Error(`Yahoo Finance request failed: ${res.status}`);
  }
  const json = await res.json();
  const result = json?.chart?.result?.[0];
  if (!result) {
    const err = json?.chart?.error?.description || 'no data returned';
    throw new Error(`Yahoo Finance error: ${err}`);
  }
  const timestamps = result.timestamp || [];
  const quote = result.indicators?.quote?.[0] || {};
  const candles = [];
  for (let i = 0; i < timestamps.length; i++) {
    const open = quote.open?.[i];
    const high = quote.high?.[i];
    const low = quote.low?.[i];
    const close = quote.close?.[i];
    if ([open, high, low, close].some((v) => v === null || v === undefined)) continue;
    candles.push({
      time: timestamps[i],
      open,
      high,
      low,
      close,
      volume: quote.volume?.[i] ?? 0,
      closed: true,
    });
  }
  return candles;
}

function aggregateCandles(candles, bucketHours) {
  const bucketSeconds = bucketHours * 3600;
  const buckets = new Map();
  for (const c of candles) {
    const bucketTime = Math.floor(c.time / bucketSeconds) * bucketSeconds;
    const existing = buckets.get(bucketTime);
    if (!existing) {
      buckets.set(bucketTime, { time: bucketTime, open: c.open, high: c.high, low: c.low, close: c.close, volume: c.volume, closed: true });
    } else {
      existing.high = Math.max(existing.high, c.high);
      existing.low = Math.min(existing.low, c.low);
      existing.close = c.close;
      existing.volume += c.volume;
    }
  }
  return Array.from(buckets.values()).sort((a, b) => a.time - b.time);
}

export async function getCandles(symbol, timeframe, limit = 300) {
  const yahooTicker = SYMBOL_TO_YAHOO.get(symbol);
  if (!yahooTicker) throw new Error(`Unsupported symbol: ${symbol}`);
  const config = TIMEFRAME_CONFIG[timeframe];
  if (!config) throw new Error(`Unsupported timeframe: ${timeframe}`);

  let candles = await fetchYahooChart(yahooTicker, config.yahooInterval, config.range);
  if (config.aggregateHours) {
    candles = aggregateCandles(candles, config.aggregateHours);
  }
  if (candles.length > limit) {
    candles = candles.slice(candles.length - limit);
  }
  return candles;
}
