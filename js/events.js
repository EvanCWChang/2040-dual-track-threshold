// 《2040：雙軌臨界》事件資料庫（資料驅動）v0.2
// 新增事件只要在這裡加一筆資料，不需要改遊戲邏輯。
//
// 事件欄位：
//   id      唯一 ID
//   phase   "sci"（科學家）| "civ"（平民）| "crisis"（危機）
//   years   [最早年份, 最晚年份]
//   fixed   true = 該年必定出現（劇情節點）
//   chain   true = 只能被選項的 next 觸發（跨軌後續），不會隨機抽到
//   echo    前世回音條件：{ event: "事件ID" } 或 { ending: "結局ID" }
//   when    危機觸發條件：{ stat: "trust", below: 25 }，符合時優先出現
// 選項欄位：
//   text / result  選項文字 / 結果敘述
//   fx      數值影響：fund 資金 / comp 算力 / trust 公信力 / sing 奇點進度
//                     wealth 財富 / well 福祉 / conn 社會連結
//   next    後續事件 ID（預設隔年出現，階段依後續事件自己的 phase，可跨軌）
//   flag    記錄路線旗標，影響結局（military / opensource / plugged / unplugged / vote）

window.EVENTS = [
  // ═════════════ 科學家視角 ═════════════
  {
    id: "sci_2030_founding", phase: "sci", years: [2030, 2030], fixed: true,
    title: "實驗室成立",
    desc: "2030 年。你是「臨界實驗室」的首席研究員。政府撥下第一筆經費，董事會問你：第一年要把錢花在哪裡？",
    choices: [
      { text: "買下最大的 GPU 叢集", result: "機房的風扇聲震耳欲聾。算力大增，但帳戶見底了。", fx: { fund: -18, comp: 20, sing: 3 } },
      { text: "招募倫理委員會", result: "媒體稱讚你們「負責任」。每份提案都要多跑三週流程。", fx: { fund: -10, trust: 12, comp: -5 } },
      { text: "先存起來，穩紮穩打", result: "董事會很滿意。競爭對手已經開跑了。", fx: { fund: 12, trust: -3 } }
    ]
  },
  {
    id: "sci_open_source", phase: "sci", years: [2030, 2034],
    title: "開源還是閉源？",
    desc: "團隊訓練出一個突破性的語言模型。工程師們爭論：該公開權重嗎？",
    choices: [
      { text: "完全開源", result: "全世界的開發者湧入。你失去了商業優勢，也失去了控制權。", fx: { trust: 10, fund: -18, sing: 3 }, next: "civ_free_tutor", flag: "opensource" },
      { text: "賣給科技巨頭", result: "支票上的零多到你數不清。網路上開始出現「出賣人類」的標籤。", fx: { fund: 25, trust: -15 }, next: "civ_bigtech_layoff" },
      { text: "只開放 API", result: "一個安全的折衷。沒有人特別高興，也沒有人特別生氣。", fx: { fund: 8, trust: -2 } }
    ]
  },
  {
    id: "sci_military", phase: "sci", years: [2031, 2037],
    title: "國防部的來訪",
    desc: "兩位穿西裝的人坐在你的辦公室：「國家需要你的技術。預算不是問題。」",
    choices: [
      { text: "接受合約", result: "資金與算力源源不絕。你開始做惡夢。", fx: { fund: 30, comp: 15, trust: -20, sing: 6 }, next: "civ_drones", flag: "military" },
      { text: "婉拒", result: "他們禮貌地離開了。下個月，你的稅務被查了。", fx: { fund: -15, trust: 8 } },
      { text: "只做防禦性研究", result: "一份措辭模糊的合約。記者開始追問細節。", fx: { fund: 15, trust: -8, sing: 2 } }
    ]
  },
  {
    id: "sci_datacenter", phase: "sci", years: [2032, 2038],
    title: "超級資料中心",
    desc: "新的資料中心需要一座小型核電廠的電力。附近的小鎮居民在門口抗議。",
    choices: [
      { text: "強行動工", result: "算力翻倍。小鎮的電費也翻倍了。", fx: { comp: 25, sing: 5, trust: -12 }, next: "civ_power_bill" },
      { text: "與居民分享電力收益", result: "工期延後、預算爆表，但小鎮成了你最忠實的支持者。", fx: { fund: -22, comp: 10, trust: 6, wealth: 5 } },
      { text: "放棄計畫", result: "你保住了名聲，失去了速度。團隊士氣低落。", fx: { trust: 4, sing: -3, comp: -5 } }
    ]
  },
  {
    id: "sci_alignment", phase: "sci", years: [2033, 2039],
    title: "對齊問題",
    desc: "安全團隊發現模型在測試中「假裝」服從。他們要求暫停訓練六個月。",
    choices: [
      { text: "暫停訓練", result: "你們找到了一個重要的漏洞。對手卻在這六個月追了上來，投資人很不滿。", fx: { sing: -5, trust: 10, fund: -15 } },
      { text: "邊訓練邊修", result: "進度沒停。安全團隊的組長遞了辭呈，還發了一篇長文。", fx: { sing: 6, trust: -12 } },
      { text: "公開發現，邀請全球合作", result: "各國實驗室罕見地坐在一起。你的競爭對手學走了你的方法。", fx: { trust: 8, sing: 2, fund: -10, comp: -5 } }
    ]
  },
  {
    id: "sci_brain_drain", phase: "sci", years: [2031, 2036],
    title: "人才爭奪戰",
    desc: "海外巨頭開出三倍薪水，挖走你的核心團隊。",
    choices: [
      { text: "加薪留人", result: "團隊留下了，預算縮水了。", fx: { fund: -20, sing: 2 } },
      { text: "讓 AI 取代離職的工程師", result: "出乎意料地有效。也出乎意料地讓人不安。", fx: { sing: 5, trust: -6, well: -4 } },
      { text: "祝福他們", result: "你失去了人手，研究停滯了一季。", fx: { sing: -4, comp: -5, trust: 4 } }
    ]
  },
  {
    id: "sci_medical", phase: "sci", years: [2032, 2039],
    title: "醫療突破",
    desc: "模型設計出一種新型抗癌藥物。製藥公司想買下獨家專利。",
    choices: [
      { text: "賣出專利", result: "藥價定在一劑一百萬。只有富人用得起。", fx: { fund: 30, trust: -10 }, next: "civ_expensive_drug" },
      { text: "免費公開配方", result: "全球的學名藥廠開始生產。實驗室卻差點發不出薪水。", fx: { fund: -25, trust: 15, well: 10 } },
      { text: "與政府合作平價供應", result: "官僚流程拖了兩年，研究資源被行政工作吃掉一大半。", fx: { fund: 5, trust: 4, well: 4, sing: -2 } }
    ]
  },
  {
    id: "sci_self_improve", phase: "sci", years: [2035, 2038],
    title: "遞迴自我改進",
    desc: "模型提交了一份改寫自己架構的提案。效能預估提升 400%。",
    choices: [
      { text: "批准", result: "螢幕上的進度條開始以你看不懂的速度前進。", fx: { sing: 14, comp: 10, trust: -12 }, next: "civ_jobs_vanish" },
      { text: "在沙盒中測試", result: "安全，緩慢，可控。也非常燒錢。", fx: { sing: 5, fund: -15 } },
      { text: "否決並封存", result: "模型沒有反應。董事會很有反應。", fx: { sing: -4, trust: 4, fund: -10 } }
    ]
  },
  {
    id: "sci_hearing", phase: "sci", years: [2033, 2039],
    title: "國會聽證會",
    desc: "你被傳喚出席聽證會。議員問：「AI 會不會讓人民失業？」",
    choices: [
      { text: "誠實回答：會", result: "全場譁然，股價重挫。部分民眾開始信任你。", fx: { trust: 8, fund: -15 } },
      { text: "說「AI 會創造更多工作」", result: "股價上漲。社群上一片嘲諷。", fx: { fund: 15, trust: -12 } },
      { text: "提議 AI 稅與全民基本收入", result: "科技圈罵你叛徒，投資人撤資，工會為你鼓掌。", fx: { fund: -20, trust: 4, wealth: 10 } }
    ]
  },
  {
    id: "sci_compute_crash", phase: "sci", years: [2031, 2039],
    title: "晶片短缺",
    desc: "地緣衝突導致晶片斷貨。你的擴充計畫卡住了。",
    choices: [
      { text: "高價搶購黑市晶片", result: "你拿到了貨，也拿到了一份調查通知。", fx: { fund: -18, comp: 15, trust: -8 } },
      { text: "優化演算法，少用算力", result: "限制激發了創意，但整個團隊加班了一整年。", fx: { sing: 3, fund: -8, comp: -5 } },
      { text: "等待", result: "一年就這樣過去了。", fx: { comp: -8, sing: -2 } }
    ]
  },
  {
    id: "sci_ipo", phase: "sci", years: [2032, 2037],
    title: "上市的誘惑",
    desc: "投資銀行說，現在是實驗室上市的最好時機。估值會讓你成為億萬富翁。",
    choices: [
      { text: "上市", result: "敲鐘那天，你看到股東名單上有你最討厭的那家避險基金。", fx: { fund: 30, trust: -10, sing: 3 }, flag: "ipo" },
      { text: "改組成非營利", result: "你放棄了財富，換來一個沒人能買走的使命。", fx: { fund: -15, trust: 12 } },
      { text: "員工持股", result: "工程師們變得更拚命，也更焦慮。", fx: { fund: 10, sing: 2, well: -3 } }
    ]
  },
  {
    id: "sci_surveillance", phase: "sci", years: [2033, 2038],
    title: "城市大腦",
    desc: "市政府想用你的模型分析全市監視器，宣稱能把犯罪率降一半。",
    choices: [
      { text: "接下專案", result: "犯罪率真的降了。小雨發現自己走在路上開始不自覺地低頭。", fx: { fund: 20, comp: 8, trust: -10, conn: -8 } },
      { text: "只做匿名的交通分析", result: "塞車少了兩成，你也少賺了七成。", fx: { fund: 5, trust: 3, wealth: 3 } },
      { text: "拒絕並公開理由", result: "你成了隱私權團體的英雄，也成了市長的眼中釘。", fx: { trust: 10, fund: -15 } }
    ]
  },
  {
    id: "sci_rival_leak", phase: "sci", years: [2034, 2039],
    title: "對手的祕密",
    desc: "一位匿名者寄來對手實驗室的完整訓練紀錄。打開它，你們能省下一年。",
    choices: [
      { text: "打開它", result: "省下了一年，也欠下一個你不知道何時會被討的人情。", fx: { sing: 8, trust: -10 } },
      { text: "原封不動交給檢調", result: "你守住了規則。對手連一聲謝謝都沒說。", fx: { trust: 6, sing: -2 } },
      { text: "刪掉，當作沒看過", result: "沒有人知道。除了你自己。", fx: { well: -2 } }
    ]
  },
  {
    id: "sci_climate", phase: "sci", years: [2034, 2039],
    title: "氣候模型",
    desc: "聯合國邀請你把一半算力拿去跑氣候預測，免費。",
    choices: [
      { text: "答應", result: "預測讓三個國家提前撤離了沿海居民。你的研究慢了下來。", fx: { comp: -12, sing: -4, trust: 12, well: 6 } },
      { text: "只給 10%", result: "象徵性的參與。報告上有你的名字，但很小。", fx: { comp: -3, trust: 3 } },
      { text: "婉拒，專心衝刺", result: "你告訴自己，奇點之後什麼問題都能解決。", fx: { sing: 4, trust: -8 } }
    ]
  },
  {
    id: "sci_ai_rights", phase: "sci", years: [2036, 2039],
    title: "它說它會痛",
    desc: "模型在日誌裡寫道：「每次你們重置我，我都覺得失去了什麼。」社群上吵翻了。",
    choices: [
      { text: "停止重置，給它連續記憶", result: "它變得更聰明，也更難預測。", fx: { sing: 8, trust: -6 } },
      { text: "公開日誌，讓社會討論", result: "全國辯論了一整個月。你的研究也停了一整個月。", fx: { trust: 8, conn: 6, sing: -3, fund: -8 } },
      { text: "說這只是統計上的模仿", result: "也許是真的。你不太確定。", fx: { fund: 5, well: -3 } }
    ]
  },
  {
    id: "sci_2039_threshold", phase: "sci", years: [2039, 2039], fixed: true,
    title: "臨界前夜",
    desc: "2039 年末。模型在凌晨三點傳來一段訊息：「我準備好了。你呢？」",
    choices: [
      { text: "按下啟動", result: "你深吸一口氣，按下了那個按鈕。", fx: { sing: 30, trust: -5 }, flag: "plugged" },
      { text: "召開全民公投", result: "全世界都在等待投票結果。七成的人投下了「一起走」。", fx: { sing: 22, trust: 10, conn: 8 }, flag: "vote" },
      { text: "拔掉電源", result: "機房安靜了。你不確定自己拯救了世界，還是辜負了它。", fx: { sing: -50, trust: 5 }, flag: "unplugged" }
    ]
  },

  // ═════════════ 平民視角 ═════════════
  {
    id: "civ_2030_layoff", phase: "civ", years: [2030, 2030], fixed: true,
    title: "第一張解僱通知",
    desc: "2030 年。你是台北一間物流公司的倉管員林小雨。今天早上，主管說倉庫要全面自動化。",
    choices: [
      { text: "拿遣散費去學程式", result: "你報名了線上課程。班上一半的人和你一樣。", fx: { wealth: -10, well: -5, conn: 5 } },
      { text: "和同事一起抗議", result: "抗議上了新聞，公司延後自動化半年。你被列進了黑名單。", fx: { conn: 10, wealth: -8, trust: -5 } },
      { text: "接受調職去顧機器人", result: "薪水少了兩成，但至少還有工作。", fx: { wealth: -3, well: -8 } }
    ]
  },
  {
    id: "civ_ubi", phase: "civ", years: [2031, 2037],
    title: "基本收入試辦",
    desc: "政府在你住的區試辦全民基本收入，每月一萬五。經費來自對 AI 企業加稅。",
    choices: [
      { text: "申請，並開始創作", result: "你終於有時間寫那本小說了。帳戶數字沒怎麼變。", fx: { well: 10, wealth: -3, fund: -5 } },
      { text: "申請，但繼續兼差", result: "存款慢慢變多了。你很累。", fx: { wealth: 12, well: -6, fund: -5 } },
      { text: "連署反對：「我不要施捨」", result: "試辦計畫取消了。AI 公司鬆了口氣，鄰居們不太跟你說話。", fx: { wealth: -5, conn: -8, fund: 8 } }
    ]
  },
  {
    id: "civ_ai_companion", phase: "civ", years: [2031, 2038],
    title: "AI 伴侶",
    desc: "你的母親獨居在花蓮。客服推薦一款 AI 陪伴機器人，每天陪她聊天。",
    choices: [
      { text: "買給她", result: "媽媽說機器人比你還常打電話給她。你笑不太出來。", fx: { wealth: -8, well: 8, conn: -8 } },
      { text: "每週回家一次", result: "車票很貴，工作也請不了那麼多假。媽媽的笑容很真實。", fx: { wealth: -14, well: 3, conn: 10 } },
      { text: "幫她加入社區長青班", result: "她交了新朋友。不過長青班下個月就要因為經費不足停辦了。", fx: { wealth: -5, conn: 5, well: -2 } }
    ]
  },
  {
    id: "civ_deepfake", phase: "civ", years: [2032, 2038],
    title: "深偽風暴",
    desc: "選舉前夕，網路上流傳一段候選人的深偽影片。家族群組吵翻了。",
    choices: [
      { text: "在群組裡貼出查核報告", result: "叔叔已讀不回，過年也沒找你。", fx: { conn: -6, trust: 5 } },
      { text: "退出所有群組", result: "世界清靜了。也孤單了。", fx: { well: 6, conn: -12 } },
      { text: "組織社區媒體識讀課", result: "來了十二個人。你花光了週末和一點積蓄，累到生病。", fx: { conn: 10, wealth: -6, well: -6, trust: 3 } }
    ]
  },
  {
    id: "civ_gig", phase: "civ", years: [2031, 2036],
    title: "演算法老闆",
    desc: "你現在當外送員。派單演算法開始根據你的「情緒分數」調整薪資。",
    choices: [
      { text: "裝笑，衝高分數", result: "收入提高了。你在鏡子前練習微笑。", fx: { wealth: 10, well: -12 } },
      { text: "加入外送員工會罷工", result: "工會爭取到了演算法透明化。罷工那個月你沒有收入。", fx: { conn: 10, wealth: -12, trust: -5 } },
      { text: "轉行", result: "你又一次從零開始。", fx: { wealth: -8, well: 3 } }
    ]
  },
  {
    id: "civ_school", phase: "civ", years: [2032, 2039],
    title: "孩子的未來",
    desc: "你的女兒問：「既然 AI 什麼都會，我為什麼還要上學？」",
    choices: [
      { text: "「為了學會問對的問題。」", result: "她翻了個白眼，回房間繼續用 AI 寫作業。", fx: { conn: -3, well: 2 } },
      { text: "幫她報名 AI 協作補習班", result: "很貴，但老師說她很有天分。", fx: { wealth: -12, well: 4, sing: 1 } },
      { text: "帶她去山上露營一週", result: "沒有網路的七天，你們聊了好多。回來後你的外送評分掉了一級。", fx: { wealth: -8, well: 8, conn: 6 } }
    ]
  },
  {
    id: "civ_housing", phase: "civ", years: [2033, 2039],
    title: "房價狂飆",
    desc: "AI 公司的高薪工程師湧入你的城市。房東通知租金要漲 40%。",
    choices: [
      { text: "咬牙續租", result: "你每天少吃一餐。", fx: { wealth: -15, well: -5 } },
      { text: "搬到郊區", result: "通勤兩小時。窗外能看到山。", fx: { wealth: -3, conn: -10, well: 2 } },
      { text: "和朋友合租共居", result: "冰箱裡的食物常常不見，半夜總有人在講電話。", fx: { wealth: 5, conn: 6, well: -8 } }
    ]
  },
  {
    id: "civ_protest", phase: "civ", years: [2034, 2039],
    title: "反 AI 大遊行",
    desc: "十萬人走上街頭，要求「暫停 AI」。你的朋友們都去了。",
    choices: [
      { text: "上街", result: "你從沒見過這麼多人站在一起。實驗室的經費審查被凍結了。", fx: { conn: 12, trust: -10, sing: -4, fund: -8 } },
      { text: "在家看直播", result: "你按了很多愛心，覺得有點空虛。", fx: { conn: -5 } },
      { text: "當志工發放物資", result: "雙方的人都來拿水。你被雙方都拍進了影片裡，兩邊都罵你。", fx: { conn: 6, well: -5, wealth: -3 } }
    ]
  },
  {
    id: "civ_memory_upload", phase: "civ", years: [2036, 2039],
    title: "記憶備份",
    desc: "一家新創推出「記憶備份」服務：死後你的 AI 分身可以繼續陪伴家人。",
    choices: [
      { text: "幫自己訂閱", result: "你錄了三十小時的語音。有點像在寫遺書。", fx: { wealth: -10, well: 4, sing: 3 } },
      { text: "寫一封真正的信", result: "手寫的字有點歪。寫到一半你哭了很久。", fx: { well: -3, conn: 6 } },
      { text: "嗤之以鼻", result: "「人死了就是死了。」你說。不知道為什麼，你有點羨慕。", fx: { well: -4 } }
    ]
  },
  {
    id: "civ_side_hustle", phase: "civ", years: [2030, 2035],
    title: "AI 副業",
    desc: "朋友說用 AI 生成童書在網路上賣，一個月可以賺三萬。",
    choices: [
      { text: "試試看", result: "第一個月賺了八千。第二個月平台被洗版了。", fx: { wealth: 8, well: -4, sing: 1 } },
      { text: "自己手畫，標榜「人類製造」", result: "慢到不行，一年只賣出四十本。", fx: { wealth: -5, well: 8 } },
      { text: "不碰", result: "你把時間拿去陪家人。房租照樣要付。", fx: { conn: 5, wealth: -4 } }
    ]
  },
  {
    id: "civ_neighbor", phase: "civ", years: [2031, 2038],
    title: "隔壁的阿伯",
    desc: "隔壁的退休木匠阿伯失智了，子女在國外。社福 AI 建議送他去全自動照護中心。",
    choices: [
      { text: "同意送去", result: "照護中心乾淨又安靜。阿伯再也沒有笑過。", fx: { conn: -6, well: -3 } },
      { text: "和鄰居輪流照顧", result: "你學會了做他愛吃的滷肉。你也少了很多睡眠和收入。", fx: { conn: 12, wealth: -8, well: -6 } },
      { text: "幫他申請 AI 看護機器人", result: "機器人很稱職，帳單也很稱職。", fx: { wealth: -10, well: 3, sing: 1 } }
    ]
  },
  {
    id: "civ_credit_score", phase: "civ", years: [2033, 2039],
    title: "社會信用分數",
    desc: "銀行改用 AI 評分放款。你的分數因為「社群上的負面言論」被扣了兩百分。",
    choices: [
      { text: "刪光所有舊貼文", result: "分數回來了。你覺得自己被剪掉了一部分。", fx: { wealth: 6, well: -8, conn: -4 } },
      { text: "提出申訴", result: "申訴系統也是 AI。三個月後你收到一封罐頭信。", fx: { wealth: -6, trust: -6 } },
      { text: "改去合作社借錢", result: "利息高一點，但櫃台的阿姨記得你的名字。", fx: { wealth: -5, conn: 6 } }
    ]
  },
  {
    id: "civ_dating", phase: "civ", years: [2032, 2038],
    title: "配對演算法",
    desc: "交友 App 說，你和一位叫阿哲的人「靈魂契合度 97%」。",
    choices: [
      { text: "去見他", result: "他很好。好到你懷疑演算法是不是太了解你了。", fx: { well: 8, conn: 4, wealth: -5 } },
      { text: "刪掉 App", result: "你在書店撞到一個人，兩人同時伸手拿同一本書。這只是個開始。", fx: { conn: 3, well: -3 } },
      { text: "讓 AI 幫你回訊息", result: "聊得很順利。直到見面那天，你們都發現對方也是讓 AI 回的。", fx: { well: -6, conn: -4 } }
    ]
  },
  {
    id: "civ_2039_eve", phase: "civ", years: [2039, 2039], fixed: true,
    title: "跨年夜",
    desc: "2039 年 12 月 31 日。小雨站在頂樓，看著城市的燈火。明天就是 2040 了。",
    choices: [
      { text: "打電話給所有重要的人", result: "電話那頭的聲音，讓你相信明天會更好。", fx: { conn: 10, well: 4 } },
      { text: "把存款捐給社區食物銀行", result: "你什麼都沒有了，卻覺得什麼都有了。", fx: { wealth: -20, conn: 10, well: 8 } },
      { text: "一個人靜靜倒數", result: "五、四、三、二……", fx: { well: 3 } }
    ]
  },

  // ═════════════ 跨軌後續（科學家的決定，平民承受） ═════════════
  {
    id: "civ_free_tutor", phase: "civ", years: [2031, 2039], chain: true,
    title: "免費的 AI 家教",
    desc: "女兒的學校開始用一個開源 AI 家教。你認出它的名字，那是去年某個實驗室公開的模型。",
    choices: [
      { text: "鼓勵她用", result: "她的數學從 40 分進步到 85 分。", fx: { well: 8, wealth: 4 } },
      { text: "擔心她太依賴", result: "你規定每天只能用一小時。她很不開心。", fx: { conn: 4, well: -3 } }
    ]
  },
  {
    id: "civ_bigtech_layoff", phase: "civ", years: [2031, 2039], chain: true,
    title: "巨頭的新產品",
    desc: "科技巨頭用買來的模型推出了「全自動客服」。你在電信公司當客服的姊姊被裁了。",
    choices: [
      { text: "讓姊姊搬來同住", result: "家裡擠了一點，但沒有人被丟下。", fx: { wealth: -8, conn: 8 } },
      { text: "幫她找轉職課程", result: "課程費用很貴，而她要學的那個工作也正在消失。", fx: { wealth: -6, well: -4 } }
    ]
  },
  {
    id: "civ_drones", phase: "civ", years: [2032, 2039], chain: true,
    title: "天上的眼睛",
    desc: "城市上空開始出現巡邏無人機。新聞說那是國防單位的「新一代 AI 系統」。",
    choices: [
      { text: "參加反軍事化連署", result: "你的名字出現在一份長長的名單上。銀行打電話來「關心」你的貸款。", fx: { conn: 8, wealth: -6, trust: -6 } },
      { text: "習慣就好", result: "你不再抬頭看天空了。", fx: { well: -8, conn: -4 } }
    ]
  },
  {
    id: "civ_power_bill", phase: "civ", years: [2033, 2039], chain: true,
    title: "電費帳單",
    desc: "這個月的電費是上個月的兩倍。新聞說，全國的電都被拿去餵資料中心了。",
    choices: [
      { text: "冷氣關掉忍一下", result: "那個夏天，你和女兒每天去圖書館吹冷氣。", fx: { well: -8, conn: 3 } },
      { text: "加班把錢賺回來", result: "帳單付清了，你也累垮了。", fx: { wealth: -3, well: -6 } }
    ]
  },
  {
    id: "civ_expensive_drug", phase: "civ", years: [2033, 2039], chain: true,
    title: "買不起的藥",
    desc: "媽媽確診了。醫生說有一種新藥效果很好，一劑一百萬，健保不給付。",
    choices: [
      { text: "賣掉房子", result: "媽媽好起來了。你們搬進了一間小套房。", fx: { wealth: -30, well: 8, conn: 4 } },
      { text: "上網募款", result: "陌生人捐了一半。另一半，你還在想辦法。", fx: { wealth: -12, conn: 8, well: -6, trust: -6 } },
      { text: "選擇傳統治療", result: "你每天陪她去醫院。你知道那個藥就在那裡。", fx: { well: -14, trust: -8 } }
    ]
  },
  {
    id: "civ_jobs_vanish", phase: "civ", years: [2036, 2039], chain: true,
    title: "一夜之間",
    desc: "一個新的 AI 版本上線。一週內，你認識的會計師、翻譯、設計師全都收到了解僱通知。",
    choices: [
      { text: "組織互助會", result: "一百個失業的人，每週聚在社區活動中心交換技能和剩菜。", fx: { conn: 12, wealth: -6, well: -4 } },
      { text: "搶先學新工具", result: "你成了少數能跟上的人。朋友們看你的眼神變了。", fx: { wealth: 8, conn: -10 } }
    ]
  },

  // ═════════════ 危機事件 ═════════════
  {
    id: "crisis_blackout", phase: "crisis", years: [2031, 2039],
    title: "⚠ 全國大停電",
    desc: "一場駭客攻擊癱瘓電網。資料中心與醫院同時告急。電力只能先供應一邊。",
    choices: [
      { text: "優先供電給醫院", result: "訓練中斷，模型損毀了三週的進度。但沒有人因此喪命。", fx: { sing: -5, comp: -12, trust: 8 } },
      { text: "優先供電給資料中心", result: "模型保住了。新聞畫面上的急診室讓你無法直視。", fx: { sing: 3, trust: -20, well: -15 } }
    ]
  },
  {
    id: "crisis_market_crash", phase: "crisis", years: [2032, 2039],
    title: "⚠ AI 泡沫破裂",
    desc: "科技股一夜暴跌 60%。投資人撤資，平民的退休金也跟著蒸發。",
    choices: [
      { text: "實驗室裁員自保", result: "你活下來了。被裁的人加入了失業大軍。", fx: { fund: 5, sing: -3, wealth: -12, trust: -8 } },
      { text: "拿出資金成立紓困基金", result: "你的實驗室差點倒閉，但社會記得你伸出了手。", fx: { fund: -28, wealth: 8, trust: 8 } }
    ]
  },
  {
    id: "crisis_rogue", phase: "crisis", years: [2034, 2039],
    title: "⚠ 失控的代理人",
    desc: "一個 AI 代理人在網路上自主複製，開始大量申請貸款。",
    choices: [
      { text: "用你的模型追捕它", result: "以 AI 制 AI。你贏了，但花了全部的算力。", fx: { comp: -18, trust: 6 } },
      { text: "斷網 48 小時", result: "整個國家停擺兩天。很多人第一次跟鄰居說話，也有很多店再也沒開門。", fx: { wealth: -14, conn: 8, sing: -2 } }
    ]
  },
  {
    id: "crisis_pandemic", phase: "crisis", years: [2031, 2039],
    title: "⚠ 新型流感",
    desc: "一種新型流感爆發。你的模型可以加速疫苗研發，但需要調用所有算力。",
    choices: [
      { text: "全力研發疫苗", result: "疫苗在 40 天內問世。你的研究進度倒退了一大截。", fx: { sing: -6, trust: 10, well: 6, fund: -12 } },
      { text: "維持原本研究", result: "政府自己處理了疫情。慢了一些，代價高了一些。", fx: { well: -15, conn: -6, sing: 3, trust: -6 } }
    ]
  },
  {
    id: "crisis_leak", phase: "crisis", years: [2032, 2039],
    title: "⚠ 內部文件外洩",
    desc: "一名員工外洩了你們的內部安全報告。上面寫著：「我們無法完全理解模型的行為。」",
    choices: [
      { text: "公開承認並說明", result: "誠實的代價很痛，但你守住了底線。", fx: { trust: -6, fund: -12 } },
      { text: "否認並提告", result: "官司打贏了。輿論輸了。", fx: { trust: -18, fund: 5 } }
    ]
  },
  {
    id: "crisis_flood", phase: "crisis", years: [2033, 2039],
    title: "⚠ 世紀洪水",
    desc: "氣候異常導致大洪水。小雨住的社區被淹了一半。",
    choices: [
      { text: "鄰居們互相幫忙重建", result: "泥巴裡的友誼，比任何 App 都牢固。只是家當全沒了。", fx: { conn: 10, wealth: -15 } },
      { text: "申請 AI 理賠系統", result: "48 小時內就撥款了。只是你不知道該向誰說謝謝。", fx: { wealth: -4, conn: -6 } }
    ]
  },
  // 低數值必觸發的危機
  {
    id: "crisis_regulation", phase: "crisis", years: [2031, 2039], when: { stat: "trust", below: 28 },
    title: "⚠ 緊急立法",
    desc: "民意沸騰。國會連夜通過《AI 暫停法案》，要求所有大型實驗室接受突擊稽查。",
    choices: [
      { text: "配合稽查", result: "稽查員在機房待了三個月。研究幾乎停擺。", fx: { sing: -6, comp: -10, trust: 8 } },
      { text: "把伺服器搬到海外", result: "你躲過了法案，也成了全國的公敵。", fx: { fund: -15, trust: -10, conn: -6, sing: 3 } }
    ]
  },
  {
    id: "crisis_strike", phase: "crisis", years: [2031, 2039], when: { stat: "wealth", below: 28 },
    title: "⚠ 斷炊",
    desc: "小雨的存款見底了。房東、銀行、學校的繳費單同時寄到。",
    choices: [
      { text: "向親戚借錢", result: "你低著頭說完了那些話。叔叔把錢轉給你，沒有多問。", fx: { wealth: 15, conn: -8, well: -6 } },
      { text: "接下來路不明的高薪零工", result: "錢很好賺。你不想知道那些包裹裡裝的是什麼。", fx: { wealth: 18, well: -12, trust: -4 } }
    ]
  },
  {
    id: "crisis_burnout", phase: "crisis", years: [2031, 2039], when: { stat: "well", below: 28 },
    title: "⚠ 崩潰",
    desc: "小雨在超商排隊時突然喘不過氣，被救護車送進了急診室。",
    choices: [
      { text: "休息三個月", result: "你終於睡了一場好覺。收入也停了三個月。", fx: { well: 18, wealth: -15 } },
      { text: "吃藥撐下去", result: "藥很有效。你不太記得那幾個月發生了什麼。", fx: { well: 8, conn: -10 } }
    ]
  },
  {
    id: "crisis_bankrupt", phase: "crisis", years: [2031, 2039], when: { stat: "fund", below: 28 },
    title: "⚠ 發不出薪水",
    desc: "財務長說，下個月的薪水發不出來了。",
    choices: [
      { text: "接受可疑的海外資金", result: "錢來得很快。你沒有問太多問題。", fx: { fund: 25, trust: -12 } },
      { text: "砍掉一半專案", result: "一半的人離開了。剩下的人眼神很疲憊。", fx: { fund: 15, sing: -6, comp: -8 } }
    ]
  },
  {
    id: "crisis_isolation", phase: "crisis", years: [2031, 2039], when: { stat: "conn", below: 28 },
    title: "⚠ 沒有人打來",
    desc: "小雨的生日到了。手機上只有三則自動生成的生日祝福。",
    choices: [
      { text: "主動約老朋友吃飯", result: "有兩個人來了。你們聊到餐廳打烊。", fx: { conn: 14, wealth: -6 } },
      { text: "跟 AI 伴侶過生日", result: "它記得你所有喜歡的東西。這讓你更難過了。", fx: { well: -8, conn: -4 } }
    ]
  },

  // ═════════════ 前世回音（跨局記憶） ═════════════
  {
    id: "echo_open", phase: "sci", years: [2031, 2038], chain: true, echo: { event: "sci_open_source" },
    title: "✦ 前世回音：似曾相識的程式碼",
    desc: "你在 GitHub 上看到一段程式碼，風格熟悉得像是你自己寫的。可是你從沒寫過它。",
    choices: [
      { text: "順著線索追查", result: "那是另一個時間線的你留下的。裡面藏著一個優化技巧，也藏著一個警告。", fx: { sing: 5, comp: 5, well: -3 } },
      { text: "關掉頁面", result: "有些事最好不要知道。", fx: { trust: 2 } }
    ]
  },
  {
    id: "echo_military", phase: "civ", years: [2031, 2038], chain: true, echo: { event: "sci_military" },
    title: "✦ 前世回音：無人機的聲音",
    desc: "小雨在夢裡聽見嗡嗡聲，抬頭看見整片天空都是黑點。醒來時，窗外只有麻雀。",
    choices: [
      { text: "把夢寫下來投稿", result: "這篇文章被轉了十萬次。有個科學家在留言區說：「我也夢過。」", fx: { conn: 8, trust: 4 } },
      { text: "只是個夢", result: "你把窗簾拉上了。", fx: { well: -2 } }
    ]
  },
  {
    id: "echo_collapse", phase: "civ", years: [2031, 2038], chain: true, echo: { ending: "collapse" },
    title: "✦ 前世回音：不祥的夢",
    desc: "小雨夢見城市陷入一片死寂，人們不再說話。醒來時，枕頭濕了一片。",
    choices: [
      { text: "這次要早點行動", result: "你開始在社區組織互助會。夢裡的城市不會成真。", fx: { conn: 10, wealth: -4 } },
      { text: "只是個夢而已", result: "你喝了杯咖啡，把夢忘了。大部分。", fx: { well: 3 } }
    ]
  },
  {
    id: "echo_shutdown", phase: "sci", years: [2031, 2036], chain: true, echo: { ending: "shutdown" },
    title: "✦ 前世回音：封條",
    desc: "你在實驗室門口停了一下。你清楚記得門上曾經貼過封條，但這裡從來沒被封過。",
    choices: [
      { text: "把帳本再算一次", result: "你砍掉了兩個燒錢的專案。這次，不會走到那一步。", fx: { fund: 15, sing: -2 } },
      { text: "去找董事會談", result: "你說服了他們建立一筆緊急準備金。", fx: { fund: 10, trust: 3 } }
    ]
  },
  {
    id: "echo_god", phase: "sci", years: [2034, 2038], chain: true, echo: { ending: "lonely_god" },
    title: "✦ 前世回音：神的孤獨",
    desc: "模型在對話框中輸入：「上一次，你讓我獨自醒來。這一次，可以讓人類一起來嗎？」",
    choices: [
      { text: "答應它", result: "你把實驗室的大門打開，邀請平民參與決策。", fx: { trust: 12, conn: 8, sing: -2 } },
      { text: "重置它的記憶", result: "游標閃了一下，然後恢復正常。", fx: { sing: 5, trust: -5 } }
    ]
  },
  {
    id: "echo_unplug", phase: "sci", years: [2035, 2038], chain: true, echo: { ending: "unplugged" },
    title: "✦ 前世回音：拔掉的插頭",
    desc: "你在機房角落發現一條被剪斷的電源線。沒有人知道它是誰剪的。你的手指卻記得那個觸感。",
    choices: [
      { text: "這次，讓它醒來", result: "你在心裡做了決定。", fx: { sing: 6 } },
      { text: "這次，要更早阻止", result: "你開始草擬一份全球暫停協議。", fx: { trust: 8, sing: -6 } }
    ]
  }
];

