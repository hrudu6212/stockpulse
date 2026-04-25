import { useState, useEffect } from 'react';
import { Rocket, Calendar, TrendingUp, BarChart3 } from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner';
import SignalBadge from '../components/SignalBadge';

interface IPO {
  id: number;
  name: string;
  symbol: string;
  status: string;
  open_date: string;
  close_date: string;
  price_band_low: number;
  price_band_high: number;
  lot_size: number;
  issue_size: string;
  gmp: number;
  expected_listing: number;
  subscription_ratio: string;
  rating: string;
  sector: string;
}

export default function IPOAnalysis() {
  const [ipos, setIpos] = useState<IPO[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    const url = filter === 'all' ? '/api/ipos' : `/api/ipos?status=${filter}`;
    fetch(url)
      .then(r => r.json())
      .then(setIpos)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [filter]);

  if (loading) return <LoadingSpinner text="Loading IPO data..." />;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold flex items-center gap-2"><Rocket className="text-purple-400" /> IPO Analysis</h1>

      {/* Filter */}
      <div className="flex gap-2">
        {['all', 'live', 'upcoming', 'listed'].map(f => (
          <button key={f} onClick={() => setFilter(f)} className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
            filter === f ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30' : 'bg-gray-800 text-gray-400 border border-gray-700'
          }`}>{f.charAt(0).toUpperCase() + f.slice(1)}</button>
        ))}
      </div>

      {/* IPO Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {ipos.map(ipo => (
          <div key={ipo.id} className="bg-[#111827] rounded-xl p-5 border border-gray-800 hover:border-purple-500/30 transition-colors">
            <div className="flex items-start justify-between mb-3">
              <div>
                <h3 className="font-bold text-lg">{ipo.name}</h3>
                <div className="text-gray-500 text-xs font-mono">{ipo.symbol}</div>
              </div>
              <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                ipo.status === 'live' ? 'bg-emerald-500/20 text-emerald-400' :
                ipo.status === 'upcoming' ? 'bg-yellow-500/20 text-yellow-400' :
                'bg-blue-500/20 text-blue-400'
              }`}>{ipo.status.toUpperCase()}</span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs mb-3">
              <div className="bg-[#0a0e17] rounded-lg p-2">
                <div className="text-gray-500">Price Band</div>
                <div className="font-semibold">₹{ipo.price_band_low} - ₹{ipo.price_band_high}</div>
              </div>
              <div className="bg-[#0a0e17] rounded-lg p-2">
                <div className="text-gray-500">Lot Size</div>
                <div className="font-semibold">{ipo.lot_size} shares</div>
              </div>
              <div className="bg-[#0a0e17] rounded-lg p-2">
                <div className="text-gray-500">Issue Size</div>
                <div className="font-semibold">₹{ipo.issue_size}</div>
              </div>
              <div className="bg-[#0a0e17] rounded-lg p-2">
                <div className="text-gray-500">Sector</div>
                <div className="font-semibold">{ipo.sector}</div>
              </div>
            </div>

            {/* GMP & Listing */}
            <div className="grid grid-cols-2 gap-2 text-xs mb-3">
              <div className="bg-emerald-500/10 rounded-lg p-2 border border-emerald-500/20">
                <div className="text-emerald-400">GMP</div>
                <div className="font-bold text-emerald-400 text-lg">₹{ipo.gmp}</div>
                <div className="text-emerald-400/70">{((ipo.gmp / ipo.price_band_high) * 100).toFixed(1)}% premium</div>
              </div>
              <div className="bg-cyan-500/10 rounded-lg p-2 border border-cyan-500/20">
                <div className="text-cyan-400">Expected Listing</div>
                <div className="font-bold text-cyan-400 text-lg">₹{ipo.expected_listing}</div>
                <div className="text-cyan-400/70">{((ipo.expected_listing - ipo.price_band_high) / ipo.price_band_high * 100).toFixed(1)}% gain</div>
              </div>
            </div>

            {/* Dates & Rating */}
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-1 text-gray-500">
                <Calendar size={12} />
                {ipo.open_date} - {ipo.close_date}
              </div>
              <SignalBadge signal={ipo.rating === 'strong_buy' ? 'STRONG_BUY' : ipo.rating === 'buy' ? 'BUY' : ipo.rating === 'hold' ? 'HOLD' : 'SELL'} />
            </div>

            {ipo.subscription_ratio && (
              <div className="mt-2 flex items-center gap-1 text-xs text-gray-400">
                <BarChart3 size={12} /> Subscription: {ipo.subscription_ratio}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}