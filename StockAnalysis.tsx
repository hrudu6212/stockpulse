import { useState, useEffect, useCallback, useRef } from 'react';
import { Search, Filter, RefreshCw } from 'lucide-react';
import MiniChart from '../components/MiniChart';
import LoadingSpinner from '../components/LoadingSpinner';
import { liveFetch, REFRESH_MS } from '../lib/fetcher';

interface Stock {
  id: number;
  symbol: string;
  name: string;
  sector: string;
  market_cap_rank: number;
}

interface LivePrice {
  price: number;
  change: number;
  changePercent: number;
  closes: number[];
}

export default function StockAnalysis() {
  const [stocks, setStocks] = useState<Stock[]>([]);
  const [livePrices, setLivePrices] = useState<Record<string, LivePrice>>({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sectorFilter, setSectorFilter] = useState('');
  const [sectors, setSectors] = useState<string[]>([]);
  const [page, setPage] = useState(0);
  const PAGE_SIZE = 50;
  const stocksCache = useRef<Stock[]>([]);

  useEffect(() => {
    fetch('/api/sectors').then(r => r.json()).then(setSectors).catch(() => {});
  }, []);

  const fetchStocks = useCallback(async (s: string, sec: string, p: number) => {
    try {
      let url = `/api/stocks?limit=${PAGE_SIZE}&offset=${p * PAGE_SIZE}`;
      if (s) url += `&search=${encodeURIComponent(s)}`;
      if (sec) url += `&sector=${encodeURIComponent(sec)}`;
      const res = await liveFetch(url);
      const data = await res.json();
      setStocks(data);
      stocksCache.current = data;

      if (data.length > 0) {
        const symbols = data.map((st: Stock) => st.symbol + '.NS').join(',');
        const liveRes = await liveFetch(`/api/live-price?symbols=${encodeURIComponent(symbols)}`);
        const liveData = await liveRes.json();
        const mapped: Record<string, LivePrice> = {};
        Object.entries(liveData).forEach(([key, val]: [string, any]) => {
          const sym = key.replace('.NS', '');
          mapped[sym] = { price: val.price, change: val.change, changePercent: val.changePercent, closes: val.closes || [] };
        });
        setLivePrices(mapped);
      }
    } catch (err) {
      console.error('Stock analysis fetch error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  // Auto-refresh live prices every 5s
  useEffect(() => {
    if (stocksCache.current.length === 0) return;
    const refreshLive = async () => {
      try {
        const symbols = stocksCache.current.map((st: Stock) => st.symbol + '.NS').join(',');
        const liveRes = await liveFetch(`/api/live-price?symbols=${encodeURIComponent(symbols)}`);
        const liveData = await liveRes.json();
        const mapped: Record<string, LivePrice> = {};
        Object.entries(liveData).forEach(([key, val]: [string, any]) => {
          const sym = key.replace('.NS', '');
          mapped[sym] = { price: val.price, change: val.change, changePercent: val.changePercent, closes: val.closes || [] };
        });
        setLivePrices(mapped);
      } catch {}
    };
    const interval = setInterval(refreshLive, 5000);
    return () => clearInterval(interval);
  }, [stocks]);

  useEffect(() => { fetchStocks(search, sectorFilter, page); }, []);

  const handleSearch = () => {
    setPage(0);
    fetchStocks(search, sectorFilter, 0);
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold flex items-center gap-2"><Search className="text-cyan-400" /> Stock Analysis</h1>
      <div className="flex items-center gap-3 text-xs text-gray-500 bg-[#111827] px-3 py-1.5 rounded-lg border border-gray-800">
        <RefreshCw size={12} className="text-emerald-400" />
        <span className="text-emerald-400 font-semibold">LIVE</span>
        <span className="text-gray-700">|</span>
        <span>5s refresh</span>
      </div>

      {/* Search & Filter */}
      <div className="bg-[#111827] rounded-xl p-4 border border-gray-800">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="md:col-span-2 relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
            <input
              placeholder="Search by name or symbol..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSearch()}
              className="w-full bg-[#0a0e17] border border-gray-700 rounded-lg pl-10 pr-3 py-2 text-sm focus:border-emerald-500 outline-none"
            />
          </div>
          <select value={sectorFilter} onChange={e => setSectorFilter(e.target.value)} className="bg-[#0a0e17] border border-gray-700 rounded-lg px-3 py-2 text-sm focus:border-emerald-500 outline-none">
            <option value="">All Sectors</option>
            {sectors.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <button onClick={handleSearch} className="bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg px-4 py-2 text-sm font-semibold transition-colors flex items-center justify-center gap-2">
            <Filter size={14} /> Search
          </button>
        </div>
      </div>

      {loading ? <LoadingSpinner text="Loading stocks..." /> : (
        <>
          <div className="bg-[#111827] rounded-xl border border-gray-800">
            <div className="p-4 border-b border-gray-800 flex items-center justify-between">
              <h2 className="font-bold">{stocks.length} Stocks Found</h2>
              <div className="flex gap-2">
                <button onClick={() => { setPage(Math.max(0, page - 1)); fetchStocks(search, sectorFilter, Math.max(0, page - 1)); }} disabled={page === 0} className="px-3 py-1 rounded bg-gray-800 text-sm disabled:opacity-30">← Prev</button>
                <span className="px-3 py-1 text-gray-400 text-sm">Page {page + 1}</span>
                <button onClick={() => { setPage(page + 1); fetchStocks(search, sectorFilter, page + 1); }} disabled={stocks.length < PAGE_SIZE} className="px-3 py-1 rounded bg-gray-800 text-sm disabled:opacity-30">Next →</button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-gray-500 text-xs border-b border-gray-800">
                    <th className="text-left p-3">#</th>
                    <th className="text-left p-3">Symbol</th>
                    <th className="text-left p-3">Name</th>
                    <th className="text-left p-3">Sector</th>
                    <th className="text-right p-3">Price</th>
                    <th className="text-right p-3">Change</th>
                    <th className="text-right p-3">Change %</th>
                    <th className="text-center p-3">Chart</th>
                    <th className="text-center p-3">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {stocks.map((stock, i) => {
                    const live = livePrices[stock.symbol];
                    return (
                      <tr key={stock.id} className="border-b border-gray-800/50 hover:bg-white/5 transition-colors">
                        <td className="p-3 text-gray-500">{page * PAGE_SIZE + i + 1}</td>
                        <td className="p-3 font-mono font-semibold text-emerald-400">{stock.symbol}</td>
                        <td className="p-3 text-gray-300 max-w-[200px] truncate">{stock.name}</td>
                        <td className="p-3 text-gray-500 text-xs">{stock.sector}</td>
                        <td className="p-3 text-right font-mono">₹{(live?.price || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}</td>
                        <td className={`p-3 text-right font-mono ${(live?.change || 0) >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                          {(live?.change || 0) >= 0 ? '+' : ''}{(live?.change || 0).toFixed(2)}
                        </td>
                        <td className={`p-3 text-right font-mono ${(live?.changePercent || 0) >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                          {(live?.changePercent || 0) >= 0 ? '+' : ''}{(live?.changePercent || 0).toFixed(2)}%
                        </td>
                        <td className="p-3 flex justify-center">
                          <MiniChart data={live?.closes || []} height={24} width={60} />
                        </td>
                        <td className="p-3 text-center">
                          <a href={`/stock/${stock.symbol}`} className="text-emerald-400 hover:text-emerald-300 text-xs font-semibold">Analyze →</a>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}