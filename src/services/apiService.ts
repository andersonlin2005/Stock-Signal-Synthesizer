import { MOCK_STOCK_DATA } from '../data/mockStocks';
import {
  AnalysisRunMode,
  ApiConfig,
  NewsArticle,
  ServerConfigStatus,
  SparklinePoint,
  StockAnalysis,
} from '../types/stock';

const STORAGE_KEY = 'sss_api_config_v1';

export const DEFAULT_API_CONFIG: ApiConfig = {
  geminiApiKey: '',
  finnhubApiKey: '',
  geminiModel: 'gemini-2.5-flash',
};

export function loadApiConfig(): ApiConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_API_CONFIG;
    return { ...DEFAULT_API_CONFIG, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_API_CONFIG;
  }
}

export function saveApiConfig(config: ApiConfig): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export const DEFAULT_USD_TWD_RATE = 33.08;

export async function fetchServerConfigStatus(): Promise<ServerConfigStatus> {
  try {
    const res = await fetch('/api/config-status');
    if (!res.ok) {
      return {
        hasServerGeminiKey: false,
        hasServerFinnhubKey: false,
        usdTwdRate: DEFAULT_USD_TWD_RATE,
      };
    }
    const data = (await res.json()) as ServerConfigStatus;
    return {
      ...data,
      usdTwdRate:
        typeof data.usdTwdRate === 'number' && data.usdTwdRate > 0
          ? data.usdTwdRate
          : DEFAULT_USD_TWD_RATE,
    };
  } catch {
    return {
      hasServerGeminiKey: false,
      hasServerFinnhubKey: false,
      usdTwdRate: DEFAULT_USD_TWD_RATE,
    };
  }
}

export interface FinnhubQuote {
  c: number;
  d: number;
  dp: number;
  pc: number;
  currency?: 'NT$' | 'US$';
  shortName?: string;
  sparkline?: SparklinePoint[];
  mappedSymbol?: string;
  provider?: 'finnhub' | 'yahoo';
}

interface NewsFetchResult {
  articles: NewsArticle[];
  provider: 'finnhub' | 'google-rss' | 'none';
  mappedSymbol?: string;
  notice?: string;
}

/**
 * Fetches Finnhub real-time quote through our local Vite proxy (avoids browser CORS).
 */
