import { useState, useEffect, useCallback } from 'react';
import { Zap, TrendingUp, TrendingDown, Search, RefreshCw, Target, Shield, Clock, Gauge } from 'lucide-react';
import MiniChart from '../components/MiniChart';
import SignalBadge from '../components/SignalBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import { liveFetch, REFRESH_MS } from '../lib/fetcher';

const POPULAR_STOCKS = [
  'RELIANCE','TCS','HDFCBANK','INFY','ICICIBANK','SBIN','BHARTIARTL','ITC','LT','HINDUNILVR',
  'TATAMOTORS','WIPRO','HCLTECH','SUNPHARMA','MARUTI','BAJFINANCE','ADANIENT','TATASTEEL','JSWSTEEL','COALINDIA'
];

interface PredData {
  symbol: string; currency: string; isUSD: boolean; price: number; prevClose: number;
  change: number; changePercent: number; closes: number[]; volumes: number[];
  todayOpen: number; todayHigh: number; todayLow: number;
  vwap: number; atr: number; rsi: number; stochasticK: number | null;
  bollingerUpper: number; bollingerLower: number;
  obvTrend: string; volumeRatio: number; trend: string;
  momentum5: number; momentum10: number;
  prediction: {
    signal: string; score: number; confidence: number;
    entryPrice: number; target1: number; target2: number; stopLoss: number;
    riskReward: number; direction: string; reasons: { text: string; type: string }[];
    bestEntryZone: string; exitTime: string; intradayRange: string;
  };
}

