import { useMemo } from 'react';

interface MiniChartProps {
  data: number[];
  color?: string;
  height?: number;
  width?: number;
}

export default function MiniChart({ data, color, height = 32, width = 80 }: MiniChartProps) {
  const pathD = useMemo(() => {
    if (!data || data.length < 2) return '';
    const min = Math.min(...data);
    const max = Math.max(...data);
    const range = max - min || 1;
    const stepX = width / (data.length - 1);
    const points = data.map((v, i) => `${i * stepX},${height - ((v - min) / range) * (height - 4) - 2}`);
    return `M${points.join('L')}`;
  }, [data, height, width]);

  const chartColor = color || (data && data.length >= 2 && data[data.length - 1] >= data[0] ? '#10b981' : '#ef4444');

  if (!data || data.length < 2) return <div style={{ width, height }} />;

  return (
    <svg width={width} height={height} className="overflow-visible">
      <path d={pathD} fill="none" stroke={chartColor} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}