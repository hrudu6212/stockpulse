import { Menu, Bell, RefreshCw } from 'lucide-react';
import { useState } from 'react';

export default function Header({ onToggleSidebar }: { onToggleSidebar: () => void }) {
  const [lastUpdate, setLastUpdate] = useState(new Date());

  const handleRefresh = () => {
    setLastUpdate(new Date());
    window.location.reload();
  };

  return (
    <header className="h-14 border-b border-gray-800 bg-[#0f1629]/80 backdrop-blur-sm flex items-center justify-between px-4 shrink-0">
      <div className="flex items-center gap-3">
        <button onClick={onToggleSidebar} className="text-gray-400 hover:text-white lg:hidden">
          <Menu size={20} />
        </button>
        <div className="hidden sm:flex items-center gap-2 text-xs text-gray-500">
          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-emerald-400 font-semibold">LIVE</span>
          <span className="text-gray-700">|</span>
          <RefreshCw size={10} className="text-emerald-400" />
          <span>5s auto-refresh</span>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <button onClick={handleRefresh} className="p-2 rounded-lg hover:bg-white/5 text-gray-400 hover:text-white transition-colors" title="Refresh">
          <RefreshCw size={16} />
        </button>
        <button className="p-2 rounded-lg hover:bg-white/5 text-gray-400 hover:text-white transition-colors relative">
          <Bell size={16} />
          <div className="absolute top-1 right-1 w-2 h-2 rounded-full bg-red-500" />
        </button>
        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-emerald-400 to-cyan-500 flex items-center justify-center text-xs font-bold">U</div>
      </div>
    </header>
  );
}
