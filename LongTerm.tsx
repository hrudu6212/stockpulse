import { useState, useEffect, useCallback } from 'react';
import { TrendingUp, Search, RefreshCw, Target, Shield, Clock, BarChart3, PieChart } from 'lucide-react';
import MiniChart from '../components/MiniChart';
import SignalBadge from '../components/SignalBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import { liveFetch, REFRESH_MS } from '../lib/fetcher';

const POPULAR_STOCKS = [
  'RELIANCE','TCS','HDFCBANK','INFY','ICICIBANK','SBIN','BHARTIARTL','ITC','LT','HINDUNILVR',
  'TATAMOTORS','WIPRO','HCLTECH','SUNPHARMA','MARUTI','BAJFINANCE','ADANIENT','TATASTEEL','JSWSTEEL','COALINDIA'
];

interface LTData {
  symbol: string; currency: string; isUSD: boolean; price: number; prevClose: number;
  change: number; changePercent: number; closes: number[]; volumes: number[];
  returns: { return1m: number; return3m: number; return6m: number; return1y: number; return3y: number; return5y: number; return10y: number | null };
  cagr: { total: number; cagr3y: number; cagr5y: number };
  volatility: { weekly: number; annual: number };
  maxDrawdown: number; sharpe: number; sma50: number | null; sma200: number | null; rsi: number;
  prediction: {
    signal: string; score: number; confidence: number;
    reasons: { text: string; type: string }[];
    targets: { conservative1y: number; moderate1y: number; aggressive1y: number; moderate3y: number; moderate5y: number };
    expectedCAGR: number; riskLevel: string; investmentHorizon: string; allocationAdvice: string;
  };
}

