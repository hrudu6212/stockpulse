import { useState, useEffect, useCallback } from 'react';
import { Plus, Trash2, TrendingUp, TrendingDown, DollarSign, RefreshCw } from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner';
import SignalBadge from '../components/SignalBadge';
import { liveFetch, REFRESH_MS } from '../lib/fetcher';

interface Holding {
  id: number;
  symbol: string;
  name: string;
  quantity: number;
  buy_price: number;
  exchange: string;
  created_at: string;
}

interface LivePrice {
  price: number;
  change: number;
  changePercent: number;
}

export default function Holdings() {
  const [holdings, setHoldings] = useState<Holding[]>([]);
  const [livePrices, setLivePrices] = useState<Record<string, LivePrice>>({});
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ symbol: '', name: '', quantity: '', buy_price: '', exchange: 'NSE' });

  const fetchHoldings = useCallback(async () => {
    try {
      const res = await liveFetch('/api/portfolio');
      const data = await res.json();
      setHoldings(data);

      if (data.length > 0) {
        const symbols = data.map((h: Holding) => h.symbol + '.NS').join(',');
        const liveRes = await liveFetch(`/api/live-price?symbols=${encodeURIComponent(symbols)}`);
        const liveData = await liveRes.json();
        const mapped: Record<string, LivePrice> = {};
        Object.entries(liveData).forEach(([key, val]: [string, any]) => {
          const sym = key.replace('.NS', '');
          mapped[sym] = { price: val.price, change: val.change, changePercent: val.changePercent };
        });
        setLivePrices(mapped);
      }
    } catch (err) {
      console.error('Holdings fetch error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHoldings();
    const interval = setInterval(() => fetchHoldings(), 5000);
    return () => clearInterval(interval);
  }, [fetchHoldings]);

  const addHolding = async () => {
    if (!form.symbol || !form.quantity || !form.buy_price) return;
    await fetch('/api/portfolio', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        symbol: form.symbol.toUpperCase(),
        name: form.name || form.symbol.toUpperCase(),
        quantity: parseFloat(form.quantity),
        buy_price: parseFloat(form.buy_price),
        exchange: form.exchange
      })
    });
    setForm({ symbol: '', name: '', quantity: '', buy_price: '', exchange: 'NSE' });
    setShowAdd(false);
    fetchHoldings();
  };

  const removeHolding = async (id: number) => {
    await fetch('/api/portfolio', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id })
    });
    fetchHoldings();
  };

  if (loading) return <LoadingSpinner text="Loading portfolio..." />;

  const totalInvested = holdings.reduce((sum, h) => sum + h.buy_price * h.quantity, 0);
  const totalCurrent = holdings.reduce((sum, h) => sum + (livePrices[h.symbol]?.price || h.buy_price) * h.quantity, 0);
  const totalPnL = totalCurrent - totalInvested;
  const totalPnLPercent = totalInvested ? (totalPnL / totalInvested) * 100 : 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <h1 className="text-2xl font-bold">Portfolio Holdings</h1>
        <div className="flex items-center gap-3 text-xs text-gray-500 bg-[#111827] px-3 py-1.5 rounded-lg border border-gray-800">
          <RefreshCw size={12} className="text-emerald-400" />
          <span className="text-emerald-400 font-semibold">LIVE</span>
          <span className="text-gray-700">|</span>
          <span>5s refresh</span>
        </div>
        <button onClick={() => setShowAdd(!showAdd)} className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-white px-4 py-2 rounded-lg text-sm font-semibold transition-colors">
          <Plus size={16} /> Add Stock
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-[#111827] rounded-xl p-4 border border-gray-800">
          <div className="text-gray-400 text-xs mb-1">Total Invested</div>
          <div className="text-xl font-bold">₹{totalInvested.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</div>
        </div>
        <div className="bg-[#111827] rounded-xl p-4 border border-gray-800">
          <div className="text-gray-400 text-xs mb-1">Current Value</div>
          <div className="text-xl font-bold">₹{totalCurrent.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</div>
        </div>
        <div className="bg-[#111827] rounded-xl p-4 border border-gray-800">
          <div className="text-gray-400 text-xs mb-1">Total P&L</div>
          <div className={`text-xl font-bold flex items-center gap-1 ${totalPnL >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
            {totalPnL >= 0 ? <TrendingUp size={18} /> : <TrendingDown size={18} />}
            ₹{Math.abs(totalPnL).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
          </div>
        </div>
        <div className="bg-[#111827] rounded-xl p-4 border border-gray-800">
          <div className="text-gray-400 text-xs mb-1">Returns %</div>
          <div className={`text-xl font-bold ${totalPnLPercent >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
            {totalPnLPercent >= 0 ? '+' : ''}{totalPnLPercent.toFixed(2)}%
          </div>
        </div>
      </div>

      {/* Add Form */}
      {showAdd && (
        <div className="bg-[#111827] rounded-xl p-4 border border-emerald-500/30">
          <h3 className="font-semibold mb-3">Add New Holding</h3>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            <input placeholder="Symbol (e.g. RELIANCE)" value={form.symbol} onChange={e => setForm({ ...form, symbol: e.target.value })} className="bg-[#0a0e17] border border-gray-700 rounded-lg px-3 py-2 text-sm focus:border-emerald-500 outline-none" />
            <input placeholder="Name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="bg-[#0a0e17] border border-gray-700 rounded-lg px-3 py-2 text-sm focus:border-emerald-500 outline-none" />
            <input placeholder="Quantity" type="number" value={form.quantity} onChange={e => setForm({ ...form, quantity: e.target.value })} className="bg-[#0a0e17] border border-gray-700 rounded-lg px-3 py-2 text-sm focus:border-emerald-500 outline-none" />
            <input placeholder="Buy Price" type="number" value={form.buy_price} onChange={e => setForm({ ...form, buy_price: e.target.value })} className="bg-[#0a0e17] border border-gray-700 rounded-lg px-3 py-2 text-sm focus:border-emerald-500 outline-none" />
            <button onClick={addHolding} className="bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg px-4 py-2 text-sm font-semibold transition-colors">Add</button>
          </div>
        </div>
      )}

      {/* Holdings Table */}
      <div className="bg-[#111827] rounded-xl border border-gray-800">
        <div className="p-4 border-b border-gray-800">
          <h2 className="font-bold">Your Holdings ({holdings.length})</h2>
        </div>
        {holdings.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            <DollarSign size={40} className="mx-auto mb-2 opacity-30" />
            <p>No holdings yet. Add your first stock!</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-gray-500 text-xs border-b border-gray-800">
                  <th className="text-left p-3">Stock</th>
                  <th className="text-right p-3">Qty</th>
                  <th className="text-right p-3">Avg Price</th>
                  <th className="text-right p-3">Current</th>
                  <th className="text-right p-3">Invested</th>
                  <th className="text-right p-3">Current Val</th>
                  <th className="text-right p-3">P&L</th>
                  <th className="text-right p-3">P&L %</th>
                  <th className="text-center p-3">Advice</th>
                  <th className="p-3"></th>
                </tr>
              </thead>
              <tbody>
                {holdings.map(h => {
                  const live = livePrices[h.symbol];
                  const currentPrice = live?.price || h.buy_price;
                  const invested = h.buy_price * h.quantity;
                  const currentVal = currentPrice * h.quantity;
                  const pnl = currentVal - invested;
                  const pnlPercent = invested ? (pnl / invested) * 100 : 0;
                  const advice = pnlPercent > 10 ? 'HOLD' : pnlPercent > 0 ? 'BUY_MORE' : pnlPercent > -5 ? 'HOLD' : pnlPercent > -15 ? 'EXIT_PARTIAL' : 'EXIT';
                  return (
                    <tr key={h.id} className="border-b border-gray-800/50 hover:bg-white/5 transition-colors">
                      <td className="p-3">
                        <div className="font-mono font-semibold text-emerald-400">{h.symbol}</div>
                        <div className="text-gray-500 text-xs">{h.name}</div>
                      </td>
                      <td className="p-3 text-right font-mono">{h.quantity}</td>
                      <td className="p-3 text-right font-mono">₹{h.buy_price.toLocaleString('en-IN')}</td>
                      <td className="p-3 text-right font-mono">₹{currentPrice.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</td>
                      <td className="p-3 text-right font-mono">₹{invested.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</td>
                      <td className="p-3 text-right font-mono">₹{currentVal.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</td>
                      <td className={`p-3 text-right font-mono font-semibold ${pnl >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                        {pnl >= 0 ? '+' : ''}₹{Math.abs(pnl).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                      </td>
                      <td className={`p-3 text-right font-mono font-semibold ${pnlPercent >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                        {pnlPercent >= 0 ? '+' : ''}{pnlPercent.toFixed(2)}%
                      </td>
                      <td className="p-3 text-center">
                        <SignalBadge signal={advice} />
                      </td>
                      <td className="p-3">
                        <button onClick={() => removeHolding(h.id)} className="text-gray-600 hover:text-red-400 transition-colors">
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}