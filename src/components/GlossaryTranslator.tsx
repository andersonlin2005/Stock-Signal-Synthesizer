import React, { useEffect, useState } from 'react';
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { FinancialTerm, MarketColorMode } from '../types/stock';
import { getDirectionClasses } from '../utils/colorTheme';

interface GlossaryTranslatorProps {
  terms: FinancialTerm[];
  colorMode: MarketColorMode;
  symbolKey: string;
}

export const GlossaryTranslator: React.FC<GlossaryTranslatorProps> = ({
  terms,
  colorMode,
  symbolKey,
}) => {
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  // Default expand the first card when switching stock so users immediately notice interactivity
  useEffect(() => {
    if (terms.length > 0) {
      setExpandedIds({ [terms[0].id]: true });
    }
  }, [symbolKey, terms]);

  const toggleCard = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const allExpanded =
    terms.length > 0 && terms.every((t) => Boolean(expandedIds[t.id]));

  const handleToggleAll = () => {
    if (allExpanded) {
      setExpandedIds({});
    } else {
      const next: Record<string, boolean> = {};
      for (const t of terms) next[t.id] = true;
      setExpandedIds(next);
    }
  };

  return (
    <section
      aria-label="財經術語白話翻譯機"
      className="mt-5 rounded-2xl border border-[#1F2937] bg-[#111827] p-5"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-indigo-500/25 bg-indigo-500/10 text-indigo-300">
            <BookOpen className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-base font-bold text-slate-50">
              財經術語白話翻譯機
            </h2>
            <p className="text-[11px] text-slate-400">
              點擊任一術語卡片，展開白話文解釋與對股價的影響方向
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleToggleAll}
          className="rounded-lg border border-[#1F2937] bg-[#0B0F19] px-3 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:border-[#374151] hover:text-slate-100"
        >
          {allExpanded ? '全部收合' : '全部展開'}
        </button>
      </div>

      <div className="grid grid-cols-1 items-start gap-3.5 md:grid-cols-3">
        {terms.map((item) => {
          const isOpen = Boolean(expandedIds[item.id]);
          const dirStyle = getDirectionClasses(item.direction, colorMode);

          const DirectionIcon =
            item.direction === 'bullish'
              ? ArrowUpRight
              : item.direction === 'bearish'
                ? ArrowDownRight
                : ArrowRight;

          const shortDirectionTag =
            item.direction === 'bullish'
              ? '偏多影響'
              : item.direction === 'bearish'
                ? '偏空警訊'
                : '中性觀察';

          return (
            <div
              key={item.id}
              className={`rounded-xl border transition-all ${
                isOpen
                  ? 'border-sky-500/40 bg-[#0D1424]'
                  : 'border-[#1F2937] bg-[#0B0F19]/85 hover:border-[#2D3A4F]'
              }`}
            >
              <button
                type="button"
                onClick={() => toggleCard(item.id)}
                aria-expanded={isOpen}
                className="flex w-full items-start justify-between gap-2 p-4 text-left"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-slate-100">
                      {item.term}
                    </span>
                    <span
                      className={`inline-flex items-center gap-0.5 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${dirStyle.bg} ${dirStyle.border} ${dirStyle.text}`}
                    >
                      <DirectionIcon className="h-3 w-3" />
                      {shortDirectionTag}
                    </span>
                  </div>
                  {item.englishTerm && (
                    <span className="mt-0.5 block font-mono text-[11px] text-slate-500">
                      {item.englishTerm}
                    </span>
                  )}
                </div>

                <span className="mt-0.5 rounded-md bg-[#111827] p-1 text-slate-400">
                  {isOpen ? (
                    <ChevronUp className="h-4 w-4 text-sky-400" />
                  ) : (
                    <ChevronDown className="h-4 w-4" />
                  )}
                </span>
              </button>

              {isOpen && (
                <div className="border-t border-[#1F2937]/80 px-4 pb-4 pt-3 text-xs">
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      白話文解釋
                    </div>
                    <p className="mt-1 leading-relaxed text-slate-200">
                      {item.plainExplanation}
                    </p>
                  </div>

                  <div
                    className={`mt-3 rounded-lg border p-2.5 ${dirStyle.bg} ${dirStyle.border}`}
                  >
                    <div
                      className={`flex items-center gap-1 text-[11px] font-bold ${dirStyle.text}`}
                    >
                      <DirectionIcon className="h-3.5 w-3.5" />
                      <span>對股價影響方向：{item.directionLabel}</span>
                    </div>
                    <p className="mt-1 leading-relaxed text-slate-300">
                      {item.priceImpactDetail}
                    </p>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
