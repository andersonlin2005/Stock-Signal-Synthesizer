import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';
import { loadEnv } from 'vite';

export interface ServerNewsArticle {
  id: string;
  headline: string;
  summary: string;
  source: string;
  url: string;
  datetime: number; // unix seconds
  related?: string;
  provider: 'finnhub' | 'google-rss';
}

// Map common Taiwan tickers to their US ADR symbols so Finnhub company-news can fetch them
const TW_TO_FINNHUB_ADR: Record<string, string> = {
  '2330': 'TSM',
  '2303': 'UMC',
  '2412': 'CHT',
  '3711': 'ASX',
};

const TICKER_QUERY_HINTS: Record<string, string> = {
  '2330': '台積電 OR TSMC 2330 法說會 財報',
  '0050': '0050 元大台灣50 台股 大盤 外資',
  NVDA: 'NVIDIA NVDA earnings AI stock',
  AAPL: 'Apple AAPL earnings iPhone AI stock',
};

function sendJson(res: ServerResponse, status: number, body: unknown) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(body));
}

async function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  if (!raw.trim()) return {};
  return JSON.parse(raw) as Record<string, unknown>;
}

function decodeXmlEntities(text: string): string {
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

function parseGoogleNewsRss(xml: string, symbol: string): ServerNewsArticle[] {
  const items: ServerNewsArticle[] = [];
  const itemRegex = /<item>([\s\S]*?)<\/item>/g;
  let match: RegExpExecArray | null;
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
    const parsedTime = pubDateRaw ? Math.floor(Date.parse(pubDateRaw) / 1000) : Math.floor(Date.now() / 1000);

    if (!headline) continue;
    idx += 1;
    items.push({
      id: `rss-${symbol}-${idx}`,
      headline,
      summary: summary && summary !== headline ? summary : headline,
      source,
      url,
      datetime: Number.isFinite(parsedTime) ? parsedTime : Math.floor(Date.now() / 1000),
      related: symbol,
      provider: 'google-rss',
    });
  }

  return items;
}

