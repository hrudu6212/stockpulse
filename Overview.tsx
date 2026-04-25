import { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import { TrendingUp, TrendingDown, Activity, BarChart3, Zap, Bitcoin, Monitor, RefreshCw, Search, ChevronLeft, ChevronRight } from 'lucide-react';
import MiniChart from '../components/MiniChart';
import LoadingSpinner from '../components/LoadingSpinner';
import { liveFetch, REFRESH_MS } from '../lib/fetcher';

interface IndexData { symbol: string; price: number; prevClose: number; change: number; changePercent: number; high: number; low: number; timestamps: number[]; closes: number[]; }
interface MarketOverview { nifty50: IndexData | null; sensex: IndexData | null; bankNifty: IndexData | null; niftyIT: IndexData | null; niftyPharma: IndexData | null; niftyAuto: IndexData | null; btcInr: IndexData | null; nasdaq: IndexData | null; sp500: IndexData | null; marketSentiment: string; lastUpdated: string; }
interface StockRow { id: number; symbol: string; name: string; sector: string; market_cap_rank: number; }
interface LivePrice { symbol: string; price: number; change: number; changePercent: number; closes: number[]; }

const PAGE_SIZE = 40;

export default function Overview() {
  const [market, setMarket] = useState<MarketOverview | null>(null);
  const [allStocks, setAllStocks] = useState<StockRow[]>([]);
  const [livePrices, setLivePrices] = useState<Record<string, LivePrice>>({});
  const [loading, setLoading] = useState(true);
  const [lastRefresh, setLastRefresh] = useState(new Date());
  const [countdown, setCountdown] = useState(5);
  const [refreshCount, setRefreshCount] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState('');
  const [sectorFilter, setSectorFilter] = useState('');
  const [sectors, setSectors] = useState<string[]>([]);
  const stocksRef = useRef<StockRow[]>([]);

  const fetchMarket = useCallback(async () => {
    try { const res = await liveFetch('/api/market-overview'); setMarket(await res.json()); } catch (e) { console.error(e); }
  }, []);

  const fetchStocks = useCallback(async () => {
    try {
      const secRes = await liveFetch('/api/sectors'); setSectors(await secRes.json());
      let all: StockRow[] = []; let offset = 0;
      while (true) {
        const res = await liveFetch(`/api/stocks?limit=100&offset=${offset}`);
        const batch = await res.json();
        if (!batch.length) break;
        all = [...all, ...batch]; offset += 100;
        if (batch.length < 100) break;
      }
      stocksRef.current = all; setAllStocks(all);
    } catch (e) { console.error(e); }
  }, []);

  const fetchLivePrices = useCallback(async (symbols: string[]) => {
    if (!symbols.length) return;
    try {
      const res = await liveFetch(`/api/live-price?symbols=${encodeURIComponent(symbols.join(','))}`);
      const d = await res.json();
      const mapped: Record<string, LivePrice> = {};
      Object.entries(d).forEach(([key, val]: [string, any]) => {
        mapped[key.replace('.NS', '')] = { symbol: key.replace('.NS', ''), price: val.price, change: val.change, changePercent: val.changePercent, closes: val.closes || [] };
      });
      setLivePrices(prev => ({ ...prev, ...mapped }));
    } catch (e) { console.error(e); }
  }, []);

  useEffect(() => {
    (async () => { setLoading(true); await Promise.all([fetchMarket(), fetchStocks()]); setLoading(false); })();
  }, [fetchMarket, fetchStocks]);

  useEffect(() => {
    const visible = getFilteredStocks();
    const syms = visible.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE).map(s => s.symbol + '.NS');
    if (syms.length) fetchLivePrices(syms);
    const interval = setInterval(() => {
      setRefreshing(true);
      const syms2 = getFilteredStocks().slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE).map(s => s.symbol + '.NS');
      Promise.all([fetchMarket(), fetchLivePrices(syms2)]).then(() => { setLastRefresh(new Date()); setRefreshCount(c => c + 1); setRefreshing(false); });
    }, REFRESH_MS);
    return () => clearInterval(interval);
  }, [page, search, sectorFilter, allStocks.length]);

  useEffect(() => { setCountdown(5); const t = setInterval(() => setCountdown(c => c > 0 ? c - 1 : 5), 1000); return () => clearInterval(t); }, [lastRefresh]);

  const getFilteredStocks = () => {
    let filtered = allStocks;
    if (search) filtered = filtered.filter(s => s.symbol.toLowerCase().includes(search.toLowerCase()) || s.name.toLowerCase().includes(search.toLowerCase()));
    if (sectorFilter) filtered = filtered.filter(s => s.sector === sectorFilter);
    return filtered;
  };

  const filtered = getFilteredStocks();
  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const pageStocks = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  if (loading) return <LoadingSpinner text="Loading market data..." />;

  const indices = [
    { label: 'NIFTY 50', data: market?.nifty50, icon: BarChart3 },
    { label: 'SENSEX', data: market?.sensex, icon: BarChart3 },
    { label: 'BANK NIFTY', data: market?.bankNifty, icon: BarChart3 },
    { label: 'NIFTY IT', data: market?.niftyIT, icon: Activity },
    { label: 'NIFTY PHARMA', data: market?.niftyPharma, icon: Activity },
    { label: 'NIFTY AUTO', data: market?.niftyAuto, icon: Activity },
  ];

  const globalIndices = [
    { label: 'BTC/INR', data: market?.btcInr, icon: Bitcoin, link: '/crypto' },
    { label: 'NASDAQ', data: market?.nasdaq, icon: Monitor, link: '/nasdaq' },
    { label: 'S&P 500', data: market?.sp500, icon: Monitor, link: '/nasdaq' },
  ];

  return (
    <div className="space-y-5">
      {/* Sentiment + Live Status */}
      <div className="flex items-center gap-4 flex-wrap">
        <h1 className="text-2xl font-bold">Market Overview</h1>
        <div className={`px-3 py-1 rounded-full text-sm font-bold ${market?.marketSentiment === 'BULLISH' ? 'bg-emerald-500/20 text-emerald-400' : market?.marketSentiment === 'BEARISH' ? 'bg-red-500/20 text-red-400' : 'bg-yellow-500/20 text-yellow-400'}`}>
          {market?.marketSentiment === 'BULLISH' ? '🐂 BULLISH' : market?.marketSentiment === 'BEARISH' ? '🐻 BEARISH' : '⚖️ NEUTRAL'}
        </div>
        <div className="flex items-center gap-3 text-xs text-gray-500 ml-auto bg-[#111827] px-3 py-1.5 rounded-lg border border-gray-800">
          <RefreshCw size={12} className={refreshing ? 'animate-spin text-emerald-400' : 'text-emerald-400'} />
          <span className="text-emerald-400 font-semibold">LIVE</span>
          <span className="text-gray-700">|</span>
          <span>Next: <span className="text-white font-mono font-bold">{countdown}s</span></span>
          <span className="text-gray-700">|</span>
          <span>Updates: <span className="text-cyan-400 font-mono">{refreshCount}</span></span>
        </div>
      </div>

      {/* Indices Strip */}
      <div className="grid grid-cols-3 md:grid-cols-6 lg:grid-cols-9 gap-2">
        {indices.map(idx => (
          <div key={idx.label} className="bg-[#111827] rounded-lg p-2.5 border border-gray-800">
            <div className="flex items-center gap-1 text-gray-500 text-[10px] mb-0.5"><idx.icon size={10} />{idx.label}</div>
            {idx.data ? (<>
              <div className="text-sm font-bold">{idx.data.price?.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</div>
              <div className={`flex items-center gap-0.5 text-xs ${idx.data.changePercent >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                {idx.data.changePercent >= 0 ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
                {idx.data.changePercent >= 0 ? '+' : ''}{idx.data.changePercent.toFixed(2)}%
              </div>
            </>) : <div className="text-gray-600 text-xs">N/A</div>}
          </div>
        ))}
        {globalIndices.map(idx => (
          <Link key={idx.label} to={idx.link || '/'} className="bg-[#111827] rounded-lg p-2.5 border border-gray-800 hover:border-emerald-500/30 transition-colors">
            <div className="flex items-center gap-1 text-gray-500 text-[10px] mb-0.5"><idx.icon size={10} />{idx.label}</div>
            {idx.data ? (<>
              <div className="text-sm font-bold">{idx.data.price?.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</div>
              <div className={`flex items-center gap-0.5 text-xs ${idx.data.changePercent >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                {idx.data.changePercent >= 0 ? '+' : ''}{idx.data.changePercent.toFixed(2)}%
              </div>
            </>) : <div className="text-gray-600 text-xs">N/A</div>}
          </Link>
        ))}
      </div>

      {/* Stock Cards Section */}
      <div className="bg-[#0f1629]/50 rounded-2xl border border-gray-800/40">
        {/* Search & Filter */}
        <div className="p-4 border-b border-gray-800/40 flex flex-col md:flex-row gap-3 items-start md:items-center justify-between">
          <h2 className="font-bold text-xl">All Indian Stocks <span className="text-gray-500 text-sm font-normal">({filtered.length})</span></h2>
          <div className="flex flex-wrap gap-2 items-center">
            <div className="relative">
              <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-500" />
              <input placeholder="Search stock..." value={search} onChange={e => { setSearch(e.target.value); setPage(0); }}
                className="bg-[#0a0e17] border border-gray-700 rounded-lg pl-8 pr-3 py-2 text-sm focus:border-emerald-500 outline-none w-48" />
            </div>
            <select value={sectorFilter} onChange={e => { setSectorFilter(e.target.value); setPage(0); }}
              className="bg-[#0a0e17] border border-gray-700 rounded-lg px-3 py-2 text-sm focus:border-emerald-500 outline-none">
              <option value="">All Sectors</option>
              {sectors.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        </div>

        {/* BIGGER Cards Grid */}
        <div className="p-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {pageStocks.map(stock => {
            const live = livePrices[stock.symbol];
            const pct = live?.changePercent || 0;
            const isUp = pct >= 0;
            return (
              <Link key={stock.id} to={`/stock/${stock.symbol}`}
                className={`bg-[#111827] rounded-xl p-5 border-2 transition-all hover:shadow-xl cursor-pointer group hover:-translate-y-0.5 ${isUp ? 'border-emerald-500/20 hover:border-emerald-500/50 hover:shadow-emerald-500/5' : 'border-red-500/20 hover:border-red-500/50 hover:shadow-red-500/5'}`}>
                {/* Top: Symbol + Change Badge */}
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <div className="font-mono font-black text-lg text-emerald-400 group-hover:text-emerald-300">{stock.symbol}</div>
                    <div className="text-xs text-gray-500 truncate max-w-[140px]">{stock.name}</div>
                  </div>
                  <div className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-sm font-bold ${isUp ? 'bg-emerald-500/15 text-emerald-400' : 'bg-red-500/15 text-red-400'}`}>
                    {isUp ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                    {isUp ? '+' : ''}{pct.toFixed(2)}%
                  </div>
                </div>

                {/* Price */}
                <div className="text-2xl font-bold mb-2">
                  ₹{(live?.price || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                </div>

                {/* Mini Chart */}
                <div className="h-12 mb-3">
                  <MiniChart data={live?.closes || []} height={48} width={200} />
                </div>

                {/* Sector Tag */}
                <div className="flex items-center justify-between">
                  <span className="text-[11px] bg-gray-800/80 text-gray-400 px-2.5 py-1 rounded-md font-medium">{stock.sector}</span>
                  <span className="text-[11px] text-gray-600 font-mono">#{stock.market_cap_rank}</span>
                </div>
              </Link>
            );
          })}
        </div>

        {/* Pagination */}
        <div className="px-4 py-3 border-t border-gray-800/40 flex items-center justify-between">
          <div className="text-xs text-gray-500">
            Showing {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, filtered.length)} of {filtered.length} stocks
          </div>
          <div className="flex items-center gap-1.5">
            <button onClick={() => setPage(p => Math.max(0, p - 1))} disabled={page === 0}
              className="p-2 rounded-lg bg-gray-800 disabled:opacity-30 text-gray-400 hover:text-white transition-colors"><ChevronLeft size={16} /></button>
            {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
              let pn: number;
              if (totalPages <= 7) pn = i;
              else if (page < 3) pn = i;
              else if (page > totalPages - 4) pn = totalPages - 7 + i;
              else pn = page - 3 + i;
              return (
                <button key={pn} onClick={() => setPage(pn)}
                  className={`min-w-[36px] h-9 rounded-lg text-sm font-semibold transition-all ${page === pn ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-gray-800 text-gray-400 hover:text-white'}`}>
                  {pn + 1}
                </button>
              );
            })}
            <button onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))} disabled={page >= totalPages - 1}
              className="p-2 rounded-lg bg-gray-800 disabled:opacity-30 text-gray-400 hover:text-white transition-colors"><ChevronRight size={16} /></button>
          </div>
        </div>
      </div>
    </div>
  );
}