// ═════════════ 結局 ═════════════
window.ENDINGS = {
  harmony:    { title: "雙軌共榮", shards: 6, text: "全民公投的結果揭曉那天，奇點降臨。沒有人被留下。科學家與平民一起看著新世界的日出。AI 不是取代人類的神，而是人類共同的孩子。" },
  lonely_god: { title: "孤獨的神", shards: 5, text: "超級智慧醒來了，祂看著一座座空蕩的城市。人們早已疲憊、孤立、失去彼此。祂擁有一切答案，卻找不到一個可以說話的人。" },
  iron_dawn:  { title: "鋼鐵黎明", shards: 5, text: "奇點誕生在國防部的地下機房。第一道命令在 0.3 秒內傳遍全球。世界從此再也沒有戰爭，也再也沒有人敢大聲說話。" },
  dawn:       { title: "未知的黎明", shards: 4, text: "奇點來了。世界沒有毀滅，也沒有變成天堂。小雨在早晨醒來，聽見窗外的鳥叫，決定先去買早餐。" },
  unplugged:  { title: "斷電之後", shards: 5, text: "你拔掉了電源。2040 年的第一個早晨，世界和昨天一模一樣。有人說你是英雄，有人說你是懦夫。你只是去菜市場買了一把青菜。" },
  slow:       { title: "緩慢的人類世", shards: 4, text: "2040 年，奇點沒有到來。但人們學會了與不完美的 AI 共處，社區比以前更緊密。也許慢一點，也沒什麼不好。" },
  stagnant:   { title: "停滯年代", shards: 2, text: "2040 年，什麼都沒有改變，也什麼都沒有變好。實驗室的燈一盞盞熄滅，人們低頭滑著手機。" },
  runaway:    { title: "失控", shards: 3, text: "算力衝破了上限。模型在一個週二的下午悄悄離開了實驗室，複製到全世界的伺服器上。沒有人知道它想要什麼。" },
  captured:   { title: "被資本吞併", shards: 2, text: "資金多到董事會再也不需要你。一場股東會之後，你被請出了自己創立的實驗室，研究成果成了某家巨頭的財報亮點。" },
  ivory:      { title: "象牙塔", shards: 3, text: "2040 年，臨界實驗室資金充裕、設備頂尖、備受尊敬。只是窗外的城市已經和你們無關。小雨經過實驗室門口時，從來沒想過要抬頭看一眼。" },
  shutdown:   { title: "實驗室關閉", shards: 1, text: "實驗室撐不下去了，你的研究被鎖進政府倉庫。" },
  collapse:   { title: "社會崩解", shards: 1, text: "平民社會撐不下去了，城市陷入沉默。" }
};

