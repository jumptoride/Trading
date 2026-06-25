import type { SymbolInfo } from '../api/binance';

interface Props {
  symbols: SymbolInfo[];
  value: string;
  onChange: (symbol: string) => void;
}

const FALLBACK_SYMBOLS = ['BTCUSDT', 'ETHUSDT', 'BNBUSDT', 'SOLUSDT', 'XRPUSDT'];

export function SymbolSelector({ symbols, value, onChange }: Props) {
  const options = symbols.length > 0 ? symbols.map((s) => s.symbol) : FALLBACK_SYMBOLS;
  return (
    <select className="symbol-selector" value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map((sym) => (
        <option key={sym} value={sym}>
          {sym}
        </option>
      ))}
    </select>
  );
}
