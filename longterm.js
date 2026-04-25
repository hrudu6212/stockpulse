import supabase from './_supabase.js';

const YAHOO_BASE = 'https://query1.finance.yahoo.com/v8/finance/chart';

async function fetchLongTermData(symbol) {
  try {
    const url = `${YAHOO_BASE}/${encodeURIComponent(symbol)}?range=5y&interval=1wk&includePrePost=false`;
    const r = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
      signal: AbortSignal.timeout(8000)
    });
    if (!r.ok) return null;
    const json = await r.json();
    const result = json?.chart?.result?.[0];
    if (!result) return null;
    const meta = result.meta;
    const quotes = result.indicators?.quote?.[0];
    const closes = (quotes?.close || []).filter(c => c != null);
    if (closes.length < 52) return null;

    const currentPrice = meta.regularMarketPrice || closes[closes.length - 1];
    const price5yAgo = closes[0];
    const cagr5y = price5yAgo > 0 ? (Math.pow(currentPrice / price5yAgo, 1 / 5) - 1) * 100 : 0;

    const price1yAgo = closes.length > 52 ? closes[closes.length - 53] : closes[0];
    const return1y = price1yAgo > 0 ? ((currentPrice - price1yAgo) / price1yAgo) * 100 : 0;

    // Volatility
    const returns = [];
    for (let i = 1; i < closes.length; i++) {
      returns.push((closes[i] - closes[i - 1]) / closes[i - 1]);
    }
    const avgReturn = returns.reduce((a, b) => a + b, 0) / returns.length;
    const volatility = Math.sqrt(returns.reduce((a, b) => a + (b - avgReturn) ** 2, 0) / returns.length) * Math.sqrt(52) * 100;

    // Max drawdown
    let maxDrawdown = 0, peak = closes[0];
    for (const price of closes) {
      if (price > peak) peak = price;
      const dd = ((peak - price) / peak) * 100;
      if (dd > maxDrawdown) maxDrawdown = dd;
    }

    // Long-term score
    let score = 50;
    if (cagr5y > 20) score += 20;
    else if (cagr5y > 15) score += 15;
    else if (cagr5y > 10) score += 10;
    else if (cagr5y > 5) score += 5;
    else if (cagr5y < 0) score -= 15;

    if (return1y > 20) score += 10;
    else if (return1y > 10) score += 5;
    else if (return1y < -10) score -= 10;

    if (volatility < 20) score += 8;
    else if (volatility < 30) score += 3;
    else if (volatility > 40) score -= 8;

    if (maxDrawdown < 20) score += 5;
    else if (maxDrawdown > 40) score -= 10;

    return {
      price: currentPrice,
      cagr5y: parseFloat(cagr5y.toFixed(2)),
      return1y: parseFloat(return1y.toFixed(2)),
      volatility: parseFloat(volatility.toFixed(2)),
      maxDrawdown: parseFloat(maxDrawdown.toFixed(2)),
      score: Math.min(100, Math.max(0, score)),
      recommendation: score >= 70 ? 'STRONG_BUY' : score >= 60 ? 'BUY' : score <= 35 ? 'AVOID' : score <= 45 ? 'HOLD' : 'ACCUMULATE',
      yearlyReturns: calcYearlyReturns(closes)
    };
  } catch { return null; }
}

function calcYearlyReturns(closes) {
  const years = [];
  const weeksPerYear = 52;
  for (let i = 0; i < 5 && closes.length > weeksPerYear * (i + 1); i++) {
    const endIdx = closes.length - 1 - i * weeksPerYear;
    const startIdx = Math.max(0, endIdx - weeksPerYear);
    if (closes[startIdx] > 0) {
      years.push(parseFloat((((closes[endIdx] - closes[startIdx]) / closes[startIdx]) * 100).toFixed(2)));
    }
  }
  return years;
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'GET') {
      const { mode, sector, min_return, holding_years } = req.query;
      const { data: stocks, error } = await supabase
        .from('indian_stocks')
        .select('id, symbol, name, sector')
        .order('market_cap_rank')
        .limit(80);
      if (error) throw error;

      const symbols = stocks.map(s => s.symbol + '.NS');
      const results = await Promise.all(symbols.map(s => fetchLongTermData(s)));

      let combined = stocks.map((stock, i) => ({
        ...stock,
        yahooSymbol: symbols[i],
        ...results[i]
      })).filter(s => s.price != null);

      // Sort by score
      combined.sort((a, b) => (b.score || 0) - (a.score || 0));

      // Filter by mode
      if (mode === 'aggressive') {
        combined = combined.filter(s => s.volatility > 25);
      } else if (mode === 'conservative') {
        combined = combined.filter(s => s.volatility < 25 && s.maxDrawdown < 30);
      }

      // Filter by sector
      if (sector && sector !== 'all') {
        combined = combined.filter(s => s.sector === sector);
      }

      // Filter by min return
      if (min_return) {
        combined = combined.filter(s => s.cagr5y >= parseFloat(min_return));
      }

      return res.status(200).json(combined.slice(0, 30));
    }
    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('Long-term API error:', err);
    res.status(500).json({ error: err.message });
  }
}