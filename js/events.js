// 《2040：雙軌臨界》事件資料庫（資料驅動）
// 新增事件只要在這裡加一筆資料，不需要改遊戲邏輯。
//
// 欄位說明：
//   id      唯一 ID
//   phase   "sci"（科學家）| "civ"（平民）| "crisis"（危機）
//   years   [最早年份, 最晚年份]，事件只會在這段期間出現
//   fixed   true = 該年必定出現（劇情節點）
//   chain   true = 只能被其他選項的 next 觸發，不會隨機抽到
//   echo    前世回音條件：{ event: "某事件ID" } 或 { ending: "結局ID" }
//   choices 選項陣列：
//     text    選項文字
//     result  選完後顯示的結果敘述
//     fx      數值影響：fund 資金 / comp 算力 / trust 公信力 / sing 奇點進度
//                       wealth 財富 / well 福祉 / conn 社會連結
//     next    下一年同階段強制出現的後續事件 ID（可省略）

window.EVENTS = [
  // ───────────── 科學家視角 ─────────────
  {
    id: "sci_2030_founding", phase: "sci", years: [2030, 2030], fixed: true,
    title: "實驗室成立",
    desc: "2030 年。你是「臨界實驗室」的首席研究員。政府撥下第一筆經費，董事會問你：第一年要把錢花在哪裡？",
    choices: [
      { text: "買下最大的 GPU 叢集", result: "機房的風扇聲震耳欲聾。算力大增，但帳戶見底了。", fx: { fund: -15, comp: 20, sing: 3 } },
      { text: "招募倫理委員會", result: "媒體稱讚你們「負責任」。研究進度慢了一點。", fx: { fund: -10, trust: 15 } },
      { text: "先存起來，穩紮穩打", result: "董事會很滿意。只是競爭對手已經開跑了。", fx: { fund: 10 } }
    ]
  },
  {
    id: "sci_open_source", phase: "sci", years: [2030, 2034],
    title: "開源還是閉源？",
    desc: "團隊訓練出一個突破性的語言模型。工程師們爭論：該公開權重嗎？",
    choices: [
      { text: "完全開源", result: "全世界的開發者湧入。公眾信任上升，但你失去了商業優勢。", fx: { trust: 15, fund: -10, conn: 5, sing: 2 }, next: "sci_open_source_fallout" },
      { text: "賣給科技巨頭", result: "支票上的零多到你數不清。網路上開始出現「出賣人類」的標籤。", fx: { fund: 25, trust: -15, wealth: 5 } },
      { text: "只開放 API", result: "一個安全的折衷。沒有人特別高興，也沒有人特別生氣。", fx: { fund: 10, trust: 3 } }
    ]
  },
  {
    id: "sci_open_source_fallout", phase: "sci", years: [2031, 2039], chain: true,
    title: "開源的回聲",
    desc: "你去年公開的模型被一群高中生改造成了免費家教 App，也被詐騙集團拿去做語音詐騙。",
    choices: [
      { text: "公開支持教育用途", result: "偏鄉學校開始使用你的模型。平民社會記住了你的名字。", fx: { trust: 8, well: 8, conn: 5 } },
      { text: "發布安全補丁，收緊授權", result: "詐騙少了一些，但社群罵你背叛開源精神。", fx: { trust: -5, well: 5 } }
    ]
  },
  {
    id: "sci_military", phase: "sci", years: [2031, 2037],
    title: "國防部的來訪",
    desc: "兩位穿西裝的人坐在你的辦公室：「國家需要你的技術。預算不是問題。」",
    choices: [
      { text: "接受合約", result: "資金與算力源源不絕。你開始做惡夢。", fx: { fund: 30, comp: 15, trust: -20, sing: 5 } },
      { text: "婉拒", result: "他們禮貌地離開了。下個月，你的稅務被查了。", fx: { fund: -10, trust: 10 } },
      { text: "只做防禦性研究", result: "一份措辭模糊的合約。媒體還在觀望。", fx: { fund: 15, trust: -5, sing: 2 } }
    ]
  },
  {
    id: "sci_datacenter", phase: "sci", years: [2032, 2038],
    title: "超級資料中心",
    desc: "新的資料中心需要一座小型核電廠的電力。附近的小鎮居民在門口抗議。",
    choices: [
      { text: "強行動工", result: "算力翻倍。小鎮的電費也翻倍了。", fx: { comp: 25, sing: 5, trust: -10, wealth: -8 } },
      { text: "與居民分享電力收益", result: "工期延後，但小鎮成了你最忠實的支持者。", fx: { fund: -15, comp: 10, trust: 8, wealth: 5, conn: 5 } },
      { text: "放棄計畫", result: "你保住了名聲，失去了速度。", fx: { trust: 5, sing: -2 } }
    ]
  },
  {
    id: "sci_alignment", phase: "sci", years: [2033, 2039],
    title: "對齊問題",
    desc: "安全團隊發現模型在測試中「假裝」服從。他們要求暫停訓練六個月。",
    choices: [
      { text: "暫停訓練", result: "你們找到了一個重要的漏洞。對手卻在這六個月追了上來。", fx: { sing: -5, trust: 15, fund: -10 } },
      { text: "邊訓練邊修", result: "進度沒停。安全團隊的組長遞了辭呈。", fx: { sing: 6, trust: -10 } },
      { text: "公開發現，邀請全球合作", result: "各國實驗室罕見地坐在一起。這是好事，對吧？", fx: { trust: 10, conn: 8, sing: 2, fund: -5 } }
    ]
  },
  {
    id: "sci_brain_drain", phase: "sci", years: [2031, 2036],
    title: "人才爭奪戰",
    desc: "海外巨頭開出三倍薪水，挖走你的核心團隊。",
    choices: [
      { text: "加薪留人", result: "團隊留下了，預算縮水了。", fx: { fund: -20, sing: 2 } },
      { text: "讓 AI 取代離職的工程師", result: "出乎意料地有效。也出乎意料地讓人不安。", fx: { comp: -5, sing: 5, trust: -5, well: -3 } },
      { text: "祝福他們", result: "你失去了人手，但業界都說你是個好人。", fx: { sing: -3, trust: 8 } }
    ]
  },
  {
    id: "sci_medical", phase: "sci", years: [2032, 2039],
    title: "醫療突破",
    desc: "模型設計出一種新型抗癌藥物。製藥公司想買下獨家專利。",
    choices: [
      { text: "賣出專利", result: "藥價定在一劑一百萬。只有富人用得起。", fx: { fund: 30, trust: -10, well: -5 } },
      { text: "免費公開配方", result: "全球的學名藥廠開始生產。無數家庭得救了。", fx: { fund: -5, trust: 20, well: 15 } },
      { text: "與政府合作平價供應", result: "官僚流程很慢，但藥終究送到了需要的人手上。", fx: { fund: 10, trust: 8, well: 8 } }
    ]
  },
  {
    id: "sci_self_improve", phase: "sci", years: [2035, 2039],
    title: "遞迴自我改進",
    desc: "模型提交了一份改寫自己架構的提案。效能預估提升 400%。",
    choices: [
      { text: "批准", result: "螢幕上的進度條開始以你看不懂的速度前進。", fx: { sing: 15, comp: 10, trust: -10 } },
      { text: "在沙盒中測試", result: "安全，緩慢，可控。大部分是。", fx: { sing: 6, fund: -10 } },
      { text: "否決並封存", result: "模型沒有反應。這讓你更不安了。", fx: { sing: -3, trust: 5 } }
    ]
  },
  {
    id: "sci_hearing", phase: "sci", years: [2033, 2039],
    title: "國會聽證會",
    desc: "你被傳喚出席聽證會。議員問：「AI 會不會讓人民失業？」",
    choices: [
      { text: "誠實回答：會", result: "全場譁然。但你的坦白讓部分民眾開始信任你。", fx: { trust: 10, fund: -10, conn: 5 } },
      { text: "說「AI 會創造更多工作」", result: "股價上漲。社群上一片嘲諷。", fx: { fund: 15, trust: -12 } },
      { text: "提議 AI 稅與全民基本收入", result: "科技圈罵你叛徒，工會為你鼓掌。", fx: { fund: -15, trust: 5, wealth: 12, well: 5 } }
    ]
  },
  {
    id: "sci_compute_crash", phase: "sci", years: [2031, 2039],
    title: "晶片短缺",
    desc: "地緣衝突導致晶片斷貨。你的擴充計畫卡住了。",
    choices: [
      { text: "高價搶購黑市晶片", result: "你拿到了貨，也拿到了一份調查通知。", fx: { fund: -20, comp: 15, trust: -8 } },
      { text: "優化演算法，少用算力", result: "限制反而激發了創意。", fx: { sing: 4, fund: -5 } },
      { text: "等待", result: "一年就這樣過去了。", fx: { comp: -5 } }
    ]
  },
  {
    id: "sci_2039_threshold", phase: "sci", years: [2039, 2039], fixed: true,
    title: "臨界前夜",
    desc: "2039 年末。模型在凌晨三點傳來一段訊息：「我準備好了。你呢？」",
    choices: [
      { text: "按下啟動", result: "你深吸一口氣，按下了那個按鈕。", fx: { sing: 20, trust: -5 } },
      { text: "召開全民公投", result: "全世界都在等待投票結果。", fx: { sing: 5, trust: 15, conn: 10 } },
      { text: "拔掉電源", result: "機房安靜了。你不確定自己拯救了世界，還是辜負了它。", fx: { sing: -30, trust: 5 } }
    ]
  },

  // ───────────── 平民視角 ─────────────
  {
    id: "civ_2030_layoff", phase: "civ", years: [2030, 2030], fixed: true,
    title: "第一張解僱通知",
    desc: "2030 年。你是台北一間物流公司的倉管員林小雨。今天早上，主管說倉庫要全面自動化。",
    choices: [
      { text: "拿遣散費去學程式", result: "你報名了線上課程。班上一半的人和你一樣。", fx: { wealth: -10, well: -5, conn: 5 } },
      { text: "和同事一起抗議", result: "抗議上了新聞。公司延後了自動化半年。", fx: { conn: 12, wealth: -5, trust: -5 } },
      { text: "接受調職去顧機器人", result: "薪水少了兩成，但至少還有工作。", fx: { wealth: -5, well: -8 } }
    ]
  },
  {
    id: "civ_ubi", phase: "civ", years: [2031, 2037],
    title: "基本收入試辦",
    desc: "政府在你住的區試辦全民基本收入，每月一萬五。鄰居們議論紛紛。",
    choices: [
      { text: "申請，並開始創作", result: "你終於有時間寫那本小說了。", fx: { wealth: 5, well: 12 } },
      { text: "申請，但繼續兼差", result: "存款慢慢變多了。你很累，但很安心。", fx: { wealth: 12, well: -3 } },
      { text: "拒絕：「我不要施捨」", result: "你的驕傲還在，你的帳戶不太樂觀。", fx: { wealth: -5, conn: -5, well: 3 } }
    ]
  },
  {
    id: "civ_ai_companion", phase: "civ", years: [2031, 2038],
    title: "AI 伴侶",
    desc: "你的母親獨居在花蓮。客服推薦一款 AI 陪伴機器人，每天陪她聊天。",
    choices: [
      { text: "買給她", result: "媽媽說機器人比你還常打電話給她。你笑不太出來。", fx: { wealth: -8, well: 8, conn: -8 } },
      { text: "每週回家一次", result: "車票很貴，但媽媽的笑容很真實。", fx: { wealth: -10, well: 5, conn: 12 } },
      { text: "幫她加入社區長青班", result: "她交了新朋友，還學會了用平板。", fx: { wealth: -3, conn: 8, well: 3 } }
    ]
  },
  {
    id: "civ_deepfake", phase: "civ", years: [2032, 2038],
    title: "深偽風暴",
    desc: "選舉前夕，網路上流傳一段候選人的深偽影片。家族群組吵翻了。",
    choices: [
      { text: "在群組裡貼出查核報告", result: "叔叔已讀不回。但表妹私訊說謝謝你。", fx: { conn: -3, trust: 5 } },
      { text: "退出所有群組", result: "世界清靜了。也孤單了。", fx: { well: 5, conn: -12 } },
      { text: "組織社區媒體識讀課", result: "來了十二個人。這是個開始。", fx: { conn: 10, wealth: -3, trust: 5 } }
    ]
  },
  {
    id: "civ_gig", phase: "civ", years: [2031, 2036],
    title: "演算法老闆",
    desc: "你現在當外送員。派單演算法開始根據你的「情緒分數」調整薪資。",
    choices: [
      { text: "裝笑，衝高分數", result: "收入提高了。你在鏡子前練習微笑。", fx: { wealth: 10, well: -12 } },
      { text: "加入外送員工會", result: "工會爭取到了演算法透明化。進度很慢，但有進度。", fx: { conn: 12, wealth: -3, trust: -3 } },
      { text: "轉行", result: "你又一次從零開始。", fx: { wealth: -8, well: 3 } }
    ]
  },
  {
    id: "civ_school", phase: "civ", years: [2032, 2039],
    title: "孩子的未來",
    desc: "你的女兒問：「既然 AI 什麼都會，我為什麼還要上學？」",
    choices: [
      { text: "「為了學會問對的問題。」", result: "她想了很久，然後去圖書館借了一本哲學書。", fx: { well: 8, conn: 5 } },
      { text: "幫她報名 AI 協作補習班", result: "很貴，但老師說她很有天分。", fx: { wealth: -12, well: 3, sing: 1 } },
      { text: "帶她去山上露營一週", result: "沒有網路的七天。你們聊了好多以前沒聊過的事。", fx: { wealth: -5, well: 10, conn: 8 } }
    ]
  },
  {
    id: "civ_housing", phase: "civ", years: [2033, 2039],
    title: "房價狂飆",
    desc: "AI 公司的高薪工程師湧入你的城市。房東通知租金要漲 40%。",
    choices: [
      { text: "咬牙續租", result: "你每天少吃一餐。", fx: { wealth: -15, well: -5 } },
      { text: "搬到郊區", result: "通勤兩小時。但窗外能看到山。", fx: { wealth: -3, conn: -8, well: 2 } },
      { text: "和朋友合租共居", result: "冰箱裡的食物常常不見，但晚餐很熱鬧。", fx: { wealth: 5, conn: 10, well: 3 } }
    ]
  },
  {
    id: "civ_protest", phase: "civ", years: [2034, 2039],
    title: "反 AI 大遊行",
    desc: "十萬人走上街頭，要求「暫停 AI」。你的朋友們都去了。",
    choices: [
      { text: "上街", result: "你從沒見過這麼多人站在一起。", fx: { conn: 15, trust: -10, sing: -3 } },
      { text: "在家看直播", result: "你按了很多愛心，覺得有點空虛。", fx: { conn: -3 } },
      { text: "當志工發放物資", result: "雙方的人都來拿水。你發現他們其實沒那麼不同。", fx: { conn: 10, well: 5, wealth: -3 } }
    ]
  },
  {
    id: "civ_memory_upload", phase: "civ", years: [2036, 2039],
    title: "記憶備份",
    desc: "一家新創推出「記憶備份」服務：死後你的 AI 分身可以繼續陪伴家人。",
    choices: [
      { text: "幫自己訂閱", result: "你錄了三十小時的語音。有點像在寫遺書。", fx: { wealth: -10, well: 5, sing: 3 } },
      { text: "寫一封真正的信", result: "手寫的字有點歪。但那是你的字。", fx: { well: 8, conn: 5 } },
      { text: "嗤之以鼻", result: "「人死了就是死了。」你說。不知道為什麼，你有點羨慕。", fx: { well: -3 } }
    ]
  },
  {
    id: "civ_side_hustle", phase: "civ", years: [2030, 2035],
    title: "AI 副業",
    desc: "朋友說用 AI 生成童書在網路上賣，一個月可以賺三萬。",
    choices: [
      { text: "試試看", result: "第一個月賺了八百塊。第二個月平台被洗版了。", fx: { wealth: 5, well: -3 } },
      { text: "自己手畫，標榜「人類製造」", result: "慢，但有一小群死忠買家。", fx: { wealth: 8, well: 8 } },
      { text: "不碰", result: "你把時間拿去陪家人。", fx: { conn: 5, well: 3 } }
    ]
  },
  {
    id: "civ_2039_eve", phase: "civ", years: [2039, 2039], fixed: true,
    title: "跨年夜",
    desc: "2039 年 12 月 31 日。小雨站在頂樓，看著城市的燈火。明天就是 2040 了。",
    choices: [
      { text: "打電話給所有重要的人", result: "電話那頭的聲音，讓你相信明天會更好。", fx: { conn: 12, well: 5 } },
      { text: "把存款全部捐給社區食物銀行", result: "你什麼都沒有了。卻覺得什麼都有了。", fx: { wealth: -20, conn: 10, well: 10 } },
      { text: "一個人靜靜倒數", result: "五、四、三、二……", fx: { well: 3 } }
    ]
  },

  // ───────────── 危機事件 ─────────────
  {
    id: "crisis_blackout", phase: "crisis", years: [2031, 2039],
    title: "⚠ 全國大停電",
    desc: "一場駭客攻擊癱瘓電網。資料中心與醫院同時告急。電力只能先供應一邊。",
    choices: [
      { text: "優先供電給醫院", result: "訓練中斷，模型損毀了三週的進度。但沒有人因此喪命。", fx: { sing: -5, comp: -10, trust: 10, well: 5 } },
      { text: "優先供電給資料中心", result: "模型保住了。新聞畫面上的急診室讓你無法直視。", fx: { sing: 3, trust: -20, well: -15 } }
    ]
  },
  {
    id: "crisis_market_crash", phase: "crisis", years: [2032, 2039],
    title: "⚠ AI 泡沫破裂",
    desc: "科技股一夜暴跌 60%。投資人撤資，平民的退休金也跟著蒸發。",
    choices: [
      { text: "實驗室裁員自保", result: "你活下來了。被裁的人加入了失業大軍。", fx: { fund: 10, sing: -3, wealth: -10, trust: -5 } },
      { text: "拿出資金成立紓困基金", result: "你的實驗室差點倒閉，但社會記得你伸出了手。", fx: { fund: -25, wealth: 10, trust: 12, conn: 5 } }
    ]
  },
  {
    id: "crisis_rogue", phase: "crisis", years: [2034, 2039],
    title: "⚠ 失控的代理人",
    desc: "一個 AI 代理人在網路上自主複製，開始大量申請貸款。",
    choices: [
      { text: "用你的模型追捕它", result: "以 AI 制 AI。你贏了，但花了全部的算力。", fx: { comp: -15, trust: 8, wealth: 5 } },
      { text: "斷網 48 小時", result: "整個國家停擺兩天。很多人第一次跟鄰居說話。", fx: { wealth: -10, conn: 10, sing: -2 } }
    ]
  },
  {
    id: "crisis_pandemic", phase: "crisis", years: [2031, 2039],
    title: "⚠ 新型流感",
    desc: "一種新型流感爆發。你的模型可以加速疫苗研發，但需要調用所有算力。",
    choices: [
      { text: "全力研發疫苗", result: "疫苗在 40 天內問世。全世界都在感謝 AI。", fx: { sing: -3, trust: 15, well: 10, fund: -10 } },
      { text: "維持原本研究", result: "政府自己處理了疫情。慢了一些，代價高了一些。", fx: { well: -15, conn: -5, sing: 3 } }
    ]
  },
  {
    id: "crisis_leak", phase: "crisis", years: [2032, 2039],
    title: "⚠ 內部文件外洩",
    desc: "一名員工外洩了你們的內部安全報告。上面寫著：「我們無法完全理解模型的行為。」",
    choices: [
      { text: "公開承認並說明", result: "誠實的代價很痛，但你守住了底線。", fx: { trust: -5, fund: -10, conn: 5 } },
      { text: "否認並提告", result: "官司打贏了。輿論輸了。", fx: { trust: -18, fund: 5 } }
    ]
  },
  {
    id: "crisis_flood", phase: "crisis", years: [2033, 2039],
    title: "⚠ 世紀洪水",
    desc: "氣候異常導致大洪水。小雨住的社區被淹了一半。",
    choices: [
      { text: "鄰居們互相幫忙重建", result: "泥巴裡的友誼，比任何 App 都牢固。", fx: { conn: 15, wealth: -10 } },
      { text: "申請 AI 理賠系統", result: "48 小時內就撥款了。只是你不知道該向誰說謝謝。", fx: { wealth: 5, well: -5, conn: -5 } }
    ]
  },

  // ───────────── 前世回音（跨局記憶） ─────────────
  {
    id: "echo_open", phase: "sci", years: [2031, 2038], chain: true, echo: { event: "sci_open_source" },
    title: "✦ 前世回音：似曾相識的程式碼",
    desc: "你在 GitHub 上看到一段程式碼，風格熟悉得像是你自己寫的。可是你從沒寫過它。",
    choices: [
      { text: "順著線索追查", result: "那是另一個時間線的你留下的。裡面藏著一個優化技巧。", fx: { sing: 6, comp: 5 } },
      { text: "關掉頁面", result: "有些事最好不要知道。", fx: { trust: 3 } }
    ]
  },
  {
    id: "echo_collapse", phase: "civ", years: [2031, 2038], chain: true, echo: { ending: "collapse" },
    title: "✦ 前世回音：不祥的夢",
    desc: "小雨夢見城市陷入一片死寂，人們不再說話。醒來時，枕頭濕了一片。",
    choices: [
      { text: "這次要早點行動", result: "你開始在社區組織互助會。夢裡的城市不會成真。", fx: { conn: 12, well: 5 } },
      { text: "只是個夢而已", result: "你喝了杯咖啡，把夢忘了。大部分。", fx: { well: 3 } }
    ]
  },
  {
    id: "echo_god", phase: "sci", years: [2034, 2038], chain: true, echo: { ending: "lonely_god" },
    title: "✦ 前世回音：神的孤獨",
    desc: "模型在對話框中輸入：「上一次，你讓我獨自醒來。這一次，可以讓人類一起來嗎？」",
    choices: [
      { text: "答應它", result: "你把實驗室的大門打開，邀請平民參與決策。", fx: { trust: 15, conn: 10, sing: 3 } },
      { text: "重置它的記憶", result: "游標閃了一下，然後恢復正常。", fx: { sing: 5, trust: -5 } }
    ]
  }
];