export async function fetchStockQuoteFromFinnhub(
  symbol: string,
  config: ApiConfig
): Promise<FinnhubQuote | null> {
  const cleanSymbol = symbol.trim().toUpperCase();
  try {
    const headers: Record<string, string> = {};
    if (config.finnhubApiKey.trim()) {
      headers['x-finnhub-key'] = config.finnhubApiKey.trim();
    }
    const res = await fetch(
      `/api/finnhub/quote?symbol=${encodeURIComponent(cleanSymbol)}`,
      { headers }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as { quote: FinnhubQuote | null };
    return data.quote || null;
  } catch {
    return null;
  }
}

/**
 * Fetches latest news for a ticker:
 * 1) Tries Finnhub company-news first (supports US stocks + TW ADR mapping like 2330 -> TSM).
 * 2) If Finnhub key is missing or returns 0 articles (e.g. TW-only ETF 0050), seamlessly falls back
 *    to live Google News RSS via server proxy so real-time news ALWAYS flows into Gemini!
 */
export async function fetchLiveNewsList(
  symbol: string,
  config: ApiConfig
): Promise<NewsFetchResult> {
  const cleanSymbol = symbol.trim().toUpperCase();
  const headers: Record<string, string> = {};
  if (config.finnhubApiKey.trim()) {
    headers['x-finnhub-key'] = config.finnhubApiKey.trim();
  }

  let finnhubNotice: string | undefined;
  let mappedSymbol: string | undefined;

  // Step 1: Try Finnhub company-news
  try {
    const fhRes = await fetch(
      `/api/finnhub/news?symbol=${encodeURIComponent(cleanSymbol)}&days=14`,
      { headers }
    );
    if (fhRes.ok) {
      const fhData = (await fhRes.json()) as {
        source: string;
        mappedSymbol?: string;
        articles?: NewsArticle[];
        warning?: string;
      };
      mappedSymbol = fhData.mappedSymbol;
      if (fhData.warning) finnhubNotice = fhData.warning;

      if (Array.isArray(fhData.articles) && fhData.articles.length > 0) {
        return {
          articles: fhData.articles,
          provider: 'finnhub',
          mappedSymbol,
        };
      }
    } else {
      const errBody = (await fhRes.json().catch(() => ({}))) as { error?: string };
      finnhubNotice = errBody.error || `Finnhub 請求失敗 (${fhRes.status})`;
    }
  } catch {
    finnhubNotice = 'Finnhub 連線異常，自動切換至即時財經新聞備援';
  }

  // Step 2: Live Google News RSS fallback via Vite server proxy
  try {
    const rssRes = await fetch(
      `/api/news-fallback?symbol=${encodeURIComponent(cleanSymbol)}`
    );
    if (rssRes.ok) {
      const rssData = (await rssRes.json()) as {
        articles?: NewsArticle[];
      };
      if (Array.isArray(rssData.articles) && rssData.articles.length > 0) {
        return {
          articles: rssData.articles,
          provider: 'google-rss',
          mappedSymbol,
          notice:
            finnhubNotice ||
            '已自動使用即時財經新聞源抓取（設定 Finnhub Key 後將優先串接 Finnhub 專屬新聞流）',
        };
      }
    }
  } catch {
    // Ignore and return empty
  }

  return {
    articles: [],
    provider: 'none',
    mappedSymbol,
    notice: finnhubNotice || '目前無法抓取外部即時新聞',
  };
}

export function formatNewsDigestForGemini(articles: NewsArticle[]): string {
  return articles
    .slice(0, 10)
    .map((a, index) => {
      const dateStr = new Date(a.datetime * 1000).toISOString().slice(0, 10);
      const cleanSummary =
        a.summary && a.summary !== a.headline ? `\n摘要：${a.summary}` : '';
      return `[新聞 ${index + 1}] (${a.source} | ${dateStr})\n標題：${a.headline}${cleanSummary}`;
    })
    .join('\n\n');
}

interface GeminiProxyResponse {
  data?: Partial<StockAnalysis>;
  meta?: {
    model: string;
    latencyMs: number;
  };
  error?: string;
}

/**
 * Calls our server-side Gemini proxy (/api/gemini/synthesize) with strict JSON schema output.
 * Automatically uses server .env.local GEMINI_API_KEY unless overridden by user UI config.
 */
export async function synthesizeWithGemini(
  rawText: string,
  symbolHint: string,
  config: ApiConfig,
  options?: { stockName?: string; newsSourceName?: string }
): Promise<{
  parsed: Partial<StockAnalysis> | null;
  model?: string;
  latencyMs?: number;
  error?: string;
}> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (config.geminiApiKey.trim()) {
    headers['x-gemini-key'] = config.geminiApiKey.trim();
  }

  try {
    const res = await fetch('/api/gemini/synthesize', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        symbol: symbolHint || 'CUSTOM',
        stockName: options?.stockName || '',
        model: config.geminiModel || 'gemini-2.5-flash',
        rawText,
        newsSourceName: options?.newsSourceName || '自訂文本',
      }),
    });

    const payload = (await res.json()) as GeminiProxyResponse;
    if (!res.ok || !payload.data) {
      return {
        parsed: null,
        error: payload.error || `Gemini 提純失敗 (${res.status})`,
      };
    }

    return {
      parsed: payload.data,
      model: payload.meta?.model || config.geminiModel,
      latencyMs: payload.meta?.latencyMs,
    };
  } catch (err) {
    return {
      parsed: null,
      error: err instanceof Error ? err.message : 'Gemini 連線失敗',
    };
  }
}

/**
 * Builds baseline quote/sparkline metadata for any known or dynamic ticker.
 */
