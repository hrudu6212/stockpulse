const YAHOO_BASE = 'https://query1.finance.yahoo.com/v8/finance/chart';

async function fetchDetail(symbol, range = '6mo', interval = '1d') {
  try {
    const url = `${YAHOO_BASE}/${encodeURIComponent(symbol)}?range=${range}&interval=${interval}&includePrePost=false`;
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
    const opens = (quotes?.open || []).filter(o => o != null);
    const timestamps = result.timestamp || [];
    const prevClose = meta.chartPreviousClose || 0;
    const currentPrice = meta.regularMarketPrice || 0;
    const change = currentPrice - prevClose;
    const changePercent = prevClose ? (change / prevClose) * 100 : 0;
    const isUSD = meta.currency === 'USD';
    const sym = isUSD ? '$' : '₹';

    // Technical indicators
    const sma20 = calcSMA(closes, 20);
    const sma50 = calcSMA(closes, 50);
    const sma100 = calcSMA(closes, 100);
    const sma200 = calcSMA(closes, 200);
    const ema9 = calcEMA(closes, 9);
    const ema12 = calcEMA(closes, 12);
    const ema21 = calcEMA(closes, 21);
    const ema26 = calcEMA(closes, 26);
    const rsi = calcRSI(closes, 14);
    const macdLine = ema12.length > 0 && ema26.length > 0 ? ema12.map((v, i) => v - ema26[i]) : [];
    const macdSignal = calcEMA(macdLine, 9);
    const macd = macdLine.length ? macdLine[macdLine.length - 1] : 0;
    const macdSignalVal = macdSignal.length ? macdSignal[macdSignal.length - 1] : 0;
    const macdHist = macd - macdSignalVal;
    const bollingerBands = calcBollinger(closes, 20);
    const atr = calcATR(highs, lows, closes, 14);
    const stochastic = calcStochastic(highs, lows, closes, 14, 3);
    const williamsR = calcWilliamsR(highs, lows, closes, 14);
    const adx = calcADX(highs, lows, closes, 14);
    const obv = calcOBV(closes, volumes);
    const vwap = calcVWAP(highs, lows, closes, volumes);
    const fibonacci = calcFibonacci(closes);
    const pivotPoints = calcPivotPoints(highs, lows, closes);

    // Support and resistance (more sophisticated)
    const sr = calcSupportResistance(closes, highs, lows);

    // Trend detection
    const trend = detectTrend(closes);
    const trendStrength = calcTrendStrength(closes);

    // Volume analysis
    const volumeAnalysis = analyzeVolume(closes, volumes);

    // Candlestick patterns
    const patterns = detectCandlestickPatterns(opens, highs, lows, closes);

    // AI Prediction
    const prediction = generatePrediction(closes, rsi, macd, macdHist, sma20, sma50, trend, stochastic, adx, atr, volumeAnalysis);

    // Multi-timeframe
    const mtfSignal = calcMultiTimeframeSignal(closes, rsi, macdLine);

    // Price action
    const priceAction = analyzePriceAction(closes, highs, lows, opens);

    return {
      symbol: meta.symbol,
      rawSymbol: symbol,
      currency: meta.currency || 'INR',
      isUSD,
      price: currentPrice,
      prevClose,
      change: parseFloat(change.toFixed(2)),
      changePercent: parseFloat(changePercent.toFixed(2)),
      dayHigh: highs.length ? highs[highs.length - 1] : currentPrice,
      dayLow: lows.length ? lows[lows.length - 1] : currentPrice,
      high52w: highs.length ? Math.max(...highs) : currentPrice,
      low52w: lows.length ? Math.min(...lows) : currentPrice,
      open: opens.length ? opens[opens.length - 1] : currentPrice,
      volume: volumes.reduce((a, b) => a + (b || 0), 0),
      avgVolume: calcAvgVolume(volumes),
      timestamps,
      closes,
      highs: highs.slice(-126),
      lows: lows.slice(-126),
      opens: opens.slice(-126),
      volumes: volumes.slice(-126),
      technicals: {
        sma20: sma20.length ? parseFloat(sma20[sma20.length - 1].toFixed(2)) : null,
        sma50: sma50.length ? parseFloat(sma50[sma50.length - 1].toFixed(2)) : null,
        sma100: sma100.length ? parseFloat(sma100[sma100.length - 1].toFixed(2)) : null,
        sma200: sma200.length ? parseFloat(sma200[sma200.length - 1].toFixed(2)) : null,
        ema9: ema9.length ? parseFloat(ema9[ema9.length - 1].toFixed(2)) : null,
        ema21: ema21.length ? parseFloat(ema21[ema21.length - 1].toFixed(2)) : null,
        rsi: rsi.length ? parseFloat(rsi[rsi.length - 1].toFixed(2)) : null,
        macd: parseFloat(macd.toFixed(4)),
        macdSignal: parseFloat(macdSignalVal.toFixed(4)),
        macdHist: parseFloat(macdHist.toFixed(4)),
        bollingerUpper: parseFloat(bollingerBands.upper.toFixed(2)),
        bollingerLower: parseFloat(bollingerBands.lower.toFixed(2)),
        bollingerMiddle: parseFloat(bollingerBands.middle.toFixed(2)),
        bollingerWidth: parseFloat(((bollingerBands.upper - bollingerBands.lower) / bollingerBands.middle * 100).toFixed(2)),
        atr: parseFloat(atr.toFixed(2)),
        stochasticK: stochastic.k ? parseFloat(stochastic.k.toFixed(2)) : null,
        stochasticD: stochastic.d ? parseFloat(stochastic.d.toFixed(2)) : null,
        williamsR: williamsR != null ? parseFloat(williamsR.toFixed(2)) : null,
        adx: adx != null ? parseFloat(adx.toFixed(2)) : null,
        obv: obv.length ? obv[obv.length - 1] : 0,
        vwap: vwap ? parseFloat(vwap.toFixed(2)) : null,
        support: sr.support,
        resistance: sr.resistance,
        supportLevels: sr.supportLevels,
        resistanceLevels: sr.resistanceLevels,
        trend,
        trendStrength: parseFloat(trendStrength.toFixed(1))
      },
      fibonacci,
      pivotPoints,
      patterns,
      volumeAnalysis,
      prediction,
      mtfSignal,
      priceAction
    };
  } catch (e) { console.error('fetchDetail error:', e); return null; }
}