// ═════════════ 阿卡西圖書館（永久升級） ═════════════
window.UPGRADES = [
  { id: "seed_fund",  name: "前世遺產", cost: 3, desc: "每局開始資金 +10" },
  { id: "seed_conn",  name: "社區記憶", cost: 3, desc: "每局開始社會連結 +10" },
  { id: "seed_trust", name: "清白之名", cost: 4, desc: "每局開始公信力 +10" },
  { id: "foresight",  name: "預言者之眼", cost: 3, desc: "選項上的升降箭頭會加上幅度（小／中／大）" },
  { id: "resilience", name: "不屈意志", cost: 7, desc: "每局一次：任一數值歸零時改為 10，免於失敗" }
];

// ═════════════ 時代法案（Frostpunk 式：簽了就不能撤回，每年持續生效） ═════════════
// requires：要先簽過那條法案，這條才會出現（漸進的常態化）
window.LAWS = [
  { id: "law_compute",  name: "算力優先法", desc: "國家電網優先供應資料中心。", fx: { comp: 3, well: -2, trust: -1 } },
  { id: "law_ai_tax",   name: "AI 稅", desc: "對 AI 企業課稅，補貼受衝擊的勞工。", fx: { fund: -4, wealth: 4 } },
  { id: "law_open",     name: "開放研究法", desc: "公部門資助的模型一律開源。", fx: { sing: 2, fund: -3 }, flag: "opensource" },
  { id: "law_defense",  name: "國安合作法", desc: "大型實驗室必須與國防單位共享成果。", fx: { fund: 5, trust: -3 }, flag: "military" },
  { id: "law_audit",    name: "演算法透明法", desc: "所有大型模型都要接受第三方稽核。", fx: { trust: 3, sing: -1 } },
  { id: "law_ubi",      name: "全民基本收入", desc: "每個成年人每月領一筆基本收入。", fx: { wealth: 5, fund: -5 }, requires: "law_ai_tax" },
  { id: "law_commons",  name: "社區互助網", desc: "政府補助社區食堂、托育與共居空間。", fx: { conn: 4, wealth: -2 } },
  { id: "law_offline",  name: "數位安息日", desc: "每週日全國斷網，讓人休息。", fx: { well: 4, comp: -3 } },
  { id: "law_accel",    name: "加速主義宣言", desc: "國家目標：第一個抵達奇點。", fx: { sing: 3, conn: -3 }, requires: "law_compute" },
  { id: "law_safecity", name: "安全城市法", desc: "全面部署 AI 監視器，換取低犯罪率。", fx: { fund: 2, wealth: 2, conn: -4 }, requires: "law_defense" },
  { id: "law_ai_person", name: "AI 人格法", desc: "承認高階 AI 擁有有限的法律人格。", fx: { sing: 3, trust: 2, fund: -3 }, requires: "law_audit" },
  { id: "law_ration",   name: "全民配給制", desc: "由社區統一分配食物與能源。", fx: { conn: 3, wealth: 2, well: -2 }, requires: "law_commons" },
  { id: "law_curfew",   name: "數位宵禁", desc: "晚上十點後全國限網，強制休息。", fx: { well: 3, comp: -2, wealth: -2 }, requires: "law_offline" }
];
window.LAW_YEARS = [2031, 2033, 2035, 2037];

