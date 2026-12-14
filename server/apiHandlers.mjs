// Shared API handler used by both Vite dev middleware (server/apiPlugin.ts)
// and Google Cloud Run production server (server/prodServer.mjs).
// Uses only built-in Node.js APIs (Node 20+) for zero runtime dependencies.

const TW_TO_FINNHUB_ADR = {
  '2330': 'TSM',
  '2303': 'UMC',
  '2412': 'CHT',
  '3711': 'ASX',
};

const TICKER_QUERY_HINTS = {
  '2330': '台積電 OR TSMC 2330 法說會 財報',
  '0050': '0050 元大台灣50 台股 大盤 外資',
  NVDA: 'NVIDIA NVDA earnings AI stock',
  AAPL: 'Apple AAPL earnings iPhone AI stock',
};

// Lightweight in-memory sliding-window rate limiter per client IP
// Protects public Cloud Run deployments from accidental quota abuse.
const rateLimitBuckets = new Map();

function checkRateLimit(ip, bucketKey, maxRequests, windowMs) {
  const now = Date.now();
  const key = `${bucketKey}:${ip}`;
  const timestamps = rateLimitBuckets.get(key) || [];
  const fresh = timestamps.filter((t) => now - t < windowMs);

  if (fresh.length >= maxRequests) {
    const retryAfterSec = Math.ceil((windowMs - (now - fresh[0])) / 1000);
    return { allowed: false, remaining: 0, retryAfterSec };
  }

  fresh.push(now);
  rateLimitBuckets.set(key, fresh);

  // Periodic cleanup to avoid unbounded memory growth on long-lived instances
  if (rateLimitBuckets.size > 5000) {
    for (const [k, list] of rateLimitBuckets.entries()) {
      if (list.every((t) => now - t >= windowMs)) {
        rateLimitBuckets.delete(k);
      }
    }
  }

  return { allowed: true, remaining: maxRequests - fresh.length, retryAfterSec: 0 };
}

function getClientIp(req) {
  const xff = req.headers['x-forwarded-for'];
  if (typeof xff === 'string' && xff.trim()) {
    return xff.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

export function sendJson(res, status, body, extraHeaders = {}) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  for (const [k, v] of Object.entries(extraHeaders)) {
    res.setHeader(k, v);
  }
  res.end(JSON.stringify(body));
}

async function readJsonBody(req, maxBytes = 128 * 1024) {
  // Vercel Node.js serverless runtime pre-parses JSON into req.body
  if (req.body !== undefined) {
    if (typeof req.body === 'string') {
      return req.body.trim() ? JSON.parse(req.body) : {};
    }
    if (Buffer.isBuffer(req.body)) {
      const text = req.body.toString('utf8');
      return text.trim() ? JSON.parse(text) : {};
    }
    if (typeof req.body === 'object' && req.body !== null) {
      return req.body;
    }
  }

  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buf.length;
    if (total > maxBytes) {
      throw new Error('Request body too large');
    }
    chunks.push(buf);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  if (!raw.trim()) return {};
  return JSON.parse(raw);
}

function decodeXmlEntities(text) {
  return text
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&#160;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseGoogleNewsRss(xml, symbol) {
  const items = [];
  const itemRegex = /<item>([\s\S]*?)<\/item>/g;
  let match;
  let idx = 0;

  while ((match = itemRegex.exec(xml)) !== null && items.length < 10) {
    const block = match[1];
    const titleRaw = block.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? '';
    const linkRaw = block.match(/<link>([\s\S]*?)<\/link>/)?.[1] ?? '';
    const pubDateRaw = block.match(/<pubDate>([\s\S]*?)<\/pubDate>/)?.[1] ?? '';
    const descRaw = block.match(/<description>([\s\S]*?)<\/description>/)?.[1] ?? '';
    const sourceRaw = block.match(/<source[^>]*>([\s\S]*?)<\/source>/)?.[1] ?? 'Google News';

    const headline = decodeXmlEntities(titleRaw);
    const summary = decodeXmlEntities(descRaw);
    const source = decodeXmlEntities(sourceRaw) || 'Google News';
    const url = linkRaw.trim();
    const parsedTime = pubDateRaw
      ? Math.floor(Date.parse(pubDateRaw) / 1000)
      : Math.floor(Date.now() / 1000);

    if (!headline) continue;
    idx += 1;
    items.push({
      id: `rss-${symbol}-${idx}`,
      headline,
      summary: summary && summary !== headline ? summary : headline,
      source,
      url,
      datetime: Number.isFinite(parsedTime)
        ? parsedTime
        : Math.floor(Date.now() / 1000),
      related: symbol,
      provider: 'google-rss',
    });
  }

  return items;
}

const FALLBACK_USD_TWD_RATE = 33.08;
let cachedFx = { rate: FALLBACK_USD_TWD_RATE, fetchedAt: 0 };

async function fetchUsdTwdRate() {
  const now = Date.now();
  // Cache FX rate for 10 minutes
  if (cachedFx.fetchedAt > 0 && now - cachedFx.fetchedAt < 10 * 60_000) {
    return cachedFx.rate;
  }
  try {
    const res = await fetch(
      'https://query1.finance.yahoo.com/v8/finance/chart/USDTWD=X?interval=1d&range=5d',
      {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        },
      }
    );
    if (res.ok) {
      const json = await res.json();
      const rate = json?.chart?.result?.[0]?.meta?.regularMarketPrice;
      if (typeof rate === 'number' && Number.isFinite(rate) && rate > 15 && rate < 60) {
        cachedFx = { rate: Number(rate.toFixed(3)), fetchedAt: now };
        return cachedFx.rate;
      }
    }
  } catch {
    // Fall back gracefully
  }
  return cachedFx.rate;
}

