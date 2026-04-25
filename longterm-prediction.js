const YAHOO_BASE = 'https://query1.finance.yahoo.com/v8/finance/chart';

async function fetchLongTermPrediction(symbol) {
  try {
    const url = `${YAHOO_BASE}/${encodeURIComponent(symbol)}?range=max&interval=1wk&includePrePost=false`;
    const r = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
      signal: AbortSignal.timeout(10000)
    });
    if (!r.ok) return null;
    const json = await r.json();
    const result = json?.chart?.result?.[0];
    if (!result) return null;
    const meta = result.meta;
    const quotes = result.indicators?.quote?.[0];
    const closes = (quotes?.close || []).filter(c => c != null);
    const volumes = (quotes?.volume || []).filter(v => v != null);
    const highs = (quotes?.high || []).filter(h => h != null);
    const lows = (quotes?.low || []).filter(l => l != null);
    const prevClose = meta.chartPreviousClose || 0;
    const currentPrice = meta.regularMarketPrice || 0;
    const change = currentPrice - prevClose;
    const changePercent = prevClose ? (change / prevClose) * 100 : 0;
    const isUSD = meta.currency === 'USD';
    const timestamps = result.timestamp || [];

    if (closes.length < 52) return null;

    // Returns calculation
    const priceNow = currentPrice;
    const return1m = closes.length >= 4 ? ((priceNow - closes[closes.length - 5]) / closes[closes.length - 5]) * 100 : 0;
    const return3m = closes.length >= 13 ? ((priceNow - closes[closes.length - 14]) / closes[closes.length - 14]) * 100 : 0;
    const return6m = closes.length >= 26 ? ((priceNow - closes[closes.length - 27]) / closes[closes.length - 27]) * 100 : 0;
    const return1y = closes.length >= 52 ? ((priceNow - closes[closes.length - 53]) / closes[closes.length - 53]) * 100 : 0;
    const return3y = closes.length >= 156 ? ((priceNow - closes[closes.length - 157]) / closes[closes.length - 157]) * 100 : 0;
    const return5y = closes.length >= 260 ? ((priceNow - closes[closes.length - 261]) / closes[closes.length - 261]) * 100 : 0;
    const return10y = closes.length >= 520 ? ((priceNow - closes[closes.length - 521]) / closes[closes.length - 521]) * 100 : 0;

    // CAGR
    const yearsAvailable = closes.length / 52;
    const cagr = yearsAvailable > 1 && closes[0] > 0 ? (Math.pow(priceNow / closes[0], 1 / yearsAvailable) - 1) * 100 : 0;
    const cagr5y = return5y !== 0 ? (Math.pow(1 + return5y / 100, 1 / 5) - 1) * 100 : 0;
    const cagr3y = return3y !== 0 ? (Math.pow(1 + return3y / 100, 1 / 3) - 1) * 100 : 0;

    // Volatility
    const returns = [];
    for (let i = 1; i < closes.length; i++) returns.push((closes[i] - closes[i - 1]) / closes[i - 1]);
    const avgReturn = returns.reduce((a, b) => a + b, 0) / returns.length;
    const weeklyVol = Math.sqrt(returns.reduce((a, b) => a + (b - avgReturn) ** 2, 0) / returns.length) * 100;
    const annualVol = weeklyVol * Math.sqrt(52);

    // Max drawdown
    let maxDD = 0, peak = closes[0];
    for (const p of closes) { if (p > peak) peak = p; const dd = ((peak - p) / peak) * 100; if (dd > maxDD) maxDD = dd; }

    // SMA
    const sma50 = closes.length >= 50 ? closes.slice(-50).reduce((a, b) => a + b, 0) / 50 : null;
    const sma200 = closes.length >= 200 ? closes.slice(-200).reduce((a, b) => a + b, 0) / 200 : null;

    // RSI
    const rsi = calcRSI(closes, 14);
    const rsiVal = rsi.length ? rsi[rsi.length - 1] : 50;

    // Sharpe-like ratio (simplified)
    const sharpe = annualVol ? (cagr / annualVol) : 0;

    // Score
    let score = 50;
    const reasons = [];

    if (cagr5y > 25) { reasons.push({ text: 'Exceptional 5Y CAGR — strong compounder', type: 'bullish' }); score += 15; }
    else if (cagr5y > 15) { reasons.push({ text: 'Strong 5Y CAGR — consistent growth', type: 'bullish' }); score += 10; }
    else if (cagr5y > 8) { reasons.push({ text: 'Decent 5Y CAGR — market performer', type: 'neutral' }); score += 3; }
    else if (cagr5y < 0) { reasons.push({ text: 'Negative 5Y CAGR — wealth destroyer', type: 'bearish' }); score -= 15; }

    if (return1y > 30) { reasons.push({ text: 'Strong 1Y return — momentum play', type: 'bullish' }); score += 8; }
    else if (return1y < -20) { reasons.push({ text: 'Poor 1Y return — beaten down', type: 'bearish' }); score -= 8; }

    if (annualVol < 20) { reasons.push({ text: 'Low volatility — stable investment', type: 'bullish' }); score += 8; }
    else if (annualVol > 40) { reasons.push({ text: 'High volatility — risky investment', type: 'bearish' }); score -= 8; }

    if (maxDD < 20) { reasons.push({ text: 'Low max drawdown — capital protected', type: 'bullish' }); score += 7; }
    else if (maxDD > 50) { reasons.push({ text: 'Very high drawdown — high risk', type: 'bearish' }); score -= 10; }

    if (sma200 && priceNow > sma200) { reasons.push({ text: 'Price above 200-week SMA — long-term uptrend', type: 'bullish' }); score += 8; }
    else if (sma200) { reasons.push({ text: 'Price below 200-week SMA — long-term downtrend', type: 'bearish' }); score -= 8; }

    if (rsiVal < 35) { reasons.push({ text: 'RSI low — potential accumulation zone', type: 'bullish' }); score += 6; }
    else if (rsiVal > 65) { reasons.push({ text: 'RSI elevated — may be overbought', type: 'bearish' }); score -= 4; }

    if (sharpe > 1) { reasons.push({ text: 'Excellent risk-adjusted returns (Sharpe > 1)', type: 'bullish' }); score += 7; }
    else if (sharpe < 0) { reasons.push({ text: 'Negative risk-adjusted returns', type: 'bearish' }); score -= 7; }

    score = Math.min(100, Math.max(0, score));

    let signal = 'HOLD';
    if (score >= 72) signal = 'STRONG_BUY';
    else if (score >= 60) signal = 'BUY';
    else if (score >= 48) signal = 'HOLD';
    else if (score >= 36) signal = 'REDUCE';
    else signal = 'AVOID';

    // Price targets
    const conservativeCAGR = Math.max(cagr5y * 0.6, 5);
    const moderateCAGR = Math.max(cagr5y * 0.8, 8);
    const aggressiveCAGR = cagr5y;

    const target1y_conservative = priceNow * Math.pow(1 + conservativeCAGR / 100, 1);
    const target1y_moderate = priceNow * Math.pow(1 + moderateCAGR / 100, 1);
    const target1y_aggressive = priceNow * Math.pow(1 + aggressiveCAGR / 100, 1);
    const target3y_moderate = priceNow * Math.pow(1 + moderateCAGR / 100, 3);
    const target5y_moderate = priceNow * Math.pow(1 + moderateCAGR / 100, 5);

    return {
      symbol: meta.symbol,
      currency: meta.currency || 'INR',
      isUSD,
      price: currentPrice,
      prevClose,
      change: parseFloat(change.toFixed(2)),
      changePercent: parseFloat(changePercent.toFixed(2)),
      timestamps,
      closes: closes.slice(-260),
      volumes: volumes.slice(-260),
      returns: { return1m: parseFloat(return1m.toFixed(2)), return3m: parseFloat(return3m.toFixed(2)), return6m: parseFloat(return6m.toFixed(2)), return1y: parseFloat(return1y.toFixed(2)), return3y: parseFloat(return3y.toFixed(2)), return5y: parseFloat(return5y.toFixed(2)), return10y: return10y ? parseFloat(return10y.toFixed(2)) : null },
      cagr: { total: parseFloat(cagr.toFixed(2)), cagr3y: parseFloat(cagr3y.toFixed(2)), cagr5y: parseFloat(cagr5y.toFixed(2)) },
      volatility: { weekly: parseFloat(weeklyVol.toFixed(2)), annual: parseFloat(annualVol.toFixed(2)) },
      maxDrawdown: parseFloat(maxDD.toFixed(2)),
      sharpe: parseFloat(sharpe.toFixed(2)),
      sma50, sma200,
      rsi: parseFloat(rsiVal.toFixed(1)),
      prediction: {
        signal,
        score,
        confidence: Math.min(95, Math.max(15, score)),
        reasons,
        targets: {
          conservative1y: parseFloat(target1y_conservative.toFixed(2)),
          moderate1y: parseFloat(target1y_moderate.toFixed(2)),
          aggressive1y: parseFloat(target1y_aggressive.toFixed(2)),
          moderate3y: parseFloat(target3y_moderate.toFixed(2)),
          moderate5y: parseFloat(target5y_moderate.toFixed(2)),
        },
        expectedCAGR: parseFloat(moderateCAGR.toFixed(2)),
        riskLevel: maxDD > 40 ? 'HIGH' : maxDD > 25 ? 'MEDIUM' : 'LOW',
        investmentHorizon: score >= 60 ? '3-5 years' : score >= 48 ? '1-3 years' : 'Not recommended',
        allocationAdvice: score >= 72 ? '10-15% of portfolio' : score >= 60 ? '5-10% of portfolio' : score >= 48 ? '2-5% of portfolio' : '0% — Avoid',
      }
    };
  } catch (e) { console.error('Long-term prediction error:', e); return null; }
}

function calcRSI(data, period) {
  if (data.length < period + 1) return [];
  const result = [];
  let gains = 0, losses = 0;
  for (let i = 1; i <= period; i++) { const d = data[i] - data[i - 1]; if (d > 0) gains += d; else losses -= d; }
  let avgGain = gains / period, avgLoss = losses / period;
  for (let i = period; i < data.length; i++) {
    if (i > period) { const d = data[i] - data[i - 1]; avgGain = (avgGain * (period - 1) + (d > 0 ? d : 0)) / period; avgLoss = (avgLoss * (period - 1) + (d < 0 ? -d : 0)) / period; }
    result.push(avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss));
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
      const { symbol } = req.query;
      if (!symbol) return res.status(400).json({ error: 'symbol query param required' });
      const data = await fetchLongTermPrediction(symbol);
      if (!data) return res.status(404).json({ error: 'Stock data not found' });
      return res.status(200).json(data);
    }
    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('Long-term prediction API error:', err);
    res.status(500).json({ error: err.message });
  }
}