export default function Intraday() {
  const [search, setSearch] = useState('RELIANCE');
  const [selectedStock, setSelectedStock] = useState('RELIANCE');
  const [data, setData] = useState<PredData | null>(null);
  const [loading, setLoading] = useState(false);
  const [lastRefresh, setLastRefresh] = useState(new Date());
  const [countdown, setCountdown] = useState(5);
  const [refreshCount, setRefreshCount] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = useCallback(async (sym: string, isRefresh = false) => {
    if (isRefresh) setRefreshing(true); else setLoading(true);
    try {
      const yahooSym = sym + '.NS';
      const res = await liveFetch(`/api/intraday-prediction?symbol=${encodeURIComponent(yahooSym)}`);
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
    if (search.trim()) { setSelectedStock(search.trim().toUpperCase()); }
  };

  const sym = selectedStock;
  const p = data?.prediction;
  const cur = data?.isUSD ? '$' : '₹';
  const fmt = (v: number | null | undefined, d = 2) => v != null ? `${cur}${v.toLocaleString('en-IN', { maximumFractionDigits: d })}` : 'N/A';

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <h1 className="text-2xl font-bold flex items-center gap-2"><Zap className="text-yellow-400" /> Intraday Predictor</h1>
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
              placeholder="Enter stock symbol (e.g. RELIANCE, TCS, SBIN)"
              value={search}
              onChange={e => setSearch(e.target.value.toUpperCase())}
              onKeyDown={e => e.key === 'Enter' && handleSelect()}
              className="w-full bg-[#0a0e17] border border-gray-700 rounded-lg pl-10 pr-3 py-3 text-sm focus:border-yellow-500 outline-none font-mono"
            />
          </div>
          <button onClick={handleSelect} className="bg-yellow-500 hover:bg-yellow-600 text-black font-bold rounded-lg px-6 py-3 text-sm transition-colors flex items-center gap-2">
            <Zap size={16} /> Predict
          </button>
        </div>
        <div className="flex flex-wrap gap-2 mt-3">
          {POPULAR_STOCKS.map(s => (
            <button key={s} onClick={() => { setSearch(s); setSelectedStock(s); }}
              className={`px-2.5 py-1 rounded text-xs font-mono font-semibold transition-all ${s === selectedStock ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30' : 'bg-gray-800 text-gray-400 hover:text-white border border-transparent'}`}>
              {s}
            </button>
          ))}
        </div>
      </div>

      {loading && <LoadingSpinner text={`Analyzing ${sym} for intraday...`} />}

      {data && !loading && (
        <div className="space-y-5">
          {/* Price Header */}
          <div className="bg-gradient-to-r from-[#111827] to-[#0f1a2e] rounded-xl p-5 border border-gray-800">
            <div className="flex items-start justify-between flex-wrap gap-4">
              <div>
                <div className="flex items-center gap-3">
                  <h2 className="text-2xl font-bold font-mono">{sym}</h2>
                  {p && <SignalBadge signal={p.signal} size="md" />}
                </div>
                <div className="flex items-center gap-4 mt-1">
                  <span className="text-3xl font-bold">{fmt(data.price)}</span>
                  <span className={`text-lg font-semibold flex items-center gap-1 ${data.changePercent >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                    {data.changePercent >= 0 ? <TrendingUp size={18} /> : <TrendingDown size={18} />}
                    {data.changePercent >= 0 ? '+' : ''}{data.change.toFixed(2)} ({data.changePercent.toFixed(2)}%)
                  </span>
                </div>
              </div>
              {p && (
                <div className={`text-center px-6 py-3 rounded-xl border-2 ${p.direction === 'LONG' ? 'bg-emerald-500/10 border-emerald-500/40' : p.direction === 'SHORT' ? 'bg-red-500/10 border-red-500/40' : 'bg-yellow-500/10 border-yellow-500/40'}`}>
                  <div className="text-xs text-gray-400">DIRECTION</div>
                  <div className={`text-3xl font-black ${p.direction === 'LONG' ? 'text-emerald-400' : p.direction === 'SHORT' ? 'text-red-400' : 'text-yellow-400'}`}>
                    {p.direction === 'LONG' ? '↑ LONG' : p.direction === 'SHORT' ? '↓ SHORT' : '→ WAIT'}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Intraday Chart */}
          <div className="bg-[#111827] rounded-xl p-4 border border-gray-800">
            <div className="text-gray-400 text-xs mb-2 flex items-center gap-2"><Clock size={12} /> Intraday Chart (5-Day, 15min)</div>
            <div className="h-40"><MiniChart data={data.closes || []} height={150} width={900} color={data.changePercent >= 0 ? '#10b981' : '#ef4444'} /></div>
            {/* Volume bars */}
            <div className="flex items-end gap-px h-6 mt-2">
              {(data.volumes || []).slice(-60).map((v: number, i: number) => {
                const maxV = Math.max(...(data.volumes || []).slice(-60));
                const h = maxV ? (v / maxV) * 100 : 0;
                const cIdx = Math.max(0, (data.closes?.length || 1) - 60 + i);
                const isUp = (data.closes?.[cIdx] || 0) >= (data.closes?.[Math.max(0, cIdx - 1)] || 0);
                return <div key={i} className={`flex-1 rounded-t ${isUp ? 'bg-emerald-500/30' : 'bg-red-500/30'}`} style={{ height: `${h}%` }} />;
              })}
            </div>
          </div>

          {/* Key Intraday Levels */}
          {p && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="bg-[#111827] rounded-xl p-4 border border-yellow-500/20">
                <div className="text-yellow-400 text-xs font-semibold flex items-center gap-1"><Target size={12} /> ENTRY</div>
                <div className="text-2xl font-bold mt-1">{fmt(p.entryPrice)}</div>
                <div className="text-[10px] text-gray-500">Zone: {p.bestEntryZone}</div>
              </div>
              <div className="bg-[#111827] rounded-xl p-4 border border-emerald-500/20">
                <div className="text-emerald-400 text-xs font-semibold flex items-center gap-1"><TrendingUp size={12} /> TARGET 1</div>
                <div className="text-2xl font-bold mt-1">{fmt(p.target1)}</div>
                <div className="text-[10px] text-gray-500">+{((p.target1 - p.entryPrice) / p.entryPrice * 100).toFixed(2)}% | Target 2: {fmt(p.target2)}</div>
              </div>
              <div className="bg-[#111827] rounded-xl p-4 border border-red-500/20">
                <div className="text-red-400 text-xs font-semibold flex items-center gap-1"><Shield size={12} /> STOP LOSS</div>
                <div className="text-2xl font-bold mt-1">{fmt(p.stopLoss)}</div>
                <div className="text-[10px] text-gray-500">{((p.stopLoss - p.entryPrice) / p.entryPrice * 100).toFixed(2)}% | R:R = {p.riskReward}:1</div>
              </div>
              <div className="bg-[#111827] rounded-xl p-4 border border-cyan-500/20">
                <div className="text-cyan-400 text-xs font-semibold flex items-center gap-1"><Gauge size={12} /> RANGE</div>
                <div className="text-sm font-bold mt-1">{p.intradayRange}</div>
                <div className="text-[10px] text-gray-500">Exit: {p.exitTime}</div>
              </div>
            </div>
          )}

          {/* Technical Snapshot */}
          <div className="bg-[#111827] rounded-xl p-4 border border-gray-800">
            <h3 className="font-semibold text-sm mb-3 flex items-center gap-2"><Gauge size={14} className="text-purple-400" /> Intraday Indicators</h3>
            <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
              {[
                { label: 'RSI', value: data.rsi?.toFixed(1), color: data.rsi > 70 ? 'text-red-400' : data.rsi < 30 ? 'text-emerald-400' : 'text-gray-300' },
                { label: 'VWAP', value: fmt(data.vwap), color: data.price > data.vwap ? 'text-emerald-400' : 'text-red-400' },
                { label: 'Stoch %K', value: data.stochasticK?.toFixed(1), color: (data.stochasticK || 0) > 80 ? 'text-red-400' : (data.stochasticK || 0) < 20 ? 'text-emerald-400' : 'text-gray-300' },
                { label: 'ATR', value: fmt(data.atr), color: 'text-gray-300' },
                { label: 'Vol Ratio', value: `${data.volumeRatio}x`, color: data.volumeRatio > 1.5 ? 'text-yellow-400' : 'text-gray-300' },
                { label: 'OBV Trend', value: data.obvTrend, color: data.obvTrend === 'rising' ? 'text-emerald-400' : 'text-red-400' },
              ].map(ind => (
                <div key={ind.label} className="bg-[#0a0e17] rounded-lg p-2.5">
                  <div className="text-gray-500 text-[10px]">{ind.label}</div>
                  <div className={`font-bold text-sm ${ind.color}`}>{ind.value}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Momentum */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-[#111827] rounded-xl p-4 border border-gray-800">
              <div className="text-gray-500 text-xs mb-1">5-Bar Momentum</div>
              <div className={`text-xl font-bold ${(data.momentum5 || 0) >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                {(data.momentum5 || 0) >= 0 ? '+' : ''}{data.momentum5?.toFixed(2)}%
              </div>
            </div>
            <div className="bg-[#111827] rounded-xl p-4 border border-gray-800">
              <div className="text-gray-500 text-xs mb-1">10-Bar Momentum</div>
              <div className={`text-xl font-bold ${(data.momentum10 || 0) >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                {(data.momentum10 || 0) >= 0 ? '+' : ''}{data.momentum10?.toFixed(2)}%
              </div>
            </div>
          </div>

          {/* AI Reasons */}
          {p && (
            <div className="bg-[#111827] rounded-xl p-4 border border-gray-800">
              <h3 className="font-semibold text-sm mb-3 flex items-center gap-2"><Zap size={14} className="text-yellow-400" /> AI Intraday Analysis</h3>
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