function formatDateYmd(date) {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

async function fetchYahooChart(yahooSymbol) {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(yahooSymbol)}?interval=1d&range=1mo`;
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
    },
  });
  if (!res.ok) return null;
  const json = await res.json();
  const result = json?.chart?.result?.[0];
  if (!result || !result.meta) return null;

  const meta = result.meta;
  const timestamps = Array.isArray(result.timestamp) ? result.timestamp : [];
  const closes = Array.isArray(result.indicators?.quote?.[0]?.close)
    ? result.indicators.quote[0].close
    : [];

  const validPoints = [];
  for (let i = 0; i < timestamps.length; i += 1) {
    const closeVal = closes[i];
    if (typeof closeVal === 'number' && Number.isFinite(closeVal)) {
      const dt = new Date(timestamps[i] * 1000);
      const dateStr = `${String(dt.getUTCMonth() + 1).padStart(2, '0')}/${String(dt.getUTCDate()).padStart(2, '0')}`;
      validPoints.push({ date: dateStr, price: Number(closeVal.toFixed(2)) });
    }
  }

  const sparkline = validPoints.slice(-7);
  const price =
    typeof meta.regularMarketPrice === 'number' && meta.regularMarketPrice > 0
      ? Number(meta.regularMarketPrice.toFixed(2))
      : sparkline.length > 0
        ? sparkline[sparkline.length - 1].price
        : null;

  if (price === null) return null;

  if (sparkline.length > 0) {
    sparkline[sparkline.length - 1] = {
      ...sparkline[sparkline.length - 1],
      price,
    };
  }

  const prevClose =
    sparkline.length >= 2
      ? sparkline[sparkline.length - 2].price
      : typeof meta.previousClose === 'number' && meta.previousClose > 0
        ? meta.previousClose
        : typeof meta.chartPreviousClose === 'number' && meta.chartPreviousClose > 0
          ? meta.chartPreviousClose
          : price;

  const change = Number((price - prevClose).toFixed(2));
  const changePercent =
    prevClose > 0 ? Number(((change / prevClose) * 100).toFixed(2)) : 0;

  return {
    c: price,
    d: change,
    dp: changePercent,
    pc: Number(prevClose.toFixed(2)),
    currency: meta.currency === 'TWD' ? 'NT$' : 'US$',
    shortName: meta.shortName || meta.longName || '',
    sparkline,
    yahooSymbol,
    provider: 'yahoo',
  };
}

async function fetchLiveMarketQuote(rawSymbol, finnhubKey) {
  const isTwNumeric = /^\d{4,6}[A-Z]?$/.test(rawSymbol);

  const yahooPromise = (async () => {
    try {
      if (isTwNumeric) {
        const twse = await fetchYahooChart(`${rawSymbol}.TW`);
        if (twse) return twse;
        return await fetchYahooChart(`${rawSymbol}.TWO`);
      }
      return await fetchYahooChart(rawSymbol);
    } catch {
      return null;
    }
  })();

  const finnhubPromise = (async () => {
    if (isTwNumeric || !finnhubKey) return null;
    try {
      const fhUrl = `https://finnhub.io/api/v1/quote?symbol=${encodeURIComponent(rawSymbol)}&token=${encodeURIComponent(finnhubKey)}`;
      const fhRes = await fetch(fhUrl);
      if (!fhRes.ok) return null;
      const data = await fhRes.json();
      if (!data || typeof data.c !== 'number' || data.c === 0) return null;
      return {
        c: Number(data.c.toFixed(2)),
        d: Number((data.d ?? 0).toFixed(2)),
        dp: Number((data.dp ?? 0).toFixed(2)),
        pc: Number((data.pc ?? data.c).toFixed(2)),
      };
    } catch {
      return null;
    }
  })();

  const [yahooQuote, finnhubQuote] = await Promise.all([
    yahooPromise,
    finnhubPromise,
  ]);

  if (finnhubQuote && yahooQuote) {
    const sparkline = [...yahooQuote.sparkline];
    if (sparkline.length > 0) {
      sparkline[sparkline.length - 1] = {
        ...sparkline[sparkline.length - 1],
        price: finnhubQuote.c,
      };
    }
    return {
      ...finnhubQuote,
      currency: 'US$',
      shortName: yahooQuote.shortName,
      sparkline,
      mappedSymbol: rawSymbol,
      provider: 'finnhub',
    };
  }

  if (finnhubQuote) {
    return {
      ...finnhubQuote,
      currency: 'US$',
      sparkline: [],
      mappedSymbol: rawSymbol,
      provider: 'finnhub',
    };
  }

  if (yahooQuote) {
    return {
      ...yahooQuote,
      mappedSymbol: yahooQuote.yahooSymbol,
    };
  }

  return null;
}

