const YAHOO_BASE = 'https://query1.finance.yahoo.com/v8/finance/chart';

async function fetchCrypto(symbol) {
  try {
    const url = `${YAHOO_BASE}/${encodeURIComponent(symbol)}?range=1d&interval=15m&includePrePost=false`;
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
    const closes = (quotes?.close || []).filter(c => c != null);
    const prevClose = meta.chartPreviousClose || 0;
    const currentPrice = meta.regularMarketPrice || 0;
    const change = currentPrice - prevClose;
    const changePercent = prevClose ? (change / prevClose) * 100 : 0;

    // Technical analysis for BTC
    const rsi = calcRSI(closes, 14);
    const rsiVal = rsi.length ? rsi[rsi.length - 1] : 50;
    let signal = 'HOLD';
    if (rsiVal < 30) signal = 'BUY';
    else if (rsiVal < 40) signal = 'ACCUMULATE';
    else if (rsiVal > 70) signal = 'SELL';
    else if (rsiVal > 60) signal = 'REDUCE';

    return {
      symbol: meta.symbol,
      name: symbol.includes('BTC') ? 'Bitcoin' : symbol,
      price: currentPrice,
      prevClose,
      change: parseFloat(change.toFixed(2)),
      changePercent: parseFloat(changePercent.toFixed(2)),
      high: quotes?.high ? Math.max(...quotes.high.filter(h => h != null)) : currentPrice,
      low: quotes?.low ? Math.min(...quotes.low.filter(l => l != null)) : currentPrice,
      timestamps: result.timestamp || [],
      closes,
      rsi: parseFloat(rsiVal.toFixed(2)),
      signal,
      currency: meta.currency || 'INR'
    };
  } catch { return null; }
}

function calcRSI(data, period) {
  if (data.length < period + 1) return [];
  const result = [];
  let gains = 0, losses = 0;
  for (let i = 1; i <= period; i++) {
    const diff = data[i] - data[i - 1];
    if (diff > 0) gains += diff; else losses -= diff;
  }
  let avgGain = gains / period;
  let avgLoss = losses / period;
  for (let i = period; i < data.length; i++) {
    if (i > period) {
      const diff = data[i] - data[i - 1];
      avgGain = (avgGain * (period - 1) + (diff > 0 ? diff : 0)) / period;
      avgLoss = (avgLoss * (period - 1) + (diff < 0 ? -diff : 0)) / period;
    }
    const rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
    result.push(100 - 100 / (1 + rs));
  }
  return result;
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'GET') {
      const [btcInr, btcUsd] = await Promise.all([
        fetchCrypto('BTC-INR'),
        fetchCrypto('BTC-USD')
      ]);
      return res.status(200).json({
        btcInr: btcInr || null,
        btcUsd: btcUsd || null
      });
    }
    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('Crypto API error:', err);
    res.status(500).json({ error: err.message });
  }
}