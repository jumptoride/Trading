import type { SignalResult } from '../types';

interface Props {
  signal: SignalResult | null;
}

const DIRECTION_LABEL: Record<string, string> = {
  BUY: 'ទិញ (BUY)',
  SELL: 'លក់ (SELL)',
  HOLD: 'រង់ចាំ (HOLD)',
};

const DIRECTION_COLOR: Record<string, string> = {
  BUY: '#26a69a',
  SELL: '#ef5350',
  HOLD: '#9aa0a6',
};

export function SignalPanel({ signal }: Props) {
  if (!signal) {
    return <div className="signal-panel signal-panel--loading">កំពុងគណនា Signal...</div>;
  }

  const color = DIRECTION_COLOR[signal.direction];

  return (
    <div className="signal-panel">
      <div className="signal-panel__header">
        <span className="signal-panel__direction" style={{ color, borderColor: color }}>
          {DIRECTION_LABEL[signal.direction]}
        </span>
        <span className="signal-panel__confidence">ទំនុកចិត្ត: {signal.confidence}%</span>
      </div>
      <div className="signal-panel__score-bar">
        <div
          className="signal-panel__score-fill"
          style={{
            width: `${Math.abs(signal.score)}%`,
            marginLeft: signal.score < 0 ? `${100 - Math.abs(signal.score)}%` : 0,
            background: color,
          }}
        />
      </div>
      <ul className="signal-panel__reasons">
        {signal.reasons.map((r, i) => (
          <li key={i} className={r.weight >= 0 ? 'bullish' : 'bearish'}>
            <span>{r.label}</span>
            <span className="signal-panel__weight">{r.weight > 0 ? '+' : ''}{r.weight}</span>
          </li>
        ))}
        {signal.reasons.length === 0 && <li>មិនមានសញ្ញាច្បាស់លាស់</li>}
      </ul>
    </div>
  );
}
