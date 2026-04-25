import { useState, useEffect, useCallback } from 'react';
import { Monitor, TrendingUp, TrendingDown, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import MiniChart from '../components/MiniChart';
import LoadingSpinner from '../components/LoadingSpinner';
import { liveFetch, REFRESH_MS } from '../lib/fetcher';

interface NasdaqStock {
  symbol: string; name: string; sector: string; price: number; prevClose: number;
  change: number; changePercent: number; high: number; low: number; volume: number;
  closes: number[]; currency: string; yahooSymbol: string;
}

export default function Nasdaq() {
  const [stocks, setStocks] = useState<NasdaqStock[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastRefresh, setLastRefresh] = useState(new Date());
  const [countdown, setCountdown] = useState(5);
  const [refreshCount, setRefreshCount] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const res = await liveFetch('/api/nasdaq');
      const d = await res.json();
      setStocks(d);
      setLastRefresh(new Date());
      if (isRefresh) setRefreshCount(c => c + 1);
    } catch (err) { console.error(err); }
    finally { setLoading(false); setRefreshing(false); }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(() => fetchData(true), REFRESH_MS);
    return () => clearInterval(interval);
  }, [fetchData]);

  useEffect(() => {
    setCountdown(5);
    const timer = setInterval(() => setCountdown(c => c > 0 ? c - 1 : 5), 1000);
    return () => clearInterval(timer);
  }, [lastRefresh]);

  if (loading) return <LoadingSpinner text="Loading NASDAQ stocks..." />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <h1 className="text-2xl font-bold flex items-center gap-2"><Monitor className="text-blue-400" /> NASDAQ Stocks</h1>
        <div className="flex items-center gap-3 text-xs text-gray-500 bg-[#111827] px-3 py-1.5 rounded-lg border border-gray-800">
          <RefreshCw size={12} className={refreshing ? 'animate-spin text-emerald-400' : 'text-emerald-400'} />
          <span className="text-emerald-400 font-semibold">LIVE</span>
          <span className="text-gray-700">|</span>
          <span>Next: <span className="text-white font-mono font-bold">{countdown}s</span></span>
          <span className="text-gray-700">|</span>
          <span>Updates: <span className="text-cyan-400 font-mono">{refreshCount}</span></span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        {stocks.map(stock => (
          <Link key={stock.symbol} to={`/stock/${stock.symbol}`} state={{ exchange: 'NASDAQ' }}
            className="bg-[#111827] rounded-xl p-4 border border-gray-800 hover:border-blue-500/30 transition-all hover:shadow-lg hover:shadow-blue-500/5">
            <div className="flex items-center justify-between mb-2">
              <div className="text-gray-500 text-xs font-mono">{stock.symbol}</div>
              <span className="text-[10px] bg-blue-500/20 text-blue-400 px-1.5 py-0.5 rounded">{stock.sector}</span>
            </div>
            <div className="font-semibold text-sm mb-2 truncate">{stock.name}</div>
            <div className="text-lg font-bold">${stock.price?.toLocaleString('en-US', { maximumFractionDigits: 2 })}</div>
            <div className={`flex items-center gap-1 text-sm mb-2 ${(stock.changePercent || 0) >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
              {(stock.changePercent || 0) >= 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
              {(stock.changePercent || 0) >= 0 ? '+' : ''}{(stock.changePercent || 0).toFixed(2)}%
            </div>
            <div className="mt-1"><MiniChart data={stock.closes || []} height={28} width={120} /></div>
            <div className="mt-2 grid grid-cols-2 gap-1 text-[10px] text-gray-500">
              <div>H: ${stock.high?.toLocaleString('en-US', { maximumFractionDigits: 2 })}</div>
              <div>L: ${stock.low?.toLocaleString('en-US', { maximumFractionDigits: 2 })}</div>
            </div>
            <div className="mt-2 text-center"><span className="text-[10px] text-emerald-400 font-semibold">Analyze →</span></div>
          </Link>
        ))}
      </div>

      <div className="bg-[#111827] rounded-xl border border-gray-800">
        <div className="p-4 border-b border-gray-800"><h2 className="font-bold text-lg">NASDAQ Comparison</h2></div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-gray-500 text-xs border-b border-gray-800">
                <th className="text-left p-3">Symbol</th><th className="text-left p-3">Name</th><th className="text-left p-3">Sector</th>
                <th className="text-right p-3">Price</th><th className="text-right p-3">Change</th><th className="text-right p-3">Change %</th>
                <th className="text-center p-3">Chart</th><th className="text-center p-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {stocks.map(stock => (
                <tr key={stock.symbol} className="border-b border-gray-800/50 hover:bg-white/5 transition-colors">
                  <td className="p-3 font-mono font-semibold text-blue-400">{stock.symbol}</td>
                  <td className="p-3 text-gray-300">{stock.name}</td>
                  <td className="p-3 text-gray-500 text-xs">{stock.sector}</td>
                  <td className="p-3 text-right font-mono">${stock.price?.toLocaleString('en-US', { maximumFractionDigits: 2 })}</td>
                  <td className={`p-3 text-right font-mono ${(stock.change || 0) >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                    {(stock.change || 0) >= 0 ? '+' : ''}{(stock.change || 0).toFixed(2)}
                  </td>
                  <td className={`p-3 text-right font-mono ${(stock.changePercent || 0) >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                    {(stock.changePercent || 0) >= 0 ? '+' : ''}{(stock.changePercent || 0).toFixed(2)}%
                  </td>
                  <td className="p-3 flex justify-center"><MiniChart data={stock.closes || []} height={24} width={60} /></td>
                  <td className="p-3 text-center">
                    <Link to={`/stock/${stock.symbol}`} state={{ exchange: 'NASDAQ' }} className="text-emerald-400 hover:text-emerald-300 text-xs font-semibold">Analyze →</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