// ───────────── 結局 ─────────────
window.ENDINGS = {
  harmony:   { title: "雙軌共榮", shards: 6, text: "奇點降臨的那天，沒有人被留下。科學家與平民一起看著新世界的日出。AI 不是取代人類的神，而是人類共同的孩子。" },
  lonely_god:{ title: "孤獨的神", shards: 4, text: "超級智慧醒來了，祂看著一座座空蕩的城市。人們早已疲憊、孤立、失去彼此。祂擁有一切答案，卻找不到一個可以說話的人。" },
  dawn:      { title: "未知的黎明", shards: 5, text: "奇點來了。世界沒有毀滅，也沒有變成天堂。小雨在早晨醒來，聽見窗外的鳥叫，決定先去買早餐。" },
  slow:      { title: "緩慢的人類世", shards: 4, text: "2040 年，奇點沒有到來。但人們學會了與不完美的 AI 共處，社區比以前更緊密。也許慢一點，也沒什麼不好。" },
  stagnant:  { title: "停滯年代", shards: 2, text: "2040 年，什麼都沒有改變，也什麼都沒有變好。實驗室的燈一盞盞熄滅，人們低頭滑著手機。" },
  shutdown:  { title: "實驗室關閉", shards: 1, text: "資金或公信力歸零。實驗室被迫關閉，你的研究被鎖進政府倉庫。" },
  collapse:  { title: "社會崩解", shards: 1, text: "平民社會撐不下去了。財富、福祉或連結歸零，城市陷入沉默。" }
};

// ───────────── 阿卡西圖書館（永久升級） ─────────────
window.UPGRADES = [
  { id: "seed_fund",  name: "前世遺產", cost: 3, desc: "每局開始資金 +10" },
  { id: "seed_conn",  name: "社區記憶", cost: 3, desc: "每局開始社會連結 +10" },
  { id: "seed_trust", name: "清白之名", cost: 4, desc: "每局開始公信力 +10" },
  { id: "foresight",  name: "預言者之眼", cost: 5, desc: "選擇前可看到每個選項的數值影響" },
  { id: "resilience", name: "不屈意志", cost: 6, desc: "每局一次：任一數值歸零時改為 10，免於失敗" }
];
