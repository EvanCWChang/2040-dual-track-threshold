// 《2040：雙軌臨界》網頁原型 — 遊戲邏輯
// 架構對應技術手冊：GameManager（狀態機）、EconomyManager（雙軌數值）、
// EventManager（事件抽取）、SaveSystem（局內 / 跨局存檔，用 localStorage）。
(() => {
  "use strict";

  const START_YEAR = 2030, END_YEAR = 2039;
  const STAT_KEYS = ["fund", "comp", "trust", "wealth", "well", "conn"];
  const LABELS = {
    fund: "資金", comp: "算力", trust: "公信力", sing: "奇點進度",
    wealth: "財富", well: "福祉", conn: "社會連結"
  };
  const PHASE_NAME = { sci: "科學家視角", civ: "平民視角", crisis: "危機" };
  const EVENT_BY_ID = Object.fromEntries(EVENTS.map(e => [e.id, e]));
  const $ = id => document.getElementById(id);
  const clamp = v => Math.max(0, Math.min(100, v));
  const rand = arr => arr[Math.floor(Math.random() * arr.length)];

  // ───────────── SaveSystem ─────────────
  const SaveSystem = {
    RUN: "2040_run", META: "2040_meta",
    loadMeta() {
      try { return Object.assign(this.defaultMeta(), JSON.parse(localStorage.getItem(this.META)) || {}); }
      catch { return this.defaultMeta(); }
    },
    defaultMeta: () => ({ shards: 0, upgrades: [], experienced: [], endings: [], runs: 0, lastEnding: null }),
    saveMeta(m) { localStorage.setItem(this.META, JSON.stringify(m)); },
    loadRun() { try { return JSON.parse(localStorage.getItem(this.RUN)); } catch { return null; } },
    saveRun(r) { localStorage.setItem(this.RUN, JSON.stringify(r)); },
    clearRun() { localStorage.removeItem(this.RUN); },
    wipe() { localStorage.removeItem(this.RUN); localStorage.removeItem(this.META); }
  };

  let meta = SaveSystem.loadMeta();
  let run = null; // 當前這一局的資料

  // ───────────── EconomyManager ─────────────
  const Economy = {
    apply(fx) {
      const before = { ...run.stats };
      for (const [k, v] of Object.entries(fx || {})) {
        if (k === "sing") run.stats.sing = Math.max(0, run.stats.sing + v);
        else run.stats[k] = clamp(run.stats[k] + v);
      }
      return before;
    },
    // 年末雙軌聯動
    yearEnd() {
      const s = run.stats, log = [];
      const add = (k, v, why) => { if (!v) return; Economy.apply({ [k]: v }); log.push({ k, v, why }); };
      if (s.trust >= 40) add("fund", 4, "政府年度研究補助");
      else add("fund", -6, "失去信任，補助遭刪減");
      add("sing", 3 + Math.floor(s.comp / 10), "全球 AI 競賽與算力推進奇點");
      add("wealth", s.comp >= 70 ? 0 : 4, "一年的工作收入");
      if (s.trust < 30) add("conn", -8, "公信力低落，社會對立加劇");
      if (s.wealth > 70) add("fund", 6, "平民富足，稅收轉為研究資金");
      if (s.wealth < 30) add("trust", -4, "人民貧困，遷怒科技業");
      if (s.comp >= 70) add("well", -4, "自動化加速，取代更多工作");
      if (s.conn < 30) add("trust", -5, "社會碎裂，謠言四起");
      if (s.well >= 65 && s.trust >= 60) add("sing", 3, "社會支持研究，雙軌共榮");
      return log;
    },
    dead() {
      for (const k of STAT_KEYS) if (run.stats[k] <= 0) return k;
      return null;
    }
  };

  // ───────────── EventManager ─────────────
  const EventMgr = {
    pick(phase) {
      const y = run.year;
      // 1. 被前一個選項串接的事件
      const qi = run.queue.findIndex(q => q.phase === phase && q.year <= y);
      if (qi >= 0) return EVENT_BY_ID[run.queue.splice(qi, 1)[0].id];
      // 2. 該年固定劇情
      const fixed = EVENTS.find(e => e.fixed && e.phase === phase && e.years[0] === y && !run.used.includes(e.id));
      if (fixed) return fixed;
      // 3. 隨機抽
      const pool = EVENTS.filter(e => e.phase === phase && !e.fixed && !e.chain &&
        e.years[0] <= y && y <= e.years[1] && !run.used.includes(e.id));
      return pool.length ? rand(pool) : null;
    },
    // 開局時根據跨局記憶安排「前世回音」
    scheduleEchoes() {
      const echoes = EVENTS.filter(e => e.echo && (
        (e.echo.event && meta.experienced.includes(e.echo.event)) ||
        (e.echo.ending && meta.endings.includes(e.echo.ending))));
      echoes.sort(() => Math.random() - .5).slice(0, 2).forEach(e => {
        const y = e.years[0] + Math.floor(Math.random() * (e.years[1] - e.years[0] + 1));
        run.queue.push({ id: e.id, phase: e.phase, year: y });
      });
    }
  };

  // ───────────── GameManager（狀態機） ─────────────
  // 階段：sci → civ → (crisis) → yearEnd → 下一年 … → ending
  function newRun() {
    const base = 50, has = u => meta.upgrades.includes(u);
    run = {
      year: START_YEAR, phase: "sci", used: [], queue: [], history: [],
      resilienceUsed: false,
      stats: {
        fund: base + (has("seed_fund") ? 10 : 0), comp: 30, trust: base + (has("seed_trust") ? 10 : 0),
        wealth: base, well: base, conn: base + (has("seed_conn") ? 10 : 0), sing: 0
      },
      current: null
    };
    EventMgr.scheduleEchoes();
    enterPhase("sci");
  }

  function enterPhase(phase) {
    run.phase = phase;
    if (phase === "crisis") {
      const s = run.stats;
      const low = STAT_KEYS.some(k => s[k] < 25);
      if (!(low || Math.random() < 0.35) || run.year === START_YEAR) return enterPhase("yearEnd");
    }
    if (phase === "yearEnd") return yearEnd();
    const ev = EventMgr.pick(phase);
    if (!ev) return nextPhase();
    run.current = ev.id;
    run.used.push(ev.id);
    SaveSystem.saveRun(run);
    UI.showEvent(ev);
  }

  function nextPhase() {
    const order = { sci: "civ", civ: "crisis", crisis: "yearEnd" };
    enterPhase(order[run.phase]);
  }

  function choose(i) {
    const ev = EVENT_BY_ID[run.current];
    const c = ev.choices[i];
    const before = Economy.apply(c.fx);
    if (c.next) run.queue.push({ id: c.next, phase: ev.phase, year: run.year + 1 });
    run.history.push({ year: run.year, id: ev.id, choice: i });
    if (!meta.experienced.includes(ev.id)) { meta.experienced.push(ev.id); SaveSystem.saveMeta(meta); }
    run.current = null;
    SaveSystem.saveRun(run);
    UI.showResult(c, before, () => {
      if (checkDeath()) return;
      nextPhase();
    });
  }

  function checkDeath() {
    const k = Economy.dead();
    if (!k) return false;
    if (meta.upgrades.includes("resilience") && !run.resilienceUsed) {
      run.resilienceUsed = true;
      run.stats[k] = 10;
      UI.toast(`不屈意志發動：${LABELS[k]} 回復到 10`);
      UI.renderStats();
      return false;
    }
    endRun(["fund", "trust", "comp"].includes(k) ? "shutdown" : "collapse", k);
    return true;
  }

  function yearEnd() {
    const log = Economy.yearEnd();
    SaveSystem.saveRun(run);
    UI.showYearEnd(log, () => {
      if (checkDeath()) return;
      if (run.stats.sing >= 100 || run.year >= END_YEAR) return endRun(finalEnding());
      run.year++;
      enterPhase("sci");
    });
  }

  function finalEnding() {
    const s = run.stats, civ = (s.wealth + s.well + s.conn) / 3;
    if (s.sing >= 100) {
      if (civ >= 65 && s.trust >= 60) return "harmony";
      if (civ < 45 || s.conn < 40) return "lonely_god";
      return "dawn";
    }
    return civ >= 55 ? "slow" : "stagnant";
  }

  function endRun(endingId, cause) {
    const end = ENDINGS[endingId];
    const yearsBonus = run.year - START_YEAR;
    const isNew = !meta.endings.includes(endingId);
    const gained = end.shards + Math.floor(yearsBonus / 3) + (isNew ? 2 : 0);
    meta.shards += gained; meta.runs++; meta.lastEnding = endingId;
    if (isNew) meta.endings.push(endingId);
    SaveSystem.saveMeta(meta);
    SaveSystem.clearRun();
    UI.showEnding(end, endingId, gained, isNew, cause);
  }

  // ───────────── UI ─────────────
  const UI = {
    screen(id) {
      document.querySelectorAll(".screen").forEach(s => s.classList.toggle("active", s.id === id));
    },
    menu() {
      meta = SaveSystem.loadMeta();
      this.screen("menu");
      $("btn-continue").hidden = !SaveSystem.loadRun();
      $("menu-meta").textContent = meta.runs
        ? `已輪迴 ${meta.runs} 次 ・ 歷史碎片 ${meta.shards} ・ 已見結局 ${meta.endings.length}/${Object.keys(ENDINGS).length}`
        : "第一次進入這條時間線。";
    },
    renderStats(prev) {
      const s = run.stats;
      $("year").textContent = run.year;
      $("sing-fill").style.width = Math.min(100, s.sing) + "%";
      $("sing-val").textContent = Math.min(100, s.sing) + "%";
      for (const k of STAT_KEYS) {
        const row = document.querySelector(`[data-stat="${k}"]`);
        row.querySelector(".fill").style.width = s[k] + "%";
        row.querySelector(".val").textContent = s[k];
        row.classList.toggle("danger", s[k] < 25);
        if (prev && prev[k] !== s[k]) {
          row.classList.remove("up", "down"); void row.offsetWidth;
          row.classList.add(s[k] > prev[k] ? "up" : "down");
        }
      }
    },
    setSide(phase) {
      const g = $("game");
      g.dataset.phase = phase;
      g.classList.remove("glitch"); void g.offsetWidth; g.classList.add("glitch");
    },
    showEvent(ev) {
      this.screen("game");
      this.setSide(ev.phase);
      this.renderStats();
      $("phase-label").textContent = PHASE_NAME[ev.phase] + (ev.echo ? " ・ 前世回音" : "");
      $("card-title").textContent = ev.title;
      $("card-desc").textContent = ev.desc;
      $("card-result").hidden = true;
      const box = $("choices"); box.innerHTML = "";
      const foresight = meta.upgrades.includes("foresight");
      ev.choices.forEach((c, i) => {
        const b = document.createElement("button");
        b.className = "choice";
        b.innerHTML = `<span>${c.text}</span>` + (foresight ? `<small>${fxText(c.fx)}</small>` : "");
        b.onclick = () => choose(i);
        box.appendChild(b);
      });
      const card = $("card"); card.classList.remove("enter"); void card.offsetWidth; card.classList.add("enter");
    },
    showResult(c, before, cont) {
      this.renderStats(before);
      $("choices").innerHTML = "";
      const r = $("card-result"); r.hidden = false;
      r.innerHTML = `<p>${c.result}</p><p class="fx">${fxText(c.fx)}</p>`;
      const b = document.createElement("button");
      b.className = "choice primary"; b.textContent = "繼續 ▸"; b.onclick = cont;
      $("choices").appendChild(b);
    },
    showYearEnd(log, cont) {
      this.setSide("yearEnd");
      const before = { ...run.stats };
      log.forEach(l => before[l.k] -= l.v);
      this.renderStats(before);
      $("phase-label").textContent = "年末結算";
      $("card-title").textContent = `${run.year} 年結束`;
      $("card-desc").textContent = "兩條軌道互相牽動。這一年的選擇，開始產生連鎖效應：";
      const r = $("card-result"); r.hidden = false;
      r.innerHTML = "<ul class='log'>" + log.map(l =>
        `<li><span>${l.why}</span><b class="${l.v > 0 ? "pos" : "neg"}">${LABELS[l.k]} ${l.v > 0 ? "+" : ""}${l.v}</b></li>`).join("") + "</ul>";
      const box = $("choices"); box.innerHTML = "";
      const b = document.createElement("button");
      b.className = "choice primary";
      b.textContent = run.year >= END_YEAR || run.stats.sing >= 100 ? "迎接 2040 ▸" : `進入 ${run.year + 1} 年 ▸`;
      b.onclick = cont; box.appendChild(b);
    },
    showEnding(end, id, gained, isNew, cause) {
      this.screen("ending");
      $("ending-year").textContent = cause ? `${run.year} 年 ・ 時間線中斷` : "2040";
      $("ending-title").textContent = end.title;
      $("ending-text").textContent = end.text + (cause ? `（${LABELS[cause]}歸零）` : "");
      const s = run.stats;
      $("ending-stats").innerHTML = ["sing", ...STAT_KEYS].map(k => `<span>${LABELS[k]} <b>${Math.min(100, s[k])}</b></span>`).join("");
      $("ending-shards").textContent = `獲得歷史碎片 ✦ ${gained}` + (isNew ? "（首次達成此結局 +2）" : "");
    },
    library() {
      this.screen("library");
      $("lib-shards").textContent = meta.shards;
      $("lib-endings").innerHTML = Object.entries(ENDINGS).map(([id, e]) =>
        `<li class="${meta.endings.includes(id) ? "seen" : ""}">${meta.endings.includes(id) ? e.title : "？？？"}</li>`).join("");
      const box = $("lib-upgrades"); box.innerHTML = "";
      UPGRADES.forEach(u => {
        const owned = meta.upgrades.includes(u.id);
        const d = document.createElement("div");
        d.className = "upgrade" + (owned ? " owned" : "");
        d.innerHTML = `<div><b>${u.name}</b><p>${u.desc}</p></div>`;
        const b = document.createElement("button");
        b.textContent = owned ? "已解鎖" : `✦ ${u.cost}`;
        b.disabled = owned || meta.shards < u.cost;
        b.onclick = () => { meta.shards -= u.cost; meta.upgrades.push(u.id); SaveSystem.saveMeta(meta); UI.library(); };
        d.appendChild(b); box.appendChild(d);
      });
    },
    toast(msg) {
      const t = $("toast"); t.textContent = msg; t.classList.add("show");
      setTimeout(() => t.classList.remove("show"), 2500);
    }
  };

  function fxText(fx) {
    return Object.entries(fx || {}).map(([k, v]) => `${LABELS[k]} ${v > 0 ? "+" : ""}${v}`).join("　");
  }

  // ───────────── 綁定按鈕 ─────────────
  $("btn-new").onclick = () => newRun(); // 原型：直接覆蓋進行中的存檔
  $("btn-continue").onclick = () => {
    run = SaveSystem.loadRun();
    if (!run) return UI.menu();
    if (run.current) return UI.showEvent(EVENT_BY_ID[run.current]);
    if (run.phase === "yearEnd") { // 年末結算已套用過，直接進下一年
      if (run.stats.sing >= 100 || run.year >= END_YEAR) return endRun(finalEnding());
      run.year++; return enterPhase("sci");
    }
    nextPhase();
  };
  $("btn-library").onclick = () => UI.library();
  $("btn-lib-back").onclick = () => UI.menu();
  $("btn-end-menu").onclick = () => UI.menu();
  $("btn-end-again").onclick = () => newRun();
  $("btn-quit").onclick = () => UI.menu();
  $("btn-reset").onclick = () => {
    const b = $("btn-reset");
    if (b.dataset.armed) { SaveSystem.wipe(); delete b.dataset.armed; b.textContent = "清除所有存檔"; UI.menu(); UI.toast("存檔已清除"); }
    else { b.dataset.armed = "1"; b.textContent = "再按一次確認清除"; setTimeout(() => { delete b.dataset.armed; b.textContent = "清除所有存檔"; }, 3000); }
  };
  document.addEventListener("keydown", e => {
    if (!$("game").classList.contains("active")) return;
    const n = parseInt(e.key, 10);
    const btns = $("choices").querySelectorAll("button");
    if (n >= 1 && n <= btns.length) btns[n - 1].click();
    else if ((e.key === "Enter" || e.key === " ") && btns.length === 1) { e.preventDefault(); btns[0].click(); }
  });

  UI.menu();
})();