function buildBaseProfile(rawSymbol: string): StockAnalysis {
  const symbol = rawSymbol.trim().toUpperCase();
  const preset = MOCK_STOCK_DATA[symbol];
  if (preset) {
    return {
      ...preset,
      updatedAt: '剛剛更新',
      isCustomText: false,
      fetchedNews: [],
      pipeline: {
        newsProvider: 'mock',
        aiEngine: 'mock',
        articleCount: 0,
      },
    };
  }

  const isTW = /^\d{4,6}$/.test(symbol);
  const seed = symbol.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const basePrice = isTW ? 85 + (seed % 420) : 60 + (seed % 260);
  const pct = Number((((seed % 11) - 4.5) * 0.65).toFixed(2));
  const change = Number(((basePrice * pct) / 100).toFixed(2));
  const score = Math.min(86, Math.max(34, 58 + Math.round(pct * 5)));

  return {
    symbol,
    name: isTW ? `台股標的 ${symbol}` : `${symbol} Corp.`,
    englishName: isTW ? `TWSE ${symbol}` : `${symbol} Equity`,
    market: isTW ? 'TWSE' : 'NASDAQ',
    currency: isTW ? 'NT$' : 'US$',
    price: Number(basePrice.toFixed(2)),
    change,
    changePercent: pct,
    sparkline: Array.from({ length: 7 }, (_, i) => ({
      date: `D-${6 - i === 0 ? '0' : 6 - i}`,
      price: Number(
        (
          basePrice -
          change +
          (change * i) / 6 +
          Math.sin(seed + i) * (basePrice * 0.012)
        ).toFixed(2)
      ),
    })),
    sentimentScore: score,
    sentimentLabel: score >= 65 ? '偏多關注' : score >= 48 ? '中性震盪' : '偏空觀望',
    sentimentSummary: `已載入 ${symbol} 結構化訊號範本；切至 Live AI 模式可即時抓取新聞並以 Gemini 提純。`,
    tldr: `${symbol} 目前處於基本面驗證與市場預期重新定價階段，核心觀察重點在於下季營收成長率與毛利率表現。切換至 Live 模式或貼上最新逐字稿即可進行即時提純。`,
    sourceLabel: 'Demo 模擬資料',
    updatedAt: '剛剛更新',
    noiseReduction: {
      originalChars: 2640,
      signalCount: 6,
      noiseFilteredPercent: 82,
    },
    catalysts: [
      {
        id: `${symbol}-c1`,
        title: '核心產品線市佔維持穩定，營收具防禦韌性',
        summary: `${symbol} 主力業務在產業內保有一定議價能力，若下季財報優於市場共識將有機會觸發估值修復。`,
        impact: '高',
        metric: '營收韌性觀察',
      },
      {
        id: `${symbol}-c2`,
        title: '費用控管見效，營業利益率具改善空間',
        summary: '近期管理層聚焦高毛利業務並嚴控營運費用，有助於在營收溫和成長下維持獲利水準。',
        impact: '中',
        metric: '營益率改善',
      },
      {
        id: `${symbol}-c3`,
        title: '法人籌碼逢回承接，技術面具階段支撐',
        summary: '近期量價結構顯示長線資金對拉回具承接意願，須持續觀察後續法人目標價調整方向。',
        impact: '中',
        metric: '籌碼支撐訊號',
      },
    ],
    risks: [
      {
        id: `${symbol}-r1`,
        title: '產業競爭加劇恐壓縮短期產品定價權',
        summary: '同業持續推出具價格優勢的替代方案，須防範為保市佔而犧牲毛利率的潛在風險。',
        severity: '高',
        metric: '毛利保衛戰',
      },
      {
        id: `${symbol}-r2`,
        title: '總體利率與匯率波動影響跨國營運表現',
        summary: '美元走勢與終端消費力道仍具不確定性，可能造成單季業外匯兌損益波動。',
        severity: '中',
        metric: '匯率與總經變數',
      },
      {
        id: `${symbol}-r3`,
        title: '目前為離線 Demo 範本，建議切換 Live 模式抓取最新新聞',
        summary: '開啟上方 Live AI 串接模式即可自動抓取即時新聞列表並餵給 Gemini 進行真實提純。',
        severity: '中',
        metric: '離線範本模式',
      },
    ],
    terms: [
      {
        id: `${symbol}-t1`,
        term: '毛利率',
        englishTerm: 'Gross Margin',
        plainExplanation: '賣出商品扣掉直接製造成本後的利潤比例，是最能直接看出產品有沒有競爭力的數字。',
        direction: 'bullish',
        directionLabel: '毛利率攀升為強勢利多',
        priceImpactDetail: '毛利率連續季增代表定價權增強，法人通常會調高獲利預估。',
      },
      {
        id: `${symbol}-t2`,
        term: '營業利益率',
        englishTerm: 'Operating Margin',
        plainExplanation: '毛利再扣掉研發、行銷與管理費用後剩下來的本業獲利比例，代表公司「管錢」的效率。',
        direction: 'bullish',
        directionLabel: '本業效率提升支撐估值',
        priceImpactDetail: '營收持平但營益率上升，代表降本增效成功，有利於股價抗跌。',
      },
      {
        id: `${symbol}-t3`,
        term: '本益比',
        englishTerm: 'P/E Ratio',
        plainExplanation: '股價除以每股獲利，用來衡量市場願意用幾年的獲利來買進這家公司。',
        direction: 'neutral',
        directionLabel: '須搭配成長率綜合評估',
        priceImpactDetail: '高本益比需要高成長率支撐，一旦成長趨緩容易面臨估值下修。',
      },
    ],
    dataSourceMode: 'mock',
    fetchedNews: [],
    pipeline: {
      newsProvider: 'mock',
      aiEngine: 'mock',
      articleCount: 0,
    },
  };
}

