import { useMemo } from 'react';

interface CandlestickProps {
  opens: number[];
  highs: number[];
  lows: number[];
  closes: number[];
  volumes: number[];
  width?: number;
  height?: number;
  showVolume?: boolean;
}

export default function CandlestickChart({ opens, highs, lows, closes, volumes, width = 800, height = 300, showVolume = true }: CandlestickProps) {
  const chart = useMemo(() => {
    const len = Math.min(opens.length, highs.length, lows.length, closes.length);
    if (len < 2) return null;

    const volH = showVolume ? 50 : 0;
    const priceH = height - volH - 20;
    const pad = { top: 10, bottom: showVolume ? 55 : 10 };
    const chartH = priceH - pad.top - pad.bottom;

    const allHighs = highs.slice(-len);
    const allLows = lows.slice(-len);
    const maxPrice = Math.max(...allHighs);
    const minPrice = Math.min(...allLows);
    const priceRange = maxPrice - minPrice || 1;
    const maxVol = Math.max(...volumes.slice(-len), 1);

    const candleW = width / len;
    const bodyW = Math.max(candleW * 0.6, 1);

    const candles = [];
    for (let i = 0; i < len; i++) {
      const o = opens[i], h = highs[i], l = lows[i], c = closes[i];
      if (o == null || h == null || l == null || c == null) continue;

      const isUp = c >= o;
      const color = isUp ? '#10b981' : '#ef4444';
      const x = i * candleW + candleW / 2;

      const yScale = (val: number) => pad.top + chartH - ((val - minPrice) / priceRange) * chartH;

      const wickY1 = yScale(h);
      const wickY2 = yScale(l);
      const bodyY1 = yScale(Math.max(o, c));
      const bodyY2 = yScale(Math.min(o, c));
      const bodyH = Math.max(bodyY2 - bodyY1, 1);

      const volH2 = volumes[i] ? (volumes[i] / maxVol) * volH : 0;
      const volY = height - 10 - volH2;

      candles.push(
        <g key={i}>
          <line x1={x} y1={wickY1} x2={x} y2={wickY2} stroke={color} strokeWidth={1} />
          <rect x={x - bodyW / 2} y={bodyY1} width={bodyW} height={bodyH} fill={isUp ? color : color} stroke={color} strokeWidth={0.5} rx={0.5} />
          {showVolume && <rect x={x - bodyW / 2} y={volY} width={bodyW} height={volH2} fill={isUp ? 'rgba(16,185,129,0.2)' : 'rgba(239,68,68,0.2)'} rx={0.5} />}
        </g>
      );
    }

    const labels = [];
    const steps = 4;
    for (let i = 0; i <= steps; i++) {
      const val = minPrice + (priceRange * i) / steps;
      const y = pad.top + chartH - (i / steps) * chartH;
      labels.push(<text key={i} x={width - 2} y={y + 3} textAnchor="end" fill="#4b5563" fontSize={9} fontFamily="monospace">{val.toFixed(val > 1000 ? 0 : 2)}</text>);
    }

    return (
      <svg width={width} height={height} className="overflow-visible">
        {labels.map((_, i) => {
          const y = pad.top + chartH - (i / steps) * chartH;
          return <line key={`g-${i}`} x1={0} y1={y} x2={width - 40} y2={y} stroke="#1e293b" strokeWidth={0.5} />;
        })}
        {candles}
        {labels}
      </svg>
    );
  }, [opens, highs, lows, closes, volumes, width, height, showVolume]);

  if (!chart) return <div style={{ width, height }} className="flex items-center justify-center text-gray-600 text-xs">No chart data</div>;
  return chart;
}
