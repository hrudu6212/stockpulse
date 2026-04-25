import { useState, useEffect, useCallback } from 'react';
import { Bitcoin, TrendingUp, TrendingDown, RefreshCw, Gauge, Target, Shield, Zap, Activity, BarChart3 } from 'lucide-react';
import MiniChart from '../components/MiniChart';
import SignalBadge from '../components/SignalBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import { liveFetch, REFRESH_MS } from '../lib/fetcher';

interface BTCData {
  symbol: string; name: string; price: number; prevClose: number; change: number; changePercent: number;
  high: number; low: number; timestamps: number[]; closes: number[]; rsi: number; signal: string; currency: string;
}

interface CryptoData { btcInr: BTCData | null; btcUsd: BTCData | null; }

export default function Crypto() {
  const [data, setData] = useState<CryptoData | null>(null);
  const [detail, setDetail] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [lastRefresh, setLastRefresh] = useState(new Date());
  const [countdown, setCountdown] = useState(5);
  const [refreshCount, setRefreshCount] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState('btcinr');

  const fetchData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const res = await liveFetch('/api/crypto');
      const d = await res.json();
      setData(d);
      setLastRefresh(new Date());
      if (isRefresh) setRefreshCount(c => c + 1);
    } catch (err) { console.error(err); }
    finally { setLoading(false); setRefreshing(false); }
  }, []);

  // Fetch detailed analysis
  const fetchDetail = useCallback(async (isRefresh = false) => {
    try {
      const res = await liveFetch('/api/stock-detail?symbol=BTC-USD&range=6mo&interval=1d');
      const d = await res.json();
      setDetail(d);
    } catch (err) { console.error(err); }
  }, []);

  useEffect(() => {
    fetchData();
    fetchDetail();
    const interval = setInterval(() => { fetchData(true); fetchDetail(true); }, REFRESH_MS);
    return () => clearInterval(interval);
  }, [fetchData, fetchDetail]);

  useEffect(() => {
    setCountdown(5);
    const timer = setInterval(() => setCountdown(c => c > 0 ? c - 1 : 5), 1000);
    return () => clearInterval(timer);
  }, [lastRefresh]);

  if (loading) return <LoadingSpinner text="Loading crypto data..." />;

  const btc = activeTab === 'btcinr' ? data?.btcInr : data?.btcUsd;
  const cur = activeTab === 'btcinr' ? '₹' : '$';
  const locale = activeTab === 'btcinr' ? 'en-IN' : 'en-US';
  const fmt = (v: number | null, d = 0) => v != null ? `${cur}${v.toLocaleString(locale, { maximumFractionDigits: d })}` : 'N/A';

  const t = detail?.technicals || {};
  const p = detail?.prediction || {};

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <h1 className="text-2xl font-bold flex items-center gap-2"><Bitcoin className="text-orange-400" /> Crypto Analysis</h1>
        <div className="flex items-center gap-3 text-xs text-gray-500 bg-[#111827] px-3 py-1.5 rounded-lg border border-gray-800">
          <RefreshCw size={12} className={refreshing ? 'animate-spin text-emerald-400' : 'text-emerald-400'} />
          <span className="text-emerald-400 font-semibold">LIVE</span>
          <span className="text-gray-700">|</span>
          <span>Next: <span className="text-white font-mono font-bold">{countdown}s</span></span>
          <span className="text-gray-700">|</span>
          <span>Updates: <span className="text-cyan-400 font-mono">{refreshCount}</span></span>
        </div>
      </div>

      {/* BTC/INR / BTC/USD Toggle */}
      <div className="flex gap-2">
        {['btcinr', 'btcusd'].map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${activeTab === tab ? 'bg-orange-500/20 text-orange-400 border border-orange-500/30' : 'bg-gray-800 text-gray-400 border border-gray-700'}`}>
            {tab === 'btcinr' ? 'BTC / INR' : 'BTC / USD'}
          </button>
        ))}
      </div>

      {btc && (
        <div className="space-y-5">
          {/* Price Header */}
          <div className="bg-gradient-to-r from-[#111827] to-[#1a1520] rounded-xl p-5 border border-orange-500/10">
            <div className="flex items-start justify-between flex-wrap gap-4">
              <div>
                <div className="flex items-center gap-3">
                  <Bitcoin size={28} className="text-orange-400" />
                  <div>
                    <h2 className="text-2xl font-bold">{activeTab === 'btcinr' ? 'BTC / INR' : 'BTC / USD'}</h2>
                    <div className="text-gray-500 text-xs">Bitcoin {activeTab === 'btcinr' ? 'in Indian Rupees' : 'in US Dollars'}</div>
                  </div>
                  <SignalBadge signal={btc.signal} size="md" />
                </div>
                <div className="flex items-center gap-4 mt-2">
                  <span className="text-4xl font-bold">{fmt(btc.price)}</span>
                  <span className={`text-xl font-semibold flex items-center gap-1 ${btc.changePercent >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                    {btc.changePercent >= 0 ? <TrendingUp size={20} /> : <TrendingDown size={20} />}
                    {btc.changePercent >= 0 ? '+' : ''}{btc.change.toFixed(2)} ({btc.changePercent.toFixed(2)}%)
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Chart */}
          <div className="bg-[#111827] rounded-xl p-4 border border-gray-800">
            <div className="text-gray-400 text-xs mb-2 flex items-center gap-2"><Activity size={12} /> Intraday Chart</div>
            <div className="h-44"><MiniChart data={btc.closes || []} height={160} width={900} color={btc.changePercent >= 0 ? '#10b981' : '#ef4444'} /></div>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="bg-[#111827] rounded-xl p-4 border border-gray-800"><div className="text-gray-500 text-xs">Day High</div><div className="text-lg font-bold">{fmt(btc.high)}</div></div>
            <div className="bg-[#111827] rounded-xl p-4 border border-gray-800"><div className="text-gray-500 text-xs">Day Low</div><div className="text-lg font-bold">{fmt(btc.low)}</div></div>
            <div className="bg-[#111827] rounded-xl p-4 border border-gray-800"><div className="text-gray-500 text-xs">RSI (14)</div><div className={`text-lg font-bold ${btc.rsi > 70 ? 'text-red-400' : btc.rsi < 30 ? 'text-emerald-400' : 'text-gray-300'}`}>{btc.rsi?.toFixed(1)}</div></div>
            <div className="bg-[#111827] rounded-xl p-4 border border-gray-800"><div className="text-gray-500 text-xs">Signal</div><SignalBadge signal={btc.signal} size="md" /></div>
          </div>

          {/* Detailed Analysis (from stock-detail API) */}
          {detail && (
            <div className="space-y-4">
              {/* AI Prediction */}
              <div className="bg-[#111827] rounded-xl p-5 border border-gray-800">
                <h3 className="font-bold text-lg mb-4 flex items-center gap-2"><Target className="text-yellow-400" size={18} /> AI Prediction</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                  <div className="bg-[#0a0e17] rounded-lg p-4"><div className="text-gray-500 text-xs">Signal</div><SignalBadge signal={p.signal} size="md" /></div>
                  <div className="bg-[#0a0e17] rounded-lg p-4"><div className="text-gray-500 text-xs">Target</div><div className="text-xl font-bold text-emerald-400">${p.targetPrice?.toLocaleString('en-US', { maximumFractionDigits: 0 })}</div></div>
                  <div className="bg-[#0a0e17] rounded-lg p-4"><div className="text-gray-500 text-xs">Stop Loss</div><div className="text-xl font-bold text-red-400">${p.stopLoss?.toLocaleString('en-US', { maximumFractionDigits: 0 })}</div></div>
                  <div className="bg-[#0a0e17] rounded-lg p-4"><div className="text-gray-500 text-xs">Confidence</div><div className="text-xl font-bold">{p.confidence}%</div></div>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-4">
                  <div className="bg-[#0a0e17] rounded-lg p-3"><div className="text-gray-500 text-xs">Intraday Bias</div><div className={`font-bold ${p.intradayBias === 'UP' ? 'text-emerald-400' : p.intradayBias === 'DOWN' ? 'text-red-400' : 'text-yellow-400'}`}>{p.intradayBias}</div></div>
                  <div className="bg-[#0a0e17] rounded-lg p-3"><div className="text-gray-500 text-xs">Risk Level</div><div className={`font-bold ${p.riskLevel === 'LOW' ? 'text-emerald-400' : p.riskLevel === 'HIGH' ? 'text-red-400' : 'text-yellow-400'}`}>{p.riskLevel}</div></div>
                  <div className="bg-[#0a0e17] rounded-lg p-3"><div className="text-gray-500 text-xs">Risk/Reward</div><div className="font-bold text-cyan-400">{p.riskReward}:1</div></div>
                </div>
                {p.reasons?.length > 0 && (
                  <div>
                    <h4 className="text-sm font-semibold text-gray-400 mb-2">Analysis Reasons</h4>
                    <div className="space-y-1">
                      {p.reasons.map((r: string, i: number) => {
                        const isBull = r.toLowerCase().includes('bullish') || r.toLowerCase().includes('oversold') || r.toLowerCase().includes('golden');
                        const isBear = r.toLowerCase().includes('bearish') || r.toLowerCase().includes('overbought') || r.toLowerCase().includes('death');
                        return <div key={i} className="text-sm text-gray-300 flex items-start gap-2">
                          <div className={`w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 ${isBull ? 'bg-emerald-400' : isBear ? 'bg-red-400' : 'bg-gray-400'}`} />{r}
                        </div>;
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Technicals */}
              <div className="bg-[#111827] rounded-xl p-5 border border-gray-800">
                <h3 className="font-bold text-lg mb-4 flex items-center gap-2"><Gauge className="text-purple-400" size={18} /> Technicals</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {[
                    { l: 'RSI (14)', v: t.rsi?.toFixed(1), c: t.rsi > 70 ? 'text-red-400' : t.rsi < 30 ? 'text-emerald-400' : 'text-gray-300' },
                    { l: 'SMA 20', v: `$${t.sma20?.toLocaleString('en-US', { maximumFractionDigits: 0 })}` },
                    { l: 'SMA 50', v: `$${t.sma50?.toLocaleString('en-US', { maximumFractionDigits: 0 })}` },
                    { l: 'MACD', v: t.macd?.toFixed(2), c: t.macd > 0 ? 'text-emerald-400' : 'text-red-400' },
                    { l: 'Bollinger Upper', v: `$${t.bollingerUpper?.toLocaleString('en-US', { maximumFractionDigits: 0 })}` },
                    { l: 'Bollinger Lower', v: `$${t.bollingerLower?.toLocaleString('en-US', { maximumFractionDigits: 0 })}` },
                    { l: 'ATR', v: `$${t.atr?.toFixed(2)}` },
                    { l: 'Trend', v: t.trend?.toUpperCase(), c: t.trend === 'bullish' ? 'text-emerald-400' : t.trend === 'bearish' ? 'text-red-400' : 'text-yellow-400' },
                  ].map(ind => (
                    <div key={ind.l} className="bg-[#0a0e17] rounded-lg p-3">
                      <div className="text-gray-500 text-xs">{ind.l}</div>
                      <div className={`font-bold text-sm ${ind.c || 'text-gray-300'}`}>{ind.v || 'N/A'}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Support / Resistance */}
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-emerald-500/5 rounded-xl p-4 border border-emerald-500/20">
                  <div className="text-emerald-400 text-xs font-semibold mb-1">Support</div>
                  <div className="text-xl font-bold text-emerald-400">${t.support?.toLocaleString('en-US', { maximumFractionDigits: 0 })}</div>
                </div>
                <div className="bg-red-500/5 rounded-xl p-4 border border-red-500/20">
                  <div className="text-red-400 text-xs font-semibold mb-1">Resistance</div>
                  <div className="text-xl font-bold text-red-400">${t.resistance?.toLocaleString('en-US', { maximumFractionDigits: 0 })}</div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
