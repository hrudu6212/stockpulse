const YAHOO_BASE = 'https://query1.finance.yahoo.com/v8/finance/chart';

async function fetchQuote(symbol) {
  try {
    const url = `${YAHOO_BASE}/${encodeURIComponent(symbol)}?range=1d&interval=5m&includePrePost=false`;
    const r = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
      signal: AbortSignal.timeout(6000)
    });
    if (!r.ok) return null;
    const json = await r.json();
    const result = json?.chart?.result?.[0];
    if (!result) return null;
    const meta = result.meta;
    const quotes = result.indicators?.quote?.[0];
    const prevClose = meta.chartPreviousClose || meta.previousClose || 0;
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
      open: quotes?.open?.find(o => o != null) || currentPrice,
      volume: quotes?.volume ? quotes.volume.reduce((a, b) => a + (b || 0), 0) : 0,
      timestamps: result.timestamp || [],
      closes: (quotes?.close || []).filter(c => c != null),
      currency: meta.currency || 'INR'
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
      const { symbols } = req.query;
      if (!symbols) return res.status(400).json({ error: 'symbols query param required' });
      const symbolList = symbols.split(',').map(s => s.trim()).filter(Boolean);
      const results = await Promise.all(symbolList.map(s => fetchQuote(s)));
      const mapped = {};
      results.forEach((r, i) => {
        if (r) mapped[symbolList[i]] = r;
      });
      return res.status(200).json(mapped);
    }
    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('Live price error:', err);
    res.status(500).json({ error: err.message });
  }
}