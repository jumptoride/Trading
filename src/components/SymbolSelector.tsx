import type { SymbolInfo } from '../api/marketData';

interface Props {
  symbols: SymbolInfo[];
  value: string;
  onChange: (symbol: string) => void;
}

const FALLBACK_SYMBOLS: SymbolInfo[] = [
  { symbol: 'XAUUSD', label: 'Gold / USD' },
  { symbol: 'XAGUSD', label: 'Silver / USD' },
  { symbol: 'EURUSD', label: 'Euro / USD' },
  { symbol: 'GBPUSD', label: 'British Pound / USD' },
  { symbol: 'USDJPY', label: 'USD / Japanese Yen' },
  { symbol: 'BTCUSD', label: 'Bitcoin / USD' },
];

export function SymbolSelector({ symbols, value, onChange }: Props) {
  const options = symbols.length > 0 ? symbols : FALLBACK_SYMBOLS;
  return (
    <select className="symbol-selector" value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map((s) => (
        <option key={s.symbol} value={s.symbol}>
          {s.symbol} — {s.label}
        </option>
      ))}
    </select>
  );
}