function formatDateYmd(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function stockSignalApiPlugin(): Plugin {
  return {
    name: 'stock-signal-api-proxy',
    configureServer(server) {
      const env = loadEnv(server.config.mode, process.cwd(), '');

      server.middlewares.use(async (req, res, next) => {
        if (!req.url || !req.url.startsWith('/api/')) {
          return next();
        }

        const urlObj = new URL(req.url, 'http://localhost');
        const pathname = urlObj.pathname;

        const serverGeminiKey = (env.GEMINI_API_KEY || '').trim();
        const serverFinnhubKey = (env.FINNHUB_API_KEY || '').trim();

        const headerGeminiKey = String(req.headers['x-gemini-key'] || '').trim();
        const headerFinnhubKey = String(req.headers['x-finnhub-key'] || '').trim();

        const effectiveGeminiKey = headerGeminiKey || serverGeminiKey;
        const effectiveFinnhubKey = headerFinnhubKey || serverFinnhubKey;

        try {
          // 1. Config status check (never exposes actual key values)
          if (pathname === '/api/config-status' && req.method === 'GET') {
            return sendJson(res, 200, {
              hasServerGeminiKey: Boolean(serverGeminiKey),
              hasServerFinnhubKey: Boolean(serverFinnhubKey),
            });
          }

          // 2. Finnhub Company News endpoint (with ADR mapping + date range)
          if (pathname === '/api/finnhub/news' && req.method === 'GET') {
            const rawSymbol = (urlObj.searchParams.get('symbol') || '').trim().toUpperCase();
            const days = Math.min(30, Math.max(1, Number(urlObj.searchParams.get('days') || '14')));

            if (!rawSymbol) {
              return sendJson(res, 400, { error: 'Missing symbol parameter' });
            }

            if (!effectiveFinnhubKey) {
              return sendJson(res, 200, {
                source: 'none',
                mappedSymbol: TW_TO_FINNHUB_ADR[rawSymbol] || rawSymbol,
                articles: [],
                warning: '尚未設定 Finnhub API Key',
              });
            }

            const mappedSymbol = TW_TO_FINNHUB_ADR[rawSymbol] || rawSymbol;
            // Pure Taiwan numeric tickers without ADR mapping are unsupported by Finnhub company-news free tier
            if (/^\d+$/.test(mappedSymbol)) {
              return sendJson(res, 200, {
                source: 'finnhub-unsupported-ticker',
                mappedSymbol,
                articles: [],
                warning: `Finnhub 免費版 company-news 主要支援美股與 ADR（${rawSymbol} 將改用即時財經新聞備援）`,
              });
            }

            const toDate = new Date();
            const fromDate = new Date(toDate.getTime() - days * 24 * 60 * 60 * 1000);
            const fromStr = formatDateYmd(fromDate);
            const toStr = formatDateYmd(toDate);

            const fhUrl = `https://finnhub.io/api/v1/company-news?symbol=${encodeURIComponent(mappedSymbol)}&from=${fromStr}&to=${toStr}&token=${encodeURIComponent(effectiveFinnhubKey)}`;
            const fhRes = await fetch(fhUrl);

            if (!fhRes.ok) {
              const errText = await fhRes.text();
              return sendJson(res, fhRes.status, {
                error: `Finnhub API 錯誤 (${fhRes.status})`,
                detail: errText.slice(0, 200),
              });
            }

            const rawArticles = (await fhRes.json()) as Array<{
              id?: number;
              headline?: string;
              summary?: string;
              source?: string;
              url?: string;
              datetime?: number;
              related?: string;
            }>;

            const articles: ServerNewsArticle[] = (Array.isArray(rawArticles) ? rawArticles : [])
              .filter((a) => a && typeof a.headline === 'string' && a.headline.trim().length > 0)
              .slice(0, 12)
              .map((a, idx) => ({
                id: String(a.id ?? `fh-${mappedSymbol}-${idx}`),
                headline: a.headline!.trim(),
                summary: (a.summary || a.headline || '').trim(),
                source: (a.source || 'Finnhub').trim(),
                url: a.url || '',
                datetime: a.datetime || Math.floor(Date.now() / 1000),
                related: a.related || mappedSymbol,
                provider: 'finnhub',
              }));

            return sendJson(res, 200, {
              source: 'finnhub',
              mappedSymbol,
              from: fromStr,
              to: toStr,
              articles,
            });
          }

          // 3. Finnhub Real-time Quote endpoint (US equities directly; avoid mixing USD ADR quote into TWSE NT$ display)
          if (pathname === '/api/finnhub/quote' && req.method === 'GET') {
            const rawSymbol = (urlObj.searchParams.get('symbol') || '').trim().toUpperCase();
            if (!rawSymbol || !effectiveFinnhubKey || /^\d+$/.test(rawSymbol)) {
              return sendJson(res, 200, { quote: null });
            }

            const fhUrl = `https://finnhub.io/api/v1/quote?symbol=${encodeURIComponent(rawSymbol)}&token=${encodeURIComponent(effectiveFinnhubKey)}`;
            const fhRes = await fetch(fhUrl);
            if (!fhRes.ok) {
              return sendJson(res, 200, { quote: null });
            }
            const data = (await fhRes.json()) as { c?: number; d?: number; dp?: number; pc?: number };
            if (!data || typeof data.c !== 'number' || data.c === 0) {
              return sendJson(res, 200, { quote: null });
            }

            return sendJson(res, 200, {
              quote: {
                c: data.c,
                d: data.d ?? 0,
                dp: data.dp ?? 0,
                pc: data.pc ?? data.c,
                mappedSymbol: rawSymbol,
              },
            });
          }

          // 4. Fallback Live News RSS endpoint (for Taiwan tickers or when Finnhub key is empty)
          if (pathname === '/api/news-fallback' && req.method === 'GET') {
            const rawSymbol = (urlObj.searchParams.get('symbol') || '').trim().toUpperCase();
            if (!rawSymbol) {
              return sendJson(res, 400, { error: 'Missing symbol parameter' });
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
              return sendJson(res, 200, { source: 'google-rss', articles: [] });
            }

            const xml = await rssRes.text();
            const articles = parseGoogleNewsRss(xml, rawSymbol);

            return sendJson(res, 200, {
              source: 'google-rss',
              query: searchQuery,
              articles,
            });
          }

          // 5. Gemini Structured JSON Synthesis endpoint
          if (pathname === '/api/gemini/synthesize' && req.method === 'POST') {
            if (!effectiveGeminiKey) {
              return sendJson(res, 400, {
                error: '未設定 Gemini API Key，請於 .env.local 或右上角 API 設定中填入',
              });
            }

            const body = await readJsonBody(req);
            const symbol = String(body.symbol || 'CUSTOM').trim().toUpperCase();
            const stockName = String(body.stockName || '').trim();
            const model = String(body.model || 'gemini-2.5-flash').trim();
            const rawText = String(body.rawText || '').trim();
            const newsSourceName = String(body.newsSourceName || '自訂文本').trim();

            if (!rawText) {
              return sendJson(res, 400, { error: '缺少待提純的新聞或逐字稿內容' });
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
            const generationConfig: Record<string, unknown> = {
              temperature: 0.25,
              maxOutputTokens: 2500,
              responseMimeType: 'application/json',
              responseSchema,
            };

            // Disable extra thinking latency on 2.5-flash for snappy dashboard demo response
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
              return sendJson(res, gRes.status, {
                error: `Gemini API 錯誤 (${gRes.status})`,
                detail: errText.slice(0, 300),
              });
            }

            const payload = (await gRes.json()) as {
              candidates?: Array<{
                content?: { parts?: Array<{ text?: string }> };
              }>;
            };
            const textOutput = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
            if (!textOutput) {
              return sendJson(res, 502, { error: 'Gemini 未回傳有效內容' });
            }

            const parsed = JSON.parse(textOutput);
            const latencyMs = Date.now() - startedAt;

            return sendJson(res, 200, {
              data: parsed,
              meta: {
                model,
                latencyMs,
              },
            });
          }

          return sendJson(res, 404, { error: 'Unknown API endpoint' });
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Internal proxy error';
          return sendJson(res, 500, { error: message });
        }
      });
    },
  };
}
