// 《2040：雙軌臨界》網頁原型 — 遊戲邏輯
// 架構對應技術手冊：GameManager（狀態機）、EconomyManager（雙軌數值）、
// EventManager（事件抽取）、SaveSystem（局內 / 跨局存檔，用 localStorage）。
(() => {
  "use strict";

  const START_YEAR = 2030, END_YEAR = 2039, RUN_VERSION = 5;
  const SING_CAP_BEFORE_END = 95; // 2039 前奇點最多到 95%，最後一步由「臨界前夜」決定
  const STAT_KEYS = ["fund", "comp", "trust", "wealth", "well", "conn"];
  const LABELS = {
    fund: "資金", comp: "算力", trust: "公信力", sing: "奇點進度",
    wealth: "財富", well: "福祉", conn: "社會連結"
  };
  const PHASE_NAME = { origin: "開局", sci: "科學家視角", civ: "平民視角", home: "平民視角 ・ 家計簿", crisis: "危機", law: "時代法案" };
  const PHASE_ORDER = { origin: "sci", sci: "civ", civ: "home", home: "crisis", crisis: "law", law: "yearEnd" };
  const EVENT_BY_ID = Object.fromEntries(EVENTS.map(e => [e.id, e]));
  const LAW_BY_ID = Object.fromEntries(LAWS.map(l => [l.id, l]));
  const getEvent = id => EVENT_BY_ID[id] || (run.dyn && run.dyn[id]);
  const DANGER_HIGH = { comp: 85, fund: 85 }; // Reigns 式雙向邊界：這兩項到 100 也會失敗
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
    loadRun() {
      try { const r = JSON.parse(localStorage.getItem(this.RUN)); return r && r.v === RUN_VERSION ? r : null; }
      catch { return null; }
    },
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
      // 2039 年的奇點只由「臨界前夜」決定，年末不再累加，讓卡片上的預告準確
      const add = (k, v, why, routine) => { if (!v || (k === "sing" && run.year >= END_YEAR)) return; Economy.apply({ [k]: v }); log.push({ k, v, why, routine }); };
      // 例行收支（合併成一行顯示）
      if (s.trust >= 40) add("fund", 4, "研究補助", true);
      add("sing", 5 + Math.floor(s.comp / 20), "算力推進", true);
      for (const id of run.laws) {
        const law = LAW_BY_ID[id];
        for (const [k, v] of Object.entries(law.fx)) add(k, v, law.name, true);
      }
      // 雙軌聯動與壓力
      if (s.trust < 40) add("fund", -6, "失去信任，政府刪減補助");
      if (s.comp >= 70) add("well", -4, "自動化加速，取代更多工作");
      if (s.trust < 30) add("conn", -8, "公信力低落，社會對立加劇");
      if (s.wealth > 70) add("fund", 6, "平民富足，稅收轉為研究資金");
      if (s.wealth < 30) add("trust", -4, "人民貧困，遷怒科技業");
      if (s.conn < 30) add("trust", -5, "社會碎裂，謠言四起");
      if (s.well >= 65 && s.trust >= 60) add("sing", 3, "社會支持研究，雙軌共榮");
      if (run.year >= 2035 && s.comp >= 60 && s.well > 50) add("well", -3, "時代變化太快，焦慮蔓延");
      // 看得到的考驗
      const m = MILESTONES.find(x => x.year === run.year);
      if (m) {
        const ok = Object.entries(m.req).every(([k, v]) => s[k] >= v);
        const r = ok ? m.pass : m.fail;
        Object.entries(r.fx).forEach(([k, v], i) => add(k, v, i ? "" : `${ok ? "✓ 通過" : "✗ 未通過"}「${m.title}」：${r.text}`));
      }
      // 長期過低：連續兩年低於 15 就撐不下去
      for (const k of STAT_KEYS) {
        if (s[k] < 12) {
          run.lowStreak[k] = (run.lowStreak[k] || 0) + 1;
          if (run.lowStreak[k] === 1) log.push({ k, v: 0, why: `⚠ ${LABELS[k]}低於 12，明年年底再低於 12 就撐不下去`, warn: true });
        } else run.lowStreak[k] = 0;
      }
      // 高檔衰減：越高越難維持
      for (const k of STAT_KEYS) if (s[k] > 90) add(k, -4, `${LABELS[k]}過高，維持成本上升`);
      // 奇點上限：2039 年前不會直接爆表
      if (run.year < END_YEAR && s.sing > SING_CAP_BEFORE_END) {
        add("sing", SING_CAP_BEFORE_END - s.sing, "奇點已在門口，等待最後的決定");
      }
      return log;
    },
    dead() {
      for (const k of STAT_KEYS) if (run.stats[k] <= 0 || (run.lowStreak && run.lowStreak[k] >= 2)) return { k, high: false };
      for (const k of Object.keys(DANGER_HIGH)) if (run.stats[k] >= 100) return { k, high: true };
      return null;
    }
  };

  // ───────────── EventManager ─────────────
  const EventMgr = {
    pick(phase) {
      const y = run.year;
      if (phase === "origin") return EventMgr.originEvent();
      if (phase === "home") return EventMgr.homeEvent();
      if (phase === "law") return LAW_YEARS.includes(y) ? EventMgr.lawEvent() : null;
      // 1. 被前一個選項串接的事件
      let qi;
      while ((qi = run.queue.findIndex(q => q.phase === phase && q.year <= y)) >= 0) {
        const id = run.queue.splice(qi, 1)[0].id;
        if (!run.used.includes(id)) return EVENT_BY_ID[id];
      }
      // 2. 該年固定劇情
      const fixed = EVENTS.find(e => e.fixed && e.phase === phase && e.years[0] === y && !run.used.includes(e.id));
      if (fixed) return fixed;
      // 3. 危機：數值過低時，對應的危機必定出現
      if (phase === "crisis") {
        const forced = EVENTS.find(e => e.when && EventMgr.whenReady(e));
        if (forced) {
          const repeat = run.whenLast[forced.id] !== undefined;
          run.whenLast[forced.id] = y;
          if (!repeat) return forced;
          // 第二次起：加重版（好處打折，敘述改變）
          const ev = {
            ...forced, id: `${forced.id}_r${y}`, dynamic: true,
            title: forced.title.replace("⚠ ", "⚠ 又一次：", 1),
            desc: forced.desc + " 這已經不是第一次了，能用的辦法越來越少。",
            choices: forced.choices.map(c => ({ ...c, fx: Object.fromEntries(Object.entries(c.fx).map(([k, v]) => [k, v > 0 ? Math.round(v * 0.6) : v])) }))
          };
          run.dyn[ev.id] = ev;
          return ev;
        }
      }
      // 4. 隨機抽
      const pool = EVENTS.filter(e => e.phase === phase && !e.fixed && !e.chain && !e.when &&
        (!e.origin || e.origin === run.origin) &&
        e.years[0] <= y && y <= e.years[1] && !run.used.includes(e.id));
      return pool.length ? rand(pool) : null;
    },
    // Papers, Please 式家計簿：每年都要決定這一年怎麼過
    homeEvent() {
      const inc = run.stats.comp >= 70 ? 12 : 18;
      const bill = rand(BILLS), c = bill.cost;
      const ev = {
        id: "home_" + run.year, phase: "home", dynamic: true,
        title: `${run.year} 年的家計簿`,
        desc: `今年小雨的收入是 ${inc}${run.stats.comp >= 70 ? "（自動化讓工作變少了）" : ""}，生活開銷大約 12。今年還多了一筆意外帳單：${bill.name}（${c}）。`,
        choices: [
          { text: `省吃儉用，付清${bill.name}`, result: "冰箱裡只有泡麵和雞蛋。帳單付清了。", fx: { wealth: inc - 6 - c, well: -6 } },
          { text: `正常過日子，付清${bill.name}`, result: "月底有點緊，但沒有欠任何人。", fx: { wealth: inc - 12 - c } },
          { text: `正常過日子，${bill.name}先不付`, result: bill.skipText, fx: Object.entries(bill.skip).reduce((fx, [k, v]) => ({ ...fx, [k]: (fx[k] || 0) + v }), { wealth: inc - 12 }) },
          { text: `對家人好一點，付清${bill.name}`, result: "週末全家去吃了一頓火鍋。女兒笑得很開心。", fx: { wealth: inc - 18 - c, well: 5, conn: 4 } },
          { text: `請長假好好休息，付清${bill.name}`, result: "你睡到自然醒，帶女兒去海邊。存款少了一大截，但你終於像個人了。", fx: { wealth: inc - 24 - c, well: 12, conn: 2 } }
        ].map(c => ({ ...c, fx: Object.fromEntries(Object.entries(c.fx).filter(([, v]) => v)) }))
      };
      run.dyn[ev.id] = ev;
      return ev;
    },
    // Frostpunk 式法案：三選一，永久生效
    lawEvent() {
      const pool = LAWS.filter(l => !run.laws.includes(l.id) && (!l.requires || run.laws.includes(l.requires))).sort(() => Math.random() - .5).slice(0, 3);
      const ev = {
        id: "law_" + run.year, phase: "law", dynamic: true,
        title: "簽署時代法案",
        desc: "國會送來三份法案，你只能簽一份。簽了就不能撤回，往後每一年都會生效。",
        choices: pool.map(l => ({ text: `${l.name}${l.requires ? "（進階）" : ""}：${l.desc}`, result: `《${l.name}》正式生效。從明年起，它會一直跟著這個時代。`, fx: {}, law: l.id, preview: l.fx, flag: l.flag }))
      };
      run.dyn[ev.id] = ev;
      return ev;
    },
    // 開局時根據跨局記憶安排「前世回音」
    // 低數值危機可以重複，但同一個至少隔兩年
    whenReady(e) {
      const last = run.whenLast[e.id];
      return run.stats[e.when.stat] < e.when.below && (last === undefined || run.year - last >= 2);
    },
    lowCrisisPending() {
      return EVENTS.some(e => e.when && EventMgr.whenReady(e));
    },
    originEvent() {
      const ev = {
        id: "origin", phase: "origin", dynamic: true,
        title: "臨界實驗室的起點",
        desc: "2030 年之前。你的實驗室是怎麼起家的？這會決定你一路上會遇到誰。",
        choices: ORIGINS.map(o => ({ text: `${o.text}：${o.desc}`, result: `${o.text}。故事從這裡開始。`, fx: o.fx, guarantee: o.guarantee, flag: o.flag, origin: o.id }))
      };
      run.dyn[ev.id] = ev;
      return ev;
    },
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
      v: RUN_VERSION, flags: [], laws: [], dyn: {}, whenLast: {}, lowStreak: {},
      year: START_YEAR, phase: "sci", used: [], queue: [], history: [],
      resilienceUsed: false,
      stats: {
        fund: base + (has("seed_fund") ? 10 : 0), comp: 40, trust: base + (has("seed_trust") ? 10 : 0),
        wealth: base, well: base, conn: base + (has("seed_conn") ? 10 : 0), sing: 0
      },
      current: null
    };
    EventMgr.scheduleEchoes();
    enterPhase("origin");
  }

  function enterPhase(phase) {
    run.phase = phase;
    if (phase === "crisis") {
      const chance = 0.2 + 0.06 * (run.year - START_YEAR); // 越接近 2040 越動盪
      const queued = run.queue.some(q => q.phase === "crisis" && q.year <= run.year);
      if (run.year === START_YEAR || !(queued || EventMgr.lowCrisisPending() || Math.random() < chance)) return enterPhase("law");
    }
    if (phase === "yearEnd") return yearEnd();
    const ev = EventMgr.pick(phase);
    if (!ev) return nextPhase();
    run.current = ev.id;
    if (!ev.dynamic) run.used.push(ev.id);
    SaveSystem.saveRun(run);
    UI.showEvent(ev);
  }

  function nextPhase() {
    enterPhase(PHASE_ORDER[run.phase]);
  }

  function choose(i) {
    const ev = getEvent(run.current);
    const c = ev.choices[i];
    if (c.law) run.laws.push(c.law);
    if (c.origin) run.origin = c.origin;
    if (c.guarantee) run.queue.push({ id: c.guarantee.id, phase: "sci", year: c.guarantee.year });
    const before = Economy.apply(c.fx);
    if (c.next) run.queue.push({ id: c.next, phase: EVENT_BY_ID[c.next].phase, year: run.year + 1 });
    if (c.flag && !run.flags.includes(c.flag)) run.flags.push(c.flag);
    run.history.push({ year: run.year, id: ev.id, choice: i });
    if (!ev.dynamic && !meta.experienced.includes(ev.id)) { meta.experienced.push(ev.id); SaveSystem.saveMeta(meta); }
    run.current = null;
    SaveSystem.saveRun(run);
    UI.showResult(c, before, () => {
      if (checkDeath()) return;
      nextPhase();
    });
  }

  function checkDeath() {
    const d = Economy.dead();
    if (!d) return false;
    const { k, high } = d;
    if (meta.upgrades.includes("resilience") && !run.resilienceUsed) {
      run.resilienceUsed = true;
      run.stats[k] = high ? 85 : Math.max(run.stats[k], 12);
      run.lowStreak[k] = 0;
      UI.toast(`不屈意志發動：${LABELS[k]} 回到 ${run.stats[k]}`);
      UI.renderStats();
      return false;
    }
    if (high) endRun(k === "comp" ? "runaway" : "captured", k, true);
    else endRun(["fund", "trust", "comp"].includes(k) ? "shutdown" : "collapse", k);
    return true;
  }

  function yearEnd() {
    const log = Economy.yearEnd();
    SaveSystem.saveRun(run);
    UI.showYearEnd(log, () => {
      if (checkDeath()) return;
      if (run.year >= END_YEAR) return endRun(finalEnding());
      run.year++;
      enterPhase("sci");
    });
  }

  // 結局看「路線」（旗標）＋最終數值
  function finalEnding() {
    const s = run.stats, civ = (s.wealth + s.well + s.conn) / 3, f = run.flags;
    if (f.includes("unplugged")) return "unplugged";
    if (s.sing >= 100) {
      if (f.includes("military") && s.trust < 50) return "iron_dawn";
      const lonelyLine = f.includes("vote") ? 35 : 45; // 有公投：人民一起做了決定，孤獨門檻放寬
      if (civ < lonelyLine || s.conn < lonelyLine - 5) return "lonely_god";
      if (f.includes("vote") && civ >= 55 && s.trust >= 55) return "harmony";
      return "dawn";
    }
    const sci = (s.fund + s.comp + s.trust) / 3;
    if (civ >= 55) return "slow";
    return sci >= 60 ? "ivory" : "stagnant";
  }

  function endRun(endingId, cause, high) {
    const end = ENDINGS[endingId];
    const yearsBonus = run.year - START_YEAR;
    const isNew = !meta.endings.includes(endingId);
    const gained = end.shards + Math.floor(yearsBonus / 3) + (isNew ? 2 : 0);
    meta.shards += gained; meta.runs++; meta.lastEnding = endingId;
    if (isNew) meta.endings.push(endingId);
    SaveSystem.saveMeta(meta);
    SaveSystem.clearRun();
    UI.showEnding(end, endingId, gained, isNew, cause, high);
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
      const m = MILESTONES.find(x => x.year >= run.year);
      $("milestone").innerHTML = m
        ? `下一個考驗：<b>${m.year}「${m.title}」</b> ` + Object.entries(m.req).map(([k, v]) =>
            `<span class="${s[k] >= v ? "ok" : "bad"}">${LABELS[k]} ≥ ${v}（目前 ${s[k]}）</span>`).join(" ")
        : `最後的考驗：<b>2039「臨界前夜」</b>`;
      $("civ-mood").textContent = mood(s);
      $("laws").innerHTML = run.laws.length ? "已簽署：" + run.laws.map(id => `<span>${LAW_BY_ID[id].name}</span>`).join("") : "";
      for (const k of STAT_KEYS) {
        const row = document.querySelector(`[data-stat="${k}"]`);
        row.querySelector(".fill").style.width = s[k] + "%";
        row.querySelector(".val").textContent = s[k];
        row.classList.toggle("danger", s[k] < 25 || (DANGER_HIGH[k] && s[k] >= DANGER_HIGH[k]));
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
      this.setSide(ev.phase === "home" ? "civ" : ev.phase === "origin" ? "sci" : ev.phase);
      this.renderStats();
      $("phase-label").textContent = PHASE_NAME[ev.phase] + (ev.echo ? " ・ 前世回音" : "");
      $("card-title").textContent = ev.title;
      let desc = ev.desc;
      if (ev.id === "sci_2039_threshold") {
        const st = run.stats, civ = Math.round((st.wealth + st.well + st.conn) / 3);
        desc += `\n\n雙軌共榮的條件：選全民公投，而且平民平均 ≥ 55（目前 ${civ}）、公信力 ≥ 55（目前 ${st.trust}）。`;
      }
      $("card-desc").textContent = desc;
      $("card-result").hidden = true;
      const box = $("choices"); box.innerHTML = "";
      const foresight = meta.upgrades.includes("foresight");
      ev.choices.forEach((c, i) => {
        const b = document.createElement("button");
        b.className = "choice";
        const singAfter = ev.id === "sci_2039_threshold" && c.fx.sing !== undefined ? Math.max(0, run.stats.sing + c.fx.sing) : null;
        const hint = singAfter !== null ? `奇點進度 → ${Math.min(100, singAfter)}%${singAfter >= 100 ? "（抵達奇點）" : "（未達 100%，奇點不會降臨）"}` : c.preview ? `每年：${fxText(c.preview)}` : ev.phase === "home" ? fxText(c.fx) : fxArrows(c.fx, foresight);
        b.innerHTML = `<span>${c.text}</span>` + (hint ? `<small>${hint}</small>` : "");
        b.onclick = () => choose(i);
        if (ev.phase === "home" || ev.phase === "origin") b.classList.add("compact");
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
      const routine = log.filter(l => l.routine), events = log.filter(l => !l.routine);
      const sign = v => (v > 0 ? "+" : "") + v;
      r.innerHTML = "<ul class='log'>" +
        (routine.length ? (() => {
          const names = [...new Set(routine.map(l => l.why))], sum = {};
          routine.forEach(l => sum[l.k] = (sum[l.k] || 0) + l.v);
          const parts = Object.entries(sum).filter(([, v]) => v).map(([k, v]) => `${LABELS[k]} ${sign(v)}`);
          return `<li class="routine" title="${names.join("、")}"><span>例行收支（${names.length} 項）</span><b>${parts.join("　")}</b></li>`;
        })() : "") +
        events.map(l => l.warn ? `<li class="warn"><span>${l.why}</span></li>` : `<li><span>${l.why}</span><b class="${l.v > 0 ? "pos" : "neg"}">${LABELS[l.k]} ${sign(l.v)}</b></li>`).join("") +
        (events.length ? "" : "<li><span>這一年風平浪靜。</span></li>") + "</ul>";
      const box = $("choices"); box.innerHTML = "";
      const b = document.createElement("button");
      b.className = "choice primary";
      b.textContent = run.year >= END_YEAR ? "迎接 2040 ▸" : `進入 ${run.year + 1} 年 ▸`;
      b.onclick = cont; box.appendChild(b);
    },
    showEnding(end, id, gained, isNew, cause, high) {
      this.screen("ending");
      $("ending-year").textContent = cause ? `${run.year} 年 ・ 時間線中斷` : "2040";
      $("ending-title").textContent = end.title;
      $("ending-text").textContent = end.text + (cause ? `（${LABELS[cause]}${high ? "衝破上限" : run.stats[cause] > 0 ? "連續兩年過低" : "歸零"}）` : "");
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

  // This War of Mine 式狀態：數字背後是一個人
  function mood(s) {
    if (s.well < 25) return "崩潰邊緣";
    if (s.conn < 25) return "孤立無援";
    if (s.wealth < 25) return "快付不出房租";
    if (s.well < 45) return "疲憊";
    if (s.well >= 70 && s.conn >= 60) return "有餘裕";
    return "還撐得住";
  }
  function fxArrows(fx, sized) {
    const size = v => (Math.abs(v) <= 5 ? "小" : Math.abs(v) <= 12 ? "中" : "大");
    return Object.entries(fx || {}).map(([k, v]) => `${LABELS[k]}${v > 0 ? "↑" : "↓"}${sized ? size(v) : ""}`).join("　");
  }
  function fxText(fx) {
    return Object.entries(fx || {}).map(([k, v]) => `${LABELS[k]} ${v > 0 ? "+" : ""}${v}`).join("　");
  }

  // ───────────── 綁定按鈕 ─────────────
  $("btn-new").onclick = () => newRun(); // 原型：直接覆蓋進行中的存檔
  $("btn-continue").onclick = () => {
    run = SaveSystem.loadRun();
    if (!run) return UI.menu();
    if (run.current) return UI.showEvent(getEvent(run.current));
    if (run.phase === "yearEnd") { // 年末結算已套用過，直接進下一年
      if (run.year >= END_YEAR) return endRun(finalEnding());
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
