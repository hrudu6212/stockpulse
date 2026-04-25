import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard, Briefcase, Zap, TrendingUp,
  Search, Rocket, Bitcoin, Monitor, ChevronLeft, ChevronRight
} from 'lucide-react';

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Overview', desc: 'Market indices & top stocks' },
  { to: '/holdings', icon: Briefcase, label: 'Holdings', desc: 'Portfolio tracker' },
  { to: '/intraday', icon: Zap, label: 'Intraday', desc: 'Day trading predictions' },
  { to: '/longterm', icon: TrendingUp, label: 'Long Term', desc: 'Investment predictions' },
  { to: '/analysis', icon: Search, label: 'Analysis', desc: '500+ stock browser' },
  { to: '/ipo', icon: Rocket, label: 'IPO', desc: 'IPO analysis & GMP' },
  { to: '/crypto', icon: Bitcoin, label: 'Crypto', desc: 'Bitcoin live' },
  { to: '/nasdaq', icon: Monitor, label: 'NASDAQ', desc: 'US tech stocks' },
];

export default function Sidebar({ open, onToggle }: { open: boolean; onToggle: () => void }) {
  return (
    <aside className={`${open ? 'w-60' : 'w-16'} transition-all duration-300 bg-gradient-to-b from-[#0c1222] to-[#0a0e17] border-r border-gray-800/50 flex flex-col shrink-0`}>
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 h-16 border-b border-gray-800/50">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500 flex items-center justify-center font-black text-sm shadow-lg shadow-emerald-500/20">SP</div>
        {open && (
          <div>
            <span className="font-bold text-lg bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent">StockPulse</span>
            <div className="text-[9px] text-gray-600 -mt-0.5">India Edition</div>
          </div>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 py-3 space-y-0.5 px-2 overflow-y-auto">
        {navItems.map(item => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all text-sm font-medium group ${
                isActive
                  ? 'bg-gradient-to-r from-emerald-500/15 to-cyan-500/10 text-emerald-400 shadow-sm shadow-emerald-500/5'
                  : 'text-gray-500 hover:text-gray-200 hover:bg-white/[0.03]'
              }`
            }
          >
            <item.icon size={18} className="shrink-0" />
            {open && (
              <div className="min-w-0">
                <div className="leading-tight">{item.label}</div>
                <div className="text-[10px] text-gray-600 group-hover:text-gray-500 truncate">{item.desc}</div>
              </div>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Toggle */}
      <button
        onClick={onToggle}
        className="p-3 border-t border-gray-800/50 text-gray-600 hover:text-white transition-colors flex items-center justify-center"
      >
        {open ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
      </button>
    </aside>
  );
}
