import supabase from './_supabase.js';

const YAHOO_BASE = 'https://query1.finance.yahoo.com/v8/finance/chart';

async function fetchYahooQuote(symbol) {
  try {
    const url = `${YAHOO_BASE}/${encodeURIComponent(symbol)}?range=1d&interval=5m&includePrePost=false`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
      signal: AbortSignal.timeout(5000)
    });
    if (!res.ok) return null;
    const json = await res.json();
    const result = json?.chart?.result?.[0];
    if (!result) return null;
    const meta = result.meta;
    const quotes = result.indicators?.quote?.[0];
    const closes = quotes?.close || [];
    const volumes = quotes?.volume || [];
    const highs = quotes?.high || [];
    const lows = quotes?.low || [];
    const opens = quotes?.open || [];
    const timestamps = result.timestamp || [];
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
      high: Math.max(...highs.filter(h => h != null)) || currentPrice,
      low: Math.min(...lows.filter(l => l != null)) || currentPrice,
      open: opens.find(o => o != null) || currentPrice,
      volume: volumes.reduce((a, b) => a + (b || 0), 0),
      timestamps,
      closes: closes.filter(c => c != null),
      currency: meta.currency || 'INR'
    };
  } catch (e) {
    return null;
  }
}

async function fetchYahooHistory(symbol, range = '1mo', interval = '1d') {
  try {
    const url = `${YAHOO_BASE}/${encodeURIComponent(symbol)}?range=${range}&interval=${interval}&includePrePost=false`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
      signal: AbortSignal.timeout(8000)
    });
    if (!res.ok) return null;
    const json = await res.json();
    const result = json?.chart?.result?.[0];
    if (!result) return null;
    const meta = result.meta;
    const quotes = result.indicators?.quote?.[0];
    return {
      symbol: meta.symbol,
      currency: meta.currency,
      timestamps: result.timestamp || [],
      opens: quotes?.open || [],
      highs: quotes?.high || [],
      lows: quotes?.low || [],
      closes: quotes?.close || [],
      volumes: quotes?.volume || [],
      prevClose: meta.chartPreviousClose || 0
    };
  } catch (e) {
    return null;
  }
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'GET') {
      const { sector, search, limit, offset, ids } = req.query;
      let query = supabase.from('indian_stocks').select('*');
      if (sector) query = query.eq('sector', sector);
      if (search) query = query.or(`name.ilike.%${search}%,symbol.ilike.%${search}%`);
      if (ids) query = query.in('id', ids.split(','));
      query = query.order('market_cap_rank');
      if (limit) query = query.limit(parseInt(limit));
      if (offset) query = query.range(parseInt(offset), parseInt(offset) + parseInt(limit || 50) - 1);
      else if (!limit) query = query.limit(100);
      const { data, error } = await query;
      if (error) throw error;
      return res.status(200).json(data || []);
    }
    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('API error:', err);
    res.status(500).json({ error: err.message });
  }
}

export { fetchYahooQuote, fetchYahooHistory };