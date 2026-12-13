import React, { useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Cpu,
  ExternalLink,
  Newspaper,
  PlugZap,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { NewsArticle, PipelineInfo } from '../types/stock';

interface NewsPipelineBarProps {
  symbol: string;
  pipeline?: PipelineInfo;
  articles: NewsArticle[];
  hasFinnhubKey: boolean;
  isLoading: boolean;
  onRefreshLive: () => void;
  onOpenApiSettings: () => void;
}

function formatRelativeDate(unixSeconds: number): string {
  if (!unixSeconds) return '';
  const diffMs = Date.now() - unixSeconds * 1000;
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  if (diffHours < 1) return '剛剛';
  if (diffHours < 24) return `${diffHours} 小時前`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays <= 14) return `${diffDays} 天前`;
  return new Date(unixSeconds * 1000).toISOString().slice(0, 10);
}

export const NewsPipelineBar: React.FC<NewsPipelineBarProps> = ({
  symbol,
  pipeline,
  articles,
  hasFinnhubKey,
  isLoading,
  onRefreshLive,
  onOpenApiSettings,
}) => {
  const [showFeed, setShowFeed] = useState(false);

  const newsProvider = pipeline?.newsProvider ?? 'mock';
  const aiEngine = pipeline?.aiEngine ?? 'mock';

  const newsBadgeLabel =
    newsProvider === 'finnhub'
      ? `Finnhub 新聞流${pipeline?.mappedSymbol && pipeline.mappedSymbol !== symbol ? ` (${pipeline.mappedSymbol})` : ''}`
      : newsProvider === 'google-rss'
        ? '即時新聞源（Finnhub 備援）'
        : newsProvider === 'custom'
          ? '自訂新聞 / 逐字稿'
          : '離線 Demo Mock';

  const aiBadgeLabel =
    aiEngine === 'gemini'
      ? `Gemini (${pipeline?.model || 'gemini-2.5-flash'})`
      : '本地模擬提純';

  const latencySec =
    pipeline?.latencyMs ? `${(pipeline.latencyMs / 1000).toFixed(1)}s` : null;

  return (
    <section className="mb-5 overflow-hidden rounded-2xl border border-[#1F2937] bg-[#111827]">
      {/* Compact Pipeline Flow Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {/* Step 1: News Source Node */}
          <span
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-medium ${
              newsProvider === 'finnhub'
                ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                : newsProvider === 'google-rss'
                  ? 'border-sky-500/35 bg-sky-500/10 text-sky-300'
                  : 'border-[#2D3A4F] bg-[#0B0F19] text-slate-300'
            }`}
          >
            <Newspaper className="h-3.5 w-3.5" />
            <span>{newsBadgeLabel}</span>
            {articles.length > 0 && (
              <span className="rounded bg-black/30 px-1.5 py-0.5 font-mono text-[10px]">
                {articles.length} 篇
              </span>
            )}
          </span>

          <ArrowRight className="h-3.5 w-3.5 text-slate-500" />

          {/* Step 2: Gemini Engine Node */}
          <span
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-medium ${
              aiEngine === 'gemini'
                ? 'border-indigo-400/40 bg-indigo-500/15 text-indigo-200'
                : 'border-[#2D3A4F] bg-[#0B0F19] text-slate-400'
            }`}
          >
            {aiEngine === 'gemini' ? (
              <Sparkles className="h-3.5 w-3.5 text-indigo-300" />
            ) : (
              <Cpu className="h-3.5 w-3.5 text-slate-500" />
            )}
            <span>{aiBadgeLabel}</span>
            {latencySec && (
              <span className="rounded bg-black/30 px-1.5 py-0.5 font-mono text-[10px] text-indigo-300">
                {latencySec}
              </span>
            )}
          </span>

          {pipeline?.notice && (
            <span className="hidden text-[11px] text-slate-400 xl:inline">
              · {pipeline.notice}
            </span>
          )}
        </div>

        {/* Right Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {!hasFinnhubKey && (
            <button
              type="button"
              onClick={onOpenApiSettings}
              className="inline-flex items-center gap-1 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-300 transition-colors hover:bg-amber-500/20"
            >
              <PlugZap className="h-3 w-3" />
              設定 Finnhub Key
            </button>
          )}

          {articles.length > 0 && (
            <button
              type="button"
              onClick={() => setShowFeed((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#2D3A4F] bg-[#0B0F19] px-2.5 py-1 text-xs font-medium text-slate-200 transition-colors hover:border-sky-500/40 hover:text-sky-200"
            >
              <span>{showFeed ? '收合' : '查看'}原始新聞列表 ({articles.length})</span>
              {showFeed ? (
                <ChevronUp className="h-3.5 w-3.5 text-slate-400" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              )}
            </button>
          )}

          <button
            type="button"
            disabled={isLoading}
            onClick={onRefreshLive}
            className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/35 bg-sky-500/10 px-2.5 py-1 text-xs font-medium text-sky-300 transition-colors hover:bg-sky-500/20 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>即時抓取＋提純</span>
          </button>
        </div>
      </div>

      {/* Expandable Fetched Raw News Feed */}
      {showFeed && articles.length > 0 && (
        <div className="border-t border-[#1F2937] bg-[#0B0F19]/80 px-4 py-3.5">
          <div className="mb-2.5 flex items-center justify-between text-[11px] text-slate-400">
            <span>
              以下為自動抓取並餵給 Gemini 進行結構化提純的原始新聞（共 {articles.length} 篇）：
            </span>
            <span className="font-mono text-slate-500">
              SOURCE: {newsProvider.toUpperCase()}
            </span>
          </div>
          <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
            {articles.map((article, idx) => (
              <a
                key={article.id}
                href={article.url || '#'}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex flex-col justify-between rounded-xl border border-[#1F2937] bg-[#111827] p-3 transition-all hover:border-sky-500/40 hover:bg-[#141D30]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2">
                    <span className="mt-0.5 font-mono text-[10px] font-bold text-sky-400">
                      #{idx + 1}
                    </span>
                    <h3 className="line-clamp-2 text-xs font-semibold leading-snug text-slate-100 group-hover:text-sky-200">
                      {article.headline}
                    </h3>
                  </div>
                  <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500 group-hover:text-sky-400" />
                </div>

                {article.summary && article.summary !== article.headline && (
                  <p className="mt-1.5 line-clamp-2 pl-5 text-[11px] leading-relaxed text-slate-400">
                    {article.summary}
                  </p>
                )}

                <div className="mt-2 flex items-center justify-between pl-5 text-[10px] text-slate-500">
                  <span className="rounded bg-[#0B0F19] px-1.5 py-0.5 font-medium text-slate-300">
                    {article.source}
                  </span>
                  <span>{formatRelativeDate(article.datetime)}</span>
                </div>
              </a>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
