const YAHOO_BASE = 'https://query1.finance.yahoo.com/v8/finance/chart';

async function fetchIntradayPrediction(symbol) {
  try {
    // Fetch 5d 15m data for intraday analysis
    const url = `${YAHOO_BASE}/${encodeURIComponent(symbol)}?range=5d&interval=15m&includePrePost=false`;
    const r = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
      signal: AbortSignal.timeout(8000)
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
    const opens = (quotes?.open || []).filter(o => o != null);
    const prevClose = meta.chartPreviousClose || 0;
    const currentPrice = meta.regularMarketPrice || 0;
    const change = currentPrice - prevClose;
    const changePercent = prevClose ? (change / prevClose) * 100 : 0;
    const isUSD = meta.currency === 'USD';
    const timestamps = result.timestamp || [];

    // Technical indicators
    const rsi = calcRSI(closes, 14);
    const rsiVal = rsi.length ? rsi[rsi.length - 1] : 50;
    const ema9 = calcEMA(closes, 9);
    const ema21 = calcEMA(closes, 21);
    const vwap = calcVWAP(highs, lows, closes, volumes);
    const atr = calcATR(highs, lows, closes, 14);
    const bollingerBands = calcBollinger(closes, 20);
    const stochastic = calcStochastic(highs, lows, closes, 14, 3);
    const obv = calcOBV(closes, volumes);

    // Volume analysis
    const avgVol = volumes.length > 20 ? volumes.slice(0, -20).reduce((a, b) => a + b, 0) / Math.max(volumes.length - 20, 1) : volumes.reduce((a, b) => a + b, 0) / Math.max(volumes.length, 1);
    const recentVol = volumes.slice(-10).reduce((a, b) => a + b, 0) / Math.max(volumes.slice(-10).length, 1);
    const volumeRatio = avgVol ? recentVol / avgVol : 1;

    // Trend detection (intraday)
    const recentCloses = closes.slice(-20);
    const sma5 = recentCloses.slice(-5).reduce((a, b) => a + b, 0) / 5;
    const sma20 = recentCloses.reduce((a, b) => a + b, 0) / recentCloses.length;
    const trendDiff = ((sma5 - sma20) / sma20) * 100;
    const trend = trendDiff > 0.5 ? 'bullish' : trendDiff < -0.5 ? 'bearish' : 'neutral';

    // Momentum
    const momentum5 = closes.length >= 5 ? ((currentPrice - closes[closes.length - 6]) / closes[closes.length - 6]) * 100 : 0;
    const momentum10 = closes.length >= 10 ? ((currentPrice - closes[closes.length - 11]) / closes[closes.length - 11]) * 100 : 0;

    // Generate intraday prediction
    let score = 50;
    const reasons = [];

    if (rsiVal < 30) { reasons.push({ text: 'RSI oversold — strong bounce potential', type: 'bullish' }); score += 15; }
    else if (rsiVal < 40) { reasons.push({ text: 'RSI approaching oversold — potential upward move', type: 'bullish' }); score += 8; }
    else if (rsiVal > 70) { reasons.push({ text: 'RSI overbought — pullback likely', type: 'bearish' }); score -= 15; }
    else if (rsiVal > 60) { reasons.push({ text: 'RSI elevated — watch for reversal', type: 'bearish' }); score -= 5; }
    else { reasons.push({ text: 'RSI in neutral zone', type: 'neutral' }); }

    if (trend === 'bullish') { reasons.push({ text: 'Short-term uptrend — momentum is up', type: 'bullish' }); score += 12; }
    else if (trend === 'bearish') { reasons.push({ text: 'Short-term downtrend — momentum is down', type: 'bearish' }); score -= 12; }

    if (currentPrice > vwap) { reasons.push({ text: 'Price above VWAP — buyers in control', type: 'bullish' }); score += 8; }
    else { reasons.push({ text: 'Price below VWAP — sellers in control', type: 'bearish' }); score -= 8; }

    if (volumeRatio > 1.5) { reasons.push({ text: 'Volume surge — high participation', type: 'bullish' }); score += 6; }
    if (stochastic.k < 20) { reasons.push({ text: 'Stochastic oversold — reversal possible', type: 'bullish' }); score += 7; }
    else if (stochastic.k > 80) { reasons.push({ text: 'Stochastic overbought — reversal possible', type: 'bearish' }); score -= 7; }

    if (ema9.length && ema21.length && ema9[ema9.length - 1] > ema21[ema21.length - 1]) {
      reasons.push({ text: 'EMA9 > EMA21 — bullish crossover', type: 'bullish' }); score += 6;
    } else {
      reasons.push({ text: 'EMA9 < EMA21 — bearish crossover', type: 'bearish' }); score -= 6;
    }

    if (momentum5 > 1) { reasons.push({ text: 'Strong 5-bar momentum (+)', type: 'bullish' }); score += 5; }
    else if (momentum5 < -1) { reasons.push({ text: 'Strong 5-bar momentum (-)', type: 'bearish' }); score -= 5; }

    score = Math.min(100, Math.max(0, score));

    // Determine signal and targets
    let signal = 'NEUTRAL';
    if (score >= 70) signal = 'STRONG_BUY';
    else if (score >= 58) signal = 'BUY';
    else if (score <= 30) signal = 'STRONG_SELL';
    else if (score <= 42) signal = 'SELL';

    const entryPrice = currentPrice;
    const targetUp = currentPrice + atr * 1.5;
    const targetUp2 = currentPrice + atr * 2.5;
    const stopLoss = trend === 'bullish' ? currentPrice - atr * 1.2 : currentPrice - atr * 0.8;
    const riskReward = Math.abs(targetUp - entryPrice) / Math.abs(stopLoss - entryPrice) || 1;

    // Time-based analysis (last 78 bars = ~1 trading day of 15min data)
    const todayCloses = closes.slice(-78);
    const todayHigh = todayCloses.length ? Math.max(...todayCloses) : currentPrice;
    const todayLow = todayCloses.length ? Math.min(...todayCloses) : currentPrice;
    const todayOpen = todayCloses[0] || currentPrice;

    return {
      symbol: meta.symbol,
      currency: meta.currency || 'INR',
      isUSD,
      price: currentPrice,
      prevClose,
      change: parseFloat(change.toFixed(2)),
      changePercent: parseFloat(changePercent.toFixed(2)),
      timestamps,
      closes,
      highs: highs.slice(-78),
      lows: lows.slice(-78),
      volumes: volumes.slice(-78),
      todayOpen,
      todayHigh,
      todayLow,
      vwap,
      atr,
      rsi: parseFloat(rsiVal.toFixed(1)),
      stochasticK: stochastic.k ? parseFloat(stochastic.k.toFixed(1)) : null,
      bollingerUpper: bollingerBands.upper,
      bollingerLower: bollingerBands.lower,
      obvTrend: obv.length >= 2 ? (obv[obv.length - 1] > obv[obv.length - 2] ? 'rising' : 'falling') : 'neutral',
      volumeRatio: parseFloat(volumeRatio.toFixed(2)),
      trend,
      momentum5: parseFloat(momentum5.toFixed(2)),
      momentum10: parseFloat(momentum10.toFixed(2)),
      prediction: {
        signal,
        score,
        confidence: Math.min(95, Math.max(15, score)),
        entryPrice: parseFloat(entryPrice.toFixed(2)),
        target1: parseFloat(targetUp.toFixed(2)),
        target2: parseFloat(targetUp2.toFixed(2)),
        stopLoss: parseFloat(stopLoss.toFixed(2)),
        riskReward: parseFloat(riskReward.toFixed(2)),
        direction: trend === 'bullish' ? 'LONG' : trend === 'bearish' ? 'SHORT' : 'WAIT',
        reasons,
        bestEntryZone: trend === 'bullish' ? `${(currentPrice - atr * 0.3).toFixed(2)} - ${(currentPrice + atr * 0.1).toFixed(2)}` : `${(currentPrice - atr * 0.1).toFixed(2)} - ${(currentPrice + atr * 0.3).toFixed(2)}`,
        exitTime: trend === 'bullish' ? 'Before 3:00 PM or at Target 1' : 'Before 2:30 PM or at Stop Loss',
        intradayRange: `${(currentPrice - atr).toFixed(2)} - ${(currentPrice + atr).toFixed(2)}`,
      }
    };
  } catch (e) { console.error('Intraday prediction error:', e); return null; }
}

