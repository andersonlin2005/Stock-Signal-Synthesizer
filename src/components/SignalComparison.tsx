import React from 'react';
import { ShieldAlert, TrendingUp } from 'lucide-react';
import {
  CatalystSignal,
  MarketColorMode,
  RiskSignal,
  SignalImpactLevel,
} from '../types/stock';
import { getSemanticPalette } from '../utils/colorTheme';

interface SignalComparisonProps {
  catalysts: CatalystSignal[];
  risks: RiskSignal[];
  colorMode: MarketColorMode;
}

const IntensityBars: React.FC<{
  level: SignalImpactLevel;
  activeColorClass: string;
}> = ({ level, activeColorClass }) => {
  const filled = level === '高' ? 3 : 2;
  return (
    <span className="inline-flex items-end gap-0.5" aria-hidden="true">
      {[1, 2, 3].map((bar) => (
        <span
          key={bar}
          className={`w-1 rounded-sm ${
            bar === 1 ? 'h-2' : bar === 2 ? 'h-2.5' : 'h-3'
          } ${bar <= filled ? activeColorClass : 'bg-slate-700'}`}
        />
      ))}
    </span>
  );
};

export const SignalComparison: React.FC<SignalComparisonProps> = ({
  catalysts,
  risks,
  colorMode,
}) => {
  const palette = getSemanticPalette(colorMode);

  return (
    <section
      aria-label="訊號提純雙欄對比"
      className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2"
    >
      {/* Left Column: 核心利多與催化劑 */}
      <div className="rounded-2xl border border-[#1F2937] bg-[#111827] p-5">
        <div className="mb-4 flex items-center justify-between border-b border-[#1F2937] pb-3.5">
          <div className="flex items-center gap-2.5">
            <span
              className={`flex h-8 w-8 items-center justify-center rounded-lg border ${palette.upBgSoft} ${palette.upBorderSoft} ${palette.upText}`}
            >
              <TrendingUp className="h-4 w-4" />
            </span>
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-50">
                <span className={`h-2.5 w-2.5 rounded-full ${palette.upDot}`} />
                核心利多與催化劑
              </h2>
              <p className="text-[11px] text-slate-400">
                支撐基本面與推升估值的關鍵正面訊號
              </p>
            </div>
          </div>

          <span
            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${palette.upBgSoft} ${palette.upBorderSoft} ${palette.upText}`}
          >
            {catalysts.length} 項催化訊號
          </span>
        </div>

        <div className="space-y-3">
          {catalysts.map((item, idx) => (
            <div
              key={item.id}
              className="group rounded-xl border border-[#1F2937] bg-[#0B0F19]/85 p-4 transition-all hover:border-[#2D3A4F] hover:bg-[#0D1322]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <span
                    className={`mt-0.5 font-mono text-xs font-bold ${palette.upText}`}
                  >
                    0{idx + 1}
                  </span>
                  <h3 className="text-sm font-semibold leading-snug text-slate-100">
                    {item.title}
                  </h3>
                </div>

                {/* Impact Badge */}
                <span
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                    item.impact === '高'
                      ? `${palette.upBgSoft} ${palette.upBorderSoft} ${palette.upText}`
                      : 'border-slate-700 bg-slate-800/70 text-slate-300'
                  }`}
                >
                  <IntensityBars
                    level={item.impact}
                    activeColorClass={
                      item.impact === '高' ? palette.upDot : 'bg-slate-400'
                    }
                  />
                  影響力：{item.impact}
                </span>
              </div>

              <p className="mt-2 pl-6 text-xs leading-relaxed text-slate-400">
                {item.summary}
              </p>

              {item.metric && (
                <div className="mt-2.5 pl-6">
                  <span className="inline-flex items-center rounded-md border border-[#1F2937] bg-[#111827] px-2 py-0.5 font-mono text-[11px] text-slate-300">
                    {item.metric}
                  </span>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Right Column: 潛在風險與財報地雷 */}
      <div className="rounded-2xl border border-[#1F2937] bg-[#111827] p-5">
        <div className="mb-4 flex items-center justify-between border-b border-[#1F2937] pb-3.5">
          <div className="flex items-center gap-2.5">
            <span
              className={`flex h-8 w-8 items-center justify-center rounded-lg border ${palette.downBgSoft} ${palette.downBorderSoft} ${palette.downText}`}
            >
              <ShieldAlert className="h-4 w-4" />
            </span>
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-50">
                <span
                  className={`h-2.5 w-2.5 rounded-full ${palette.downDot}`}
                />
                潛在風險與財報地雷
              </h2>
              <p className="text-[11px] text-slate-400">
                藏在法說會措辭與新聞細節中的下檔警戒訊號
              </p>
            </div>
          </div>

          <span
            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${palette.downBgSoft} ${palette.downBorderSoft} ${palette.downText}`}
          >
            {risks.length} 項風險警戒
          </span>
        </div>

        <div className="space-y-3">
          {risks.map((item, idx) => (
            <div
              key={item.id}
              className="group rounded-xl border border-[#1F2937] bg-[#0B0F19]/85 p-4 transition-all hover:border-[#2D3A4F] hover:bg-[#0D1322]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <span
                    className={`mt-0.5 font-mono text-xs font-bold ${palette.downText}`}
                  >
                    0{idx + 1}
                  </span>
                  <h3 className="text-sm font-semibold leading-snug text-slate-100">
                    {item.title}
                  </h3>
                </div>

                {/* Severity Badge */}
                <span
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                    item.severity === '高'
                      ? `${palette.downBgSoft} ${palette.downBorderSoft} ${palette.downText}`
                      : 'border-amber-500/25 bg-amber-500/10 text-amber-300'
                  }`}
                >
                  <IntensityBars
                    level={item.severity}
                    activeColorClass={
                      item.severity === '高' ? palette.downDot : 'bg-amber-400'
                    }
                  />
                  警戒度：{item.severity}
                </span>
              </div>

              <p className="mt-2 pl-6 text-xs leading-relaxed text-slate-400">
                {item.summary}
              </p>

              {item.metric && (
                <div className="mt-2.5 pl-6">
                  <span className="inline-flex items-center rounded-md border border-[#1F2937] bg-[#111827] px-2 py-0.5 font-mono text-[11px] text-slate-300">
                    {item.metric}
                  </span>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
