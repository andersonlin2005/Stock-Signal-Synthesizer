# Stock Signal Synthesizer — 台美股法說會與新聞雜訊一鍵提純儀表板

> **從市場雜訊中提純真正的投資訊號**  
> 一款結合 **即時財經新聞串接 ＋ AI 結構化提純 ＋ Fintech 數據視覺化** 的單頁式台美股投資研究儀表板。

---

## 這個網頁的功用與解決的問題

投資人每天面對動輒數千字的法說會逐字稿、重複洗版的財經新聞與充滿專業術語的外資點評，往往難以在短時間內抓出真正影響股價的重點。

**Stock Signal Synthesizer** 的核心功用就是幫使用者「去蕪存菁」：

1. **即時抓取新聞 → 自動餵給 AI 提純**
   - 串接 **Finnhub Company News & Quote API**（支援美股如 `NVDA`、`AAPL`，並自動對應台股 ADR 如 `2330 → TSM`），另內建即時新聞源備援以支援純台股 ETF（如 `0050`）。
   - 自動將最新新聞列表送入 **Google Gemini API**，強制輸出結構化 JSON，把冗長中英文新聞瞬間壓縮成可一眼判讀的繁體中文多空訊號。
2. **一鍵 Demo 與自訂逐字稿提純**
   - 內建 `2330 台積電法說會`、`NVDA 財報新聞`、`0050 近期市場風向` 一鍵測試按鈕，並支援 **`Live AI` / `Mock`** 模式切換（沒有網路或未填入 API Key 時仍可完整展示）。
   - 內建可收合的 **「貼上自訂新聞 / 法說會逐字稿」** 區塊，直接貼上任意長文即可一鍵提純。
3. **極簡 Fintech 視覺化總覽**
   - **標的概況卡片**：即時 / 模擬股價、漲跌幅與 Recharts 7 日互動走勢 Sparkline。
   - **多空情緒溫度計**：0–100 分半圓形 SVG 儀表板、雜訊過濾比例與一句情緒摘要。
   - **AI 白話文結論 TL;DR**：2 句話以內直指核心投資觀察重點，附一鍵複製功能。
   - **訊號提純雙欄對比**：左側「核心利多與催化劑（影響力：高/中）」對照右側「潛在風險與財報地雷（警戒度：高/中）」。
   - **財經術語白話翻譯機**：自動挑出新聞中 3 個關鍵專業術語（如毛利率、CoWoS、本益比），點擊卡片展開白話解釋與股價影響方向。
   - **台美股漲跌配色一鍵切換**：支援 **台股（紅漲綠跌）** 與 **美股（綠漲紅跌）** 視覺同步切換。

---

## 技術架構

- **前端框架**：React 18 + TypeScript + Vite
- **樣式與圖示**：Tailwind CSS（極簡深色模式 `#0B0F19` / `#111827`）+ Lucide React
- **數據視覺化**：Recharts（7 日走勢折線圖）+ 客製 SVG 半圓情緒儀表板
- **API 代理與資料管線**：
  - `server/apiPlugin.ts`：Vite 本機 API 中介層（解決 Finnhub 瀏覽器 CORS 限制並保護金鑰不寫入前端程式碼）
  - `src/services/apiService.ts`：統一協調 `Finnhub / 即時新聞 → Gemini Structured JSON` 管線與離線 Mock 降級機制

---

## 本機快速啟動（不含任何 API Key）

> **安全說明**：本倉庫不包含任何真實 API Key。請依照下方步驟在您的本機建立 `.env.local`（已被 `.gitignore` 忽略，不會被推送至 GitHub），或於網頁右上角 **「API」設定視窗** 中輸入。

### 1. 安裝相依套件

```bash
git clone https://github.com/andersonlin2005/Stock-Signal-Synthesizer.git
cd Stock-Signal-Synthesizer
npm install
```

### 2. 設定本機環境變數（選填，不填也可先使用 Mock 模式體驗）

複製範本檔案並填入您的金鑰：

```bash
cp .env.example .env.local
```

編輯 `.env.local`：

```env
GEMINI_API_KEY=你的_Google_Gemini_API_Key
FINNHUB_API_KEY=你的_Finnhub_API_Key
```

