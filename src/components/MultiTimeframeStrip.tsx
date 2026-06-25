import { TIMEFRAMES, TIMEFRAME_LABEL_KM, type SignalResult, type Timeframe } from '../types';

interface Props {
  signals: Partial<Record<Timeframe, SignalResult | null>>;
  active: Timeframe;
  onSelect: (tf: Timeframe) => void;
}

const DIRECTION_COLOR: Record<string, string> = {
  BUY: '#26a69a',
  SELL: '#ef5350',
  HOLD: '#9aa0a6',
};

export function MultiTimeframeStrip({ signals, active, onSelect }: Props) {
  return (
    <div className="tf-strip">
      {TIMEFRAMES.map((tf) => {
        const sig = signals[tf];
        const color = sig ? DIRECTION_COLOR[sig.direction] : '#555';
        return (
          <button
            key={tf}
            className={`tf-strip__item ${tf === active ? 'tf-strip__item--active' : ''}`}
            onClick={() => onSelect(tf)}
            style={{ borderColor: color }}
          >
            <span className="tf-strip__label">{TIMEFRAME_LABEL_KM[tf]}</span>
            <span className="tf-strip__signal" style={{ color }}>
              {sig ? sig.direction : '...'}
            </span>
          </button>
        );
      })}
    </div>
  );
}
