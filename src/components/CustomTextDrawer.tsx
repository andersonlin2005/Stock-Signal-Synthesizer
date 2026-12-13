import React, { useState } from 'react';
import {
  FileText,
  Sparkles,
  Trash2,
  Wand2,
  X,
  Loader2,
} from 'lucide-react';
import { SAMPLE_CUSTOM_TRANSCRIPT } from '../data/mockStocks';

interface CustomTextDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onAnalyzeText: (text: string, symbolHint: string) => void;
  isLoading: boolean;
  hasGeminiKey: boolean;
}

export const CustomTextDrawer: React.FC<CustomTextDrawerProps> = ({
  isOpen,
  onClose,
  onAnalyzeText,
  isLoading,
  hasGeminiKey,
}) => {
  const [text, setText] = useState('');
  const [symbolHint, setSymbolHint] = useState('');

  if (!isOpen) return null;

  const handleAnalyze = () => {
    if (!text.trim() || isLoading) return;
    onAnalyzeText(text, symbolHint);
  };

  const handleLoadSample = () => {
    setText(SAMPLE_CUSTOM_TRANSCRIPT);
    setSymbolHint('2330');
  };

  return (
    <section className="mb-6 overflow-hidden rounded-2xl border border-sky-500/30 bg-[#111827] shadow-xl shadow-black/30">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1F2937] bg-[#0F1625] px-5 py-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-500/15 text-sky-400">
            <FileText className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-100">
              自訂財經新聞 / 法說會逐字稿提純區
            </h2>
            <p className="text-[11px] text-slate-400">
              {hasGeminiKey
                ? '已偵測到 Gemini API Key，將使用即時 AI 結構化 JSON 提純'
                : 'Demo 本地提純引擎就緒（填入 Gemini API Key 可升級即時 LLM 解析）'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleLoadSample}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#2D3A4F] bg-[#161F32] px-2.5 py-1 text-xs font-medium text-sky-300 transition-colors hover:border-sky-500/40 hover:bg-sky-500/10"
          >
            <Wand2 className="h-3.5 w-3.5" />
            載入法說會範例逐字稿
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="收合自訂文本輸入區"
            className="rounded-lg p-1 text-slate-400 transition-colors hover:bg-[#1F2937] hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="p-5">
        <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <label
              htmlFor="custom-symbol-hint"
              className="text-xs font-medium text-slate-400"
            >
              關聯代號（選填）：
            </label>
            <input
              id="custom-symbol-hint"
              type="text"
              value={symbolHint}
              onChange={(e) => setSymbolHint(e.target.value)}
              placeholder="自動偵測或輸入如 2330 / NVDA"
              className="w-52 rounded-lg border border-[#1F2937] bg-[#0B0F19] px-2.5 py-1 text-xs text-slate-200 placeholder-slate-500 focus:border-sky-500/60 focus:outline-none"
            />
          </div>
          <span className="tabular-nums text-xs text-slate-500">
            已輸入 {text.trim().length.toLocaleString()} 字
          </span>
        </div>

        <textarea
          rows={5}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="在此貼上長篇法說會逐字稿、外資報告摘要或台美股財經新聞全文，點擊下方「一鍵提純重點」即可自動過濾雜訊並更新下方儀表板..."
          className="w-full resize-y rounded-xl border border-[#1F2937] bg-[#0B0F19] p-3.5 text-sm leading-relaxed text-slate-100 placeholder-slate-500 transition-colors focus:border-sky-500/60 focus:outline-none focus:ring-1 focus:ring-sky-500/20"
        />

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            disabled={!text}
            onClick={() => setText('')}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-400 transition-colors hover:bg-[#1F2937] hover:text-slate-200 disabled:opacity-40"
          >
            <Trash2 className="h-3.5 w-3.5" />
            清除內容
          </button>

          <button
            type="button"
            disabled={!text.trim() || isLoading}
            onClick={handleAnalyze}
            className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-sky-500 to-indigo-500 px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-sky-500/15 transition-all hover:from-sky-400 hover:to-indigo-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            <span>一鍵提純重點</span>
          </button>
        </div>
      </div>
    </section>
  );
};