- **Google Gemini API Key**（免費額度）：可於 [Google AI Studio](https://aistudio.google.com/apikey) 申請。
- **Finnhub API Key**（免費版 60 req/min）：可於 [Finnhub](https://finnhub.io/register) 免費註冊取得。

### 3. 啟動開發伺服器

```bash
npm run dev
```

開啟瀏覽器前往 `http://localhost:5173/` 即可使用。

### 4. 正式打包與本機正式模式測試

```bash
npm run build
npm start
```

正式伺服器會啟動於 `http://localhost:8080`（支援 `PORT` 環境變數與 `/healthz` 健康檢查端點）。

---

## 快速上線給大家使用（推薦：Vercel 免綁信用卡 30 秒部署）

本專案已內建 Vercel Serverless Functions（`api/`）與 `vercel.json`，**不需要信用卡、不需要設定 Docker**，只要有 GitHub 帳號即可免費公開上線，並將 API Key 安全隱藏在雲端環境變數中。

1. 前往 [Vercel](https://vercel.com/) 並選擇 **Continue with GitHub** 登入。
2. 點擊 **Add New → Project**，從列表中匯入 `Stock-Signal-Synthesizer`。
3. 展開 **Environment Variables**，填入兩組環境變數：
   - `GEMINI_API_KEY` = 您的 Google Gemini API Key
   - `FINNHUB_API_KEY` = 您的 Finnhub API Key
4. 點擊 **Deploy**，約 30 秒即可拿到公開免費網址（例如 `https://stock-signal-synthesizer.vercel.app`）直接分享給大家使用！

---

## 進階部署：Google Cloud Run（選用）

本專案已內建多階段 `Dockerfile` 與零相依正式伺服器（`server/prodServer.mjs`），包含每 IP 頻率限制（Rate Limit）與安全標頭，可直接部署至 **Google Cloud Run**，並將 API Key 安全設定在雲端環境變數中。

### 方式 A：透過 Google Cloud Console 綁定 GitHub 一鍵部署（最推薦）

1. 前往 [Google Cloud Console — Cloud Run](https://console.cloud.google.com/run)，點擊 **「建立服務（Create Service）」**。
2. 選擇 **「從存放區持續部署（Continuously deploy from a repository）」**，連結您的 GitHub 帳號與 `Stock-Signal-Synthesizer` 倉庫（分支選 `main`，建置類型選 **Dockerfile**）。
3. 區域建議選 `asia-east1 (台灣)`，驗證選擇 **「允許未經驗證的叫用（Allow unauthenticated invocations）」** 讓大眾皆可開啟。
4. 展開 **「容器、網路、安全性 → 變數與密鑰（Variables & Secrets）」**，新增環境變數：
   - `GEMINI_API_KEY` = 您的 Google Gemini API Key
   - `FINNHUB_API_KEY` = 您的 Finnhub API Key
5. 連接埠維持預設 `8080`，點擊 **「建立（Create）」**。
6. 約 1～2 分鐘部署完成後，即可取得公開 HTTPS 網址（`https://stock-signal-synthesizer-xxxx.a.run.app`）直接分享給大家使用！

### 方式 B：使用 `gcloud` CLI 一行部署

```bash
gcloud run deploy stock-signal-synthesizer \
  --source . \
  --region asia-east1 \
  --allow-unauthenticated \
  --set-env-vars "GEMINI_API_KEY=你的_Gemini_Key,FINNHUB_API_KEY=你的_Finnhub_Key"
```

### 讓大家在 Google 搜尋引擎找得到

部署取得公開網址後，前往 [Google Search Console](https://search.google.com/search-console) 新增該網址資源並提交網址檢查，專案已預先配置 SEO `<meta>`、Open Graph 標籤與 `public/robots.txt`。

---

## 專案目錄結構

```text
├── api/                          # Vercel Serverless Functions（對應 /api/* 路由）
├── vercel.json                   # Vercel 路由與函式超時設定
├── Dockerfile                    # 多階段 Google Cloud Run 容器建置檔（選用）
├── .dockerignore                 # 確保 .env.local 與 node_modules 不會被包進映像檔
├── public/
│   ├── favicon.svg               # 網站向量圖示
│   └── robots.txt                # Google 搜尋引擎爬蟲設定
├── server/
│   ├── apiHandlers.mjs           # 共用 API 處理層（Finnhub、RSS 備援、Gemini JSON、Rate Limit）
│   ├── apiPlugin.ts              # Vite 開發模式中介層
│   └── prodServer.mjs            # Google Cloud Run 正式版伺服器（零額外相依、含 /healthz）
├── src/
│   ├── components/
│   │   ├── TopBar.tsx            # 頂部搜尋列、Demo Chips、台美股配色與 Live/Mock 切換
│   │   ├── NewsPipelineBar.tsx   # 即時新聞抓取 → Gemini 提純管線狀態列與原始新聞展開清單
│   │   ├── CustomTextDrawer.tsx  # 可收合自訂新聞 / 法說會逐字稿輸入區
│   │   ├── OverviewCards.tsx     # 標的概況、多空情緒溫度計、AI TL;DR 三欄卡片
│   │   ├── SentimentGauge.tsx    # 半圓形 SVG 多空情緒儀表板
│   │   ├── SignalComparison.tsx  # 利多催化劑 vs 潛在風險雙欄對比
│   │   ├── GlossaryTranslator.tsx# 底部財經術語白話翻譯機
│   │   └── ApiSettingsModal.tsx  # API Key 管理視窗
│   ├── data/
│   │   └── mockStocks.ts         # 2330 / NVDA / 0050 / AAPL 高擬真預設資料
│   ├── services/
│   │   └── apiService.ts         # 新聞抓取與 AI 提純核心服務
│   ├── types/
│   │   └── stock.ts              # TypeScript 資料結構定義
│   └── utils/
│       └── colorTheme.ts         # 台股紅漲綠跌 / 美股綠漲紅跌語意色票
├── .env.example                  # 環境變數範本（不含真實金鑰）
└── vite.config.ts                # Vite 設定與 API Proxy 註冊
```

---

## 免責聲明

本專案之股價數據、新聞摘要與 AI 提純訊號僅供學習研究、專題 Demo 與資訊整理參考，不構成任何投資建議。