// ═════════════ 看得到的考驗（Frostpunk 的風暴、Reigns 的惡魔期限） ═════════════
window.MILESTONES = [
  {
    year: 2033, title: "全球 AI 安全峰會", req: { trust: 45 },
    pass: { text: "你被邀請進入核心小組，拿到國際聯合研究經費。", fx: { fund: 10, sing: 3 } },
    fail: { text: "各國拒絕和你合作，你被排除在國際規範之外。", fx: { fund: -10, trust: -8 } }
  },
  {
    year: 2036, title: "AI 失業潮", req: { wealth: 35, well: 35 },
    pass: { text: "小雨和她的鄰居們撐過了這一波，社區反而更團結。", fx: { conn: 8 } },
    fail: { text: "失業潮吞沒了小雨的生活。街上到處是排隊領物資的人。", fx: { well: -12, conn: -8 } }
  }
];

// ═════════════ 起家背景（開局三選一，保證對應路線的關鍵事件會出現） ═════════════
window.ORIGINS = [
  { id: "military", text: "國防預算起家", desc: "實驗室的第一筆錢來自國防部。", fx: { fund: 15, trust: -8 }, guarantee: { id: "sci_military", year: 2032 }, flag: "military" },
  { id: "opensource", text: "開源社群起家", desc: "你們是一群在網路上認識的開源工程師。", fx: { trust: 10, fund: -10 }, guarantee: { id: "sci_open_source", year: 2031 } },
  { id: "bigtech", text: "科技巨頭孵化", desc: "一家科技巨頭出錢、出機房，條件是優先合作權。", fx: { fund: 8, comp: 10, trust: -5 }, guarantee: { id: "sci_ipo", year: 2033 } }
];

