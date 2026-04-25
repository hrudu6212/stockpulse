import supabase from './_supabase.js';

const YAHOO_BASE = 'https://query1.finance.yahoo.com/v8/finance/chart';

async function fetchIntradayData(symbol) {
  try {
    const url = `${YAHOO_BASE}/${encodeURIComponent(symbol)}?range=5d&interval=15m&includePrePost=false`;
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
    const volumes = (quotes?.volume || []).filter(v => v != null);
    const prevClose = meta.chartPreviousClose || 0;
    const currentPrice = meta.regularMarketPrice || 0;
    const change = currentPrice - prevClose;
    const changePercent = prevClose ? (change / prevClose) * 100 : 0;

    // Calculate intraday indicators
    const rsi = calcRSI(closes, 14);
    const ema5 = calcEMA(closes, 5);
    const ema13 = calcEMA(closes, 13);
    const volumeSpike = volumes.length > 0 ? volumes[volumes.length - 1] / (volumes.reduce((a, b) => a + b, 0) / volumes.length) : 1;

    // Intraday score
    let score = 50;
    const rsiVal = rsi.length ? rsi[rsi.length - 1] : 50;
    if (changePercent > 1) score += 15;
    else if (changePercent > 0.5) score += 8;
    else if (changePercent < -1) score -= 15;
    else if (changePercent < -0.5) score -= 8;

    if (rsiVal < 35) score += 12;
    else if (rsiVal < 45) score += 5;
    else if (rsiVal > 65) score -= 12;
    else if (rsiVal > 55) score -= 5;

    if (ema5.length && ema13.length && ema5[ema5.length - 1] > ema13[ema13.length - 1]) score += 10;
    else score -= 10;

    if (volumeSpike > 1.5) score += 8;

    return {
      symbol: meta.symbol,
      price: currentPrice,
      change: parseFloat(change.toFixed(2)),
      changePercent: parseFloat(changePercent.toFixed(2)),
      volume: volumes.length ? volumes[volumes.length - 1] : 0,
      volumeSpike: parseFloat(volumeSpike.toFixed(2)),
      rsi: rsiVal ? parseFloat(rsiVal.toFixed(2)) : null,
      score: Math.min(100, Math.max(0, score)),
      signal: score >= 70 ? 'STRONG_BUY' : score >= 60 ? 'BUY' : score <= 30 ? 'STRONG_SELL' : score <= 40 ? 'SELL' : 'NEUTRAL'
    };
  } catch { return null; }
}

function calcEMA(data, period) {
  if (data.length < period) return [];
  const k = 2 / (period + 1);
  const result = [data.slice(0, period).reduce((a, b) => a + b, 0) / period];
  for (let i = period; i < data.length; i++) {
    result.push(data[i] * k + result[result.length - 1] * (1 - k));
  }
  return result;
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
      const { mode } = req.query; // aggressive, moderate, conservative
      const { data: stocks, error } = await supabase
        .from('indian_stocks')
        .select('id, symbol, name, sector')
        .order('market_cap_rank')
        .limit(50); // Top 50 by market cap for intraday
      if (error) throw error;

      // Fetch intraday data for top stocks
      const symbols = stocks.map(s => s.symbol + '.NS');
      const results = await Promise.all(symbols.map(s => fetchIntradayData(s)));

      const combined = stocks.map((stock, i) => ({
        ...stock,
        yahooSymbol: symbols[i],
        ...results[i]
      })).filter(s => s.price != null);

      // Sort by score
      combined.sort((a, b) => (b.score || 0) - (a.score || 0));

      // Filter by mode
      let filtered = combined;
      if (mode === 'aggressive') {
        filtered = combined.filter(s => Math.abs(s.changePercent || 0) > 1);
      } else if (mode === 'conservative') {
        filtered = combined.filter(s => Math.abs(s.changePercent || 0) < 1.5 && s.score >= 45 && s.score <= 75);
      }

      return res.status(200).json(filtered.slice(0, 25));
    }
    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('Intraday API error:', err);
    res.status(500).json({ error: err.message });
  }
}