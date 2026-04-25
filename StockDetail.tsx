import { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useLocation } from 'react-router-dom';
import { TrendingUp, TrendingDown, Activity, Target, Shield, BarChart3, ArrowLeft, RefreshCw, Zap, Layers, Gauge } from 'lucide-react';
import MiniChart from '../components/MiniChart';
import CandlestickChart from '../components/CandlestickChart';
import SignalBadge from '../components/SignalBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import { liveFetch, REFRESH_MS } from '../lib/fetcher';

export default function StockDetail() {
  const { symbol } = useParams<{ symbol: string }>();
  const location = useLocation();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [lastRefresh, setLastRefresh] = useState(new Date());
  const [countdown, setCountdown] = useState(5);
  const [refreshCount, setRefreshCount] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [chartRange, setChartRange] = useState('6M');

  const nasdaqSymbols = ['AAPL','MSFT','GOOGL','AMZN','NVDA','META','TSLA','NFLX','AMD','CRM'];
  const isNasdaq = nasdaqSymbols.includes(symbol || '') || location.state?.exchange === 'NASDAQ';
  const yahooSymbol = isNasdaq ? (symbol || '') : `${symbol || ''}.NS`;
  const cur = isNasdaq ? '$' : '₹';
  const locale = isNasdaq ? 'en-US' : 'en-IN';
  const fmt = (val: number | null, dec = 2) => val != null ? `${cur}${val.toLocaleString(locale, { maximumFractionDigits: dec })}` : 'N/A';

  const fetchData = useCallback(async (isRefresh = false) => {
    if (!symbol) return;
    if (isRefresh) setRefreshing(true);
    try {
      const rangeMap: Record<string, { range: string; interval: string }> = {
        '1m': { range: '1d', interval: '1m' },
        '5m': { range: '1d', interval: '5m' },
        '1W': { range: '5d', interval: '15m' },
        '1M': { range: '1mo', interval: '1h' },
        '3M': { range: '3mo', interval: '1d' },
        '6M': { range: '6mo', interval: '1d' },
      };
      const cp = rangeMap[chartRange] || rangeMap['6M'];
      const res = await liveFetch(`/api/stock-detail?symbol=${encodeURIComponent(yahooSymbol)}&range=${cp.range}&interval=${cp.interval}`);
      const d = await res.json();
      setData(d);
      setLastRefresh(new Date());
      if (isRefresh) setRefreshCount(c => c + 1);
    } catch (err) { console.error(err); }
    finally { setLoading(false); setRefreshing(false); }
  }, [yahooSymbol, symbol, chartRange]);

  useEffect(() => {
    fetchData();
    const interval = setInterval(() => fetchData(true), REFRESH_MS);
    return () => clearInterval(interval);
  }, [fetchData, chartRange]);

  useEffect(() => {
    setCountdown(5);
    const timer = setInterval(() => setCountdown(c => c > 0 ? c - 1 : 5), 1000);
    return () => clearInterval(timer);
  }, [lastRefresh]);

  if (loading) return <LoadingSpinner text={`Analyzing ${symbol}...`} />;
  if (!data) return <div className="text-center py-20"><p className="text-gray-500 text-lg mb-4">Stock data not found</p><Link to="/" className="text-emerald-400 hover:underline">← Back</Link></div>;

  const t = data.technicals || {};
  const p = data.prediction || {};
  const fib = data.fibonacci || {};
  const pivots = data.pivotPoints || {};
  const patterns = data.patterns || [];
  const volAnalysis = data.volumeAnalysis || {};
  const mtf = data.mtfSignal || {};
  const pa = data.priceAction || {};

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'technicals', label: 'Technicals' },
    { id: 'patterns', label: 'Patterns' },
    { id: 'levels', label: 'Levels' },
    { id: 'prediction', label: 'AI Prediction' },
  ];

  // Prepare candlestick data
  const candleData = {
    opens: data.opens || [],
    highs: data.highs || [],
    lows: data.lows || [],
    closes: data.closes || [],
    volumes: data.volumes || [],
  };

  return (
    <div className="space-y-4">
      {/* Back + Live Status */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-3">
          <Link to={isNasdaq ? "/nasdaq" : "/"} className="text-gray-400 hover:text-white transition-colors"><ArrowLeft size={18} /></Link>
          <span className="text-[10px] bg-gray-800 text-gray-400 px-2 py-0.5 rounded font-semibold">{isNasdaq ? 'NASDAQ' : 'NSE'}</span>
        </div>
        <div className="flex items-center gap-3 text-xs text-gray-500 bg-[#111827] px-3 py-1.5 rounded-lg border border-gray-800">
          <RefreshCw size={12} className={refreshing ? 'animate-spin text-emerald-400' : 'text-emerald-400'} />
          <span className="text-emerald-400 font-semibold">LIVE</span>
          <span className="text-gray-700">|</span>
          <span>Next: <span className="text-white font-mono font-bold">{countdown}s</span></span>
          <span className="text-gray-700">|</span>
          <span>Updates: <span className="text-cyan-400 font-mono">{refreshCount}</span></span>
        </div>
      </div>

      {/* Stock Header */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-bold font-mono">{symbol}</h1>
            {p.signal && <SignalBadge signal={p.signal} size="md" />}
            {isNasdaq && <span className="text-xs bg-blue-500/20 text-blue-400 px-2 py-0.5 rounded-full">US</span>}
          </div>
          <div className="flex items-center gap-4 mt-1">
            <span className="text-3xl font-bold">{fmt(data.price)}</span>
            <span className={`text-xl font-semibold flex items-center gap-1 ${data.changePercent >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
              {data.changePercent >= 0 ? <TrendingUp size={20} /> : <TrendingDown size={20} />}
              {data.changePercent >= 0 ? '+' : ''}{data.change?.toFixed(2)} ({data.changePercent?.toFixed(2)}%)
            </span>
          </div>
        </div>
      </div>

      {/* Key Metrics Bar */}
      <div className="flex flex-wrap gap-2">
        {[
          { l: 'Open', v: fmt(data.open) }, { l: 'High', v: fmt(data.dayHigh) }, { l: 'Low', v: fmt(data.dayLow) },
          { l: '52W H', v: fmt(data.high52w) }, { l: '52W L', v: fmt(data.low52w) }, { l: 'Vol', v: (data.volume || 0).toLocaleString(locale) },
        ].map(m => <div key={m.l} className="bg-[#111827] rounded px-2.5 py-1 border border-gray-800 text-[10px]"><span className="text-gray-500">{m.l}</span> <span className="font-semibold ml-1">{m.v}</span></div>)}
      </div>

      {/* ===== TABS AT TOP ===== */}
      <div className="sticky top-0 z-20 bg-[#0a0e17] pt-1 pb-2 -mx-4 px-4 border-b border-gray-800/50">
        <div className="flex gap-1 overflow-x-auto">
          {tabs.map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-all ${activeTab === tab.id ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}>
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* ===== CANDLESTICK CHART (always visible) ===== */}
      <div className="bg-[#111827] rounded-xl p-4 border border-gray-800">
        <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
          <div className="flex items-center gap-2 text-gray-400 text-xs"><Activity size={12} /> Candlestick Chart</div>
          <div className="flex gap-1">
            {['1m', '5m', '1W', '1M', '3M', '6M'].map(r => (
              <button key={r} onClick={() => setChartRange(r)} className={`px-2.5 py-1 rounded text-xs font-bold transition-all ${chartRange === r ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-gray-800 text-gray-500 hover:text-gray-300'}`}>
                {r}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-3 text-[10px] text-gray-500">
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm bg-emerald-400" /> Bullish</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm bg-red-400" /> Bearish</span>
          </div>
        </div>
        <div className="overflow-x-auto">
          <CandlestickChart opens={candleData.opens} highs={candleData.highs} lows={candleData.lows} closes={candleData.closes} volumes={candleData.volumes} width={Math.max(800, (candleData.closes.length || 0) * 8)} height={300} showVolume />
        </div>
      </div>

      {/* ===== OVERVIEW TAB ===== */}
      {activeTab === 'overview' && (
        <div className="space-y-4">
          {/* Quick Signal Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="bg-[#111827] rounded-xl p-4 border border-gray-800"><div className="text-gray-500 text-xs mb-1">AI Signal</div><SignalBadge signal={p.signal} size="md" /></div>
            <div className="bg-[#111827] rounded-xl p-4 border border-gray-800"><div className="text-gray-500 text-xs mb-1">Target</div><div className="text-xl font-bold text-emerald-400">{fmt(p.targetPrice)}</div></div>
            <div className="bg-[#111827] rounded-xl p-4 border border-gray-800"><div className="text-gray-500 text-xs mb-1">Stop Loss</div><div className="text-xl font-bold text-red-400">{fmt(p.stopLoss)}</div></div>
            <div className="bg-[#111827] rounded-xl p-4 border border-gray-800"><div className="text-gray-500 text-xs mb-1">R:R</div><div className="text-xl font-bold text-cyan-400">{p.riskReward}:1</div><div className="text-[10px] text-gray-500">Risk: {p.riskLevel}</div></div>
          </div>

          {/* Confidence + Bias + Trend + MTF */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="bg-[#111827] rounded-xl p-4 border border-gray-800">
              <div className="text-gray-500 text-xs">Confidence</div>
              <div className="font-bold text-2xl">{p.confidence}%</div>
              <div className="w-full h-2 bg-gray-800 rounded-full mt-1"><div className={`h-full rounded-full ${p.confidence >= 60 ? 'bg-emerald-500' : p.confidence >= 40 ? 'bg-yellow-500' : 'bg-red-500'}`} style={{ width: `${p.confidence}%` }} /></div>
            </div>
            <div className="bg-[#111827] rounded-xl p-4 border border-gray-800">
              <div className="text-gray-500 text-xs">Intraday Bias</div>
              <div className={`font-bold text-2xl ${p.intradayBias === 'UP' ? 'text-emerald-400' : p.intradayBias === 'DOWN' ? 'text-red-400' : 'text-yellow-400'}`}>{p.intradayBias === 'UP' ? '↑' : p.intradayBias === 'DOWN' ? '↓' : '→'} {p.intradayBias}</div>
            </div>
            <div className="bg-[#111827] rounded-xl p-4 border border-gray-800">
              <div className="text-gray-500 text-xs">Trend</div>
              <div className={`font-bold text-2xl ${t.trend === 'bullish' ? 'text-emerald-400' : t.trend === 'bearish' ? 'text-red-400' : 'text-yellow-400'}`}>{(t.trend || 'neutral').toUpperCase()}</div>
              <div className="text-[10px] text-gray-500">Strength: {t.trendStrength}%</div>
            </div>
            <div className="bg-[#111827] rounded-xl p-4 border border-gray-800">
              <div className="text-gray-500 text-xs">MTF Signal</div>
              <div className={`font-bold text-2xl ${mtf.overall === 'BULLISH' ? 'text-emerald-400' : mtf.overall === 'BEARISH' ? 'text-red-400' : 'text-yellow-400'}`}>{mtf.overall || 'N/A'}</div>
            </div>
          </div>

          {/* MTF Breakdown */}
          {mtf.timeframes?.length > 0 && (
            <div className="bg-[#111827] rounded-xl p-4 border border-gray-800">
              <h3 className="font-semibold text-sm mb-3 flex items-center gap-2"><Layers size={14} className="text-purple-400" /> Multi-Timeframe</h3>
              <div className="grid grid-cols-3 gap-3">
                {mtf.timeframes.map((tf: any, i: number) => (
                  <div key={i} className="bg-[#0a0e17] rounded-lg p-3"><div className="text-gray-500 text-xs">{tf.timeframe}</div><div className={`font-bold text-sm ${tf.signal === 'bullish' ? 'text-emerald-400' : tf.signal === 'bearish' ? 'text-red-400' : 'text-yellow-400'}`}>{tf.signal.toUpperCase()}</div></div>
                ))}
              </div>
            </div>
          )}

          {/* Price Action */}
          <div className="bg-[#111827] rounded-xl p-4 border border-gray-800">
            <h3 className="font-semibold text-sm mb-3 flex items-center gap-2"><Zap size={14} className="text-yellow-400" /> Price Action</h3>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              <div className="bg-[#0a0e17] rounded-lg p-3"><div className="text-gray-500 text-xs">Momentum</div><div className={`font-bold text-sm ${pa.momentum?.includes('bullish') ? 'text-emerald-400' : pa.momentum?.includes('bearish') ? 'text-red-400' : 'text-yellow-400'}`}>{(pa.momentum || 'N/A').replace('_', ' ').toUpperCase()}</div></div>
              <div className="bg-[#0a0e17] rounded-lg p-3"><div className="text-gray-500 text-xs">5D ROC</div><div className={`font-bold text-sm ${(pa.momentum5d || 0) >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>{(pa.momentum5d || 0) >= 0 ? '+' : ''}{pa.momentum5d?.toFixed(2)}%</div></div>
              <div className="bg-[#0a0e17] rounded-lg p-3"><div className="text-gray-500 text-xs">10D ROC</div><div className={`font-bold text-sm ${(pa.momentum10d || 0) >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>{(pa.momentum10d || 0) >= 0 ? '+' : ''}{pa.momentum10d?.toFixed(2)}%</div></div>
              <div className="bg-[#0a0e17] rounded-lg p-3"><div className="text-gray-500 text-xs">Volatility</div><div className={`font-bold text-sm ${pa.volatility === 'high' ? 'text-red-400' : pa.volatility === 'medium' ? 'text-yellow-400' : 'text-emerald-400'}`}>{(pa.volatility || 'N/A').toUpperCase()} ({pa.volatilityPct?.toFixed(1)}%)</div></div>
              <div className="bg-[#0a0e17] rounded-lg p-3"><div className="text-gray-500 text-xs">Position</div><div className="font-bold text-sm text-cyan-400">{pa.positionPct?.toFixed(0)}% of range</div></div>
            </div>
          </div>

          {/* Volume Analysis */}
          <div className="bg-[#111827] rounded-xl p-4 border border-gray-800">
            <h3 className="font-semibold text-sm mb-3 flex items-center gap-2"><BarChart3 size={14} className="text-blue-400" /> Volume Analysis</h3>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              <div className="bg-[#0a0e17] rounded-lg p-3"><div className="text-gray-500 text-xs">Trend</div><div className={`font-bold text-sm ${volAnalysis.trend === 'accumulation' ? 'text-emerald-400' : volAnalysis.trend === 'distribution' ? 'text-red-400' : 'text-gray-400'}`}>{(volAnalysis.trend || 'N/A').toUpperCase()}</div></div>
              <div className="bg-[#0a0e17] rounded-lg p-3"><div className="text-gray-500 text-xs">Volume Ratio</div><div className="font-bold text-sm text-cyan-400">{volAnalysis.ratio || 'N/A'}x</div></div>
              <div className="bg-[#0a0e17] rounded-lg p-3"><div className="text-gray-500 text-xs">Avg Volume</div><div className="font-bold text-sm">{(volAnalysis.avgVolume || 0).toLocaleString(locale)}</div></div>
              <div className="bg-[#0a0e17] rounded-lg p-3"><div className="text-gray-500 text-xs">Recent Vol</div><div className="font-bold text-sm">{(volAnalysis.recentVolume || 0).toLocaleString(locale)}</div></div>
              <div className="bg-[#0a0e17] rounded-lg p-3"><div className="text-gray-500 text-xs">Spike</div><div className={`font-bold text-sm ${volAnalysis.volumeSpike ? 'text-yellow-400' : 'text-gray-500'}`}>{volAnalysis.volumeSpike ? '⚡ YES' : 'No'}</div></div>
            </div>
          </div>

          {/* AI Reasons */}
          <div className="bg-[#111827] rounded-xl p-4 border border-gray-800">
            <h3 className="font-semibold text-sm mb-3 flex items-center gap-2"><Target size={14} className="text-yellow-400" /> AI Analysis</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-1">
              {p.reasons?.map((reason: string, i: number) => (
                <div key={i} className="text-sm text-gray-300 flex items-start gap-2">
                  <div className={`w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 ${reason.toLowerCase().includes('bullish') || reason.toLowerCase().includes('oversold') || reason.toLowerCase().includes('golden') ? 'bg-emerald-400' : reason.toLowerCase().includes('bearish') || reason.toLowerCase().includes('overbought') || reason.toLowerCase().includes('death') ? 'bg-red-400' : 'bg-gray-400'}`} />
                  {reason}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ===== TECHNICALS TAB ===== */}
      {activeTab === 'technicals' && (
        <div className="space-y-4">
          {/* Moving Averages */}
          <div className="bg-[#111827] rounded-xl p-4 border border-gray-800">
            <h3 className="font-semibold text-sm mb-3 flex items-center gap-2"><Activity size={14} className="text-emerald-400" /> Moving Averages</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {[{l:'SMA 20',v:t.sma20},{l:'SMA 50',v:t.sma50},{l:'SMA 100',v:t.sma100},{l:'SMA 200',v:t.sma200},{l:'EMA 9',v:t.ema9},{l:'EMA 21',v:t.ema21}].map(ma => (
                <div key={ma.l} className="bg-[#0a0e17] rounded-lg p-3">
                  <div className="text-gray-500 text-xs">{ma.l}</div>
                  <div className="font-bold text-sm">{fmt(ma.v)}</div>
                  <div className={`text-[10px] font-semibold ${data.price > (ma.v || 0) ? 'text-emerald-400' : 'text-red-400'}`}>Price {data.price > (ma.v || 0) ? 'ABOVE' : 'BELOW'}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Oscillators */}
          <div className="bg-[#111827] rounded-xl p-4 border border-gray-800">
            <h3 className="font-semibold text-sm mb-3 flex items-center gap-2"><Gauge size={14} className="text-yellow-400" /> Oscillators</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="bg-[#0a0e17] rounded-lg p-3">
                <div className="text-gray-500 text-xs">RSI (14)</div>
                <div className={`font-bold text-lg ${t.rsi > 70 ? 'text-red-400' : t.rsi < 30 ? 'text-emerald-400' : 'text-gray-300'}`}>{t.rsi?.toFixed(1) || 'N/A'}</div>
                <div className="w-full h-2 bg-gray-800 rounded-full mt-1"><div className={`h-full rounded-full ${t.rsi > 70 ? 'bg-red-500' : t.rsi < 30 ? 'bg-emerald-500' : 'bg-yellow-500'}`} style={{ width: `${t.rsi || 50}%` }} /></div>
              </div>
              <div className="bg-[#0a0e17] rounded-lg p-3">
                <div className="text-gray-500 text-xs">Stochastic %K/%D</div>
                <div className={`font-bold text-lg ${t.stochasticK > 80 ? 'text-red-400' : t.stochasticK < 20 ? 'text-emerald-400' : 'text-gray-300'}`}>{t.stochasticK?.toFixed(1) || 'N/A'} / {t.stochasticD?.toFixed(1) || 'N/A'}</div>
              </div>
              <div className="bg-[#0a0e17] rounded-lg p-3">
                <div className="text-gray-500 text-xs">Williams %R</div>
                <div className={`font-bold text-lg ${t.williamsR > -20 ? 'text-red-400' : t.williamsR < -80 ? 'text-emerald-400' : 'text-gray-300'}`}>{t.williamsR?.toFixed(1) || 'N/A'}</div>
              </div>
              <div className="bg-[#0a0e17] rounded-lg p-3">
                <div className="text-gray-500 text-xs">ADX (14)</div>
                <div className={`font-bold text-lg ${t.adx > 40 ? 'text-purple-400' : t.adx > 25 ? 'text-cyan-400' : 'text-gray-400'}`}>{t.adx?.toFixed(1) || 'N/A'}</div>
              </div>
            </div>
          </div>

          {/* MACD + Bollinger + VWAP + OBV */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-[#111827] rounded-xl p-4 border border-gray-800">
              <h3 className="font-semibold text-sm mb-3">MACD</h3>
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-[#0a0e17] rounded-lg p-3"><div className="text-gray-500 text-xs">Line</div><div className={`font-bold ${t.macd > 0 ? 'text-emerald-400' : 'text-red-400'}`}>{t.macd?.toFixed(4) || 'N/A'}</div></div>
                <div className="bg-[#0a0e17] rounded-lg p-3"><div className="text-gray-500 text-xs">Signal</div><div className={`font-bold ${t.macdSignal > 0 ? 'text-emerald-400' : 'text-red-400'}`}>{t.macdSignal?.toFixed(4) || 'N/A'}</div></div>
                <div className="bg-[#0a0e17] rounded-lg p-3"><div className="text-gray-500 text-xs">Histogram</div><div className={`font-bold ${t.macdHist > 0 ? 'text-emerald-400' : 'text-red-400'}`}>{t.macdHist?.toFixed(4) || 'N/A'}</div></div>
              </div>
            </div>
            <div className="bg-[#111827] rounded-xl p-4 border border-gray-800">
              <h3 className="font-semibold text-sm mb-3">Bollinger & ATR</h3>
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-[#0a0e17] rounded-lg p-3"><div className="text-gray-500 text-xs">Upper</div><div className="font-bold text-sm text-red-400">{fmt(t.bollingerUpper)}</div></div>
                <div className="bg-[#0a0e17] rounded-lg p-3"><div className="text-gray-500 text-xs">Middle</div><div className="font-bold text-sm">{fmt(t.bollingerMiddle)}</div></div>
                <div className="bg-[#0a0e17] rounded-lg p-3"><div className="text-gray-500 text-xs">Lower</div><div className="font-bold text-sm text-emerald-400">{fmt(t.bollingerLower)}</div></div>
              </div>
              <div className="grid grid-cols-3 gap-3 mt-3">
                <div className="bg-[#0a0e17] rounded-lg p-3"><div className="text-gray-500 text-xs">Width</div><div className="font-bold text-sm">{t.bollingerWidth}%</div></div>
                <div className="bg-[#0a0e17] rounded-lg p-3"><div className="text-gray-500 text-xs">ATR</div><div className="font-bold text-sm">{fmt(t.atr)}</div></div>
                <div className="bg-[#0a0e17] rounded-lg p-3"><div className="text-gray-500 text-xs">VWAP</div><div className="font-bold text-sm text-cyan-400">{fmt(t.vwap)}</div></div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===== PATTERNS TAB ===== */}
      {activeTab === 'patterns' && (
        <div className="space-y-4">
          <div className="bg-[#111827] rounded-xl p-4 border border-gray-800">
            <h3 className="font-semibold text-sm mb-3">Detected Candlestick Patterns</h3>
            {patterns.length === 0 ? <div className="text-gray-500 text-sm py-4 text-center">No significant patterns detected</div> : (
              <div className="space-y-2">
                {patterns.map((pat: any, i: number) => (
                  <div key={i} className={`rounded-lg p-3 border ${pat.signal === 'bullish' ? 'bg-emerald-500/5 border-emerald-500/20' : pat.signal === 'bearish' ? 'bg-red-500/5 border-red-500/20' : 'bg-yellow-500/5 border-yellow-500/20'}`}>
                    <div className="flex items-center justify-between mb-1"><span className="font-bold text-sm">{pat.name}</span><SignalBadge signal={pat.signal === 'bullish' ? 'BUY' : pat.signal === 'bearish' ? 'SELL' : 'HOLD'} /></div>
                    <div className="text-xs text-gray-400">{pat.desc}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-emerald-500/10 rounded-xl p-4 border border-emerald-500/20 text-center"><div className="text-2xl font-bold text-emerald-400">{patterns.filter((p: any) => p.signal === 'bullish').length}</div><div className="text-xs text-emerald-400/70">Bullish</div></div>
            <div className="bg-red-500/10 rounded-xl p-4 border border-red-500/20 text-center"><div className="text-2xl font-bold text-red-400">{patterns.filter((p: any) => p.signal === 'bearish').length}</div><div className="text-xs text-red-400/70">Bearish</div></div>
            <div className="bg-yellow-500/10 rounded-xl p-4 border border-yellow-500/20 text-center"><div className="text-2xl font-bold text-yellow-400">{patterns.filter((p: any) => p.signal === 'neutral').length}</div><div className="text-xs text-yellow-400/70">Neutral</div></div>
          </div>
        </div>
      )}

      {/* ===== LEVELS TAB ===== */}
      {activeTab === 'levels' && (
        <div className="space-y-4">
          {/* S/R */}
          <div className="bg-[#111827] rounded-xl p-4 border border-gray-800">
            <h3 className="font-semibold text-sm mb-3 flex items-center gap-2"><Shield size={14} className="text-emerald-400" /> Support & Resistance</h3>
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div className="bg-emerald-500/10 rounded-lg p-4 border border-emerald-500/20"><div className="text-emerald-400 text-xs font-semibold mb-1">Nearest Support</div><div className="text-xl font-bold text-emerald-400">{fmt(t.support)}</div><div className="text-xs text-gray-500">{((data.price - t.support) / data.price * 100).toFixed(2)}% below</div></div>
              <div className="bg-red-500/10 rounded-lg p-4 border border-red-500/20"><div className="text-red-400 text-xs font-semibold mb-1">Nearest Resistance</div><div className="text-xl font-bold text-red-400">{fmt(t.resistance)}</div><div className="text-xs text-gray-500">{((t.resistance - data.price) / data.price * 100).toFixed(2)}% above</div></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>{(t.supportLevels || []).map((lvl: number, i: number) => <div key={i} className="flex items-center justify-between bg-[#0a0e17] rounded px-3 py-1.5 mb-1"><span className="text-xs text-gray-400">S{i+1}</span><span className="text-sm font-mono text-emerald-400">{fmt(lvl)}</span></div>)}</div>
              <div>{(t.resistanceLevels || []).map((lvl: number, i: number) => <div key={i} className="flex items-center justify-between bg-[#0a0e17] rounded px-3 py-1.5 mb-1"><span className="text-xs text-gray-400">R{i+1}</span><span className="text-sm font-mono text-red-400">{fmt(lvl)}</span></div>)}</div>
            </div>
          </div>

          {/* Fibonacci */}
          {fib.level0 != null && (
            <div className="bg-[#111827] rounded-xl p-4 border border-gray-800">
              <h3 className="font-semibold text-sm mb-3 flex items-center gap-2"><Layers size={14} className="text-purple-400" /> Fibonacci Retracement</h3>
              <div className="space-y-1.5">
                {[{l:'0% (High)',v:fib.level0,c:'text-red-400'},{l:'23.6%',v:fib.level236,c:'text-orange-400'},{l:'38.2%',v:fib.level382,c:'text-yellow-400'},{l:'50%',v:fib.level500,c:'text-cyan-400'},{l:'61.8%',v:fib.level618,c:'text-emerald-400'},{l:'78.6%',v:fib.level786,c:'text-blue-400'},{l:'100% (Low)',v:fib.level1,c:'text-emerald-400'}].map((level,i) => {
                  const isNear = Math.abs(data.price - level.v) / data.price < 0.02;
                  return <div key={i} className={`flex items-center justify-between px-3 py-1.5 rounded ${isNear ? 'bg-white/5 border border-gray-600' : 'bg-[#0a0e17]'}`}><span className="text-xs text-gray-400">{level.l}</span><span className={`text-sm font-mono font-semibold ${level.c}`}>{fmt(level.v)}</span>{isNear && <span className="text-[10px] text-yellow-400 font-bold">← NEAR</span>}</div>;
                })}
              </div>
            </div>
          )}

          {/* Pivot Points */}
          {pivots.pp != null && (
            <div className="bg-[#111827] rounded-xl p-4 border border-gray-800">
              <h3 className="font-semibold text-sm mb-3 flex items-center gap-2"><Target size={14} className="text-cyan-400" /> Pivot Points</h3>
              <div className="grid grid-cols-4 gap-2">
                {[{l:'R3',v:pivots.r3,c:'text-red-400'},{l:'R2',v:pivots.r2,c:'text-red-300'},{l:'R1',v:pivots.r1,c:'text-red-200'},{l:'PP',v:pivots.pp,c:'text-cyan-400'},{l:'S1',v:pivots.s1,c:'text-emerald-200'},{l:'S2',v:pivots.s2,c:'text-emerald-300'},{l:'S3',v:pivots.s3,c:'text-emerald-400'}].map(pp => (
                  <div key={pp.l} className="bg-[#0a0e17] rounded-lg p-2"><div className="text-gray-500 text-[10px]">{pp.l}</div><div className={`font-bold text-xs ${pp.c}`}>{fmt(pp.v)}</div></div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ===== AI PREDICTION TAB ===== */}
      {activeTab === 'prediction' && (
        <div className="space-y-4">
          {/* Main Signal */}
          <div className={`rounded-xl p-6 border-2 ${p.signal?.includes('BUY') ? 'bg-emerald-500/5 border-emerald-500/30' : p.signal?.includes('SELL') ? 'bg-red-500/5 border-red-500/30' : 'bg-yellow-500/5 border-yellow-500/30'}`}>
            <div className="text-center"><SignalBadge signal={p.signal} size="md" /><div className="text-4xl font-bold mt-3">{p.confidence}% Confidence</div>
              <div className="w-48 h-3 bg-gray-800 rounded-full mx-auto mt-2"><div className={`h-full rounded-full ${p.confidence >= 60 ? 'bg-emerald-500' : p.confidence >= 40 ? 'bg-yellow-500' : 'bg-red-500'}`} style={{ width: `${p.confidence}%` }} /></div>
            </div>
          </div>

          {/* Price Targets */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="bg-[#111827] rounded-xl p-4 border border-gray-800"><div className="text-gray-500 text-xs">Intraday Target</div><div className="text-xl font-bold text-emerald-400">{fmt(p.intradayTarget)}</div><div className="text-xs text-gray-500">{((p.intradayTarget - data.price) / data.price * 100).toFixed(2)}%</div></div>
            <div className="bg-[#111827] rounded-xl p-4 border border-gray-800"><div className="text-gray-500 text-xs">Swing Target</div><div className="text-xl font-bold text-cyan-400">{fmt(p.swingTarget)}</div><div className="text-xs text-gray-500">{((p.swingTarget - data.price) / data.price * 100).toFixed(2)}%</div></div>
            <div className="bg-[#111827] rounded-xl p-4 border border-gray-800"><div className="text-gray-500 text-xs">Stop Loss</div><div className="text-xl font-bold text-red-400">{fmt(p.stopLoss)}</div><div className="text-xs text-gray-500">{((p.stopLoss - data.price) / data.price * 100).toFixed(2)}%</div></div>
            <div className="bg-[#111827] rounded-xl p-4 border border-gray-800"><div className="text-gray-500 text-xs">Risk/Reward</div><div className="text-xl font-bold text-purple-400">{p.riskReward}:1</div><div className="text-xs text-gray-500">Risk: {p.riskLevel}</div></div>
          </div>

          {/* Reasons */}
          <div className="bg-[#111827] rounded-xl p-4 border border-gray-800">
            <h3 className="font-semibold text-sm mb-3">Detailed Analysis</h3>
            <div className="space-y-2">
              {p.reasons?.map((reason: string, i: number) => {
                const isBull = reason.toLowerCase().includes('bullish') || reason.toLowerCase().includes('oversold') || reason.toLowerCase().includes('golden') || reason.toLowerCase().includes('accumulation') || reason.toLowerCase().includes('uptrend') || reason.toLowerCase().includes('above');
                const isBear = reason.toLowerCase().includes('bearish') || reason.toLowerCase().includes('overbought') || reason.toLowerCase().includes('death') || reason.toLowerCase().includes('distribution') || reason.toLowerCase().includes('downtrend') || reason.toLowerCase().includes('below');
                return (
                  <div key={i} className={`flex items-start gap-3 p-2.5 rounded ${isBull ? 'bg-emerald-500/5' : isBear ? 'bg-red-500/5' : 'bg-gray-500/5'}`}>
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${isBull ? 'bg-emerald-500/20 text-emerald-400' : isBear ? 'bg-red-500/20 text-red-400' : 'bg-gray-500/20 text-gray-400'}`}>{isBull ? '▲' : isBear ? '▼' : '—'}</div>
                    <span className="text-sm text-gray-300">{reason}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Trading Plan */}
          <div className="bg-[#111827] rounded-xl p-4 border border-gray-800">
            <h3 className="font-semibold text-sm mb-3 flex items-center gap-2"><Zap size={14} className="text-yellow-400" /> Trading Plan</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="bg-[#0a0e17] rounded-lg p-3"><div className="text-xs text-gray-500 mb-1">Intraday</div><div className="text-sm font-semibold mb-1">{p.intradayBias === 'UP' ? 'BUY on dips' : p.intradayBias === 'DOWN' ? 'SELL on rallies' : 'Wait for clear signal'}</div><div className="text-xs text-gray-500">Entry: {fmt(data.price)} | Target: {fmt(p.intradayTarget)}</div><div className="text-xs text-red-400">SL: {fmt(p.stopLoss)}</div></div>
              <div className="bg-[#0a0e17] rounded-lg p-3"><div className="text-xs text-gray-500 mb-1">Swing Trade</div><div className="text-sm font-semibold mb-1">{p.signal?.includes('BUY') ? 'Accumulate on support' : p.signal?.includes('SELL') ? 'Exit on resistance' : 'Hold position'}</div><div className="text-xs text-gray-500">Target: {fmt(p.swingTarget)}</div><div className="text-xs text-red-400">SL: {fmt(p.stopLoss)}</div></div>
              <div className="bg-[#0a0e17] rounded-lg p-3"><div className="text-xs text-gray-500 mb-1">Position Sizing</div><div className="text-sm font-semibold mb-1">{p.riskLevel === 'HIGH' ? 'Reduce (2% risk)' : p.riskLevel === 'MEDIUM' ? 'Normal (3% risk)' : 'Full (5% risk)'}</div><div className="text-xs text-gray-500">R:R {p.riskReward}:1</div><div className="text-xs text-cyan-400">ATR: {fmt(t.atr)}</div></div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
