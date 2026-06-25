import { useEffect, useMemo, useState } from 'react';
import { fetchSymbols, type SymbolInfo } from './api/binance';
import { CandleChart } from './components/CandleChart';
import { MultiTimeframeStrip } from './components/MultiTimeframeStrip';
import { SignalPanel } from './components/SignalPanel';
import { SymbolSelector } from './components/SymbolSelector';
import { useKlineStream } from './hooks/useKlineStream';
import { useMultiTimeframeSignals } from './hooks/useMultiTimeframeSignals';
import { computeSignal } from './signals/signalEngine';
import { TIMEFRAME_LABEL_KM, type Timeframe } from './types';

const STATUS_LABEL_KM: Record<string, string> = {
  connecting: 'កំពុងភ្ជាប់...',
  live: 'Live',
  reconnecting: 'កំពុងភ្ជាប់ឡើងវិញ...',
  error: 'បញ្ហាការតភ្ជាប់',
};

export default function App() {
  const [symbols, setSymbols] = useState<SymbolInfo[]>([]);
  const [symbol, setSymbol] = useState('BTCUSDT');
  const [timeframe, setTimeframe] = useState<Timeframe>('15m');

  useEffect(() => {
    fetchSymbols().then(setSymbols).catch(() => {});
  }, []);

  const { candles, status, latencyMs } = useKlineStream(symbol, timeframe);
  const multiTfSignals = useMultiTimeframeSignals(symbol);

  const liveSignal = useMemo(() => computeSignal(candles, timeframe), [candles, timeframe]);

  const lastPrice = candles.length > 0 ? candles[candles.length - 1].close : null;

  return (
    <div className="app">
      <header className="app__header">
        <h1>Market Signal — វិភាគទីផ្សារ Live</h1>
        <div className="app__controls">
          <SymbolSelector symbols={symbols} value={symbol} onChange={setSymbol} />
          <span className={`status-badge status-badge--${status}`}>
            {STATUS_LABEL_KM[status] ?? status}
            {latencyMs !== null && status === 'live' && (
              <span className="status-badge__latency"> ({latencyMs}ms)</span>
            )}
          </span>
        </div>
      </header>

      <MultiTimeframeStrip signals={multiTfSignals} active={timeframe} onSelect={setTimeframe} />

      <main className="app__main">
        <section className="app__chart-section">
          <div className="app__chart-title">
            <span>{symbol}</span>
            <span className="app__price">{lastPrice !== null ? lastPrice.toLocaleString() : '—'}</span>
            <span className="app__tf-label">{TIMEFRAME_LABEL_KM[timeframe]}</span>
          </div>
          <CandleChart candles={candles} />
        </section>
        <aside className="app__signal-section">
          <SignalPanel signal={liveSignal} />
        </aside>
      </main>

      <footer className="app__footer">
        ទិន្នន័យពីផ្ទាល់ពី Binance WebSocket — សញ្ញានេះគ្រាន់តែជាការវិភាគបច្ចេកទេស មិនមែនជាដំបូន្មានវិនិយោគទេ។
      </footer>
    </div>
  );
}