function calcEMA(data, period) {
  if (data.length < period) return [];
  const k = 2 / (period + 1);
  const result = [data.slice(0, period).reduce((a, b) => a + b, 0) / period];
  for (let i = period; i < data.length; i++) result.push(data[i] * k + result[result.length - 1] * (1 - k));
  return result;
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

function calcVWAP(highs, lows, closes, volumes) {
  let cumVol = 0, cumTP = 0;
  for (let i = 0; i < closes.length; i++) { const tp = (highs[i] + lows[i] + closes[i]) / 3; cumTP += tp * (volumes[i] || 0); cumVol += (volumes[i] || 0); }
  return cumVol ? cumTP / cumVol : 0;
}

function calcATR(highs, lows, closes, period) {
  if (highs.length < period + 1) return 0;
  const trs = [];
  for (let i = 1; i < highs.length; i++) trs.push(Math.max(highs[i] - lows[i], Math.abs(highs[i] - closes[i - 1]), Math.abs(lows[i] - closes[i - 1])));
  return trs.slice(-period).reduce((a, b) => a + b, 0) / period;
}

function calcBollinger(data, period) {
  if (data.length < period) return { upper: 0, middle: 0, lower: 0 };
  const slice = data.slice(-period);
  const mean = slice.reduce((a, b) => a + b, 0) / period;
  const std = Math.sqrt(slice.reduce((a, b) => a + (b - mean) ** 2, 0) / period);
  return { upper: mean + 2 * std, middle: mean, lower: mean - 2 * std };
}

function calcStochastic(highs, lows, closes, kPeriod, dPeriod) {
  if (closes.length < kPeriod) return { k: null, d: null };
  const kValues = [];
  for (let i = kPeriod - 1; i < closes.length; i++) {
    const hh = Math.max(...highs.slice(i - kPeriod + 1, i + 1));
    const ll = Math.min(...lows.slice(i - kPeriod + 1, i + 1));
    kValues.push(hh === ll ? 50 : ((closes[i] - ll) / (hh - ll)) * 100);
  }
  const k = kValues[kValues.length - 1];
  const dSlice = kValues.slice(-dPeriod);
  return { k, d: dSlice.reduce((a, b) => a + b, 0) / dSlice.length };
}

function calcOBV(closes, volumes) {
  const result = [0];
  for (let i = 1; i < closes.length; i++) {
    if (closes[i] > closes[i - 1]) result.push(result[i - 1] + (volumes[i] || 0));
    else if (closes[i] < closes[i - 1]) result.push(result[i - 1] - (volumes[i] || 0));
    else result.push(result[i - 1]);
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
      const data = await fetchIntradayPrediction(symbol);
      if (!data) return res.status(404).json({ error: 'Stock data not found' });
      return res.status(200).json(data);
    }
    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('Intraday prediction API error:', err);
    res.status(500).json({ error: err.message });
  }
}