/**
 * Intelligent local fallback synthesizer when in offline Mock mode or Gemini is unavailable.
 */
export function synthesizeCustomTextFallback(
  rawText: string,
  symbolHint?: string
): StockAnalysis {
  const text = rawText.trim();
  const normalized = text.toUpperCase();

  let matchedBase: StockAnalysis | null = null;
  const candidateHint = symbolHint?.trim().toUpperCase();
  if (candidateHint && MOCK_STOCK_DATA[candidateHint]) {
    matchedBase = MOCK_STOCK_DATA[candidateHint];
  } else if (normalized.includes('2330') || text.includes('台積電') || normalized.includes('TSMC')) {
    matchedBase = MOCK_STOCK_DATA['2330'];
  } else if (normalized.includes('NVDA') || text.includes('輝達') || normalized.includes('BLACKWELL')) {
    matchedBase = MOCK_STOCK_DATA['NVDA'];
  } else if (normalized.includes('0050') || text.includes('台灣50')) {
    matchedBase = MOCK_STOCK_DATA['0050'];
  } else if (normalized.includes('AAPL') || text.includes('蘋果') || normalized.includes('IPHONE')) {
    matchedBase = MOCK_STOCK_DATA['AAPL'];
  }

  const bullishKeywords = [
    '成長', '優於預期', '上修', '創新高', '強勁', '倍增', '供不應求', '擴充',
    '攀升', '量產', '突破', '超前', '利多', '回購', 'beat', 'growth', 'record', 'strong',
  ];
  const bearishKeywords = [
    '稀釋', '下滑', '放緩', '風險', '壓力', '關稅', '管制', '衰退', '緩慢',
    '縮減', '承壓', '下修', '空單', '虧損', '延後', 'risk', 'decline', 'tariff', 'headwind',
  ];

  let bullHits = 0;
  let bearHits = 0;
  for (const kw of bullishKeywords) {
    if (text.toLowerCase().includes(kw.toLowerCase())) bullHits += 1;
  }
  for (const kw of bearishKeywords) {
    if (text.toLowerCase().includes(kw.toLowerCase())) bearHits += 1;
  }

  const rawScore = Math.round(52 + bullHits * 6.5 - bearHits * 5.5);
  const sentimentScore = Math.max(18, Math.min(92, rawScore));
  const sentimentLabel =
    sentimentScore >= 72
      ? '偏多樂觀'
      : sentimentScore >= 58
        ? '中性偏多'
        : sentimentScore >= 43
          ? '多空分歧觀望'
          : '偏空警戒';

  const base = matchedBase ?? buildBaseProfile(candidateHint || 'CUSTOM');
  const filteredPercent = Math.min(
    95,
    Math.max(72, Math.round((1 - 180 / Math.max(text.length, 450)) * 100))
  );

  return {
    ...base,
    sentimentScore,
    sentimentLabel,
    sentimentSummary:
      sentimentScore >= 65
        ? `原文共 ${text.length.toLocaleString()} 字，提純結果顯示核心成長訊號明顯壓過短期雜訊。`
        : sentimentScore >= 45
          ? `原文共 ${text.length.toLocaleString()} 字，利多與成本風險並存，市場短線偏向觀望消化。`
          : `原文共 ${text.length.toLocaleString()} 字，風險與下修警訊佔比偏高，建議嚴控持股風險。`,
    tldr: matchedBase
      ? `【自訂文本提純】${matchedBase.tldr}`
      : `從您貼上的 ${text.length.toLocaleString()} 字文本中提純出 6 項核心訊號：成長動能集中於高階核心業務，但需緊盯成本稀釋與外部政策變數。建議以毛利率變化作為後續進出依據。`,
    sourceLabel: `自訂文本本地提純（${text.length.toLocaleString()} 字）`,
    updatedAt: '剛剛完成提純',
    noiseReduction: {
      originalChars: text.length,
      signalCount: 6,
      noiseFilteredPercent: filteredPercent,
    },
    isCustomText: true,
    dataSourceMode: 'mock',
    fetchedNews: [],
    pipeline: {
      newsProvider: 'custom',
      aiEngine: 'mock',
      articleCount: 0,
    },
  };
}

