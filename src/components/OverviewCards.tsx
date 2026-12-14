import React, { useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Check,
  Copy,
  Filter,
  Gauge,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  YAxis,
} from 'recharts';
import { DisplayCurrency, MarketColorMode, StockAnalysis } from '../types/stock';
import { getSemanticPalette } from '../utils/colorTheme';
import { SentimentGauge } from './SentimentGauge';

interface OverviewCardsProps {
  data: StockAnalysis;
  colorMode: MarketColorMode;
  displayCurrency: DisplayCurrency;
  usdTwdRate: number;
}

export const OverviewCards: React.FC<OverviewCardsProps> = ({
  data,
  colorMode,
  displayCurrency,
  usdTwdRate,
}) => {
  const [copied, setCopied] = useState(false);
  const palette = getSemanticPalette(colorMode);
  const isPositive = data.change >= 0;

  const targetCurrencyLabel: 'NT$' | 'US$' =
    displayCurrency === 'TWD' ? 'NT$' : 'US$';
  const isConverted = data.currency !== targetCurrencyLabel;
  const fxFactor = !isConverted
    ? 1
    : data.currency === 'US$' && displayCurrency === 'TWD'
      ? usdTwdRate
      : 1 / usdTwdRate;

  const displayPrice = Number((data.price * fxFactor).toFixed(2));
  const displayChange = Number((data.change * fxFactor).toFixed(2));
  const displaySparkline = data.sparkline.map((pt) => ({
    ...pt,
    price: Number((pt.price * fxFactor).toFixed(2)),
  }));

  const priceColorText = isPositive ? palette.upText : palette.downText;
  const priceBadgeBg = isPositive ? palette.upBgSoft : palette.downBgSoft;
  const priceBadgeBorder = isPositive
    ? palette.upBorderSoft
    : palette.downBorderSoft;
  const sparkStroke = isPositive ? palette.upHex : palette.downHex;

  const formatPrice = (val: number, currencyLabel = targetCurrencyLabel) => {
    const showDecimals = currencyLabel === 'US$' || Math.abs(val) < 1000;
    return val.toLocaleString('en-US', {
      minimumFractionDigits: showDecimals ? 2 : 0,
      maximumFractionDigits: 2,
    });
  };

  const handleCopyTldr = async () => {
    try {
      await navigator.clipboard.writeText(
        `[${data.symbol} ${data.name} AI 投資提純結論]\n${data.tldr}`
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const gradientId = `sparkGrad-${data.symbol}-${colorMode}-${isPositive ? 'up' : 'dn'}`;

  return (
    <section
      aria-label="核心數據總覽"
      className="grid grid-cols-1 gap-4 lg:grid-cols-3"
    >
      {/* Card 1: 標的概況 */}
      <article className="flex flex-col justify-between rounded-2xl border border-[#1F2937] bg-[#111827] p-5 transition-colors hover:border-[#2D3A4F]">
        <div>
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm font-bold tracking-wide text-sky-400">
                  {data.symbol}
                </span>
                <span className="rounded-md border border-[#1F2937] bg-[#0B0F19] px-1.5 py-0.5 text-[10px] font-medium text-slate-400">
                  {data.market}
                </span>
                {data.dataSourceMode === 'live' && (
                  <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                    LIVE
                  </span>
                )}
              </div>
              <h2 className="mt-1 text-lg font-bold text-slate-50">
                {data.name}
                <span className="ml-2 text-xs font-normal text-slate-400">
                  {data.englishName}
                </span>
              </h2>
            </div>

            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#1F2937] bg-[#0B0F19] text-slate-400">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>

          {/* Price + Change */}
          <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-1">
              <span className="text-xs font-medium text-slate-400">
                {targetCurrencyLabel}
              </span>
              <span className="tabular-nums text-3xl font-bold tracking-tight text-slate-50">
                {formatPrice(displayPrice)}
              </span>
            </div>

            <div
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold tabular-nums ${priceBadgeBg} ${priceBadgeBorder} ${priceColorText}`}
            >
              {isPositive ? (
                <ArrowUpRight className="h-3.5 w-3.5" />
              ) : (
                <ArrowDownRight className="h-3.5 w-3.5" />
              )}
              <span>
                {isPositive ? '+' : ''}
                {displayChange.toFixed(2)} ({isPositive ? '+' : ''}
                {data.changePercent.toFixed(2)}%)
              </span>
            </div>
          </div>

          {isConverted && (
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400 tabular-nums">
              <span>
                原幣 {data.currency} {formatPrice(data.price, data.currency)}
              </span>
              <span className="text-slate-600">·</span>
              <span>1 USD ≈ {usdTwdRate.toFixed(2)} TWD</span>
            </div>
          )}
        </div>

        {/* 7-Day Sparkline */}
        <div className="mt-4 border-t border-[#1F2937]/80 pt-3">
          <div className="mb-1 flex items-center justify-between text-[11px] text-slate-500">
            <span>近 7 日股價走勢（{targetCurrencyLabel}）</span>
            <span>{data.updatedAt}</span>
          </div>
          <div className="h-[74px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={displaySparkline}
                margin={{ top: 6, right: 4, left: 4, bottom: 2 }}
              >
                <defs>
                  <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={sparkStroke} stopOpacity={0.32} />
                    <stop offset="100%" stopColor={sparkStroke} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <YAxis domain={['dataMin - 1', 'dataMax + 1']} hide />
                <Tooltip
                  cursor={{ stroke: '#334155', strokeDasharray: '3 3' }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const pt = payload[0].payload as {
                      date: string;
                      price: number;
                    };
                    return (
                      <div className="rounded-lg border border-[#2D3A4F] bg-[#0B0F19]/95 px-2.5 py-1.5 text-xs shadow-lg">
                        <div className="text-[10px] text-slate-400">
                          {pt.date}
                        </div>
                        <div className="font-mono font-semibold text-slate-100">
                          {targetCurrencyLabel} {formatPrice(pt.price)}
                        </div>
                      </div>
                    );
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="price"
                  stroke={sparkStroke}
                  strokeWidth={2}
                  fill={`url(#${gradientId})`}
                  dot={false}
                  animationDuration={450}
                  activeDot={{
                    r: 4,
                    fill: sparkStroke,
                    stroke: '#0B0F19',
                    strokeWidth: 2,
                  }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </article>

      {/* Card 2: 多空情緒溫度計 */}
      <article className="flex flex-col justify-between rounded-2xl border border-[#1F2937] bg-[#111827] p-5 transition-colors hover:border-[#2D3A4F]">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Gauge className="h-4 w-4 text-sky-400" />
            <h2 className="text-sm font-semibold text-slate-100">
              多空情緒溫度計
            </h2>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full border border-[#1F2937] bg-[#0B0F19] px-2.5 py-0.5 text-[11px] font-medium text-slate-300">
            <Filter className="h-3 w-3 text-sky-400" />
            雜訊過濾 {data.noiseReduction.noiseFilteredPercent}%
          </span>
        </div>

        <div className="my-2">
          <SentimentGauge
            score={data.sentimentScore}
            label={data.sentimentLabel}
            colorMode={colorMode}
          />
        </div>

        <p className="rounded-xl border border-[#1F2937] bg-[#0B0F19]/80 px-3.5 py-2.5 text-xs leading-relaxed text-slate-300">
          {data.sentimentSummary}
        </p>
      </article>

      {/* Card 3: AI 白話文結論 TL;DR */}
      <article className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-sky-500/30 bg-gradient-to-br from-[#111827] via-[#111827] to-[#131D33] p-5 shadow-[0_0_24px_rgba(14,165,233,0.06)]">
        {/* Top subtle accent hairline */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-sky-500/70 via-indigo-400/70 to-transparent" />

        <div>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-sky-500/15 text-sky-400">
                <Sparkles className="h-3.5 w-3.5" />
              </span>
              <h2 className="text-sm font-semibold text-slate-50">
                AI 白話文結論 TL;DR
              </h2>
            </div>

            <button
              type="button"
              onClick={handleCopyTldr}
              className="inline-flex items-center gap-1 rounded-lg border border-[#1F2937] bg-[#0B0F19]/70 px-2 py-1 text-[11px] font-medium text-slate-400 transition-colors hover:border-[#374151] hover:text-slate-200"
            >
              {copied ? (
                <>
                  <Check className="h-3 w-3 text-emerald-400" />
                  <span className="text-emerald-300">已複製</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  <span>複製</span>
                </>
              )}
            </button>
          </div>

          {/* Highlighted Verdict Box */}
          <div className="mt-4 rounded-xl border border-sky-500/20 bg-[#0B0F19]/75 p-4">
            <p className="text-[14.5px] font-medium leading-7 text-slate-100">
              {data.tldr}
            </p>
          </div>
        </div>

        {/* Source & compression stats */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#1F2937]/80 pt-3 text-[11px] text-slate-400">
          <span className="truncate">{data.sourceLabel}</span>
          <span className="shrink-0 font-mono text-sky-300/90">
            {data.noiseReduction.originalChars.toLocaleString()} 字 →{' '}
            {data.noiseReduction.signalCount} 訊號
          </span>
        </div>
      </article>
    </section>
  );
};
