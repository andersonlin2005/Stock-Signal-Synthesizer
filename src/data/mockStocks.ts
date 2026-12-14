import { DemoPreset, StockAnalysis } from '../types/stock';

export const DEMO_PRESETS: DemoPreset[] = [
  { symbol: '2330', chipLabel: '2330 台積電法說會', shortTag: '法說會' },
  { symbol: 'NVDA', chipLabel: 'NVDA 財報新聞', shortTag: '美股財報' },
  { symbol: '0050', chipLabel: '0050 近期市場風向', shortTag: '大盤風向' },
];

export const MOCK_STOCK_DATA: Record<string, StockAnalysis> = {
  '2330': {
    symbol: '2330',
    name: '台積電',
    englishName: 'TSMC',
    market: 'TWSE',
    currency: 'NT$',
    price: 2045,
    change: 35,
    changePercent: 1.74,
    sparkline: [
      { date: '12/04', price: 2260 },
      { date: '12/07', price: 2140 },
      { date: '12/08', price: 2130 },
      { date: '12/09', price: 2120 },
      { date: '12/10', price: 2110 },
      { date: '12/11', price: 2010 },
      { date: '12/14', price: 2045 },
    ],
    sentimentScore: 82,
    sentimentLabel: '偏多樂觀',
    sentimentSummary: 'AI 伺服器與 N2 先進製程需求超乎預期，毛利率展望穩守高檔區間。',
    tldr: '台積電法說會釋出「AI 需求真實且長線剛性」訊號，CoWoS 產能持續倍增並上修全年資本支出。短線雖有海外廠折舊壓力，但先進製程漲價能力完全覆蓋成本，基本面仍為台股最強核心。',
    sourceLabel: 'Q4 法說會逐字稿＋法人紀要提純',
    updatedAt: '剛剛更新',
    noiseReduction: {
      originalChars: 4820,
      signalCount: 6,
      noiseFilteredPercent: 89,
    },
    catalysts: [
      {
        id: '2330-c1',
        title: 'N2 先進製程良率超前，客戶投片動能強於 N3',
        summary:
          '管理層明確認證 2 奈米試產進度優於預期，HPC 與旗艦手機大廠同步導入，將成為明年下半年毛利率新引擎。',
        impact: '高',
        metric: '毛利率預期 57%~59%',
      },
      {
        id: '2330-c2',
        title: 'CoWoS 先進封裝產能持續擴充仍供不應求',
        summary:
          'AI 加速器客戶訂單能見度已延伸至明年年底，封裝產能再度上調且報價具上行空間，直接鎖定獲利成長。',
        impact: '高',
        metric: 'AI 營收佔比 > 20%',
      },
      {
        id: '2330-c3',
        title: '資本支出穩健上調，證實長線訂單能見度',
        summary:
          '上修年度資本支出區間至高標，顯示非單季急單而是跨年度基礎建設拉貨，提振整體半導體設備供應鏈信心。',
        impact: '中',
        metric: 'CapEx 340~360 億美元',
      },
    ],
    risks: [
      {
        id: '2330-r1',
        title: '美國與日本海外晶圓廠量產初期稀釋毛利率',
        summary:
          '海外廠營運成本、水電與人力費用較台灣高，管理層預估初期將對整體毛利率造成約 2% 至 3% 的結構性稀釋。',
        severity: '高',
        metric: '毛利影響 -2%~3%',
      },
      {
        id: '2330-r2',
        title: '非 AI 消費性電子與車用庫存去化仍緩慢',
        summary:
          '成熟製程產能利用率回升速度偏慢，PC 與一般智慧型手機復甦力道溫和，成長動能高度集中於 AI 單一族群。',
        severity: '中',
        metric: '成熟製程復甦溫和',
      },
      {
        id: '2330-r3',
        title: '地緣政治關稅與出口管制變數未除',
        summary:
          '美國對先進晶片出口審查趨嚴，若進一步收緊中國客戶投片資格或新增關稅條款，將引發短線籌碼估值震盪。',
        severity: '高',
        metric: '政策波動風險',
      },
    ],
    terms: [
      {
        id: '2330-t1',
        term: '毛利率',
        englishTerm: 'Gross Margin',
        plainExplanation:
          '每賣出 100 元的晶片，扣掉晶圓製造的直接材料、設備折舊與廠房成本後，實際留下來的利潤百分比，是衡量護城河與定價權的最核心指標。',
        direction: 'bullish',
        directionLabel: '高於預期即強勢偏多',
        priceImpactDetail:
          '法說會若毛利率優於市場共識（>57%），代表漲價成功且產能滿載，外資通常會上調目標價。',
      },
      {
        id: '2330-t2',
        term: 'CoWoS 先進封裝',
        englishTerm: 'Chip-on-Wafer-on-Substrate',
        plainExplanation:
          '把 AI 運算晶片和高頻寬記憶體（HBM）像積木一樣緊密封裝在同一片中介層上的技術，能大幅加快資料傳輸並降低耗電，目前是全球 AI 晶片的產能瓶頸。',
        direction: 'bullish',
        directionLabel: '擴產進度牽動 AI 營收',
        priceImpactDetail:
          '產能開出速度越快，代表 NVIDIA 等大客戶能出貨的伺服器越多，直接推升台積電與封裝設備股營收。',
      },
      {
        id: '2330-t3',
        term: '資本支出',
        englishTerm: 'CapEx',
        plainExplanation:
          '公司拿去蓋新晶圓廠、買極紫外光（EUV）機台的長期投資金額。台積電不會盲目砸錢，敢拉高資本支出通常代表大客戶已經簽好長期訂單。',
        direction: 'neutral',
        directionLabel: '長多短線看折舊節奏',
        priceImpactDetail:
          '上修資本支出對長線成長是強力背書，但市場同時會檢視未來兩年折舊費用是否會壓縮毛利率。',
      },
    ],
    dataSourceMode: 'mock',
  },

  NVDA: {
    symbol: 'NVDA',
    name: '輝達',
    englishName: 'NVIDIA Corp.',
    market: 'NASDAQ',
    currency: 'US$',
    price: 127.53,
    change: 1.96,
    changePercent: 1.56,
    sparkline: [
      { date: '12/03', price: 150.57 },
      { date: '12/04', price: 138.81 },
      { date: '12/07', price: 130.87 },
      { date: '12/08', price: 129.86 },
      { date: '12/09', price: 132.82 },
      { date: '12/10', price: 125.57 },
      { date: '12/11', price: 127.53 },
    ],
    sentimentScore: 76,
    sentimentLabel: '偏多但高估值警戒',
    sentimentSummary: '資料中心營收再度擊敗預期，但市場已從「驚喜暴漲」轉向嚴格檢視 Blackwell 出貨毛利。',
    tldr: 'NVIDIA 財報營收與獲利雙雙超標，新一代 Blackwell 機櫃正式放量且雲端四大巨頭資本支出未見縮手。投資焦點已轉向供應鏈良率爬坡與毛利率能否守住 73% 以上防線。',
    sourceLabel: '美股季報新聞＋華爾街券商點評',
    updatedAt: '5 分鐘前',
    noiseReduction: {
      originalChars: 3960,
      signalCount: 6,
      noiseFilteredPercent: 86,
    },
    catalysts: [
      {
        id: 'nvda-c1',
        title: '資料中心營收年增亮眼，主權 AI 訂單加速成形',
        summary:
          '除了北美雲端巨頭（CSP）持續拉貨，多國政府與電信商建設主權 AI 資料中心，成為分散單一客戶依賴的新動能。',
        impact: '高',
        metric: 'Data Center 佔比 87%',
      },
      {
        id: 'nvda-c2',
        title: 'Blackwell 架構全面進入量產交付階段',
        summary:
          '管理層消除市場對過熱與重新設計的疑慮，明確指出數季內產能已全數售罄，推論算力需求成為下一波催化劑。',
        impact: '高',
        metric: '未來 4 季產能已訂滿',
      },
      {
        id: 'nvda-c3',
        title: 'CUDA 軟體生態與 NIM 微服務強化客戶黏著度',
        summary:
          '企業端導入 AI 代理（AI Agents）大幅仰賴 NVIDIA 軟硬整合堆疊，讓競爭對手即便推出低價晶片也難以輕易取代。',
        impact: '中',
        metric: '軟體年化營收加速',
      },
    ],
    risks: [
      {
        id: 'nvda-r1',
        title: '新架構爬坡期導致毛利率短線微幅承壓',
        summary:
          'Blackwell 系統整合複雜度提升，初期製造成本較 Hopper 世代高，若毛利率跌破市場心理防線易引發獲利了結賣壓。',
        severity: '高',
        metric: '毛利率指引 73.0%',
      },
      {
        id: 'nvda-r2',
        title: '四大雲端巨頭自研 ASIC 晶片比重逐步提高',
        summary:
          'Google TPU、AWS Trainium 與 Meta 自研晶片在特定推論場景具備成本優勢，中長期可能分食部分非訓練型算力預算。',
        severity: '中',
        metric: 'CSP 營收集中度高',
      },
      {
        id: 'nvda-r3',
        title: '高基期下的成長率放緩引發估值重評風險',
        summary:
          '即使絕對獲利仍創歷史新高，但在超高本益比與市場極致期待下，只要財測「僅符合預期」就可能觸發劇烈回檔。',
        severity: '高',
        metric: 'Forward P/E 壓力測試',
      },
    ],
    terms: [
      {
        id: 'nvda-t1',
        term: '本益比',
        englishTerm: 'P/E Ratio',
        plainExplanation:
          '「股價 ÷ 每股盈餘」，白話就是用現在的價格買這家公司，如果獲利不變需要幾年回本。成長股本益比通常較高，代表市場提前把未來的賺錢能力算進去了。',
        direction: 'neutral',
        directionLabel: '過高易放大財報波動',
        priceImpactDetail:
          '當本益比處於高檔時，股價容錯率很低，公司必須持續交出「遠超預期」的財測才能支撐股價續漲。',
      },
      {
        id: 'nvda-t2',
        term: '財測指引',
        englishTerm: 'Guidance',
        plainExplanation:
          '公司在法說會上主動預測「下一季大概能賺多少錢」。美股市場看重未來更勝於過去，所以財測往往比當季財報成績更能決定盤後漲跌。',
        direction: 'bullish',
        directionLabel: '上修指引是關鍵點火器',
        priceImpactDetail:
          '若下一季營收指引高於華爾街分析師平均預期（Beat & Raise），常引發機構資金大舉回補。',
      },
      {
        id: 'nvda-t3',
        term: '自研晶片 ASIC',
        englishTerm: 'Application-Specific IC',
        plainExplanation:
          '雲端大廠為了省電、省錢，針對自家特定 AI 任務量身訂做的專用晶片。雖然通用性不如 GPU，但大規模部署時性價比更高。',
        direction: 'bearish',
        directionLabel: '中長期毛利與市佔潛在威脅',
        priceImpactDetail:
          '若新聞顯示大客戶大幅增加 ASIC 採購比例，市場會擔憂 NVIDIA 議價權鬆動而造成股價回測。',
      },
    ],
    dataSourceMode: 'mock',
  },

  '0050': {
    symbol: '0050',
    name: '元大台灣50',
    englishName: 'Yuanta Taiwan Top 50 ETF',
    market: 'TWSE ETF',
    currency: 'NT$',
    price: 87.0,
    change: 0.85,
    changePercent: 0.99,
    sparkline: [
      { date: '12/04', price: 96.4 },
      { date: '12/07', price: 91.65 },
      { date: '12/08', price: 91.3 },
      { date: '12/09', price: 90.45 },
      { date: '12/10', price: 91.1 },
      { date: '12/11', price: 86.15 },
      { date: '12/14', price: 87.0 },
    ],
    sentimentScore: 64,
    sentimentLabel: '中性偏多震盪',
    sentimentSummary: '權值半導體撐起多頭底氣，但短線受外資匯出與聯準會利率路徑觀望壓抑，呈現高檔箱型整理。',
    tldr: '0050 近期走勢高度綁定台積電與 AI 權值股基本面，長線多頭結構未破。短線因大盤位階偏高且外資期貨避險空單偏多，適合採定期定額或拉回分批布局，避免追高。',
    sourceLabel: '台股盤勢新聞＋外資籌碼週報彙整',
    updatedAt: '12 分鐘前',
    noiseReduction: {
      originalChars: 3180,
      signalCount: 6,
      noiseFilteredPercent: 84,
    },
    catalysts: [
      {
        id: '0050-c1',
        title: '台灣前 50 大權值股獲利年增率維持雙位數',
        summary:
          '成分股中半導體、AI 伺服器代工與金融控股今年獲利表現全面優於去年，為大盤指數提供紮實的基本面下檔支撐。',
        impact: '高',
        metric: '半導體權重逾 60%',
      },
      {
        id: '0050-c2',
        title: '投信與國內 ETF 定期定額買盤持續穩定流入',
        summary:
          '內資長線存股與市值型 ETF 資金動能強勁，每逢指數回測季線附近皆有明顯低接承接力道，降低崩跌風險。',
        impact: '中',
        metric: '內資承接力道強',
      },
      {
        id: '0050-c3',
        title: '金融股受惠高利率環境與股債評價回升',
        summary:
          '0050 中約 12% 權重為大型金控，今年獲利創高且明年配息預期樂觀，在電子股休息時發揮穩盤輪動效果。',
        impact: '中',
        metric: '金融權重發揮防禦力',
      },
    ],
    risks: [
      {
        id: '0050-r1',
        title: '單一成分股權重高度集中，波動同步放大',
        summary:
          '台積電佔 0050 權重超過一半，ETF 的分散風險效果較過去降低；一旦科技權值股遭遇回檔，大盤指數將直接承壓。',
        severity: '高',
        metric: '單一持股 > 55%',
      },
      {
        id: '0050-r2',
        title: '美元走強與外資期貨空單造成短線匯出壓力',
        summary:
          '美國通膨數據黏著使降息預期延後，新台幣匯率偏弱易誘發外資提款台股權值股，導致大盤上攻量能不足。',
        severity: '高',
        metric: '外資籌碼短線偏保守',
      },
      {
        id: '0050-r3',
        title: '指數處於歷史高位區間，殖利率吸引力下滑',
        summary:
          '隨著股價創高，市值型 ETF 現金殖利率相對壓縮，若缺乏新資金推升，短線容易進入較長期的橫盤洗盤整理。',
        severity: '中',
        metric: '高檔乖離待消化',
      },
    ],
    terms: [
      {
        id: '0050-t1',
        term: '庫存去化',
        englishTerm: 'Inventory Destocking',
        plainExplanation:
          '廠商先把倉庫裡之前囤太多的貨賣完，減少新進貨的過程。當新聞說「庫存去化進入尾聲」，代表客戶快要重新下單補貨，景氣即將回溫。',
        direction: 'bullish',
        directionLabel: '去化結束代表拉貨重啟',
        priceImpactDetail:
          '傳產與非 AI 電子股若傳出庫存回到健康水位，能帶動 0050 非半導體成分股展開補漲行情。',
      },
      {
        id: '0050-t2',
        term: '外資期貨未平倉',
        englishTerm: 'Foreign Institutional Futures OI',
        plainExplanation:
          '外資在台指期貨市場還沒結算的「看多」或「看空」淨部位。當淨空單口數大幅增加，代表外資正在幫手上的現股買保險，或短線看淡大盤。',
        direction: 'bearish',
        directionLabel: '淨空單激增易壓抑反彈',
        priceImpactDetail:
          '淨空單突破高警戒水位時，權值股（0050 成分股）常出現開高走低或結算日震盪加劇。',
      },
      {
        id: '0050-t3',
        term: '折溢價',
        englishTerm: 'ETF Premium / Discount',
        plainExplanation:
          'ETF 在股票市場交易的「市價」與它實際持有成分股算出的真實價值「淨值」之間的差距。買貴了叫溢價，買便宜了叫折價。',
        direction: 'neutral',
        directionLabel: '溢價過高切勿盲目追價',
        priceImpactDetail:
          '0050 流動性極佳，正常折溢價在 ±0.3% 內；若因市場狂熱出現大幅溢價，進場容易吃虧。',
      },
    ],
    dataSourceMode: 'mock',
  },

  AAPL: {
    symbol: 'AAPL',
    name: '蘋果',
    englishName: 'Apple Inc.',
    market: 'NASDAQ',
    currency: 'US$',
    price: 338.65,
    change: -2.78,
    changePercent: -0.81,
    sparkline: [
      { date: '12/03', price: 346.85 },
      { date: '12/04', price: 345.87 },
      { date: '12/07', price: 349.46 },
      { date: '12/08', price: 354.05 },
      { date: '12/09', price: 352.27 },
      { date: '12/10', price: 341.43 },
      { date: '12/11', price: 338.65 },
    ],
    sentimentScore: 68,
    sentimentLabel: '穩健偏多',
    sentimentSummary: '服務營收毛利率續創歷史新高支撐防禦力，市場靜待 Apple Intelligence 帶動跨年度換機潮。',
    tldr: '蘋果高毛利服務業務（App Store、iCloud）持續扮演現金牛，抵銷大中華區硬體銷售逆風。短線股價展現防禦屬性，下一波主升段需觀察 AI 功能於多語系上線後的實際換機數據。',
    sourceLabel: '美股財報新聞＋供應鏈調查提純',
    updatedAt: '18 分鐘前',
    noiseReduction: {
      originalChars: 3540,
      signalCount: 6,
      noiseFilteredPercent: 85,
    },
    catalysts: [
      {
        id: 'aapl-c1',
        title: '服務業務營收創高且毛利率逼近 75%',
        summary:
          '全球活躍裝置數突破 22 億台，訂閱制服務收入穩定雙位數成長，成為穩定整體獲利與本益比的壓艙石。',
        impact: '高',
        metric: '服務毛利率 ~74%',
      },
      {
        id: 'aapl-c2',
        title: 'Apple Intelligence 逐步擴大支援語系與地區',
        summary:
          '隨著多國語言版本與新版 Siri 陸續推送，預期將於明年刺激舊機用戶加速升級至支援端側 AI 的高階機型。',
        impact: '高',
        metric: '高階 Pro 機型佔比提升',
      },
      {
        id: 'aapl-c3',
        title: '千億美元股票回購計畫提供強力下檔保護',
        summary:
          '充沛自由現金流持續執行庫藏股註銷，直接推升每股盈餘（EPS），使股價在科技股震盪時格外抗跌。',
        impact: '中',
        metric: '現金流穩健充沛',
      },
    ],
    risks: [
      {
        id: 'aapl-r1',
        title: '大中華區面臨本土旗艦手機激烈競爭',
        summary:
          '中國高階手機市場市佔持續承壓，加上 AI 功能落地需符合在地法規審批，短期硬體出貨動能相對平淡。',
        severity: '高',
        metric: '中國區營收年減壓力',
      },
      {
        id: 'aapl-r2',
        title: '歐美反壟斷訴訟威脅 App Store 抽成與搜尋授權金',
        summary:
          '監管機構針對生態系封閉性與預設搜尋協議展開審查，若被迫修改收費結構，將衝擊高毛利的服務業務獲利。',
        severity: '高',
        metric: '監管法遵風險',
      },
      {
        id: 'aapl-r3',
        title: '硬體營收成長放緩與估值偏高並存',
        summary:
          '目前股價本益比處於近五年上緣，若換機潮延後發酵，股價上行空間可能受限於估值天花板。',
        severity: '中',
        metric: '換機週期拉長',
      },
    ],
    terms: [
      {
        id: 'aapl-t1',
        term: '庫藏股回購',
        englishTerm: 'Share Buyback',
        plainExplanation:
          '公司拿自己賺來的現金，從公開市場把自家股票買回來註銷。市面上流通股數變少了，每一股分到的獲利（EPS）就會自動提高。',
        direction: 'bullish',
        directionLabel: '有效支撐股價與 EPS',
        priceImpactDetail:
          '大型科技股宣布擴大回購計畫，通常被市場視為「公司覺得自家股價被低估」的偏多訊號。',
      },
      {
        id: 'aapl-t2',
        term: '端側 AI',
        englishTerm: 'Edge / On-Device AI',
        plainExplanation:
          '不需要把資料全部傳回遠端雲端機房，直接在手機或筆電晶片上跑 AI 運算，優點是速度快且更保護個人隱私。',
        direction: 'bullish',
        directionLabel: '推動高階裝置換機潮',
        priceImpactDetail:
          '舊款手機記憶體不足以執行端側 AI，若殺手級應用誕生，將直接刺激消費者換購新機。',
      },
      {
        id: 'aapl-t3',
        term: '反壟斷審查',
        englishTerm: 'Antitrust Scrutiny',
        plainExplanation:
          '政府監管單位調查大企業是否利用獨大地位打壓競爭對手或收取過高抽成，最嚴重可能面臨高額罰款或被迫開放生態系。',
        direction: 'bearish',
        directionLabel: '威脅高毛利服務護城河',
        priceImpactDetail:
          '只要傳出歐盟或美國司法部重罰或強制開放第三方支付，往往引發服務營收下修擔憂。',
      },
    ],
    dataSourceMode: 'mock',
  },
};

export const SAMPLE_CUSTOM_TRANSCRIPT = `【台積電 2026 Q4 法說會逐字稿節錄】
董事長表示，本季受惠於 AI 伺服器與雲端資料中心客戶對 3 奈米及 5 奈米先進製程的強勁需求，單季營收優於先前財測高標，毛利率攀升至 58.2%。我們觀察到客戶對 AI 加速器的需求是真實且具結構性的，預期明年 AI 相關營收貢獻將持續倍增，CoWoS 先進封裝產能正全力擴充但仍供不應求。

在 2 奈米（N2）進度方面，試產良率優於內部目標，客戶詢問度與初期投片量皆高於同期的 N3 世代。資本支出方面，因應未來數年高成長需求，全年預算將落在區間上緣。

不過財務長也提醒，隨著美國亞利桑那廠與日本熊本廠陸續進入量產階段，海外廠初期折舊費用與水電營運成本較台灣高，預估未來幾季將對整體毛利率造成約 2% 至 3% 的稀釋影響；此外，非 AI 的一般消費性電子與車用半導體庫存去化仍偏向緩慢，成熟製程產能利用率回溫幅度溫和，加上地緣政治與關稅政策變數，公司將維持審慎控管庫存與產能配置。`;