export default function LongTerm() {
  const [search, setSearch] = useState('RELIANCE');
  const [selectedStock, setSelectedStock] = useState('RELIANCE');
  const [data, setData] = useState<LTData | null>(null);
  const [loading, setLoading] = useState(false);
  const [lastRefresh, setLastRefresh] = useState(new Date());
  const [countdown, setCountdown] = useState(5);
  const [refreshCount, setRefreshCount] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = useCallback(async (sym: string, isRefresh = false) => {
    if (isRefresh) setRefreshing(true); else setLoading(true);
    try {
      const yahooSym = sym + '.NS';
      const res = await liveFetch(`/api/longterm-prediction?symbol=${encodeURIComponent(yahooSym)}`);
      const d = await res.json();
      setData(d);
      setLastRefresh(new Date());
      if (isRefresh) setRefreshCount(c => c + 1);
    } catch (err) { console.error(err); }
    finally { setLoading(false); setRefreshing(false); }
  }, []);

  useEffect(() => {
    if (!selectedStock) return;
    fetchData(selectedStock);
    const interval = setInterval(() => fetchData(selectedStock, true), REFRESH_MS);
    return () => clearInterval(interval);
  }, [selectedStock, fetchData]);

  useEffect(() => {
    setCountdown(5);
    const timer = setInterval(() => setCountdown(c => c > 0 ? c - 1 : 5), 1000);
    return () => clearInterval(timer);
  }, [lastRefresh]);

  const handleSelect = () => {
    if (search.trim()) setSelectedStock(search.trim().toUpperCase());
  };

  const p = data?.prediction;
  const cur = data?.isUSD ? '$' : '₹';
  const fmt = (v: number | null | undefined, d = 2) => v != null ? `${cur}${v.toLocaleString('en-IN', { maximumFractionDigits: d })}` : 'N/A';

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <h1 className="text-2xl font-bold flex items-center gap-2"><TrendingUp className="text-emerald-400" /> Long Term Predictor</h1>
        <div className="flex items-center gap-3 text-xs text-gray-500 bg-[#111827] px-3 py-1.5 rounded-lg border border-gray-800">
          <RefreshCw size={12} className={refreshing ? 'animate-spin text-emerald-400' : 'text-emerald-400'} />
          <span className="text-emerald-400 font-semibold">LIVE</span>
          <span className="text-gray-700">|</span>
          <span>Next: <span className="text-white font-mono font-bold">{countdown}s</span></span>
          <span className="text-gray-700">|</span>
          <span>Updates: <span className="text-cyan-400 font-mono">{refreshCount}</span></span>
        </div>
      </div>

      {/* Stock Selector */}
      <div className="bg-gradient-to-r from-[#111827] to-[#0f1a2e] rounded-xl p-5 border border-gray-800">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="flex-1 relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
            <input
              placeholder="Enter stock symbol (e.g. RELIANCE, TCS, HDFCBANK)"
              value={search}
              onChange={e => setSearch(e.target.value.toUpperCase())}
              onKeyDown={e => e.key === 'Enter' && handleSelect()}
              className="w-full bg-[#0a0e17] border border-gray-700 rounded-lg pl-10 pr-3 py-3 text-sm focus:border-emerald-500 outline-none font-mono"
            />
          </div>
          <button onClick={handleSelect} className="bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-lg px-6 py-3 text-sm transition-colors flex items-center gap-2">
            <TrendingUp size={16} /> Analyze
          </button>
        </div>
        <div className="flex flex-wrap gap-2 mt-3">
          {POPULAR_STOCKS.map(s => (
            <button key={s} onClick={() => { setSearch(s); setSelectedStock(s); }}
              className={`px-2.5 py-1 rounded text-xs font-mono font-semibold transition-all ${s === selectedStock ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-gray-800 text-gray-400 hover:text-white border border-transparent'}`}>
              {s}
            </button>
          ))}
        </div>
      </div>

      {loading && <LoadingSpinner text={`Analyzing ${selectedStock} for long-term...`} />}

      {data && !loading && (
        <div className="space-y-5">
          {/* Price Header */}
          <div className="bg-gradient-to-r from-[#111827] to-[#0f1a2e] rounded-xl p-5 border border-gray-800">
            <div className="flex items-start justify-between flex-wrap gap-4">
              <div>
                <div className="flex items-center gap-3">
                  <h2 className="text-2xl font-bold font-mono">{selectedStock}</h2>
                  {p && <SignalBadge signal={p.signal} size="md" />}
                </div>
                <div className="flex items-center gap-4 mt-1">
                  <span className="text-3xl font-bold">{fmt(data.price)}</span>
                  <span className={`text-lg font-semibold flex items-center gap-1 ${data.changePercent >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                    {data.changePercent >= 0 ? '+' : ''}{data.change.toFixed(2)} ({data.changePercent.toFixed(2)}%)
                  </span>
                </div>
              </div>
              {p && (
                <div className="text-center px-5 py-3 rounded-xl border-2 border-emerald-500/30 bg-emerald-500/5">
                  <div className="text-xs text-gray-400">ALLOCATION</div>
                  <div className="text-lg font-bold text-emerald-400">{p.allocationAdvice}</div>
                  <div className="text-[10px] text-gray-500">Horizon: {p.investmentHorizon}</div>
                </div>
              )}
            </div>
          </div>

          {/* Long Term Chart */}
          <div className="bg-[#111827] rounded-xl p-4 border border-gray-800">
            <div className="text-gray-400 text-xs mb-2 flex items-center gap-2"><Clock size={12} /> 5-Year Weekly Chart</div>
            <div className="h-44"><MiniChart data={data.closes || []} height={160} width={900} color={data.changePercent >= 0 ? '#10b981' : '#ef4444'} /></div>
          </div>

          {/* Returns Grid */}
          <div className="bg-[#111827] rounded-xl p-4 border border-gray-800">
            <h3 className="font-semibold text-sm mb-3 flex items-center gap-2"><BarChart3 size={14} className="text-cyan-400" /> Historical Returns</h3>
            <div className="grid grid-cols-3 md:grid-cols-7 gap-2">
              {[
                { label: '1M', value: data.returns.return1m },
                { label: '3M', value: data.returns.return3m },
                { label: '6M', value: data.returns.return6m },
                { label: '1Y', value: data.returns.return1y },
                { label: '3Y', value: data.returns.return3y },
                { label: '5Y', value: data.returns.return5y },
                { label: '10Y', value: data.returns.return10y },
              ].map(r => (
                <div key={r.label} className="bg-[#0a0e17] rounded-lg p-2.5 text-center">
                  <div className="text-gray-500 text-[10px]">{r.label}</div>
                  <div className={`font-bold text-sm ${(r.value || 0) >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                    {(r.value || 0) >= 0 ? '+' : ''}{r.value?.toFixed(1) || 'N/A'}%
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* CAGR & Metrics */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="bg-[#111827] rounded-xl p-4 border border-gray-800">
              <div className="text-gray-400 text-xs">5Y CAGR</div>
              <div className={`text-xl font-bold ${data.cagr.cagr5y >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                {data.cagr.cagr5y >= 0 ? '+' : ''}{data.cagr.cagr5y.toFixed(1)}%
              </div>
              <div className="text-[10px] text-gray-500">3Y: {data.cagr.cagr3y.toFixed(1)}%</div>
            </div>
            <div className="bg-[#111827] rounded-xl p-4 border border-gray-800">
              <div className="text-gray-400 text-xs">Annual Volatility</div>
              <div className="text-xl font-bold text-yellow-400">{data.volatility.annual.toFixed(1)}%</div>
              <div className="text-[10px] text-gray-500">Weekly: {data.volatility.weekly.toFixed(2)}%</div>
            </div>
            <div className="bg-[#111827] rounded-xl p-4 border border-gray-800">
              <div className="text-gray-400 text-xs">Max Drawdown</div>
              <div className="text-xl font-bold text-red-400">-{data.maxDrawdown.toFixed(1)}%</div>
            </div>
            <div className="bg-[#111827] rounded-xl p-4 border border-gray-800">
              <div className="text-gray-400 text-xs">Sharpe Ratio</div>
              <div className={`text-xl font-bold ${data.sharpe > 1 ? 'text-emerald-400' : data.sharpe > 0 ? 'text-yellow-400' : 'text-red-400'}`}>
                {data.sharpe.toFixed(2)}
              </div>
              <div className="text-[10px] text-gray-500">{data.sharpe > 1 ? 'Excellent' : data.sharpe > 0.5 ? 'Good' : data.sharpe > 0 ? 'Below Avg' : 'Poor'}</div>
            </div>
          </div>

          {/* Price Targets */}
          {p && (
            <div className="bg-[#111827] rounded-xl p-4 border border-gray-800">
              <h3 className="font-semibold text-sm mb-3 flex items-center gap-2"><Target size={14} className="text-emerald-400" /> Price Targets</h3>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                <div className="bg-blue-500/5 rounded-lg p-3 border border-blue-500/20">
                  <div className="text-blue-400 text-[10px] font-semibold">1Y CONSERVATIVE</div>
                  <div className="text-lg font-bold">{fmt(p.targets.conservative1y)}</div>
                  <div className="text-[10px] text-gray-500">+{((p.targets.conservative1y - data.price) / data.price * 100).toFixed(1)}%</div>
                </div>
                <div className="bg-cyan-500/5 rounded-lg p-3 border border-cyan-500/20">
                  <div className="text-cyan-400 text-[10px] font-semibold">1Y MODERATE</div>
                  <div className="text-lg font-bold">{fmt(p.targets.moderate1y)}</div>
                  <div className="text-[10px] text-gray-500">+{((p.targets.moderate1y - data.price) / data.price * 100).toFixed(1)}%</div>
                </div>
                <div className="bg-emerald-500/5 rounded-lg p-3 border border-emerald-500/20">
                  <div className="text-emerald-400 text-[10px] font-semibold">1Y AGGRESSIVE</div>
                  <div className="text-lg font-bold">{fmt(p.targets.aggressive1y)}</div>
                  <div className="text-[10px] text-gray-500">+{((p.targets.aggressive1y - data.price) / data.price * 100).toFixed(1)}%</div>
                </div>
                <div className="bg-purple-500/5 rounded-lg p-3 border border-purple-500/20">
                  <div className="text-purple-400 text-[10px] font-semibold">3Y TARGET</div>
                  <div className="text-lg font-bold">{fmt(p.targets.moderate3y)}</div>
                  <div className="text-[10px] text-gray-500">+{((p.targets.moderate3y - data.price) / data.price * 100).toFixed(1)}%</div>
                </div>
                <div className="bg-yellow-500/5 rounded-lg p-3 border border-yellow-500/20">
                  <div className="text-yellow-400 text-[10px] font-semibold">5Y TARGET</div>
                  <div className="text-lg font-bold">{fmt(p.targets.moderate5y)}</div>
                  <div className="text-[10px] text-gray-500">+{((p.targets.moderate5y - data.price) / data.price * 100).toFixed(1)}%</div>
                </div>
              </div>
              <div className="mt-3 text-xs text-gray-500">
                Expected CAGR: <span className="text-emerald-400 font-semibold">{p.expectedCAGR}%</span> | Risk: <span className={`${p.riskLevel === 'LOW' ? 'text-emerald-400' : p.riskLevel === 'MEDIUM' ? 'text-yellow-400' : 'text-red-400'} font-semibold`}>{p.riskLevel}</span>
              </div>
            </div>
          )}

          {/* SMA Position */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-[#111827] rounded-xl p-4 border border-gray-800">
              <div className="text-gray-500 text-xs mb-1">vs 50-Week SMA</div>
              <div className="font-bold text-lg">{fmt(data.sma50)}</div>
              <div className={`text-xs ${data.sma50 && data.price > data.sma50 ? 'text-emerald-400' : 'text-red-400'}`}>
                Price {data.sma50 && data.price > data.sma50 ? 'ABOVE' : 'BELOW'} 50W SMA
              </div>
            </div>
            <div className="bg-[#111827] rounded-xl p-4 border border-gray-800">
              <div className="text-gray-500 text-xs mb-1">vs 200-Week SMA</div>
              <div className="font-bold text-lg">{fmt(data.sma200)}</div>
              <div className={`text-xs ${data.sma200 && data.price > data.sma200 ? 'text-emerald-400' : 'text-red-400'}`}>
                Price {data.sma200 && data.price > data.sma200 ? 'ABOVE' : 'BELOW'} 200W SMA
              </div>
            </div>
          </div>

          {/* AI Reasons */}
          {p && (
            <div className="bg-[#111827] rounded-xl p-4 border border-gray-800">
              <h3 className="font-semibold text-sm mb-3 flex items-center gap-2"><TrendingUp size={14} className="text-emerald-400" /> AI Long-Term Analysis</h3>
              <div className="space-y-2">
                {p.reasons.map((r: { text: string; type: string }, i: number) => (
                  <div key={i} className={`flex items-start gap-3 p-2.5 rounded-lg ${r.type === 'bullish' ? 'bg-emerald-500/5' : r.type === 'bearish' ? 'bg-red-500/5' : 'bg-gray-500/5'}`}>
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${r.type === 'bullish' ? 'bg-emerald-500/20 text-emerald-400' : r.type === 'bearish' ? 'bg-red-500/20 text-red-400' : 'bg-gray-500/20 text-gray-400'}`}>
                      {r.type === 'bullish' ? '▲' : r.type === 'bearish' ? '▼' : '—'}
                    </div>
                    <span className="text-sm text-gray-300">{r.text}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