// ========= Technical Indicator Functions =========

function calcSMA(data, period) {
  const result = [];
  for (let i = period - 1; i < data.length; i++) {
    const slice = data.slice(i - period + 1, i + 1);
    result.push(slice.reduce((a, b) => a + b, 0) / period);
  }
  return result;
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

function calcBollinger(data, period) {
  if (data.length < period) return { upper: 0, middle: 0, lower: 0 };
  const slice = data.slice(-period);
  const mean = slice.reduce((a, b) => a + b, 0) / period;
  const std = Math.sqrt(slice.reduce((a, b) => a + (b - mean) ** 2, 0) / period);
  return { upper: mean + 2 * std, middle: mean, lower: mean - 2 * std };
}

function calcATR(highs, lows, closes, period) {
  if (highs.length < period + 1) return 0;
  const trs = [];
  for (let i = 1; i < highs.length; i++) {
    const tr = Math.max(highs[i] - lows[i], Math.abs(highs[i] - closes[Math.min(i - 1, closes.length - 1)]), Math.abs(lows[i] - closes[Math.min(i - 1, closes.length - 1)]));
    trs.push(tr);
  }
  if (trs.length < period) return trs.reduce((a, b) => a + b, 0) / trs.length;
  let atr = trs.slice(0, period).reduce((a, b) => a + b, 0) / period;
  for (let i = period; i < trs.length; i++) {
    atr = (atr * (period - 1) + trs[i]) / period;
  }
  return atr;
}

function calcStochastic(highs, lows, closes, kPeriod, dPeriod) {
  if (closes.length < kPeriod) return { k: null, d: null };
  const kValues = [];
  for (let i = kPeriod - 1; i < closes.length; i++) {
    const highSlice = highs.slice(i - kPeriod + 1, i + 1);
    const lowSlice = lows.slice(i - kPeriod + 1, i + 1);
    const hh = Math.max(...highSlice);
    const ll = Math.min(...lowSlice);
    const k = hh === ll ? 50 : ((closes[i] - ll) / (hh - ll)) * 100;
    kValues.push(k);
  }
  const k = kValues[kValues.length - 1];
  const dSlice = kValues.slice(-dPeriod);
  const d = dSlice.reduce((a, b) => a + b, 0) / dSlice.length;
  return { k, d };
}

function calcWilliamsR(highs, lows, closes, period) {
  if (closes.length < period) return null;
  const highSlice = highs.slice(-period);
  const lowSlice = lows.slice(-period);
  const hh = Math.max(...highSlice);
  const ll = Math.min(...lowSlice);
  return hh === ll ? -50 : ((hh - closes[closes.length - 1]) / (hh - ll)) * -100;
}

function calcADX(highs, lows, closes, period) {
  if (closes.length < period * 2) return null;
  const plusDM = [], minusDM = [], tr = [];
  for (let i = 1; i < highs.length; i++) {
    const upMove = highs[i] - highs[i - 1];
    const downMove = lows[i - 1] - lows[i];
    plusDM.push(upMove > downMove && upMove > 0 ? upMove : 0);
    minusDM.push(downMove > upMove && downMove > 0 ? downMove : 0);
    tr.push(Math.max(highs[i] - lows[i], Math.abs(highs[i] - closes[i - 1]), Math.abs(lows[i] - closes[i - 1])));
  }
  const smooth = (arr) => {
    if (arr.length < period) return [];
    let val = arr.slice(0, period).reduce((a, b) => a + b, 0);
    const result = [val];
    for (let i = period; i < arr.length; i++) {
      val = val - val / period + arr[i];
      result.push(val);
    }
    return result;
  };
  const sTR = smooth(tr), sPDM = smooth(plusDM), sMDM = smooth(minusDM);
  if (sTR.length === 0) return null;
  const diPlus = sPDM.map((v, i) => sTR[i] ? (v / sTR[i]) * 100 : 0);
  const diMinus = sMDM.map((v, i) => sTR[i] ? (v / sTR[i]) * 100 : 0);
  const dx = diPlus.map((v, i) => (v + diMinus[i]) ? Math.abs(v - diMinus[i]) / (v + diMinus[i]) * 100 : 0);
  if (dx.length < period) return dx[dx.length - 1] || null;
  let adx = dx.slice(0, period).reduce((a, b) => a + b, 0) / period;
  for (let i = period; i < dx.length; i++) {
    adx = (adx * (period - 1) + dx[i]) / period;
  }
  return adx;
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

function calcVWAP(highs, lows, closes, volumes) {
  let cumVol = 0, cumTP = 0;
  for (let i = 0; i < closes.length; i++) {
    const tp = (highs[i] + lows[i] + closes[i]) / 3;
    const vol = volumes[i] || 0;
    cumTP += tp * vol;
    cumVol += vol;
  }
  return cumVol ? cumTP / cumVol : null;
}

function calcFibonacci(closes) {
  if (closes.length < 10) return null;
  const recent = closes.slice(-60);
  const high = Math.max(...recent);
  const low = Math.min(...recent);
  const diff = high - low;
  return {
    level0: parseFloat(high.toFixed(2)),
    level236: parseFloat((high - diff * 0.236).toFixed(2)),
    level382: parseFloat((high - diff * 0.382).toFixed(2)),
    level500: parseFloat((high - diff * 0.5).toFixed(2)),
    level618: parseFloat((high - diff * 0.618).toFixed(2)),
    level786: parseFloat((high - diff * 0.786).toFixed(2)),
    level1: parseFloat(low.toFixed(2))
  };
}

function calcPivotPoints(highs, lows, closes) {
  if (!highs.length || !lows.length || !closes.length) return null;
  const h = highs[highs.length - 1];
  const l = lows[lows.length - 1];
  const c = closes[closes.length - 1];
  const pp = (h + l + c) / 3;
  return {
    pp: parseFloat(pp.toFixed(2)),
    r1: parseFloat((2 * pp - l).toFixed(2)),
    r2: parseFloat((pp + (h - l)).toFixed(2)),
    r3: parseFloat((h + 2 * (pp - l)).toFixed(2)),
    s1: parseFloat((2 * pp - h).toFixed(2)),
    s2: parseFloat((pp - (h - l)).toFixed(2)),
    s3: parseFloat((l - 2 * (h - pp)).toFixed(2))
  };
}

function calcSupportResistance(closes, highs, lows) {
  const recent = Math.min(closes.length, 60);
  const rc = closes.slice(-recent);
  const rh = highs.slice(-recent);
  const rl = lows.slice(-recent);
  const price = rc[rc.length - 1];

  const supportLevels = [];
  const resistanceLevels = [];

  // Find local minima and maxima
  for (let i = 2; i < rc.length - 2; i++) {
    if (rl[i] < rl[i - 1] && rl[i] < rl[i + 1] && rl[i] < rl[i - 2] && rl[i] < rl[i + 2]) {
      if (rl[i] < price) supportLevels.push(parseFloat(rl[i].toFixed(2)));
    }
    if (rh[i] > rh[i - 1] && rh[i] > rh[i + 1] && rh[i] > rh[i - 2] && rh[i] > rh[i + 2]) {
      if (rh[i] > price) resistanceLevels.push(parseFloat(rh[i].toFixed(2)));
    }
  }

  supportLevels.sort((a, b) => b - a);
  resistanceLevels.sort((a, b) => a - b);

  return {
    support: supportLevels[0] || parseFloat(Math.min(...rc).toFixed(2)),
    resistance: resistanceLevels[0] || parseFloat(Math.max(...rc).toFixed(2)),
    supportLevels: supportLevels.slice(0, 3),
    resistanceLevels: resistanceLevels.slice(0, 3)
  };
}

function detectTrend(closes) {
  if (closes.length < 20) return 'neutral';
  const recent = closes.slice(-20);
  const sma5 = recent.slice(-5).reduce((a, b) => a + b, 0) / 5;
  const sma20 = recent.reduce((a, b) => a + b, 0) / 20;
  const diff = ((sma5 - sma20) / sma20) * 100;
  if (diff > 1) return 'bullish';
  if (diff < -1) return 'bearish';
  return 'neutral';
}

function calcTrendStrength(closes) {
  if (closes.length < 20) return 0;
  let up = 0, down = 0;
  for (let i = closes.length - 20; i < closes.length; i++) {
    if (i > 0) {
      if (closes[i] > closes[i - 1]) up++;
      else if (closes[i] < closes[i - 1]) down++;
    }
  }
  return ((up - down) / 20) * 100;
}

function analyzeVolume(closes, volumes) {
  if (volumes.length < 10) return { trend: 'neutral', ratio: 1, avgVolume: 0, recentVolume: 0, volumeSpike: false };
  const avgVol = volumes.slice(0, -5).reduce((a, b) => a + b, 0) / Math.max(volumes.length - 5, 1);
  const recentVol = volumes.slice(-5).reduce((a, b) => a + b, 0) / 5;
  const ratio = avgVol ? recentVol / avgVol : 1;
  const priceUp = closes[closes.length - 1] > closes[Math.max(closes.length - 6, 0)];
  return {
    trend: ratio > 1.3 && priceUp ? 'accumulation' : ratio > 1.3 && !priceUp ? 'distribution' : 'neutral',
    ratio: parseFloat(ratio.toFixed(2)),
    avgVolume: Math.round(avgVol),
    recentVolume: Math.round(recentVol),
    volumeSpike: ratio > 2
  };
}

function detectCandlestickPatterns(opens, highs, lows, closes) {
  const patterns = [];
  if (closes.length < 5) return patterns;
  const len = closes.length;
  const body = Math.abs(closes[len - 1] - opens[len - 1]);
  const range = highs[len - 1] - lows[len - 1];
  const upperWick = highs[len - 1] - Math.max(closes[len - 1], opens[len - 1]);
  const lowerWick = Math.min(closes[len - 1], opens[len - 1]) - lows[len - 1];
  const isBullish = closes[len - 1] > opens[len - 1];
  const prevBody = Math.abs(closes[len - 2] - opens[len - 2]);
  const prevIsBullish = closes[len - 2] > opens[len - 2];

  if (range > 0 && body / range < 0.1) patterns.push({ name: 'Doji', signal: 'neutral', desc: 'Indecision candle - potential reversal' });
  if (isBullish && lowerWick > body * 2 && upperWick < body * 0.5) patterns.push({ name: 'Hammer', signal: 'bullish', desc: 'Bullish reversal pattern after downtrend' });
  if (!isBullish && upperWick > body * 2 && lowerWick < body * 0.5) patterns.push({ name: 'Shooting Star', signal: 'bearish', desc: 'Bearish reversal pattern after uptrend' });
  if (!isBullish && prevIsBullish && closes[len - 1] < opens[len - 2] && opens[len - 1] > closes[len - 2] && body > prevBody * 0.8) patterns.push({ name: 'Bearish Engulfing', signal: 'bearish', desc: 'Strong bearish reversal signal' });
  if (isBullish && !prevIsBullish && closes[len - 1] > opens[len - 2] && opens[len - 1] < closes[len - 2] && body > prevBody * 0.8) patterns.push({ name: 'Bullish Engulfing', signal: 'bullish', desc: 'Strong bullish reversal signal' });
  if (isBullish && opens[len - 1] < closes[len - 2] && closes[len - 1] > opens[len - 2]) patterns.push({ name: 'Morning Star', signal: 'bullish', desc: 'Bullish reversal after 3-candle pattern' });
  if (!isBullish && opens[len - 1] > closes[len - 2] && closes[len - 1] < opens[len - 2]) patterns.push({ name: 'Evening Star', signal: 'bearish', desc: 'Bearish reversal after 3-candle pattern' });
  if (isBullish && body > prevBody * 1.5 && body > (range * 0.6)) patterns.push({ name: 'Bullish Marubozu', signal: 'bullish', desc: 'Strong bullish momentum candle' });
  if (!isBullish && body > prevBody * 1.5 && body > (range * 0.6)) patterns.push({ name: 'Bearish Marubozu', signal: 'bearish', desc: 'Strong bearish momentum candle' });

  return patterns;
}

function calcMultiTimeframeSignal(closes, rsi, macdLine) {
  const signals = [];
  // Short term (last 5 days)
  if (closes.length >= 5) {
    const shortTrend = closes[closes.length - 1] > closes[closes.length - 5] ? 'bullish' : 'bearish';
    signals.push({ timeframe: 'Short-term (5D)', signal: shortTrend, weight: 1 });
  }
  // Medium term (last 20 days)
  if (closes.length >= 20) {
    const medTrend = closes[closes.length - 1] > closes[closes.length - 20] ? 'bullish' : 'bearish';
    const rsiVal = rsi.length ? rsi[rsi.length - 1] : 50;
    const medSignal = medTrend === 'bullish' && rsiVal < 70 ? 'bullish' : medTrend === 'bearish' && rsiVal > 30 ? 'bearish' : 'neutral';
    signals.push({ timeframe: 'Medium-term (20D)', signal: medSignal, weight: 2 });
  }
  // Long term (last 60 days)
  if (closes.length >= 60) {
    const longTrend = closes[closes.length - 1] > closes[closes.length - 60] ? 'bullish' : 'bearish';
    const macdVal = macdLine.length ? macdLine[macdLine.length - 1] : 0;
    const longSignal = longTrend === 'bullish' && macdVal > 0 ? 'bullish' : longTrend === 'bearish' && macdVal < 0 ? 'bearish' : 'neutral';
    signals.push({ timeframe: 'Long-term (60D)', signal: longSignal, weight: 3 });
  }
  const totalWeight = signals.reduce((s, x) => s + x.weight, 0);
  const bullWeight = signals.filter(s => s.signal === 'bullish').reduce((s, x) => s + x.weight, 0);
  const bearWeight = signals.filter(s => s.signal === 'bearish').reduce((s, x) => s + x.weight, 0);
  const overall = bullWeight > bearWeight + totalWeight * 0.2 ? 'BULLISH' : bearWeight > bullWeight + totalWeight * 0.2 ? 'BEARISH' : 'NEUTRAL';
  return { timeframes: signals, overall };
}

function analyzePriceAction(closes, highs, lows, opens) {
  if (closes.length < 10) return { momentum: 'neutral', volatility: 'low', position: 'middle' };
  const price = closes[closes.length - 1];
  const recent = closes.slice(-20);
  const high = Math.max(...recent);
  const low = Math.min(...recent);
  const range = high - low;
  const position = range ? ((price - low) / range) * 100 : 50;

  // Momentum
  const roc5 = closes.length >= 5 ? ((price - closes[closes.length - 6]) / closes[closes.length - 6]) * 100 : 0;
  const roc10 = closes.length >= 10 ? ((price - closes[closes.length - 11]) / closes[closes.length - 11]) * 100 : 0;
  const momentum = roc5 > 2 && roc10 > 3 ? 'strong_bullish' : roc5 > 0 && roc10 > 0 ? 'bullish' : roc5 < -2 && roc10 < -3 ? 'strong_bearish' : roc5 < 0 && roc10 < 0 ? 'bearish' : 'neutral';

  // Volatility
  const returns = [];
  for (let i = 1; i < recent.length; i++) returns.push((recent[i] - recent[i - 1]) / recent[i - 1]);
  const avgReturn = returns.reduce((a, b) => a + b, 0) / returns.length;
  const volatility = Math.sqrt(returns.reduce((a, b) => a + (b - avgReturn) ** 2, 0) / returns.length) * 100;
  const volLevel = volatility > 3 ? 'high' : volatility > 1.5 ? 'medium' : 'low';

  return {
    momentum,
    momentum5d: parseFloat(roc5.toFixed(2)),
    momentum10d: parseFloat(roc10.toFixed(2)),
    volatility: volLevel,
    volatilityPct: parseFloat(volatility.toFixed(2)),
    position: position > 80 ? 'near_high' : position > 60 ? 'upper' : position > 40 ? 'middle' : position > 20 ? 'lower' : 'near_low',
    positionPct: parseFloat(position.toFixed(1))
  };
}

function generatePrediction(closes, rsi, macd, macdHist, sma20, sma50, trend, stochastic, adx, atr, volumeAnalysis) {
  const price = closes[closes.length - 1];
  const rsiVal = rsi.length ? rsi[rsi.length - 1] : 50;
  const sma20Val = sma20.length ? sma20[sma20.length - 1] : price;
  const sma50Val = sma50.length ? sma50[sma50.length - 1] : price;
  const stochK = stochastic.k || 50;
  const adxVal = adx || 25;

  let signal = 'HOLD';
  let confidence = 50;
  let targetPrice = price;
  let stopLoss = price;
  const reasons = [];

  // RSI analysis
  if (rsiVal < 25) { reasons.push('RSI deeply oversold (<25) - strong bounce potential'); confidence += 15; }
  else if (rsiVal < 30) { reasons.push('RSI oversold (<30) - potential bounce'); confidence += 10; }
  else if (rsiVal < 40) { reasons.push('RSI approaching oversold zone'); confidence += 5; }
  else if (rsiVal > 75) { reasons.push('RSI deeply overbought (>75) - strong pullback risk'); confidence -= 15; }
  else if (rsiVal > 70) { reasons.push('RSI overbought (>70) - potential pullback'); confidence -= 10; }
  else if (rsiVal > 60) { reasons.push('RSI approaching overbought zone'); confidence -= 5; }
  else { reasons.push('RSI in neutral zone (40-60)'); }

  // MACD analysis
  if (macd > 0 && macdHist > 0) { reasons.push('MACD bullish & histogram expanding'); confidence += 10; }
  else if (macd > 0) { reasons.push('MACD positive - bullish momentum'); confidence += 5; }
  else if (macd < 0 && macdHist < 0) { reasons.push('MACD bearish & histogram falling'); confidence -= 10; }
  else { reasons.push('MACD negative - bearish momentum'); confidence -= 5; }

  // SMA crossover
  if (sma20Val > sma50Val) { reasons.push('Golden cross (SMA20 > SMA50)'); confidence += 7; }
  else { reasons.push('Death cross (SMA20 < SMA50)'); confidence -= 7; }

  // Price vs SMA
  if (price > sma20Val) { reasons.push('Price above SMA20 - short-term bullish'); confidence += 5; }
  else { reasons.push('Price below SMA20 - short-term bearish'); confidence -= 5; }

  // Stochastic
  if (stochK < 20) { reasons.push('Stochastic oversold (<20)'); confidence += 8; }
  else if (stochK > 80) { reasons.push('Stochastic overbought (>80)'); confidence -= 8; }

  // ADX trend strength
  if (adxVal > 40) { reasons.push('Strong trend (ADX > 40)'); confidence += 5; }
  else if (adxVal < 20) { reasons.push('Weak/no trend (ADX < 20)'); confidence -= 3; }

  // Volume confirmation
  if (volumeAnalysis.volumeSpike) { reasons.push('Volume spike detected - high interest'); confidence += 6; }
  if (volumeAnalysis.trend === 'accumulation') { reasons.push('Volume suggests accumulation'); confidence += 5; }
  else if (volumeAnalysis.trend === 'distribution') { reasons.push('Volume suggests distribution'); confidence -= 5; }

  // Trend
  if (trend === 'bullish') { reasons.push('Short-term uptrend detected'); confidence += 8; }
  else if (trend === 'bearish') { reasons.push('Short-term downtrend detected'); confidence -= 8; }

  // Determine signal
  if (confidence >= 70) signal = 'STRONG_BUY';
  else if (confidence >= 58) signal = 'BUY';
  else if (confidence >= 48) signal = 'HOLD';
  else if (confidence >= 38) signal = 'SELL';
  else signal = 'STRONG_SELL';

  // Calculate targets
  const atrVal = atr || price * 0.02;
  if (signal === 'STRONG_BUY' || signal === 'BUY') {
    targetPrice = price + atrVal * 2;
    stopLoss = price - atrVal * 1.5;
  } else if (signal === 'STRONG_SELL' || signal === 'SELL') {
    targetPrice = price - atrVal * 2;
    stopLoss = price + atrVal * 1.5;
  } else {
    targetPrice = price + atrVal * 0.5;
    stopLoss = price - atrVal * 0.5;
  }

  // Intraday levels
  const intradayTarget = signal.includes('BUY') ? price + atrVal * 0.5 : signal.includes('SELL') ? price - atrVal * 0.5 : price;
  const swingTarget = signal.includes('BUY') ? price + atrVal * 3 : signal.includes('SELL') ? price - atrVal * 3 : price;

  return {
    signal,
    confidence: Math.min(95, Math.max(10, confidence)),
    targetPrice: parseFloat(targetPrice.toFixed(2)),
    stopLoss: parseFloat(stopLoss.toFixed(2)),
    intradayTarget: parseFloat(intradayTarget.toFixed(2)),
    swingTarget: parseFloat(swingTarget.toFixed(2)),
    reasons,
    intradayBias: trend === 'bullish' ? 'UP' : trend === 'bearish' ? 'DOWN' : 'NEUTRAL',
    riskLevel: rsiVal > 75 || rsiVal < 25 ? 'HIGH' : rsiVal > 65 || rsiVal < 35 ? 'MEDIUM' : 'LOW',
    riskReward: parseFloat(((Math.abs(targetPrice - price)) / Math.abs(stopLoss - price) || 1).toFixed(2))
  };
}

function calcAvgVolume(volumes) {
  const v = volumes.filter(v => v != null && v > 0);
  if (!v.length) return 0;
  return Math.round(v.reduce((a, b) => a + b, 0) / v.length);
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'GET') {
      const { symbol, range, interval } = req.query;
      if (!symbol) return res.status(400).json({ error: 'symbol query param required' });
      const data = await fetchDetail(symbol, range || '6mo', interval || '1d');
      if (!data) return res.status(404).json({ error: 'Stock data not found' });
      return res.status(200).json(data);
    }
    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('Stock detail error:', err);
    res.status(500).json({ error: err.message });
  }
}

export { fetchDetail };
