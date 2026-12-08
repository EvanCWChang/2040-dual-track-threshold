# 2040：雙軌臨界 — 網頁試玩版

《2040：雙軌臨界》的網頁原型（對應技術手冊 Phase 1–3，v0.4）：10 年核心循環、科學家／平民雙軌數值、資料驅動事件、年末雙軌聯動、存檔與跨局傳承（阿卡西圖書館、前世回音）。

純 HTML / CSS / JavaScript，不需要建置工具。直接用瀏覽器打開 `index.html` 就能玩。

## 檔案

| 檔案 | 內容 |
|---|---|
| `index.html` | 畫面結構（主選單、遊戲、結局、阿卡西圖書館） |
| `style.css` | 科學家冷色調 / 平民暖色調、Glitch 視角切換 |
| `js/events.js` | **事件、結局、永久升級的資料**。要加事件只改這個檔案 |
| `js/game.js` | 狀態機、雙軌數值、事件抽取、存檔（localStorage） |

## 新增事件

在 `js/events.js` 的 `EVENTS` 陣列加一筆：

```js
{
  id: "civ_my_event", phase: "civ", years: [2032, 2036],
  title: "標題", desc: "描述",
  choices: [
    { text: "選項", result: "結果敘述", fx: { wealth: -5, conn: 10 } }
  ]
}
```

`next` 可接跨軌後續事件（例如科學家的決定隔年變成平民事件），`flag` 記錄路線、影響結局；危機可用 `when: { stat: "trust", below: 28 }` 設定低數值必觸發。

`fx` 可用欄位：`fund` 資金、`comp` 算力、`trust` 公信力、`sing` 奇點進度、`wealth` 財富、`well` 福祉、`conn` 社會連結。

## 年末聯動規則

寫在 `js/game.js` 的 `Economy.yearEnd()`，數值是第一版的猜測，需要實際試玩調整。

## v0.3 新系統（參考同類遊戲的邊界設計）

- 雙向邊界（Reigns）：算力或資金到 100 也會失敗
- 時代法案（Frostpunk）：奇數年末三選一，永久生效，資料在 `LAWS`
- 家計簿（Papers, Please）：每年決定小雨的生活開銷
- 看得到的考驗（Frostpunk / Reigns）：資料在 `MILESTONES`
- 小雨的狀態（This War of Mine）

## v0.4

- 開局選起家背景（`ORIGINS`），保證對應路線的關鍵事件出現
- 家計簿每年抽一張意外帳單（`BILLS`），可以選擇先不付
- 低數值危機可重複（同一個隔兩年），連續兩年年底低於 12 就失敗
- 法案可設 `requires` 先決條件；新增 3 條進階法案
- 新結局「象牙塔」；臨界前夜直接顯示每個選項會把奇點推到多少
