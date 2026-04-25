
interface SignalBadgeProps {
  signal: string;
  size?: 'sm' | 'md';
}

const signalConfig: Record<string, { bg: string; text: string; label: string }> = {
  STRONG_BUY: { bg: 'bg-emerald-500/20', text: 'text-emerald-400', label: 'Strong Buy' },
  BUY: { bg: 'bg-emerald-500/15', text: 'text-emerald-300', label: 'Buy' },
  ACCUMULATE: { bg: 'bg-green-500/15', text: 'text-green-300', label: 'Accumulate' },
  HOLD: { bg: 'bg-yellow-500/15', text: 'text-yellow-300', label: 'Hold' },
  NEUTRAL: { bg: 'bg-gray-500/15', text: 'text-gray-300', label: 'Neutral' },
  REDUCE: { bg: 'bg-orange-500/15', text: 'text-orange-300', label: 'Reduce' },
  SELL: { bg: 'bg-red-500/15', text: 'text-red-300', label: 'Sell' },
  STRONG_SELL: { bg: 'bg-red-500/20', text: 'text-red-400', label: 'Strong Sell' },
  AVOID: { bg: 'bg-red-600/20', text: 'text-red-400', label: 'Avoid' },
};

export default function SignalBadge({ signal, size = 'sm' }: SignalBadgeProps) {
  const config = signalConfig[signal] || signalConfig.NEUTRAL;
  const sizeClass = size === 'sm' ? 'text-xs px-2 py-0.5' : 'text-sm px-3 py-1';
  return (
    <span className={`${config.bg} ${config.text} ${sizeClass} rounded-full font-semibold inline-flex items-center gap-1`}>
      {size === 'md' && signal !== 'NEUTRAL' && signal !== 'HOLD' && (
        <span>{signal.includes('BUY') || signal === 'ACCUMULATE' ? '▲' : '▼'}</span>
      )}
      {config.label}
    </span>
  );
}