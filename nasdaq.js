const YAHOO_BASE = 'https://query1.finance.yahoo.com/v8/finance/chart';

const NASDAQ_STOCKS = [
  { symbol: 'AAPL', name: 'Apple Inc.', sector: 'Technology' },
  { symbol: 'MSFT', name: 'Microsoft Corp.', sector: 'Technology' },
  { symbol: 'GOOGL', name: 'Alphabet Inc.', sector: 'Technology' },
  { symbol: 'AMZN', name: 'Amazon.com Inc.', sector: 'Consumer' },
  { symbol: 'NVDA', name: 'NVIDIA Corp.', sector: 'Semiconductors' },
  { symbol: 'META', name: 'Meta Platforms', sector: 'Technology' },
  { symbol: 'TSLA', name: 'Tesla Inc.', sector: 'Auto/EV' },
  { symbol: 'NFLX', name: 'Netflix Inc.', sector: 'Entertainment' },
  { symbol: 'AMD', name: 'AMD Inc.', sector: 'Semiconductors' },
  { symbol: 'CRM', name: 'Salesforce Inc.', sector: 'Cloud/CRM' }
];

async function fetchQuote(symbol) {
  try {
    const url = `${YAHOO_BASE}/${encodeURIComponent(symbol)}?range=5d&interval=15m&includePrePost=false`;
    const r = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
      signal: AbortSignal.timeout(6000)
    });
    if (!r.ok) return null;
    const json = await r.json();
    const result = json?.chart?.result?.[0];
    if (!result) return null;
    const meta = result.meta;
    const quotes = result.indicators?.quote?.[0];
    const closes = (quotes?.close || []).filter(c => c != null);
    const volumes = (quotes?.volume || []).filter(v => v != null);
    const prevClose = meta.chartPreviousClose || 0;
    const currentPrice = meta.regularMarketPrice || 0;
    const change = currentPrice - prevClose;
    const changePercent = prevClose ? (change / prevClose) * 100 : 0;
    return {
      symbol: meta.symbol,
      price: currentPrice,
      prevClose,
      change: parseFloat(change.toFixed(2)),
      changePercent: parseFloat(changePercent.toFixed(2)),
      high: quotes?.high ? Math.max(...quotes.high.filter(h => h != null)) : currentPrice,
      low: quotes?.low ? Math.min(...quotes.low.filter(l => l != null)) : currentPrice,
      volume: volumes.reduce((a, b) => a + (b || 0), 0),
      closes: closes.slice(-78), // last ~78 15-min bars for mini chart
      currency: meta.currency || 'USD'
    };
  } catch { return null; }
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'GET') {
      const results = await Promise.all(NASDAQ_STOCKS.map(s => fetchQuote(s.symbol)));
      const combined = NASDAQ_STOCKS.map((stock, i) => ({
        ...stock,
        ...results[i],
        yahooSymbol: stock.symbol // no .NS suffix for US stocks
      })).filter(s => s.price != null);
      return res.status(200).json(combined);
    }
    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('NASDAQ API error:', err);
    res.status(500).json({ error: err.message });
  }
}
