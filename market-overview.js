const YAHOO_BASE = 'https://query1.finance.yahoo.com/v8/finance/chart';

async function fetchIndex(symbol) {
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
    const prevClose = meta.chartPreviousClose || 0;
    const currentPrice = meta.regularMarketPrice || 0;
    const change = currentPrice - prevClose;
    const changePercent = prevClose ? (change / prevClose) * 100 : 0;
    const quotes = result.indicators?.quote?.[0];
    return {
      symbol: meta.symbol,
      price: currentPrice,
      prevClose,
      change: parseFloat(change.toFixed(2)),
      changePercent: parseFloat(changePercent.toFixed(2)),
      high: quotes?.high ? Math.max(...quotes.high.filter(h => h != null)) : currentPrice,
      low: quotes?.low ? Math.min(...quotes.low.filter(l => l != null)) : currentPrice,
      timestamps: result.timestamp || [],
      closes: (quotes?.close || []).filter(c => c != null)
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
      const indices = await Promise.all([
        fetchIndex('^NSEI'),    // NIFTY 50
        fetchIndex('^BSESN'),   // SENSEX
        fetchIndex('^NSEBANK'), // BANK NIFTY
        fetchIndex('^CNXIT'),   // NIFTY IT
        fetchIndex('^CNXPHARMA'), // NIFTY PHARMA
        fetchIndex('^CNXAUTO'),   // NIFTY AUTO
        fetchIndex('BTC-INR'),    // BTC/INR
        fetchIndex('^IXIC'),      // NASDAQ
        fetchIndex('^GSPC'),      // S&P 500
      ]);

      const result = {
        nifty50: indices[0],
        sensex: indices[1],
        bankNifty: indices[2],
        niftyIT: indices[3],
        niftyPharma: indices[4],
        niftyAuto: indices[5],
        btcInr: indices[6],
        nasdaq: indices[7],
        sp500: indices[8],
        marketSentiment: determineSentiment(indices),
        lastUpdated: new Date().toISOString()
      };

      return res.status(200).json(result);
    }
    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('Market overview error:', err);
    res.status(500).json({ error: err.message });
  }
}

function determineSentiment(indices) {
  let positive = 0, negative = 0;
  indices.forEach(idx => {
    if (!idx) return;
    if (idx.changePercent > 0) positive++;
    else if (idx.changePercent < 0) negative++;
  });
  if (positive > negative + 2) return 'BULLISH';
  if (negative > positive + 2) return 'BEARISH';
  return 'NEUTRAL';
}