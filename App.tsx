import { BrowserRouter, Routes, Route } from 'react-router-dom';
import TopNav from './components/TopNav';
import Overview from './pages/Overview';
import Holdings from './pages/Holdings';
import Intraday from './pages/Intraday';
import LongTerm from './pages/LongTerm';
import StockAnalysis from './pages/StockAnalysis';
import IPOAnalysis from './pages/IPOAnalysis';
import StockDetail from './pages/StockDetail';
import Crypto from './pages/Crypto';
import Nasdaq from './pages/Nasdaq';

export default function App() {
  return (
    <BrowserRouter>
      <div className="flex flex-col h-screen bg-[#0a0e17] text-white overflow-hidden">
        <TopNav />
        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
          <Routes>
            <Route path="/" element={<Overview />} />
            <Route path="/holdings" element={<Holdings />} />
            <Route path="/intraday" element={<Intraday />} />
            <Route path="/longterm" element={<LongTerm />} />
            <Route path="/analysis" element={<StockAnalysis />} />
            <Route path="/ipo" element={<IPOAnalysis />} />
            <Route path="/stock/:symbol" element={<StockDetail />} />
            <Route path="/crypto" element={<Crypto />} />
            <Route path="/nasdaq" element={<Nasdaq />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
