import express from 'express';
import { createServer } from 'http';
import { WebSocketServer } from 'ws';
import path from 'path';
import { fileURLToPath } from 'url';
import { getCandles, isSupportedSymbol, isSupportedTimeframe, SYMBOLS } from './marketData.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.join(__dirname, '..', 'dist');

const POLL_INTERVAL_MS = {
  '1m': 5000,
  '5m': 15000,
  '15m': 30000,
  '1h': 60000,
  '4h': 120000,
  '1d': 300000,
};

const app = express();

app.get('/api/symbols', (_req, res) => {
  res.json(SYMBOLS.map(({ symbol, label }) => ({ symbol, label })));
});

app.get('/api/klines', async (req, res) => {
  const { symbol, interval, limit } = req.query;
  if (typeof symbol !== 'string' || !isSupportedSymbol(symbol)) {
    return res.status(400).json({ error: 'unsupported symbol' });
  }
  if (typeof interval !== 'string' || !isSupportedTimeframe(interval)) {
    return res.status(400).json({ error: 'unsupported interval' });
  }
  const limitNum = Math.min(1000, Math.max(1, parseInt(limit, 10) || 300));
  try {
    const candles = await getCandles(symbol, interval, limitNum);
    res.json(candles);
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

app.use(express.static(distDir));
app.get('*', (_req, res) => {
  res.sendFile(path.join(distDir, 'index.html'));
});

const httpServer = createServer(app);
const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

wss.on('connection', (ws, req) => {
  const url = new URL(req.url, 'http://localhost');
  const symbol = url.searchParams.get('symbol');
  const interval = url.searchParams.get('interval');

  if (!isSupportedSymbol(symbol) || !isSupportedTimeframe(interval)) {
    ws.close(1008, 'unsupported symbol or interval');
    return;
  }

  const pollMs = POLL_INTERVAL_MS[interval];
  let stopped = false;

  const poll = async () => {
    if (stopped) return;
    try {
      const candles = await getCandles(symbol, interval, 2);
      const latest = candles[candles.length - 1];
      if (latest && ws.readyState === ws.OPEN) {
        ws.send(JSON.stringify({ candle: latest, serverTime: Date.now() }));
      }
    } catch (err) {
      if (ws.readyState === ws.OPEN) {
        ws.send(JSON.stringify({ error: err.message }));
      }
    }
  };

  poll();
  const timer = setInterval(poll, pollMs);

  ws.on('close', () => {
    stopped = true;
    clearInterval(timer);
  });
});

const PORT = process.env.PORT || 8787;
httpServer.listen(PORT, () => {
  console.log(`Market signal server listening on port ${PORT}`);
});
