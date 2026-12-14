export type MarketColorMode = 'TW' | 'US';

export type DisplayCurrency = 'TWD' | 'USD';

export type SignalImpactLevel = '高' | '中';

export type PriceDirection = 'bullish' | 'bearish' | 'neutral';

export type AnalysisRunMode = 'live' | 'mock';

export interface SparklinePoint {
  date: string;
  price: number;
}

export interface CatalystSignal {
  id: string;
  title: string;
  summary: string;
  impact: SignalImpactLevel;
  metric?: string;
}

export interface RiskSignal {
  id: string;
  title: string;
  summary: string;
  severity: SignalImpactLevel;
  metric?: string;
}

export interface FinancialTerm {
  id: string;
  term: string;
  englishTerm?: string;
  plainExplanation: string;
  direction: PriceDirection;
  directionLabel: string;
  priceImpactDetail: string;
}

export interface NewsArticle {
  id: string;
  headline: string;
  summary: string;
  source: string;
  url: string;
  datetime: number; // Unix seconds
  related?: string;
  provider: 'finnhub' | 'google-rss';
}

export interface PipelineInfo {
  newsProvider: 'finnhub' | 'google-rss' | 'custom' | 'mock';
  aiEngine: 'gemini' | 'mock';
  model?: string;
  latencyMs?: number;
  articleCount: number;
  mappedSymbol?: string;
  notice?: string;
}

export interface StockAnalysis {
  symbol: string;
  name: string;
  englishName: string;
  market: 'TWSE' | 'NASDAQ' | 'TWSE ETF' | 'CUSTOM';
  currency: 'NT$' | 'US$';
  price: number;
  change: number;
  changePercent: number;
  sparkline: SparklinePoint[];
  sentimentScore: number; // 0 - 100
  sentimentLabel: string;
  sentimentSummary: string;
  tldr: string;
  sourceLabel: string;
  updatedAt: string;
  noiseReduction: {
    originalChars: number;
    signalCount: number;
    noiseFilteredPercent: number;
  };
  catalysts: CatalystSignal[];
  risks: RiskSignal[];
  terms: FinancialTerm[];
  isCustomText?: boolean;
  dataSourceMode?: 'mock' | 'live';
  fetchedNews?: NewsArticle[];
  pipeline?: PipelineInfo;
}

export interface ApiConfig {
  geminiApiKey: string;
  finnhubApiKey: string;
  geminiModel: string;
}

export interface ServerConfigStatus {
  hasServerGeminiKey: boolean;
  hasServerFinnhubKey: boolean;
  usdTwdRate?: number;
}

export interface DemoPreset {
  symbol: string;
  chipLabel: string;
  shortTag: string;
}