/**
 * Handles all `/api/*` endpoints. Returns true if handled, false otherwise.
 */
export async function handleApiRequest(
  req,
  res,
  serverKeys = {},
  overridePathname
) {
  const urlObj = new URL(req.url || '/', 'http://localhost');
  const pathname = overridePathname || urlObj.pathname;

  if (!pathname.startsWith('/api/')) {
    return false;
  }

  const clientIp = getClientIp(req);

  const serverGeminiKey = (serverKeys.geminiApiKey || '').trim();
  const serverFinnhubKey = (serverKeys.finnhubApiKey || '').trim();

  const headerGeminiKey = String(req.headers['x-gemini-key'] || '').trim();
  const headerFinnhubKey = String(req.headers['x-finnhub-key'] || '').trim();

  const effectiveGeminiKey = headerGeminiKey || serverGeminiKey;
  const effectiveFinnhubKey = headerFinnhubKey || serverFinnhubKey;

  try {
    // 1. Config status check (never exposes actual key values) + live USD/TWD FX rate
    if (pathname === '/api/config-status' && req.method === 'GET') {
      const usdTwdRate = await fetchUsdTwdRate();
      sendJson(res, 200, {
        hasServerGeminiKey: Boolean(serverGeminiKey),
        hasServerFinnhubKey: Boolean(serverFinnhubKey),
        usdTwdRate,
      });
      return true;
    }

    // 2. Finnhub Company News endpoint (with ADR mapping + date range)
    if (pathname === '/api/finnhub/news' && req.method === 'GET') {
      const rl = checkRateLimit(clientIp, 'finnhub-news', 40, 60_000);
      if (!rl.allowed) {
        sendJson(
          res,
          429,
          { error: `請求過於頻繁，請於 ${rl.retryAfterSec} 秒後再試` },
          { 'Retry-After': String(rl.retryAfterSec) }
        );
        return true;
      }

      const rawSymbol = (urlObj.searchParams.get('symbol') || '').trim().toUpperCase();
      const days = Math.min(30, Math.max(1, Number(urlObj.searchParams.get('days') || '14')));

      if (!rawSymbol) {
        sendJson(res, 400, { error: 'Missing symbol parameter' });
        return true;
      }

      if (!effectiveFinnhubKey) {
        sendJson(res, 200, {
          source: 'none',
          mappedSymbol: TW_TO_FINNHUB_ADR[rawSymbol] || rawSymbol,
          articles: [],
          warning: '尚未設定 Finnhub API Key',
        });
        return true;
      }

      const mappedSymbol = TW_TO_FINNHUB_ADR[rawSymbol] || rawSymbol;
      if (/^\d+$/.test(mappedSymbol)) {
        sendJson(res, 200, {
          source: 'finnhub-unsupported-ticker',
          mappedSymbol,
          articles: [],
          warning: `Finnhub 免費版 company-news 主要支援美股與 ADR（${rawSymbol} 將改用即時財經新聞備援）`,
        });
        return true;
      }

      const toDate = new Date();
      const fromDate = new Date(toDate.getTime() - days * 24 * 60 * 60 * 1000);
      const fromStr = formatDateYmd(fromDate);
      const toStr = formatDateYmd(toDate);

      const fhUrl = `https://finnhub.io/api/v1/company-news?symbol=${encodeURIComponent(mappedSymbol)}&from=${fromStr}&to=${toStr}&token=${encodeURIComponent(effectiveFinnhubKey)}`;
      const fhRes = await fetch(fhUrl);

      if (!fhRes.ok) {
        const errText = await fhRes.text();
        sendJson(res, fhRes.status, {
          error: `Finnhub API 錯誤 (${fhRes.status})`,
          detail: errText.slice(0, 200),
        });
        return true;
      }

      const rawArticles = await fhRes.json();
      const articles = (Array.isArray(rawArticles) ? rawArticles : [])
        .filter((a) => a && typeof a.headline === 'string' && a.headline.trim().length > 0)
        .slice(0, 12)
        .map((a, idx) => ({
          id: String(a.id ?? `fh-${mappedSymbol}-${idx}`),
          headline: a.headline.trim(),
          summary: (a.summary || a.headline || '').trim(),
          source: (a.source || 'Finnhub').trim(),
          url: a.url || '',
          datetime: a.datetime || Math.floor(Date.now() / 1000),
          related: a.related || mappedSymbol,
          provider: 'finnhub',
        }));

      sendJson(res, 200, {
        source: 'finnhub',
        mappedSymbol,
        from: fromStr,
        to: toStr,
        articles,
      });
      return true;
    }

    // 3. Live Quote + 7-Day Sparkline endpoint (supports both Taiwan TWSE/TPEx via Yahoo Finance and US via Finnhub + Yahoo)
    if (pathname === '/api/finnhub/quote' && req.method === 'GET') {
      const rl = checkRateLimit(clientIp, 'finnhub-quote', 50, 60_000);
      if (!rl.allowed) {
        sendJson(res, 200, { quote: null });
        return true;
      }

      const rawSymbol = (urlObj.searchParams.get('symbol') || '').trim().toUpperCase();
      if (!rawSymbol) {
        sendJson(res, 200, { quote: null });
        return true;
      }

      const quote = await fetchLiveMarketQuote(rawSymbol, effectiveFinnhubKey);
      sendJson(res, 200, { quote });
      return true;
    }

    // 4. Fallback Live News RSS endpoint
    if (pathname === '/api/news-fallback' && req.method === 'GET') {
      const rl = checkRateLimit(clientIp, 'news-rss', 40, 60_000);
      if (!rl.allowed) {
        sendJson(res, 429, { error: '新聞抓取過於頻繁，請稍後再試' });
        return true;
      }

      const rawSymbol = (urlObj.searchParams.get('symbol') || '').trim().toUpperCase();
      if (!rawSymbol) {
        sendJson(res, 400, { error: 'Missing symbol parameter' });
        return true;
      }

      const isTw = /^\d{4,6}$/.test(rawSymbol);
      const searchQuery =
        TICKER_QUERY_HINTS[rawSymbol] ||
        (isTw ? `${rawSymbol} 台股 財報 法說會 新聞` : `${rawSymbol} stock earnings news`);

      const hl = isTw ? 'zh-TW' : 'en-US';
      const gl = isTw ? 'TW' : 'US';
      const ceid = isTw ? 'TW:zh-Hant' : 'US:en';

      const rssUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(searchQuery)}&hl=${hl}&gl=${gl}&ceid=${ceid}`;
      const rssRes = await fetch(rssUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; StockSignalSynthesizer/1.0)',
        },
      });

      if (!rssRes.ok) {
        sendJson(res, 200, { source: 'google-rss', articles: [] });
        return true;
      }

      const xml = await rssRes.text();
      const articles = parseGoogleNewsRss(xml, rawSymbol);

      sendJson(res, 200, {
        source: 'google-rss',
        query: searchQuery,
        articles,
      });
      return true;
    }

    // 5. Gemini Structured JSON Synthesis endpoint
    if (pathname === '/api/gemini/synthesize' && req.method === 'POST') {
      // Stricter rate limit for AI synthesis (20 req/min per IP)
      const rl = checkRateLimit(clientIp, 'gemini-synth', 20, 60_000);
      if (!rl.allowed) {
        sendJson(
          res,
          429,
          { error: `AI 提純次數已達單分鐘上限，請於 ${rl.retryAfterSec} 秒後再試` },
          { 'Retry-After': String(rl.retryAfterSec) }
        );
        return true;
      }

      if (!effectiveGeminiKey) {
        sendJson(res, 400, {
          error: '未設定 Gemini API Key，請於環境變數或右上角 API 設定中填入',
        });
        return true;
      }

      const body = await readJsonBody(req);
      const symbol = String(body.symbol || 'CUSTOM').trim().toUpperCase();
      const stockName = String(body.stockName || '').trim();
      const model = String(body.model || 'gemini-2.5-flash').trim();
      const rawText = String(body.rawText || '').trim();
      const newsSourceName = String(body.newsSourceName || '自訂文本').trim();

      if (!rawText) {
        sendJson(res, 400, { error: '缺少待提純的新聞或逐字稿內容' });
        return true;
      }

      const prompt = `你是一位頂尖台美股買方分析師，專門幫投資人從法說會逐字稿與財經新聞雜訊中提純真正的投資訊號。
請針對標的「${symbol}${stockName ? ` (${stockName})` : ''}」與以下來自「${newsSourceName}」的最新原文內容，嚴格輸出繁體中文（台灣財經習慣用語）的結構化 JSON。

撰寫規則：
1. 絕對過濾廢話與重複公關詞彙，只留對股價有實質影響的訊號。
2. tldr 必須在 2 句話以內（約 60~110 字），一針見血給出白話觀察結論。
3. sentimentScore 為 0~100 整數（>=70 偏多樂觀、55~69 中性偏多、41~54 多空觀望、<=40 偏空警戒）。
4. catalysts（核心利多與催化劑）、risks（潛在風險與財報地雷）、terms（該批新聞出現的專業財經術語白話翻譯）各必須剛好 3 筆。
5. 若原文為英文新聞（例如 Finnhub 美股新聞），請全部精準翻譯並提純為流暢的繁體中文分析。

待分析原文內容：
${rawText.slice(0, 14000)}`;

      const responseSchema = {
        type: 'OBJECT',
        properties: {
          symbol: { type: 'STRING' },
          name: { type: 'STRING' },
          englishName: { type: 'STRING' },
          sentimentScore: { type: 'INTEGER' },
          sentimentLabel: { type: 'STRING' },
          sentimentSummary: { type: 'STRING' },
          tldr: { type: 'STRING' },
          catalysts: {
            type: 'ARRAY',
            items: {
              type: 'OBJECT',
              properties: {
                id: { type: 'STRING' },
                title: { type: 'STRING' },
                summary: { type: 'STRING' },
                impact: { type: 'STRING', enum: ['高', '中'] },
                metric: { type: 'STRING' },
              },
              required: ['id', 'title', 'summary', 'impact', 'metric'],
            },
          },
          risks: {
            type: 'ARRAY',
            items: {
              type: 'OBJECT',
              properties: {
                id: { type: 'STRING' },
                title: { type: 'STRING' },
                summary: { type: 'STRING' },
                severity: { type: 'STRING', enum: ['高', '中'] },
                metric: { type: 'STRING' },
              },
              required: ['id', 'title', 'summary', 'severity', 'metric'],
            },
          },
          terms: {
            type: 'ARRAY',
            items: {
              type: 'OBJECT',
              properties: {
                id: { type: 'STRING' },
                term: { type: 'STRING' },
                englishTerm: { type: 'STRING' },
                plainExplanation: { type: 'STRING' },
                direction: { type: 'STRING', enum: ['bullish', 'bearish', 'neutral'] },
                directionLabel: { type: 'STRING' },
                priceImpactDetail: { type: 'STRING' },
              },
              required: [
                'id',
                'term',
                'englishTerm',
                'plainExplanation',
                'direction',
                'directionLabel',
                'priceImpactDetail',
              ],
            },
          },
        },
        required: [
          'symbol',
          'name',
          'englishName',
          'sentimentScore',
          'sentimentLabel',
          'sentimentSummary',
          'tldr',
          'catalysts',
          'risks',
          'terms',
        ],
      };

      const geminiEndpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(effectiveGeminiKey)}`;

      const startedAt = Date.now();
      const generationConfig = {
        temperature: 0.25,
        maxOutputTokens: 2500,
        responseMimeType: 'application/json',
        responseSchema,
      };

      if (model.includes('2.5-flash')) {
        generationConfig.thinkingConfig = { thinkingBudget: 0 };
      }

      const gRes = await fetch(geminiEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig,
        }),
      });

      if (!gRes.ok) {
        const errText = await gRes.text();
        sendJson(res, gRes.status, {
          error: `Gemini API 錯誤 (${gRes.status})`,
          detail: errText.slice(0, 300),
        });
        return true;
      }

      const payload = await gRes.json();
      const textOutput = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!textOutput) {
        sendJson(res, 502, { error: 'Gemini 未回傳有效內容' });
        return true;
      }

      const parsed = JSON.parse(textOutput);
      const latencyMs = Date.now() - startedAt;

      sendJson(
        res,
        200,
        {
          data: parsed,
          meta: { model, latencyMs },
        },
        { 'X-RateLimit-Remaining': String(rl.remaining) }
      );
      return true;
    }

    sendJson(res, 404, { error: 'Unknown API endpoint' });
    return true;
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal proxy error';
    sendJson(res, 500, { error: message });
    return true;
  }
}