/**
 * Main orchestrator:
 * - In 'mock' mode: instant high-realism Demo data.
 * - In 'live' mode: fetches real-time news list (Finnhub company-news -> live RSS fallback)
 *   + optional Finnhub quote, then automatically feeds the compiled news list into Gemini API
 *   for strict structured JSON synthesis!
 */
export async function analyzeTicker(
  rawSymbol: string,
  config: ApiConfig,
  options?: {
    runMode?: AnalysisRunMode;
    hasGeminiAvailable?: boolean;
    onStageChange?: (msg: string) => void;
  }
): Promise<StockAnalysis> {
  const symbol = rawSymbol.trim().toUpperCase();
  const runMode = options?.runMode ?? 'live';
  const base = buildBaseProfile(symbol);

  if (runMode === 'mock') {
    options?.onStageChange?.(`載入 ${symbol} 高擬真離線 Demo 訊號...`);
    await new Promise((resolve) => setTimeout(resolve, 260));
    return base;
  }

  // Stage 1: Fetch Live News List (Finnhub first, then live RSS fallback) + Quote in parallel
  options?.onStageChange?.(
    `步驟 1/2：正在抓取 ${symbol} 最新新聞列表（Finnhub / 即時新聞源）...`
  );

  const [newsResult, liveQuote] = await Promise.all([
    fetchLiveNewsList(symbol, config),
    fetchStockQuoteFromFinnhub(symbol, config),
  ]);

  let result: StockAnalysis = { ...base };

  // Apply live market quote + real 7-day sparkline (supports both Taiwan TWSE/TPEx and US equities)
  const quoteSourceLabel =
    liveQuote?.provider === 'finnhub' ? 'Finnhub 即時報價' : 'Yahoo 即時報價';

  if (liveQuote) {
    let updatedSparkline = [...result.sparkline];
    if (Array.isArray(liveQuote.sparkline) && liveQuote.sparkline.length >= 2) {
      updatedSparkline = liveQuote.sparkline;
    } else if (updatedSparkline.length > 0) {
      updatedSparkline[updatedSparkline.length - 1] = {
        date: '即時',
        price: Number(liveQuote.c.toFixed(2)),
      };
    }
    result = {
      ...result,
      currency: liveQuote.currency || result.currency,
      price: Number(liveQuote.c.toFixed(2)),
      change: Number(liveQuote.d.toFixed(2)),
      changePercent: Number(liveQuote.dp.toFixed(2)),
      sparkline: updatedSparkline,
      updatedAt: quoteSourceLabel,
      dataSourceMode: 'live',
    };
  }

  const articles = newsResult.articles;
  const newsDigest = formatNewsDigestForGemini(articles);
  const canCallGemini = Boolean(
    options?.hasGeminiAvailable || config.geminiApiKey.trim()
  );

  if (articles.length > 0 && canCallGemini) {
    const providerLabel =
      newsResult.provider === 'finnhub'
        ? `Finnhub 新聞列表 (${newsResult.mappedSymbol || symbol})`
        : '即時財經新聞列表（Google News RSS）';

    options?.onStageChange?.(
      `步驟 2/2：已抓取 ${articles.length} 篇新聞，正自動餵給 Gemini (${config.geminiModel}) 進行結構化提純...`
    );

    const aiRes = await synthesizeWithGemini(newsDigest, symbol, config, {
      stockName: base.name,
      newsSourceName: providerLabel,
    });

    if (aiRes.parsed) {
      const p = aiRes.parsed;
      const originalChars = newsDigest.length;
      const filteredPercent = Math.min(
        96,
        Math.max(76, Math.round((1 - 220 / Math.max(originalChars, 600)) * 100))
      );

      return {
        ...result,
        symbol,
        name: p.name || result.name,
        englishName: p.englishName || result.englishName,
        sentimentScore:
          typeof p.sentimentScore === 'number'
            ? Math.max(0, Math.min(100, Math.round(p.sentimentScore)))
            : result.sentimentScore,
        sentimentLabel: p.sentimentLabel || result.sentimentLabel,
        sentimentSummary: p.sentimentSummary || result.sentimentSummary,
        tldr: p.tldr || result.tldr,
        catalysts:
          Array.isArray(p.catalysts) && p.catalysts.length > 0
            ? p.catalysts.slice(0, 3)
            : result.catalysts,
        risks:
          Array.isArray(p.risks) && p.risks.length > 0
            ? p.risks.slice(0, 3)
            : result.risks,
        terms:
          Array.isArray(p.terms) && p.terms.length > 0
            ? p.terms.slice(0, 3)
            : result.terms,
        sourceLabel: `${providerLabel} → Gemini 即時提純（${articles.length} 篇）`,
        updatedAt: liveQuote
          ? `${quoteSourceLabel} · 剛剛提純`
          : '剛剛完成即時提純',
        noiseReduction: {
          originalChars,
          signalCount: 6,
          noiseFilteredPercent: filteredPercent,
        },
        isCustomText: false,
        dataSourceMode: 'live',
        fetchedNews: articles,
        pipeline: {
          newsProvider: newsResult.provider === 'none' ? 'mock' : newsResult.provider,
          aiEngine: 'gemini',
          model: aiRes.model,
          latencyMs: aiRes.latencyMs,
          articleCount: articles.length,
          mappedSymbol: newsResult.mappedSymbol,
          notice: newsResult.notice,
        },
      };
    }

    // Gemini returned an error — keep fetched articles visible and surface notice
    return {
      ...result,
      fetchedNews: articles,
      pipeline: {
        newsProvider: newsResult.provider === 'none' ? 'mock' : newsResult.provider,
        aiEngine: 'mock',
        articleCount: articles.length,
        mappedSymbol: newsResult.mappedSymbol,
        notice: `Gemini 提純暫時異常（${aiRes.error || '未知錯誤'}），已先展示新聞列表與內建訊號`,
      },
    };
  }

  return {
    ...result,
    fetchedNews: articles,
    pipeline: {
      newsProvider: newsResult.provider === 'none' ? 'mock' : newsResult.provider,
      aiEngine: 'mock',
      articleCount: articles.length,
      mappedSymbol: newsResult.mappedSymbol,
      notice:
        newsResult.notice ||
        (!canCallGemini ? '尚未設定 Gemini API Key，目前為 Demo 模式' : undefined),
    },
  };
}

