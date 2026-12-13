import React, { useState, useEffect } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  PlugZap,
  ShieldCheck,
  X,
} from 'lucide-react';
import { ApiConfig, ServerConfigStatus } from '../types/stock';

interface ApiSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: ApiConfig;
  serverStatus: ServerConfigStatus;
  onSave: (next: ApiConfig) => void;
}

export const ApiSettingsModal: React.FC<ApiSettingsModalProps> = ({
  isOpen,
  onClose,
  config,
  serverStatus,
  onSave,
}) => {
  const [draft, setDraft] = useState<ApiConfig>(config);
  const [showGemini, setShowGemini] = useState(false);
  const [showFinnhub, setShowFinnhub] = useState(false);

  useEffect(() => {
    setDraft(config);
  }, [config, isOpen]);

  if (!isOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(draft);
    onClose();
  };

  const geminiReady = Boolean(
    serverStatus.hasServerGeminiKey || draft.geminiApiKey.trim()
  );
  const finnhubReady = Boolean(
    serverStatus.hasServerFinnhubKey || draft.finnhubApiKey.trim()
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="api-modal-title"
    >
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-[#2D3A4F] bg-[#111827] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#1F2937] bg-[#0F1625] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500/15 text-sky-400">
              <PlugZap className="h-4 w-4" />
            </span>
            <div>
              <h2
                id="api-modal-title"
                className="text-sm font-bold text-slate-50"
              >
                API 串接設定（Finnhub 新聞流 ＋ Gemini AI）
              </h2>
              <p className="text-[11px] text-slate-400">
                所有請求皆透過 Vite 本機 Proxy 轉發，免除 CORS 並保護金鑰安全
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-[#1F2937] hover:text-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4 p-5">
          {/* Gemini API Key */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="gemini-key"
                className="flex items-center gap-1.5 text-xs font-semibold text-slate-200"
              >
                <KeyRound className="h-3.5 w-3.5 text-sky-400" />
                Google Gemini API Key
              </label>
              {serverStatus.hasServerGeminiKey ? (
                <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                  已由 .env.local 安全載入
                </span>
              ) : (
                <span className="text-[10px] text-slate-500">
                  用於強制 JSON Schema 訊號提純
                </span>
              )}
            </div>
            <div className="relative">
              <input
                id="gemini-key"
                type={showGemini ? 'text' : 'password'}
                value={draft.geminiApiKey}
                onChange={(e) =>
                  setDraft({ ...draft, geminiApiKey: e.target.value })
                }
                placeholder={
                  serverStatus.hasServerGeminiKey
                    ? '已套用本機 .env.local 金鑰（若需覆寫再輸入）'
                    : 'AQ... 或 AIzaSy...'
                }
                className="w-full rounded-lg border border-[#1F2937] bg-[#0B0F19] py-2 pl-3 pr-9 font-mono text-xs text-slate-100 placeholder-slate-500 focus:border-sky-500/60 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowGemini((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
              >
                {showGemini ? (
                  <EyeOff className="h-3.5 w-3.5" />
                ) : (
                  <Eye className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          </div>

          {/* Gemini Model Selector */}
          <div>
            <label
              htmlFor="gemini-model"
              className="mb-1.5 block text-xs font-semibold text-slate-200"
            >
              Gemini 模型版本
            </label>
            <select
              id="gemini-model"
              value={draft.geminiModel}
              onChange={(e) =>
                setDraft({ ...draft, geminiModel: e.target.value })
              }
              className="w-full rounded-lg border border-[#1F2937] bg-[#0B0F19] px-3 py-2 text-xs text-slate-200 focus:border-sky-500/60 focus:outline-none"
            >
              <option value="gemini-2.5-flash">
                gemini-2.5-flash（高速即時新聞提純推薦）
              </option>
              <option value="gemini-2.5-pro">
                gemini-2.5-pro（長篇法說會深度推理）
              </option>
            </select>
          </div>

          {/* Finnhub API Key */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="finnhub-key"
                className="flex items-center gap-1.5 text-xs font-semibold text-slate-200"
              >
                <KeyRound className="h-3.5 w-3.5 text-emerald-400" />
                Finnhub API Key（免費申請：finnhub.io）
              </label>
              {finnhubReady ? (
                <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                  Finnhub 新聞＋報價就緒
                </span>
              ) : (
                <span className="text-[10px] text-amber-300/90">
                  留空時自動用即時新聞備援
                </span>
              )}
            </div>
            <div className="relative">
              <input
                id="finnhub-key"
                type={showFinnhub ? 'text' : 'password'}
                value={draft.finnhubApiKey}
                onChange={(e) =>
                  setDraft({ ...draft, finnhubApiKey: e.target.value })
                }
                placeholder={
                  serverStatus.hasServerFinnhubKey
                    ? '已套用本機 .env.local 金鑰（若需覆寫再輸入）'
                    : '貼上 Finnhub Token 即可優先抓取 company-news 與即時報價'
                }
                className="w-full rounded-lg border border-[#1F2937] bg-[#0B0F19] py-2 pl-3 pr-9 font-mono text-xs text-slate-100 placeholder-slate-500 focus:border-sky-500/60 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowFinnhub((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
              >
                {showFinnhub ? (
                  <EyeOff className="h-3.5 w-3.5" />
                ) : (
                  <Eye className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
            <p className="mt-1 text-[10px] text-slate-500">
              支援美股（NVDA, AAPL 等）並自動對應台股 ADR（如 2330 → TSM）；台股 ETF（0050）自動切換即時中文財經新聞源。
            </p>
          </div>

          {/* Pipeline readiness summary */}
          <div className="rounded-xl border border-[#1F2937] bg-[#0B0F19]/80 p-3.5 text-[11px] text-slate-400">
            <div className="flex items-center gap-1.5 font-semibold text-slate-200">
              <ShieldCheck className="h-3.5 w-3.5 text-sky-400" />
              自動化管線狀態
            </div>
            <ul className="mt-2 space-y-1.5">
              <li className="flex items-center gap-1.5">
                <CheckCircle2
                  className={`h-3.5 w-3.5 ${
                    geminiReady ? 'text-emerald-400' : 'text-slate-600'
                  }`}
                />
                <span>
                  Gemini JSON 提純引擎：
                  <strong className={geminiReady ? 'text-emerald-300' : 'text-slate-400'}>
                    {geminiReady ? '已連線就緒' : '尚未設定'}
                  </strong>
                </span>
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle2
                  className={`h-3.5 w-3.5 ${
                    finnhubReady ? 'text-emerald-400' : 'text-sky-400'
                  }`}
                />
                <span>
                  新聞抓取管線：
                  <strong className={finnhubReady ? 'text-emerald-300' : 'text-sky-300'}>
                    {finnhubReady
                      ? 'Finnhub Company News 優先（含備援）'
                      : '即時財經新聞備援運行中（填入 Finnhub Key 升級）'}
                  </strong>
                </span>
              </li>
            </ul>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#1F2937] px-3.5 py-2 text-xs font-medium text-slate-300 hover:bg-[#1F2937]"
            >
              取消
            </button>
            <button
              type="submit"
              className="rounded-lg bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400"
            >
              儲存設定
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
