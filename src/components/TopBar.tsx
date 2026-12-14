import React, { useState, useEffect } from 'react';
import {
  Activity,
  FileText,
  Search,
  Settings,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Loader2,
  Zap,
  Database,
} from 'lucide-react';
import { DEMO_PRESETS } from '../data/mockStocks';
import {
  AnalysisRunMode,
  ApiConfig,
  DisplayCurrency,
  MarketColorMode,
  ServerConfigStatus,
} from '../types/stock';

interface TopBarProps {
  currentSymbol: string;
  colorMode: MarketColorMode;
  onColorModeChange: (mode: MarketColorMode) => void;
  displayCurrency: DisplayCurrency;
  onDisplayCurrencyChange: (currency: DisplayCurrency) => void;
  runMode: AnalysisRunMode;
  onRunModeChange: (mode: AnalysisRunMode) => void;
  onSearch: (symbol: string) => void;
  onSelectPreset: (symbol: string) => void;
  isCustomDrawerOpen: boolean;
  onToggleCustomDrawer: () => void;
  onOpenApiSettings: () => void;
  apiConfig: ApiConfig;
  serverStatus: ServerConfigStatus;
  isLoading: boolean;
}

export const TopBar: React.FC<TopBarProps> = ({
  currentSymbol,
  colorMode,
  onColorModeChange,
  displayCurrency,
  onDisplayCurrencyChange,
  runMode,
  onRunModeChange,
  onSearch,
  onSelectPreset,
  isCustomDrawerOpen,
  onToggleCustomDrawer,
  onOpenApiSettings,
  apiConfig,
  serverStatus,
  isLoading,
}) => {
  const [query, setQuery] = useState(currentSymbol);

  useEffect(() => {
    setQuery(currentSymbol);
  }, [currentSymbol]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = query.trim();
    if (!cleaned || isLoading) return;
    onSearch(cleaned);
  };

  const hasLiveApi = Boolean(
    serverStatus.hasServerGeminiKey ||
      serverStatus.hasServerFinnhubKey ||
      apiConfig.geminiApiKey.trim() ||
      apiConfig.finnhubApiKey.trim()
  );

  return (
    <header className="sticky top-0 z-30 border-b border-[#1F2937] bg-[#0B0F19]/90 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Top row: Brand + Right Controls */}
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-sky-500/30 bg-gradient-to-br from-sky-500/20 via-indigo-500/15 to-slate-900 shadow-inner">
              <Activity className="h-5 w-5 text-sky-400" />
              <span className="absolute -right-0.5 -top-0.5 flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sky-400 opacity-50" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-sky-400" />
              </span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold tracking-tight text-slate-50 sm:text-lg">
                  Stock Signal Synthesizer
                </h1>
                <span className="hidden rounded-md border border-sky-500/25 bg-sky-500/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-sky-300 sm:inline-flex">
                  AI 訊號提純
                </span>
              </div>
              <p className="text-xs text-slate-400">
                從市場雜訊中提純真正的投資訊號
              </p>
            </div>
          </div>

          {/* Right controls */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Live Pipeline vs Offline Mock Toggle */}
            <div
              role="group"
              aria-label="資料來源模式切換"
              className="inline-flex items-center rounded-lg border border-[#1F2937] bg-[#111827] p-0.5 text-xs"
            >
              <button
                type="button"
                onClick={() => onRunModeChange('live')}
                className={`flex items-center gap-1 rounded-md px-2.5 py-1.5 font-medium transition-all ${
                  runMode === 'live'
                    ? 'bg-sky-500/20 text-sky-200 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Zap className="h-3 w-3 text-sky-400" />
                Live AI
              </button>
              <button
                type="button"
                onClick={() => onRunModeChange('mock')}
                className={`flex items-center gap-1 rounded-md px-2.5 py-1.5 font-medium transition-all ${
                  runMode === 'mock'
                    ? 'bg-[#1F2937] text-slate-100 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Database className="h-3 w-3 text-slate-400" />
                Mock
              </button>
            </div>

            {/* Display Currency Toggle (Default: TWD) */}
            <div
              role="group"
              aria-label="顯示幣種切換"
              className="inline-flex items-center rounded-lg border border-[#1F2937] bg-[#111827] p-0.5 text-xs"
            >
              <button
                type="button"
                onClick={() => onDisplayCurrencyChange('TWD')}
                className={`rounded-md px-2.5 py-1.5 font-medium transition-all ${
                  displayCurrency === 'TWD'
                    ? 'bg-[#1F2937] text-slate-50 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                台幣 NT$
              </button>
              <button
                type="button"
                onClick={() => onDisplayCurrencyChange('USD')}
                className={`rounded-md px-2.5 py-1.5 font-medium transition-all ${
                  displayCurrency === 'USD'
                    ? 'bg-[#1F2937] text-slate-50 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                美元 US$
              </button>
            </div>

            {/* TW / US Color Mode Toggle */}
            <div
              role="group"
              aria-label="漲跌配色切換"
              className="inline-flex items-center rounded-lg border border-[#1F2937] bg-[#111827] p-0.5 text-xs"
            >
              <button
                type="button"
                onClick={() => onColorModeChange('TW')}
                className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 font-medium transition-all ${
                  colorMode === 'TW'
                    ? 'bg-[#1F2937] text-slate-50 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <span className="inline-flex items-center gap-0.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-rose-400" />
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                </span>
                台股紅漲
              </button>
              <button
                type="button"
                onClick={() => onColorModeChange('US')}
                className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 font-medium transition-all ${
                  colorMode === 'US'
                    ? 'bg-[#1F2937] text-slate-50 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <span className="inline-flex items-center gap-0.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  <span className="h-1.5 w-1.5 rounded-full bg-rose-400" />
                </span>
                美股綠漲
              </button>
            </div>

            {/* Custom Text Drawer Button */}
            <button
              type="button"
              onClick={onToggleCustomDrawer}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-all ${
                isCustomDrawerOpen
                  ? 'border-sky-500/50 bg-sky-500/15 text-sky-200'
                  : 'border-[#1F2937] bg-[#111827] text-slate-200 hover:border-[#374151] hover:bg-[#161F32]'
              }`}
            >
              <FileText className="h-3.5 w-3.5 text-sky-400" />
              <span>貼上自訂新聞/逐字稿</span>
              {isCustomDrawerOpen ? (
                <ChevronUp className="h-3.5 w-3.5 text-slate-400" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              )}
            </button>

            {/* API Settings Button */}
            <button
              type="button"
              onClick={onOpenApiSettings}
              title="設定 Gemini / Finnhub API Key"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#1F2937] bg-[#111827] px-2.5 py-1.5 text-xs font-medium text-slate-300 transition-all hover:border-[#374151] hover:bg-[#161F32] hover:text-slate-100"
            >
              <Settings className="h-3.5 w-3.5 text-slate-400" />
              <span className="hidden sm:inline">API</span>
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  hasLiveApi ? 'bg-emerald-400' : 'bg-amber-400/80'
                }`}
              />
            </button>
          </div>
        </div>

        {/* Second row: Search input + Demo preset chips */}
        <div className="mt-3 flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
          <form
            onSubmit={handleSubmit}
            className="flex w-full items-center gap-2 lg:max-w-md"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="輸入股票代號（如 2330, 0050, NVDA, AAPL）"
                className="w-full rounded-lg border border-[#1F2937] bg-[#111827] py-2 pl-9 pr-3 text-sm text-slate-100 placeholder-slate-500 transition-colors focus:border-sky-500/60 focus:outline-none focus:ring-1 focus:ring-sky-500/30"
              />
            </div>
            <button
              type="submit"
              disabled={isLoading || !query.trim()}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950 transition-all hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              <span>分析</span>
            </button>
          </form>

          {/* One-click Demo Preset Chips */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
              一鍵 Demo：
            </span>
            {DEMO_PRESETS.map((preset) => {
              const isActive =
                currentSymbol.toUpperCase() === preset.symbol.toUpperCase();
              return (
                <button
                  key={preset.symbol}
                  type="button"
                  disabled={isLoading}
                  onClick={() => {
                    setQuery(preset.symbol);
                    onSelectPreset(preset.symbol);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-all ${
                    isActive
                      ? 'border-sky-500/50 bg-sky-500/15 text-sky-200 shadow-[0_0_12px_rgba(56,189,248,0.12)]'
                      : 'border-[#1F2937] bg-[#111827] text-slate-300 hover:border-[#374151] hover:bg-[#161F32] hover:text-slate-100'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isActive ? 'bg-sky-400' : 'bg-slate-600'
                    }`}
                  />
                  {preset.chipLabel}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </header>
  );
};
