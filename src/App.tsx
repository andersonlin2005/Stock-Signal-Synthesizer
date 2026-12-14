import { useEffect, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { ApiSettingsModal } from './components/ApiSettingsModal';
import { CustomTextDrawer } from './components/CustomTextDrawer';
import { GlossaryTranslator } from './components/GlossaryTranslator';
import { NewsPipelineBar } from './components/NewsPipelineBar';
import { OverviewCards } from './components/OverviewCards';
import { SignalComparison } from './components/SignalComparison';
import { TopBar } from './components/TopBar';
import { MOCK_STOCK_DATA } from './data/mockStocks';
import {
  analyzeCustomText,
  analyzeTicker,
  DEFAULT_USD_TWD_RATE,
  fetchServerConfigStatus,
  loadApiConfig,
  saveApiConfig,
} from './services/apiService';
import {
  AnalysisRunMode,
  ApiConfig,
  DisplayCurrency,
  MarketColorMode,
  ServerConfigStatus,
  StockAnalysis,
} from './types/stock';

export function App() {
  const [analysis, setAnalysis] = useState<StockAnalysis>(
    MOCK_STOCK_DATA['2330']
  );
  const [colorMode, setColorMode] = useState<MarketColorMode>('TW');
  const [displayCurrency, setDisplayCurrency] = useState<DisplayCurrency>('TWD');
  const [usdTwdRate, setUsdTwdRate] = useState<number>(DEFAULT_USD_TWD_RATE);
  const [runMode, setRunMode] = useState<AnalysisRunMode>('live');
  const [isCustomDrawerOpen, setIsCustomDrawerOpen] = useState(false);
  const [isApiModalOpen, setIsApiModalOpen] = useState(false);
  const [apiConfig, setApiConfig] = useState<ApiConfig>(() => loadApiConfig());
  const [serverStatus, setServerStatus] = useState<ServerConfigStatus>({
    hasServerGeminiKey: false,
    hasServerFinnhubKey: false,
  });
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('');

  const didAutoBootstrap = useRef(false);

  const hasGeminiAvailable = Boolean(
    serverStatus.hasServerGeminiKey || apiConfig.geminiApiKey.trim()
  );
  const hasFinnhubAvailable = Boolean(
    serverStatus.hasServerFinnhubKey || apiConfig.finnhubApiKey.trim()
  );

  // Detect server keys on mount and run initial live quote + pipeline once
  useEffect(() => {
    let active = true;
    fetchServerConfigStatus().then(async (status) => {
      if (!active) return;
      setServerStatus(status);
      if (typeof status.usdTwdRate === 'number' && status.usdTwdRate > 0) {
        setUsdTwdRate(status.usdTwdRate);
      }
      const geminiReady = Boolean(
        status.hasServerGeminiKey || apiConfig.geminiApiKey.trim()
      );
      if (!didAutoBootstrap.current) {
        didAutoBootstrap.current = true;
        setIsLoading(true);
        try {
          const liveResult = await analyzeTicker('2330', apiConfig, {
            runMode: 'live',
            hasGeminiAvailable: geminiReady,
            onStageChange: (msg) => {
              if (active) setLoadingMessage(msg);
            },
          });
          if (active) setAnalysis(liveResult);
        } finally {
          if (active) {
            setIsLoading(false);
            setLoadingMessage('');
          }
        }
      }
    });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAnalyzeTicker = async (
    symbol: string,
    overrideMode?: AnalysisRunMode
  ) => {
    const modeToUse = overrideMode ?? runMode;
    setIsLoading(true);
    setLoadingMessage(
      modeToUse === 'live'
        ? `正在抓取 ${symbol.toUpperCase()} 最新新聞並送入 Gemini 提純...`
        : `正在載入 ${symbol.toUpperCase()} 模擬分析資料...`
    );
    try {
      const result = await analyzeTicker(symbol, apiConfig, {
        runMode: modeToUse,
        hasGeminiAvailable,
        onStageChange: (msg) => setLoadingMessage(msg),
      });
      setAnalysis(result);
    } finally {
      setIsLoading(false);
      setLoadingMessage('');
    }
  };

  const handleRunModeChange = (nextMode: AnalysisRunMode) => {
    setRunMode(nextMode);
    handleAnalyzeTicker(analysis.symbol, nextMode);
  };

  const handleAnalyzeCustomText = async (text: string, symbolHint: string) => {
    setIsLoading(true);
    setLoadingMessage(
      hasGeminiAvailable
        ? `正在透過 Gemini (${apiConfig.geminiModel}) 進行結構化 JSON 訊號提純...`
        : '正在過濾雜訊並提純核心多空訊號...'
    );
    try {
      const result = await analyzeCustomText(
        text,
        symbolHint,
        apiConfig,
        hasGeminiAvailable
      );
      setAnalysis(result);
      setIsCustomDrawerOpen(false);
    } finally {
      setIsLoading(false);
      setLoadingMessage('');
    }
  };

  const handleSaveApiConfig = (next: ApiConfig) => {
    setApiConfig(next);
    saveApiConfig(next);
  };

  return (
    <div className="min-h-screen bg-[#0B0F19] text-slate-100">
      {/* Subtle top ambient light */}
      <div className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-72 bg-[radial-gradient(ellipse_at_top,rgba(56,189,248,0.08),transparent_65%)]" />

      <TopBar
        currentSymbol={analysis.symbol}
        colorMode={colorMode}
        onColorModeChange={setColorMode}
        displayCurrency={displayCurrency}
        onDisplayCurrencyChange={setDisplayCurrency}
        runMode={runMode}
        onRunModeChange={handleRunModeChange}
        onSearch={(sym) => handleAnalyzeTicker(sym)}
        onSelectPreset={(sym) => handleAnalyzeTicker(sym)}
        isCustomDrawerOpen={isCustomDrawerOpen}
        onToggleCustomDrawer={() => setIsCustomDrawerOpen((v) => !v)}
        onOpenApiSettings={() => setIsApiModalOpen(true)}
        apiConfig={apiConfig}
        serverStatus={serverStatus}
        isLoading={isLoading}
      />

      <main className="mx-auto max-w-7xl px-4 pb-14 pt-6 sm:px-6 lg:px-8">
        {/* Collapsible Custom Text Area */}
        <CustomTextDrawer
          isOpen={isCustomDrawerOpen}
          onClose={() => setIsCustomDrawerOpen(false)}
          onAnalyzeText={handleAnalyzeCustomText}
          isLoading={isLoading}
          hasGeminiKey={hasGeminiAvailable}
        />

        {/* Live News -> Gemini Pipeline Status Bar & Expandable News Source Feed */}
        <NewsPipelineBar
          symbol={analysis.symbol}
          pipeline={analysis.pipeline}
          articles={analysis.fetchedNews ?? []}
          hasFinnhubKey={hasFinnhubAvailable}
          isLoading={isLoading}
          onRefreshLive={() => {
            setRunMode('live');
            handleAnalyzeTicker(analysis.symbol, 'live');
          }}
          onOpenApiSettings={() => setIsApiModalOpen(true)}
        />

        {/* Active synthesizing status bar */}
        {isLoading && (
          <div className="mb-5 flex items-center justify-between rounded-xl border border-sky-500/30 bg-sky-500/10 px-4 py-2.5 text-xs text-sky-200">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 animate-spin text-sky-400" />
              <span className="font-medium">{loadingMessage}</span>
            </div>
            <span className="font-mono text-[11px] text-sky-300/80">
              LIVE PIPELINE
            </span>
          </div>
        )}

        {/* Dashboard Content */}
        <div
          className={`transition-opacity duration-200 ${
            isLoading ? 'opacity-60' : 'opacity-100'
          }`}
        >
          {/* 3-Column Core Overview */}
          <OverviewCards
            data={analysis}
            colorMode={colorMode}
            displayCurrency={displayCurrency}
            usdTwdRate={usdTwdRate}
          />

          {/* 2-Column Signal Comparison */}
          <SignalComparison
            catalysts={analysis.catalysts}
            risks={analysis.risks}
            colorMode={colorMode}
          />

          {/* Bottom Glossary Translator */}
          <GlossaryTranslator
            terms={analysis.terms}
            colorMode={colorMode}
            symbolKey={`${analysis.symbol}-${analysis.updatedAt}-${analysis.isCustomText ? 'custom' : 'preset'}`}
          />
        </div>

        {/* Minimal Footer */}
        <footer className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-[#1F2937]/80 pt-5 text-[11px] text-slate-500 sm:flex-row">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-400">
              Stock Signal Synthesizer
            </span>
            <span>·</span>
            <span>
              目前配色：{colorMode === 'TW' ? '台股（紅漲綠跌）' : '美股（綠漲紅跌）'}
            </span>
            <span>·</span>
            <span>
              顯示幣種：{displayCurrency === 'TWD' ? '台幣 NT$' : '美元 US$'}（1 USD ≈{' '}
              {usdTwdRate.toFixed(2)} TWD）
            </span>
          </div>
          <div>
            資料與 AI 提純摘要僅供研究與 Demo 展示，不構成任何投資建議。
          </div>
        </footer>
      </main>

      <ApiSettingsModal
        isOpen={isApiModalOpen}
        onClose={() => setIsApiModalOpen(false)}
        config={apiConfig}
        serverStatus={serverStatus}
        onSave={handleSaveApiConfig}
      />
    </div>
  );
}

export default App;