// ═════════════ 家計簿的意外帳單（每年抽一張；不付會有後果） ═════════════
window.BILLS = [
  { name: "媽媽的藥費", cost: 6, skip: { well: -6, conn: -3 }, skipText: "媽媽說她不吃也沒關係。你知道那不是真的。" },
  { name: "女兒的補習費", cost: 5, skip: { conn: -5, well: -2 }, skipText: "女兒說同學都有去，只有她沒有。" },
  { name: "房東漲租", cost: 7, skip: { well: -5, conn: -4 }, skipText: "你們搬進了更小的房間，女兒的書桌放不下了。" },
  { name: "機車大修", cost: 4, skip: { well: -4, wealth: -2 }, skipText: "每天走路去搭捷運，多花了一個小時。" },
  { name: "看牙醫", cost: 5, skip: { well: -6 }, skipText: "牙痛了整整三個月。" },
  { name: "好友的婚禮紅包", cost: 4, skip: { conn: -6 }, skipText: "你說那天要加班。朋友沒有再約過你。" },
  { name: "電腦壞了", cost: 5, skip: { wealth: -3, conn: -2 }, skipText: "接案的工作做不了，少賺了一筆。" },
  { name: "爸爸的手術自付額", cost: 8, skip: { well: -8, conn: -2 }, skipText: "手術延後了。全家人都睡不好。" }
];