/**
 * Custom text synthesizer orchestrator: calls server Gemini proxy if available,
 * otherwise cleanly falls back to local heuristic synthesis.
 */
export async function analyzeCustomText(
  rawText: string,
  symbolHint: string,
  config: ApiConfig,
  hasGeminiAvailable?: boolean
): Promise<StockAnalysis> {
  const fallback = synthesizeCustomTextFallback(rawText, symbolHint);

  if (!hasGeminiAvailable && !config.geminiApiKey.trim()) {
    await new Promise((resolve) => setTimeout(resolve, 450));
    return fallback;
  }

  const aiRes = await synthesizeWithGemini(rawText, symbolHint, config, {
    stockName: fallback.name,
    newsSourceName: '使用者貼上自訂逐字稿 / 新聞',
  });

  if (!aiRes.parsed) {
    return {
      ...fallback,
      sourceLabel: `自訂文本提純（Gemini 連線異常，已自動降級本地提純）`,
      pipeline: {
        newsProvider: 'custom',
        aiEngine: 'mock',
        articleCount: 0,
        notice: aiRes.error,
      },
    };
  }

  const p = aiRes.parsed;
  return {
    ...fallback,
    ...p,
    symbol: p.symbol || fallback.symbol,
    name: p.name || fallback.name,
    englishName: p.englishName || fallback.englishName,
    sentimentScore:
      typeof p.sentimentScore === 'number'
        ? Math.max(0, Math.min(100, Math.round(p.sentimentScore)))
        : fallback.sentimentScore,
    catalysts:
      Array.isArray(p.catalysts) && p.catalysts.length > 0
        ? p.catalysts.slice(0, 3)
        : fallback.catalysts,
    risks:
      Array.isArray(p.risks) && p.risks.length > 0
        ? p.risks.slice(0, 3)
        : fallback.risks,
    terms:
      Array.isArray(p.terms) && p.terms.length > 0
        ? p.terms.slice(0, 3)
        : fallback.terms,
    sourceLabel: `Gemini API 即時結構化提純（${rawText.trim().length.toLocaleString()} 字）`,
    updatedAt: 'Gemini 即時提純',
    isCustomText: true,
    dataSourceMode: 'live',
    fetchedNews: [],
    pipeline: {
      newsProvider: 'custom',
      aiEngine: 'gemini',
      model: aiRes.model,
      latencyMs: aiRes.latencyMs,
      articleCount: 0,
    },
  };
}
