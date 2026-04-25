import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard, Briefcase, Zap, TrendingUp,
  Search, Rocket, Bitcoin, Monitor, Bell, RefreshCw, Settings
} from 'lucide-react';

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Overview' },
  { to: '/holdings', icon: Briefcase, label: 'Holdings' },
  { to: '/intraday', icon: Zap, label: 'Intraday' },
  { to: '/longterm', icon: TrendingUp, label: 'Long Term' },
  { to: '/analysis', icon: Search, label: 'Analysis' },
  { to: '/ipo', icon: Rocket, label: 'IPO' },
  { to: '/crypto', icon: Bitcoin, label: 'Crypto' },
  { to: '/nasdaq', icon: Monitor, label: 'NASDAQ' },
];

export default function TopNav() {
  return (
    <header className="bg-[#0a0e17]/80 backdrop-blur-2xl border-b border-white/[0.08] shrink-0 relative z-50">
      <div className="absolute inset-x-0 -bottom-[1px] h-[1px] bg-gradient-to-r from-transparent via-emerald-500/20 to-transparent"></div>
      
      {/* Top bar: Logo + actions */}
      <div className="flex items-center justify-between px-6 h-16">
        <div className="flex items-center gap-5">
          {/* Logo */}
          <div className="relative group cursor-pointer flex shrink-0">
            <div className="absolute inset-0 bg-gradient-to-br from-emerald-400 via-teal-500 to-cyan-500 rounded-xl blur-md opacity-40 group-hover:opacity-70 transition duration-500"></div>
            <div className="relative w-11 h-11 rounded-xl bg-gradient-to-br from-[#0f172a] to-[#1e293b] flex items-center justify-center border border-white/10 shadow-xl group-hover:scale-[1.02] transition duration-300">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="url(#gradient)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <defs>
                  <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#34d399" />
                    <stop offset="50%" stopColor="#14b8a6" />
                    <stop offset="100%" stopColor="#06b6d4" />
                  </linearGradient>
                </defs>
                <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
                <polyline points="16 7 22 7 22 13" />
              </svg>
            </div>
          </div>
          <div className="hidden sm:block">
            <h1 className="text-2xl font-black tracking-tight text-white drop-shadow-sm flex items-center gap-2">
              StockPulse
            </h1>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <p className="text-[10px] text-emerald-400 font-bold tracking-widest uppercase">Live Market • India</p>
            </div>
          </div>
        </div>

        {/* Right actions */}
        <div className="flex items-center gap-3 sm:gap-4">
          {/* Status Indicator */}
          <div className="hidden lg:flex items-center gap-2.5 text-xs bg-[#111827]/80 hover:bg-[#111827] transition-colors px-3 py-1.5 rounded-full border border-white/5 backdrop-blur-md cursor-default shadow-inner">
            <RefreshCw size={12} className="text-gray-400 animate-[spin_4s_linear_infinite]" />
            <span className="text-gray-300 font-medium tracking-wide">Syncing</span>
            <span className="text-gray-600">|</span>
            <span className="text-emerald-400 font-mono font-medium tracking-wider">Live</span>
          </div>

          <div className="flex items-center gap-1">
            <button className="p-2 rounded-full hover:bg-white/10 text-gray-400 hover:text-white transition-all relative group">
              <Search size={18} className="group-hover:scale-110 transition-transform" />
            </button>
            <button className="p-2 rounded-full hover:bg-white/10 text-gray-400 hover:text-white transition-all relative group">
              <Settings size={18} className="group-hover:rotate-90 transition-transform duration-500" />
            </button>
            <button className="p-2 rounded-full hover:bg-white/10 text-gray-400 hover:text-white transition-all relative group">
              <Bell size={18} className="group-hover:scale-110 transition-transform origin-top" />
              <div className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500 border-[1.5px] border-[#0a0e17]" />
            </button>
          </div>

          {/* User Profile */}
          <div className="h-8 w-[1px] bg-white/10 mx-1 hidden sm:block"></div>
          
          <button className="flex items-center gap-2.5 hover:bg-white/[0.04] p-1.5 pr-3 rounded-full transition-colors border border-transparent hover:border-white/10">
            <div className="relative w-8 h-8 rounded-full bg-gradient-to-tr from-emerald-500 to-cyan-500 p-[2px] shrink-0">
              <div className="w-full h-full rounded-full bg-[#0a0e17] flex items-center justify-center overflow-hidden text-xs font-bold text-emerald-400">
                AK
              </div>
            </div>
            <div className="hidden md:block text-left">
              <p className="text-sm font-bold text-gray-200 leading-tight">Ashvini K.</p>
              <p className="text-[10px] text-emerald-400/80 font-semibold tracking-wide uppercase">Pro Member</p>
            </div>
          </button>
        </div>
      </div>

      {/* Navigation tabs */}
      <div className="px-2 sm:px-6 mt-1">
        <nav className="flex items-center gap-1 overflow-x-auto scrollbar-hide pb-0">
          {navItems.map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `relative flex items-center gap-2 px-4 py-3 text-sm font-semibold whitespace-nowrap transition-all duration-300 group rounded-t-lg ${
                  isActive
                    ? 'text-white bg-white/[0.03]'
                    : 'text-gray-400 hover:text-gray-100 hover:bg-white/[0.02]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <item.icon 
                    size={16} 
                    className={`transition-colors ${isActive ? 'text-emerald-400' : 'text-gray-500 group-hover:text-gray-300'}`}
                  />
                  <span>{item.label}</span>
                  {/* Active Indicator Line */}
                  {isActive && (
                    <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-emerald-400 to-cyan-400 shadow-[0_-2px_10px_rgba(52,211,153,0.4)]"></div>
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </div>
    </header>
  );
}