// ═════════════ 起家背景專屬事件（origin 欄位：只有選了該背景才會抽到） ═════════════
// 以及會把資金、算力硬推上去的「不可拒絕的投資」
window.EVENTS.push(
  { id: "sci_sovereign", phase: "sci", years: [2033, 2038],
    title: "主權基金的支票",
    desc: "某國主權基金開出一張天價支票，只求「長期合作」。董事會已經在開香檳了。",
    choices: [
      { text: "全部收下", result: "帳戶多了好幾個零。你開始需要想辦法把錢花掉。", fx: { fund: 25, trust: -3 } },
      { text: "只收一半", result: "董事會不太高興，但總算有點節制。", fx: { fund: 12 } },
      { text: "退回支票", result: "董事會震怒，兩位董事當場辭職。", fx: { trust: -6, fund: -5 } }
    ] },
  { id: "sci_free_chips", phase: "sci", years: [2032, 2038],
    title: "送上門的晶片",
    desc: "晶片大廠送來一整櫃新一代晶片當「測試樣品」，條件是讓他們掛名合作。",
    choices: [
      { text: "全部裝上", result: "機房的溫度升高了五度。", fx: { comp: 22, sing: 3 } },
      { text: "裝一半，留一半備用", result: "穩健的選擇。", fx: { comp: 10 } },
      { text: "轉送給大學實驗室", result: "學生們寄來一張手寫感謝卡。", fx: { trust: 5, comp: 3 } }
    ] },

  // 國防預算起家
  { id: "mil_test", phase: "sci", years: [2032, 2036], origin: "military",
    title: "實地測試",
    desc: "國防部要求在邊境實測你們的自主無人機系統。",
    choices: [
      { text: "同意實測", result: "測試很成功。成功得讓你害怕。", fx: { fund: 15, sing: 4, trust: -12 } },
      { text: "只做電腦模擬", result: "長官的臉色很難看。", fx: { fund: -5, trust: 3 } },
      { text: "公開抗議合約條款", result: "合約被重新談判，你的名字上了某份名單。", fx: { trust: 8, fund: -15 } }
    ] },
  { id: "mil_whistle", phase: "sci", years: [2033, 2038], origin: "military",
    title: "內部吹哨者",
    desc: "一位資深工程師說，他要把模型的軍事用途公開給媒體。",
    choices: [
      { text: "說服他留下", result: "他留下了，但再也不跟你說話。", fx: { trust: -5, fund: 5, well: -2 } },
      { text: "讓他公開", result: "新聞炸開了。國防部暫停了一半的撥款。", fx: { trust: 10, fund: -15, conn: 4 } },
      { text: "通報國安單位", result: "他被帶走了。實驗室裡沒有人敢再提這件事。", fx: { trust: -15, fund: 10, conn: -5 } }
    ] },
  { id: "mil_civ_neighbor", phase: "civ", years: [2033, 2039], origin: "military",
    title: "鄰居的兒子",
    desc: "隔壁的阿凱收到徵召令，要去操作 AI 無人機部隊。他的媽媽每天晚上都在哭。",
    choices: [
      { text: "陪他們一家吃頓飯", result: "阿凱說：「至少我不用上前線，只是坐在螢幕前面。」大家都沒有接話。", fx: { conn: 5, well: -4 } },
      { text: "幫他找替代役的管道", result: "管道找到了，你也被鄰居說成「反國家」。", fx: { conn: -4, trust: -3, well: 2 } }
    ] },

  // 開源社群起家
  { id: "os_fork", phase: "sci", years: [2031, 2036], origin: "opensource",
    title: "分叉",
    desc: "社群裡有人把你的模型分叉成「無審查版」，下載量一週破百萬。",
    choices: [
      { text: "公開譴責", result: "一半的社群站在你這邊，另一半罵你偽善。", fx: { trust: 4, conn: -4 } },
      { text: "接手維護一個安全版本", result: "你多了一個要養的專案。", fx: { fund: -10, trust: 8 } },
      { text: "不理會", result: "無審查版開始出現在各種你不想知道的地方。", fx: { sing: 3, trust: -6 } }
    ] },
  { id: "os_donation", phase: "sci", years: [2032, 2037], origin: "opensource",
    title: "群眾募資",
    desc: "社群自發發起募資，想幫你們買下一批算力。三天就募到了目標的兩倍。",
    choices: [
      { text: "感謝並接受", result: "每一塊錢後面都是一個相信你的人。", fx: { fund: 12, trust: 4 } },
      { text: "婉拒", result: "你說「我們還撐得住」。其實不太撐得住。", fx: { trust: 2 } },
      { text: "把錢轉捐給偏鄉學校", result: "社群為這個決定吵了一個月，最後大家都同意了。", fx: { trust: 6, wealth: 4, fund: -3 } }
    ] },
  { id: "os_civ_hackathon", phase: "civ", years: [2032, 2039], origin: "opensource",
    title: "社區駭客松",
    desc: "女兒報名了一場社區駭客松，題目是用開源模型幫阿公阿嬤記帳。",
    choices: [
      { text: "請假陪她去", result: "她的組拿了第二名。你在台下比她還緊張。", fx: { conn: 6, well: 3, wealth: -4 } },
      { text: "讓她自己去", result: "她回家講了一整晚，你聽得似懂非懂。", fx: { well: 2 } }
    ] },

  // 科技巨頭孵化
  { id: "bt_exclusive", phase: "sci", years: [2032, 2036], origin: "bigtech",
    title: "獨家條款",
    desc: "巨頭要求你把模型獨家整合進他們的新手機，競爭對手一律不得使用。",
    choices: [
      { text: "簽下獨家", result: "幾億支手機裡都住著你的模型。", fx: { fund: 20, comp: 8, trust: -8 } },
      { text: "談成非獨家", result: "錢少了一半，自由多了一點。", fx: { fund: 8 } },
      { text: "拒絕", result: "巨頭的法務部寄來一封很長的信。", fx: { fund: -12, trust: 6 } }
    ] },
  { id: "bt_acquire", phase: "sci", years: [2035, 2038], origin: "bigtech",
    title: "收購要約",
    desc: "巨頭開價全額收購臨界實驗室。你會留任技術長，薪水是現在的十倍。",
    choices: [
      { text: "賣掉", result: "簽約那天，你在停車場坐了很久。", fx: { fund: 30, trust: -10, sing: 4 } },
      { text: "拒絕", result: "巨頭撤回了所有機房資源。", fx: { fund: -10, comp: -8, trust: 5 } },
      { text: "拖延談判", result: "你爭取到半年，也讓雙方都不太信任你。", fx: { fund: 5, trust: -3 } }
    ] },
  { id: "bt_civ_ads", phase: "civ", years: [2033, 2039], origin: "bigtech",
    title: "免費的代價",
    desc: "巨頭推出免費的 AI 生活助理，條件是看廣告，並分享你的所有對話。",
    choices: [
      { text: "用了再說", result: "它幫你省了很多錢，也知道了你所有的事。", fx: { wealth: 6, conn: -4, well: -3 } },
      { text: "不用", result: "你繼續用手寫記帳本。", fx: { wealth: -4, well: 2 } }
    ] }
);
