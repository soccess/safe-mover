"use strict";

/* ============================================================
   수빛 항구 — 6개 수 감각 스테이션 문제 생성기 & 렌더러
   1) subitize  번쩍 조개        — 빠른 수 인식(Subitizing), 1:1 대응
   2) bonds     진주 나눔 접시   — 수 분해(Number Bonds), 모으기·가르기
   3) patterns  무늬 산호 정원   — 반복 규칙(AB/AAB/ABB/ABC/AABB)
   4) shapes    모양 조각 공방   — 도형 인식·회전 불변·합성·위치 공간어
   5) measure   별빛 측정 실험실 — 길이·높이·무게·들이 비교와 단위 측정
   6) stories   이야기 수 지도   — 그림그래프·문장제·서수
   ============================================================ */
window.HarborGames = (() => {
  const ri = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function numOptions(ans, min, max, count = 4) {
    const set = new Set([ans]);
    const cands = shuffle([ans - 1, ans + 1, ans - 2, ans + 2, ans - 3, ans + 3, ans - 4, ans + 4])
      .filter((v) => v >= min && v <= max && v !== ans);
    for (const v of cands) { if (set.size >= count) break; set.add(v); }
    let guard = 0;
    while (set.size < count && guard++ < 80) set.add(ri(min, max));
    return shuffle([...set]);
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  /* ============================================================
     공용 SVG — 도형 세트
     ============================================================ */
  const SHAPE_LABELS = {
    circle: "동그라미", triangle: "세모", square: "네모", rectangle: "긴 네모",
    oval: "타원", diamond: "마름모", pentagon: "오각형", hexagon: "육각형",
    star: "별", heart: "하트", semicircle: "반원", rtri: "직각삼각형"
  };
  const SHAPE_PALETTES = [
    ["#a5f3fc", "#0891b2"], ["#fecdd3", "#e11d48"], ["#fde68a", "#d97706"],
    ["#bbf7d0", "#059669"], ["#ddd6fe", "#7c3aed"], ["#fed7aa", "#ea580c"],
    ["#f5d0fe", "#c026d3"], ["#bfdbfe", "#2563eb"]
  ];
  let shapeUid = 0;

  function shapeGeometry(kind) {
    switch (kind) {
      case "circle": return '<circle cx="60" cy="60" r="44"/>';
      case "oval": return '<ellipse cx="60" cy="60" rx="48" ry="32"/>';
      case "triangle": return '<polygon points="60,14 104,100 16,100"/>';
      case "square": return '<rect x="18" y="18" width="84" height="84" rx="12"/>';
      case "rectangle": return '<rect x="10" y="30" width="100" height="60" rx="10"/>';
      case "diamond": return '<polygon points="60,10 106,60 60,110 14,60"/>';
      case "pentagon": {
        const pts = [];
        for (let i = 0; i < 5; i++) {
          const a = -Math.PI / 2 + i * Math.PI * 2 / 5;
          pts.push(`${(60 + Math.cos(a) * 48).toFixed(1)},${(62 + Math.sin(a) * 48).toFixed(1)}`);
        }
        return '<polygon points="' + pts.join(" ") + '"/>';
      }
      case "hexagon": {
        const pts = [];
        for (let i = 0; i < 6; i++) {
          const a = Math.PI / 6 + i * Math.PI / 3;
          pts.push(`${(60 + Math.cos(a) * 47).toFixed(1)},${(60 + Math.sin(a) * 47).toFixed(1)}`);
        }
        return '<polygon points="' + pts.join(" ") + '"/>';
      }
      case "star": {
        const pts = [];
        for (let i = 0; i < 10; i++) {
          const rr = i % 2 === 0 ? 50 : 22;
          const a = -Math.PI / 2 + i * Math.PI / 5;
          pts.push(`${(60 + Math.cos(a) * rr).toFixed(1)},${(62 + Math.sin(a) * rr).toFixed(1)}`);
        }
        return '<polygon points="' + pts.join(" ") + '"/>';
      }
      case "heart":
        return '<path d="M60 104 C 20 78, 12 47, 31 33 C 45 23, 60 35, 60 44 C 60 35, 75 23, 89 33 C 108 47, 100 78, 60 104 Z"/>';
      case "semicircle":
        return '<path d="M13 84 A 47 47 0 0 1 107 84 Z"/>';
      case "rtri":
        return '<polygon points="18,102 18,18 102,102"/>';
      default:
        return '<circle cx="60" cy="60" r="44"/>';
    }
  }

  function shapeSvg(kind, opts = {}) {
    const pal = opts.palette || SHAPE_PALETTES[(opts.colorIdx == null ? 0 : opts.colorIdx) % SHAPE_PALETTES.length];
    const gid = "sg" + (++shapeUid);
    const rot = opts.rotate || 0;
    const transform = rot ? ` transform="rotate(${rot} 60 60)"` : "";
    const geo = shapeGeometry(kind);
    const light = opts.neutral ? "#e0f2fe" : pal[0];
    const dark = opts.neutral ? "#0369a1" : pal[1];
    return (
      `<svg class="shape-svg" viewBox="0 0 120 120" aria-hidden="true" style="transform:scale(${opts.scale || 1})">` +
      `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1">` +
      `<stop offset="0%" stop-color="${light}"/><stop offset="100%" stop-color="${dark}"/>` +
      `</linearGradient></defs>` +
      `<g${transform} fill="url(#${gid})" stroke="${dark}" stroke-width="4.5" stroke-linejoin="round">${geo}</g>` +
      `<g${transform} fill="rgba(255,255,255,0.34)" pointer-events="none">` +
      `<ellipse cx="42" cy="34" rx="13" ry="5.5" transform="rotate(-24 42 34)" opacity="${kind === "triangle" || kind === "rtri" || kind === "diamond" || kind === "star" ? "0.35" : "0.75"}"/>` +
      `</g></svg>`
    );
  }

  /* ============================================================
     공용 UI 헬퍼
     ============================================================ */
  function textOptionBtn(val, emoji, label, cls = "") {
    return `<button type="button" class="opt text-opt ${cls}" data-val="${esc(val)}">` +
      (emoji ? `<span class="opt-emoji" aria-hidden="true">${emoji}</span>` : "") +
      `<b>${esc(label)}</b></button>`;
  }
  function numOptionBtn(val) {
    return `<button type="button" class="opt num-opt" data-val="${esc(val)}"><span>${esc(val)}</span></button>`;
  }
  function bindValueOptions(root, api, correctVal) {
    root.querySelectorAll(".opt[data-val]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (api.locked()) return;
        const ok = String(btn.dataset.val) === String(correctVal);
        if (ok) api.answer(true, btn);
        else api.answer(false, btn, { disableOnWrong: true });
      });
    });
  }

  /* ============================================================
     1. 번쩍 조개 — Subitizing
     ============================================================ */
  function genSubitize(level, lastType) {
    let n;
    let pattern;
    if (level === 1) {
      n = ri(1, 5);
      pattern = Math.random() < 0.7 ? "dice" : "scatter";
    } else if (level === 2) {
      n = ri(3, 10);
      pattern = n > 6 && Math.random() < 0.65 ? "tenframe" : Math.random() < 0.5 ? "dice" : "tenframe";
      if (pattern === "dice" && n > 6) pattern = "tenframe";
    } else {
      n = ri(6, 12);
      pattern = n > 10 ? "double10" : Math.random() < 0.5 ? "scatter" : "tenframe";
    }
    if (lastType === "sub:" + n + ":" + pattern) {
      n = level === 1 ? (n % 5) + 1 : level === 2 ? 3 + ((n - 2) % 8) : 6 + ((n - 5) % 7);
    }
    if (pattern === "dice" && n > 6) pattern = "tenframe";
    if (level === 3 && n <= 10 && pattern === "double10") pattern = "tenframe";
    const maxN = level === 1 ? 6 : 12;
    const minN = level === 1 ? 1 : 1;
    const choices = numOptions(n, minN, maxN, 4);
    const peekMs = (level === 1 ? 2400 : level === 2 ? 2000 : 1700);
    const prompt = level === 1
      ? "점이 번쩍! 몇 개인지 보자마자 골라 보세요."
      : level === 2
        ? "십칸판에 점이 몇 개 있는지 빠르게 알아맞혀 보세요!"
        : "점이 흩어져 있어요! 한눈에 세어 보고 몇 개인지 골라 보세요.";
    return {
      type: "sub:" + n + ":" + pattern,
      kind: "subitize",
      n, pattern, choices, peekMs,
      prompt,
      hint: "점을 하나씩 짚으며 하나, 둘, 셋 세어 보고 같은 숫자를 눌러요. 👀 다시 보기를 눌러도 돼요.",
      sig: "sub:" + n + ":" + pattern + ":" + choices.join(",")
    };
  }

  function dotPatternHtml(q) {
    if (q.pattern === "tenframe" || q.pattern === "double10") {
      const frames = q.n > 10 ? 2 : 1;
      let html = '<div class="tf-wrap">';
      for (let f = 0; f < frames; f++) {
        html += '<div class="tenframe">';
        for (let i = 0; i < 10; i++) {
          const idx = f * 10 + i;
          const filled = idx < q.n;
          html += `<span class="tf-cell${filled ? " filled" : ""}">${filled ? '<i class="tf-dot"></i>' : ""}</span>`;
        }
        html += "</div>";
      }
      html += "</div>";
      return html;
    }
    if (q.pattern === "dice") {
      const layouts = {
        1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8]
      };
      const set = new Set(layouts[q.n] || []);
      let html = '<div class="dice-grid">';
      for (let i = 0; i < 9; i++) {
        html += `<span class="dice-cell${set.has(i) ? " filled" : ""}">${set.has(i) ? '<i class="tf-dot"></i>' : ""}</span>`;
      }
      html += "</div>";
      return html;
    }
    // scatter / array: 4 x 3 격자에서 균형 잡힌 무작위 배치
    const idxs = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    const chosen = new Set(idxs.slice(0, q.n));
    let html = '<div class="scatter-grid">';
    for (let i = 0; i < 12; i++) {
      html += `<span class="scatter-cell${chosen.has(i) ? " filled" : ""}">${chosen.has(i) ? '<i class="tf-dot"></i>' : ""}</span>`;
    }
    html += "</div>";
    return html;
  }

  function renderSubitize(root, q, api) {
    root.innerHTML =
      `<div class="sub-stage">` +
        `<div class="pearl-card" id="dotCard">` +
          `<div class="dot-pattern">${dotPatternHtml(q)}</div>` +
          `<div class="shell-cover" aria-hidden="true"><span class="shell-big">🐚</span><span class="shell-caption">몇 개였을까요?</span></div>` +
        `</div>` +
        `<button type="button" class="peek-btn" id="btnPeek">👀 다시 보기</button>` +
      `</div>` +
      `<div class="option-row num-row">${q.choices.map(numOptionBtn).join("")}</div>`;

    const card = root.querySelector("#dotCard");
    const peekBtn = root.querySelector("#btnPeek");
    let hideTimer = null;
    const wrapPeek = () => {
      const slow = api.slow ? api.slow() : false;
      return Math.round(q.peekMs * (slow ? 1.8 : 1));
    };
    const hideNow = () => {
      card.classList.add("hidden-dots");
      api.sfx("peek");
    };
    hideTimer = api.timer(hideNow, wrapPeek());

    peekBtn.addEventListener("click", () => {
      if (api.locked()) return;
      if (hideTimer) clearTimeout(hideTimer);
      card.classList.remove("hidden-dots");
      api.sfx("peek");
      hideTimer = api.timer(hideNow, Math.round(wrapPeek() * 0.55));
    });

    root.querySelectorAll(".opt[data-val]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (api.locked()) return;
        const ok = Number(btn.dataset.val) === q.n;
        if (ok) {
          if (hideTimer) clearTimeout(hideTimer);
          card.classList.remove("hidden-dots");
          card.classList.add("all-glow");
          api.answer(true, btn);
        } else {
          card.classList.remove("hidden-dots");
          if (hideTimer) clearTimeout(hideTimer);
          hideTimer = api.timer(hideNow, Math.round(wrapPeek() * 0.8));
          api.answer(false, btn, { disableOnWrong: true });
        }
      });
    });
  }

  /* ============================================================
     2. 진주 나눔 접시 — Number Bonds
     ============================================================ */
  function genBonds(level, lastType) {
    let whole, known, interactive;
    if (level === 1) {
      whole = ri(3, 5);
      known = ri(1, whole - 1);
      interactive = "right";
    } else if (level === 2) {
      whole = Math.random() < 0.3 ? 10 : ri(6, 10);
      known = ri(1, whole - 1);
      if (whole === 10 && known > 5) known = 10 - known;
      interactive = "right";
    } else {
      whole = ri(7, 10);
      known = ri(2, whole - 2);
      interactive = Math.random() < 0.5 ? "left" : "right";
    }
    const target = whole - known;
    const sigBase = `bond:${whole}:${known}:${interactive}`;
    if (lastType === sigBase) {
      whole = whole === 10 ? 9 : whole + 1;
      known = known >= whole ? 1 : known;
      interactive = interactive === "left" ? "right" : "left";
    }
    const finalTarget = whole - known;
    const prompt = interactive === "right"
      ? `진주 ${whole}개를 접시 두 개에 나누어 담아요. 한 접시에 ${known}개가 있어요. 다른 접시에는 몇 개를 놓아야 할까요?`
      : `진주 ${whole}개를 접시 두 개에 나누어 담아요. 오른쪽 접시에 ${known}개가 있어요. 왼쪽 접시에는 몇 개를 놓아야 할까요?`;
    return {
      type: "bond",
      kind: "bonds",
      whole, known, interactive, target: finalTarget,
      prompt,
      hint: `전체 ${whole}개에서 이미 놓인 ${known}개를 빼고, 남은 진주를 접시에 하나씩 놓아 세어 보세요.`,
      sig: `bond:${whole}:${known}:${interactive}`
    };
  }

  function renderBonds(root, q, api) {
    const leftPrefilled = q.interactive === "right";
    const leftCount = leftPrefilled ? q.known : 0;
    const rightCount = leftPrefilled ? 0 : q.known;
    const unknownSide = q.interactive;
    const knownPart = q.known;
    let moved = 0;
    const maxMoved = q.whole;

    const pearlHtml = (count) => {
      let s = "";
      for (let i = 0; i < count; i++) s += '<span class="pearl"></span>';
      return s;
    };

    root.innerHTML =
      `<div class="bond-stage">` +
        `<div class="bond-diagram" aria-hidden="true">` +
          `<div class="bond-whole" id="bondWhole">${q.whole}</div>` +
          `<div class="bond-branches"><i></i><i></i></div>` +
          `<div class="bond-parts">` +
            `<div class="bond-part" id="bondPartLeft">${leftPrefilled ? knownPart : "?"}</div>` +
            `<div class="bond-part" id="bondPartRight">${leftPrefilled ? "?" : knownPart}</div>` +
          `</div>` +
        `</div>` +
        `<div class="trays">` +
          `<div class="tray${leftPrefilled ? "" : " interactive"}" id="trayLeft" role="button" tabindex="${leftPrefilled ? "-1" : "0"}" aria-label="왼쪽 접시 진주 ${leftCount}개${leftPrefilled ? "" : ", 눌러서 진주 놓기"}">` +
            `<div class="tray-pearls" id="pearlsLeft">${pearlHtml(leftCount)}</div>` +
            `<div class="tray-label">접시 1 · <b id="cntLeft">${leftCount}</b>개</div>` +
          `</div>` +
          `<div class="tray${leftPrefilled ? " interactive" : ""}" id="trayRight" role="button" tabindex="${leftPrefilled ? "0" : "-1"}" aria-label="오른쪽 접시 진주 ${rightCount}개${leftPrefilled ? ", 눌러서 진주 놓기" : ""}">` +
            `<div class="tray-pearls" id="pearlsRight">${pearlHtml(rightCount)}</div>` +
            `<div class="tray-label">접시 2 · <b id="cntRight">${rightCount}</b>개</div>` +
          `</div>` +
        `</div>` +
        `<div class="bond-controls">` +
          `<button type="button" class="bond-btn add" id="btnAddPearl">＋ 진주 놓기</button>` +
          `<button type="button" class="bond-btn remove" id="btnRemovePearl">↩ 하나 빼기</button>` +
        `</div>` +
        `<div class="confirm-row"><button type="button" class="confirm-btn" id="btnBondConfirm">확인!</button></div>` +
      `</div>`;

    const trayLeft = root.querySelector("#trayLeft");
    const trayRight = root.querySelector("#trayRight");
    const pearlsLeft = root.querySelector("#pearlsLeft");
    const pearlsRight = root.querySelector("#pearlsRight");
    const cntLeft = root.querySelector("#cntLeft");
    const cntRight = root.querySelector("#cntRight");
    const btnAdd = root.querySelector("#btnAddPearl");
    const btnRemove = root.querySelector("#btnRemovePearl");
    const btnConfirm = root.querySelector("#btnBondConfirm");

    function paint() {
      pearlsLeft.innerHTML = pearlHtml(leftPrefilled ? leftCount : moved);
      pearlsRight.innerHTML = pearlHtml(leftPrefilled ? moved : rightCount);
      cntLeft.textContent = String(leftPrefilled ? leftCount : moved);
      cntRight.textContent = String(leftPrefilled ? moved : rightCount);
      btnAdd.disabled = moved >= maxMoved || api.locked();
      btnRemove.disabled = moved <= 0 || api.locked();
    }
    function addPearl() {
      if (api.locked()) return;
      if (moved >= maxMoved) { api.sfx("wrong"); return; }
      moved++;
      api.sfx("place");
      paint();
    }
    function removePearl() {
      if (api.locked()) return;
      if (moved <= 0) return;
      moved--;
      api.sfx("remove");
      paint();
    }
    const activeTray = unknownSide === "right" ? trayRight : trayLeft;
    activeTray.addEventListener("click", addPearl);
    activeTray.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); addPearl(); }
    });
    btnAdd.addEventListener("click", addPearl);
    btnRemove.addEventListener("click", removePearl);

    btnConfirm.addEventListener("click", () => {
      if (api.locked()) return;
      const ok = moved === q.target;
      if (ok) {
        const partEl = unknownSide === "right" ? root.querySelector("#bondPartRight") : root.querySelector("#bondPartLeft");
        partEl.textContent = String(q.target);
        partEl.classList.add("revealed");
        btnAdd.disabled = true;
        btnRemove.disabled = true;
        activeTray.classList.remove("interactive");
        api.answer(true, btnConfirm);
      } else {
        api.answer(false, btnConfirm, { disableOnWrong: false });
      }
    });
    paint();
  }

  /* ============================================================
     3. 무늬 산호 정원 — Patterns
     ============================================================ */
  const PAT_ITEMS = [
    { id: "shell", emoji: "🐚", name: "조개", color: "#fda4af" },
    { id: "flower", emoji: "🌸", name: "꽃", color: "#f0abfc" },
    { id: "star", emoji: "⭐", name: "별", color: "#fde68a" },
    { id: "leaf", emoji: "🍃", name: "잎", color: "#86efac" },
    { id: "coral", emoji: "🪸", name: "산호", color: "#fca5a5" },
    { id: "gem", emoji: "💎", name: "보석", color: "#93c5fd" },
    { id: "moon", emoji: "🌙", name: "달", color: "#fef3c7" },
    { id: "fish", emoji: "🐠", name: "물고기", color: "#fdba74" }
  ];
  function patItem(id) { return PAT_ITEMS.find((p) => p.id === id); }

  function genPatterns(level, lastType) {
    const pools = {
      1: ["AB", "AAB"],
      2: ["ABB", "ABC", "AAB", "AB"],
      3: ["ABC", "AABB", "ABCB", "AABC", "ABC"]
    };
    const codes = {
      AB: ["a", "b"],
      AAB: ["a", "a", "b"],
      ABB: ["a", "b", "b"],
      ABC: ["a", "b", "c"],
      AABB: ["a", "a", "b", "b"],
      ABCB: ["a", "b", "c", "b"],
      AABC: ["a", "a", "b", "c"]
    };
    let code = pick(pools[level]);
    if ("pat:" + code === lastType) code = pick(pools[level]);
    const unitCode = codes[code];
    const needed = [...new Set(unitCode)].length;
    const chosenItems = shuffle(PAT_ITEMS).slice(0, Math.max(needed, 3));
    const map = {};
    [...new Set(unitCode)].forEach((k, i) => { map[k] = chosenItems[i]; });
    const unit = unitCode.map((k) => map[k]);
    const seqLen = unit.length * 2 + 1;
    const blankIndex = seqLen - 1;
    const sequence = [];
    for (let i = 0; i < seqLen; i++) {
      if (i === blankIndex) sequence.push(null);
      else sequence.push(unit[i % unit.length]);
    }
    const correct = unit[0];
    const distractPool = [];
    for (let i = 1; i < unit.length; i++) {
      if (unit[i].id !== correct.id && !distractPool.some((d) => d.id === unit[i].id)) distractPool.push(unit[i]);
    }
    chosenItems.forEach((it) => { if (it.id !== correct.id && !distractPool.some((d) => d.id === it.id)) distractPool.push(it); });
    const distractors = shuffle(distractPool).slice(0, 2);
    const options = shuffle([correct, ...distractors]);
    const prompt = level === 1
      ? "무늬가 반복되는 규칙을 찾아요! 다음에는 무엇이 올까요?"
      : level === 2
        ? "산호 정원의 무늬 규칙을 살펴보고, 다음에 올 무늬를 골라 보세요!"
        : "규칙이 조금 길어졌어요! 반복되는 무늬를 찾아 다음 차례를 골라 보세요.";
    return {
      type: "pat:" + code,
      kind: "patterns",
      code, sequence, blankIndex, correct, options,
      prompt,
      hint: "앞의 무늬가 몇 개씩 같은 순서로 반복되는지 소리 내어 읽어 보세요. 예: 조개, 꽃, 조개, 꽃...",
      sig: "pat:" + code + ":" + unit.map((u) => u.id).join("") + ":" + options.map((o) => o.id).join("")
    };
  }

  function patChip(item, extraCls = "") {
    return `<span class="pat-chip ${extraCls}" style="--chip:${item.color}"><span class="pat-orb">${item.emoji}</span><span class="pat-name">${item.name}</span></span>`;
  }

  function renderPatterns(root, q, api) {
    const strip = q.sequence.map((it, i) => {
      if (!it) return `<span class="pat-slot" id="patBlank" aria-label="빈칸">?</span>`;
      return `<span class="pat-item" aria-label="${it.name}">${it.emoji}</span>`;
    }).join("");
    root.innerHTML =
      `<div class="pattern-stage">` +
        `<div class="pattern-strip" role="group" aria-label="무늬 순서">${strip}</div>` +
        `<div class="pattern-options option-row">` +
          q.options.map((o) => `<button type="button" class="opt pat-opt" data-val="${o.id}" aria-label="${o.name}">${patChip(o)}</button>`).join("") +
        `</div>` +
      `</div>`;
    root.querySelectorAll(".opt[data-val]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (api.locked()) return;
        const id = btn.dataset.val;
        const ok = id === q.correct.id;
        if (ok) {
          const blank = root.querySelector("#patBlank");
          if (blank) {
            blank.classList.add("filled");
            blank.innerHTML = q.correct.emoji;
          }
          api.answer(true, btn);
        } else {
          api.answer(false, btn, { disableOnWrong: true });
        }
      });
    });
  }

  /* ============================================================
     4. 모양 조각 공방 — Shapes & Spatial
     ============================================================ */
  const BASIC_SHAPES = ["circle", "triangle", "square", "rectangle", "oval"];
  const EXT_SHAPES = ["circle", "triangle", "square", "rectangle", "oval", "diamond", "pentagon", "hexagon", "star"];
  const REAL_SHAPES = [
    { emoji: "🕰️", name: "시계", shape: "circle" },
    { emoji: "📘", name: "책", shape: "rectangle" },
    { emoji: "🍕", name: "피자 조각", shape: "triangle" },
    { emoji: "🛞", name: "자동차 바퀴", shape: "circle" },
    { emoji: "🎁", name: "선물 상자", shape: "square" }
  ];
  const COMPOSE_PAIRS = [
    { id: "semi-circle", pieces: [{ kind: "semicircle", rotate: 0 }, { kind: "semicircle", rotate: 180 }], answer: "circle", label: "반원 2개" },
    { id: "rtri-square", pieces: [{ kind: "rtri", rotate: 0 }, { kind: "rtri", rotate: 180 }], answer: "square", label: "세모 2개" },
    { id: "square-rect", pieces: [{ kind: "square", rotate: 0 }, { kind: "square", rotate: 0 }], answer: "rectangle", label: "네모 2개" }
  ];
  const POSITIONS = [
    { id: "above", label: "위", arrow: "⬆️" },
    { id: "below", label: "아래", arrow: "⬇️" },
    { id: "inside", label: "안", arrow: "📦" },
    { id: "left", label: "왼쪽", arrow: "⬅️" },
    { id: "right", label: "오른쪽", arrow: "➡️" }
  ];
  // 무작위 회전/크기로 같은 도형 찾기 (회전 불변)
  const ROTATIONS = [0, 15, 30, 45, 60, 90, 135, 180, -30, -45, -90];

  let posUid = 0;

  function genShapes(level, lastType) {
    if (level === 1) {
      const target = pick(BASIC_SHAPES);
      const others = shuffle(BASIC_SHAPES.filter((s) => s !== target)).slice(0, 3);
      const options = shuffle([target, ...others]).map((kind) => ({
        kind, colorIdx: ri(0, SHAPE_PALETTES.length - 1), rotate: 0, scale: 0.86 + Math.random() * 0.14
      }));
      return {
        type: "shape-find", kind: "shapes", subtask: "find",
        target, options, showPreview: true, prompt: `${SHAPE_LABELS[target]} 모양을 찾아서 눌러 보세요!`,
        hint: `${SHAPE_LABELS[target]}의 생김새를 떠올리며 크기와 색깔이 달라도 같은 모양을 찾아요.`,
        sig: "shape1:" + target + ":" + options.map((o) => o.kind).join("")
      };
    }
    if (level === 2) {
      const target = pick(EXT_SHAPES);
      const similar = {
        circle: ["oval", "hexagon", "pentagon"],
        triangle: ["diamond", "pentagon", "square"],
        square: ["rectangle", "diamond", "pentagon"],
        rectangle: ["square", "oval", "hexagon"],
        oval: ["circle", "diamond", "semicircle"],
        diamond: ["square", "triangle", "pentagon"],
        pentagon: ["hexagon", "triangle", "diamond"],
        hexagon: ["pentagon", "circle", "star"],
        star: ["hexagon", "triangle", "pentagon"]
      }[target];
      const others = shuffle(similar.filter((s) => s !== target && EXT_SHAPES.includes(s))).slice(0, 3);
      while (others.length < 3) {
        const c = pick(EXT_SHAPES);
        if (c !== target && !others.includes(c)) others.push(c);
      }
      const options = shuffle([target, ...others]).map((kind) => ({
        kind, colorIdx: ri(0, SHAPE_PALETTES.length - 1),
        rotate: kind === "circle" ? 0 : pick(ROTATIONS),
        scale: 0.72 + Math.random() * 0.28
      }));
      return {
        type: "shape-find2", kind: "shapes", subtask: "find",
        target, options, showPreview: false,
        prompt: `크기와 방향이 달라도 ${SHAPE_LABELS[target]} 모양을 찾아서 눌러 보세요!`,
        hint: "모양을 돌리거나 크기를 바꿔도 생김새는 그대로예요. 꼭짓점과 변의 모습을 살펴보세요.",
        sig: "shape2:" + target + ":" + options.map((o) => o.kind).join("")
      };
    }
    // level 3: 조각 합치기 / 위치 공간어 / 실생활 도형
    const kinds = ["compose", "position", "reallife"];
    let kind = pick(kinds);
    if (lastType === "shape3:" + kind) kind = kinds[(kinds.indexOf(kind) + 1) % kinds.length];
    if (kind === "compose") {
      const pair = pick(COMPOSE_PAIRS);
      const others = shuffle(EXT_SHAPES.filter((s) => s !== pair.answer)).slice(0, 2);
      const options = shuffle([pair.answer, ...others]);
      return {
        type: "shape3:compose", kind: "shapes", subtask: "compose",
        pair, options,
        prompt: `두 조각을 딱 붙이면 어떤 모양이 될까요?`,
        hint: "두 조각의 곧은 변을 서로 맞대어 본다고 상상해 보세요.",
        sig: "shape3:compose:" + pair.id + ":" + options.join("")
      };
    }
    if (kind === "position") {
      const pos = pick(POSITIONS);
      const opts = shuffle([pos, ...shuffle(POSITIONS.filter((p) => p.id !== pos.id)).slice(0, 3)]);
      return {
        type: "shape3:position", kind: "shapes", subtask: "position",
        pos, options: opts,
        prompt: "반짝이는 별은 상자 어디에 있을까요?",
        hint: "상자의 위, 아래, 안, 왼쪽, 오른쪽을 차례로 떠올려 보세요.",
        sig: "shape3:pos:" + pos.id + ":" + opts.map((o) => o.id).join("")
      };
    }
    const real = pick(REAL_SHAPES);
    const others = shuffle(EXT_SHAPES.filter((s) => s !== real.shape && BASIC_SHAPES.includes(s))).slice(0, 2);
    while (others.length < 2) others.push("star");
    const options = shuffle([real.shape, ...others]).slice(0, 3);
    // 정답이 항상 포함되도록 보장
    if (!options.includes(real.shape)) options[0] = real.shape;
    return {
      type: "shape3:reallife", kind: "shapes", subtask: "reallife",
      real, options: shuffle(options),
      prompt: `${real.emoji} ${real.name}와 같은 모양은 무엇일까요?`,
      hint: `${real.name}의 겉모습을 떠올려 보고 같은 모양을 골라요.`,
      sig: "shape3:real:" + real.shape + ":" + options.join("")
    };
  }

  function positionSceneSvg(posId) {
    const uid = "pst" + (++posUid);
    const coords = {
      above: [170, 46], below: [170, 212], inside: [170, 116], left: [46, 122], right: [294, 122]
    };
    const [sx, sy] = coords[posId] || coords.above;
    const starPts = [];
    for (let i = 0; i < 10; i++) {
      const rr = i % 2 === 0 ? 24 : 10.5;
      const a = -Math.PI / 2 + i * Math.PI / 5;
      starPts.push(`${(sx + Math.cos(a) * rr).toFixed(1)},${(sy + Math.sin(a) * rr).toFixed(1)}`);
    }
    const starSvg =
      `<g class="pos-star">` +
        `<circle cx="${sx}" cy="${sy}" r="34" fill="rgba(255,224,138,0.25)"/>` +
        `<polygon points="${starPts.join(" ")}" fill="url(#${uid}Star)" stroke="#b45309" stroke-width="3" stroke-linejoin="round"/>` +
      `</g>`;
    // 상자: 뒤판 → (안에 있으면 별) → 앞판
    const backPanel = `<rect x="108" y="84" width="124" height="96" rx="10" fill="#3b2a55" stroke="#1e1638" stroke-width="4"/>`;
    const innerShadow = `<rect x="116" y="92" width="108" height="52" rx="6" fill="#231738"/>`;
    const frontPanel =
      `<g>` +
        `<rect x="104" y="128" width="132" height="58" rx="10" fill="#7a523d" stroke="#3a2216" stroke-width="4"/>` +
        `<path d="M112 144h116M112 160h116M112 176h116" stroke="rgba(255,214,170,0.28)" stroke-width="4" stroke-linecap="round"/>` +
        `<rect x="104" y="124" width="132" height="12" rx="6" fill="#a8714f" stroke="#3a2216" stroke-width="3"/>` +
      `</g>`;
    return (
      `<svg class="position-svg" viewBox="0 0 340 240" role="img" aria-label="상자와 별 그림">` +
        `<defs>` +
          `<linearGradient id="${uid}Bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#1b2a5e"/><stop offset="100%" stop-color="#3b4f8f"/></linearGradient>` +
          `<linearGradient id="${uid}Star" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fff3b0"/><stop offset="100%" stop-color="#f59e0b"/></linearGradient>` +
        `</defs>` +
        `<rect x="4" y="4" width="332" height="232" rx="24" fill="url(#${uid}Bg)" stroke="rgba(148,197,255,0.45)" stroke-width="3"/>` +
        `<ellipse cx="170" cy="208" rx="150" ry="18" fill="rgba(8,14,40,0.35)"/>` +
        backPanel + innerShadow +
        (posId === "inside" ? starSvg : "") +
        frontPanel +
        (posId !== "inside" ? starSvg : "") +
      `</svg>`
    );
  }

  function renderShapes(root, q, api) {
    if (q.subtask === "find") {
      const hintChip = q.showPreview
        ? `<span class="target-preview">${shapeSvg(q.target, { neutral: true })}</span>`
        : "";
      root.innerHTML =
        `<div class="shape-target-chip">찾는 모양 <b>${SHAPE_LABELS[q.target]}</b>${hintChip}</div>` +
        `<div class="shape-grid ${q.options.length === 4 ? "four" : "three"}">` +
          q.options.map((o, i) =>
            `<button type="button" class="opt shape-opt" data-i="${i}" aria-label="${SHAPE_LABELS[o.kind]} 모양">` +
              shapeSvg(o.kind, { colorIdx: o.colorIdx, rotate: o.rotate, scale: o.scale }) +
            `</button>`
          ).join("") +
        `</div>`;
      root.querySelectorAll(".shape-opt").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (api.locked()) return;
          const o = q.options[Number(btn.dataset.i)];
          const ok = o.kind === q.target;
          if (ok) api.answer(true, btn);
          else api.answer(false, btn, { disableOnWrong: true });
        });
      });
      return;
    }
    if (q.subtask === "compose") {
      const p = q.pair;
      root.innerHTML =
        `<div class="compose-stage">` +
          `<div class="piece-card">${shapeSvg(p.pieces[0].kind, { colorIdx: 0, rotate: p.pieces[0].rotate })}</div>` +
          `<span class="compose-op">＋</span>` +
          `<div class="piece-card">${shapeSvg(p.pieces[1].kind, { colorIdx: 3, rotate: p.pieces[1].rotate })}</div>` +
          `<span class="compose-op">→</span>` +
          `<div class="piece-card mystery">?</div>` +
        `</div>` +
        `<div class="option-row shape-opts-row">` +
          q.options.map((kind) =>
            `<button type="button" class="opt shape-opt small" data-val="${kind}" aria-label="${SHAPE_LABELS[kind]}">` +
              shapeSvg(kind, { colorIdx: EXT_SHAPES.indexOf(kind) }) +
              `<span class="shape-label">${SHAPE_LABELS[kind]}</span>` +
            `</button>`
          ).join("") +
        `</div>`;
      bindValueOptions(root, api, p.answer);
      return;
    }
    if (q.subtask === "position") {
      root.innerHTML =
        positionSceneSvg(q.pos.id) +
        `<div class="option-row pos-row">` +
          q.options.map((p) => textOptionBtn(p.id, p.arrow, p.label, "pos-opt")).join("") +
        `</div>`;
      bindValueOptions(root, api, q.pos.id);
      return;
    }
    // reallife
    root.innerHTML =
      `<div class="real-object-card"><span class="real-emoji">${q.real.emoji}</span><b>${q.real.name}</b></div>` +
      `<div class="option-row shape-opts-row">` +
        q.options.map((kind) =>
          `<button type="button" class="opt shape-opt small" data-val="${kind}" aria-label="${SHAPE_LABELS[kind]}">` +
            shapeSvg(kind, { colorIdx: ri(0, SHAPE_PALETTES.length - 1) }) +
            `<span class="shape-label">${SHAPE_LABELS[kind]}</span>` +
          `</button>`
        ).join("") +
      `</div>`;
    bindValueOptions(root, api, q.real.shape);
  }

  /* ============================================================
     5. 별빛 측정 실험실 — Measurement
     ============================================================ */
  const WEIGHT_OBJS = [
    { e: "🍉", name: "수박", w: 9 }, { e: "🪶", name: "깃털", w: 1 },
    { e: "🐘", name: "코끼리", w: 10 }, { e: "⚓", name: "닻", w: 8 },
    { e: "🎈", name: "풍선", w: 1 }, { e: "🪨", name: "바위", w: 7 },
    { e: "🍎", name: "사과", w: 4 }, { e: "🐚", name: "조개", w: 2 },
    { e: "🧸", name: "곰인형", w: 5 }, { e: "📚", name: "책더미", w: 6 },
    { e: "🍋", name: "레몬", w: 3 }, { e: "🪵", name: "통나무", w: 8 }
  ];
  const VESSELS = [
    { e: "🥛", name: "컵", cap: 2 }, { e: "🍶", name: "작은 병", cap: 4 },
    { e: "🫙", name: "유리병", cap: 6 }, { e: "🪣", name: "양동이", cap: 8 },
    { e: "🍲", name: "큰 냄비", cap: 10 }, { e: "🥣", name: "작은 그릇", cap: 3 }
  ];
  const RIBBON_COLORS = [
    ["#f9a8d4", "#db2777"], ["#7dd3fc", "#0284c7"], ["#fde68a", "#d97706"], ["#86efac", "#059669"], ["#c4b5fd", "#7c3aed"]
  ];

  function genMeasure(level, lastType) {
    const pools = {
      1: ["len2", "height2", "weight2", "capacity2", "len2", "height2"],
      2: ["unitlen", "balanceEq", "unitlen", "weight2", "capacity2", "balanceEq"],
      3: ["triple", "unitlen", "balanceEq", "triple", "unitlen", "balanceEq"]
    };
    let type = pick(pools[level]);
    if ("measure:" + type === lastType) {
      const p = pools[level].filter((x) => x !== type);
      type = pick(p);
    }
    let q;
    if (type === "len2") {
      const a = ri(2, 7), b = a + ri(1, 3);
      const swap = Math.random() < 0.5;
      const longSide = swap ? "a" : "b";
      const mode = Math.random() < 0.5 ? "long" : "short";
      const lenA = swap ? b : a, lenB = swap ? a : b;
      q = {
        type: "len2", kind: "measure", mode,
        a: { len: lenA, col: pick(RIBBON_COLORS) },
        b: { len: lenB, col: pick(RIBBON_COLORS) },
        correct: mode === "long" ? longSide : (longSide === "a" ? "b" : "a"),
        prompt: mode === "long" ? "두 리본 중에서 더 긴 리본을 눌러 보세요!" : "두 리본 중에서 더 짧은 리본을 눌러 보세요!",
        hint: "두 리본의 한쪽 끝을 나란히 맞추어 보고 반대쪽 끝이 더 멀리 가는 것을 찾아요.",
        sig: `measure:len2:${lenA}:${lenB}:${swap}:${mode}`
      };
    } else if (type === "height2") {
      const a = ri(3, 7), b = a + ri(1, 3);
      const swap = Math.random() < 0.5;
      const tallSide = swap ? "a" : "b";
      const mode = Math.random() < 0.5 ? "tall" : "short";
      q = {
        type: "height2", kind: "measure", mode,
        a: { h: swap ? b : a, col: pick(["#fda4af", "#93c5fd", "#86efac", "#fcd34d"]) },
        b: { h: swap ? a : b, col: pick(["#fda4af", "#93c5fd", "#86efac", "#fcd34d"]) },
        correct: mode === "tall" ? tallSide : (tallSide === "a" ? "b" : "a"),
        prompt: mode === "tall" ? "두 모래성이 더 높은 것을 눌러 보세요!" : "두 모래성이 더 낮은 것을 눌러 보세요!",
        hint: "두 모래성의 바닥을 같은 선에 맞추고 꼭대기가 더 위에 있는 것을 찾아요.",
        sig: `measure:height2:${a}:${b}:${swap}:${mode}`
      };
    } else if (type === "weight2") {
      let A = pick(WEIGHT_OBJS), B = pick(WEIGHT_OBJS);
      let guard = 0;
      while ((A.e === B.e || Math.abs(A.w - B.w) < 2) && guard++ < 30) B = pick(WEIGHT_OBJS);
      const swap = Math.random() < 0.5;
      if (swap) { const t = A; A = B; B = t; }
      const heavy = A.w > B.w ? "a" : "b";
      const mode = Math.random() < 0.5 ? "heavy" : "light";
      q = {
        type: "weight2", kind: "measure", mode,
        a: A, b: B, heavy, correct: mode === "heavy" ? heavy : (heavy === "a" ? "b" : "a"),
        prompt: mode === "heavy" ? "어느 것이 더 무거울까요? 무거운 것을 눌러 보세요!" : "어느 것이 더 가벼울까요? 가벼운 것을 눌러 보세요!",
        hint: "크고 묵직해 보이는 물건일수록 무거워요. 깃털과 풍선은 아주 가벼워요.",
        sig: `measure:weight2:${A.e}:${B.e}:${swap}:${mode}`
      };
    } else if (type === "capacity2") {
      let A = pick(VESSELS), B = pick(VESSELS);
      let guard = 0;
      while ((A.e === B.e || Math.abs(A.cap - B.cap) < 2) && guard++ < 30) B = pick(VESSELS);
      const swap = Math.random() < 0.5;
      if (swap) { const t = A; A = B; B = t; }
      const bigger = A.cap > B.cap ? "a" : "b";
      const mode = Math.random() < 0.5 ? "more" : "less";
      q = {
        type: "capacity2", kind: "measure", mode,
        a: A, b: B, correct: mode === "more" ? bigger : (bigger === "a" ? "b" : "a"),
        prompt: mode === "more" ? "어느 그릇에 물이 더 많이 담길까요?" : "어느 그릇에 물이 더 적게 담길까요?",
        hint: "그릇이 더 넓고 깊을수록 물이 더 많이 담겨요.",
        sig: `measure:cap2:${A.e}:${B.e}:${swap}:${mode}`
      };
    } else if (type === "unitlen") {
      const n = level === 2 ? ri(2, 6) : ri(5, 9);
      const kindName = pick([
        { title: "🧱 다리 블록", ask: "이 다리는 블록 몇 개 길이일까요?", unit: "블록" },
        { title: "🪵 통나무 계단", ask: "이 통나무는 블록 몇 개 길이일까요?", unit: "블록" },
        { title: "🧵 밧줄", ask: "이 밧줄은 블록 몇 개 길이일까요?", unit: "블록" }
      ]);
      const choices = numOptions(n, 1, 12, 4);
      q = {
        type: "unitlen", kind: "measure", n, kindName, choices,
        prompt: kindName.ask,
        hint: "왼쪽부터 블록을 하나, 둘, 셋 짚으며 세어 보고 알맞은 숫자를 골라요.",
        sig: `measure:unitlen:${n}:${kindName.title}`
      };
    } else if (type === "balanceEq") {
      const k = level === 2 ? ri(2, 4) : ri(2, 5);
      const apples = 2;
      const ans = k * apples;
      const choices = numOptions(ans, 1, 16, 4);
      const pair = pick([
        { one: "🍎", oneName: "사과", eq: "🍓", eqName: "딸기" },
        { one: "🍋", oneName: "레몬", eq: "🫐", eqName: "블루베리" },
        { one: "🍊", oneName: "귤", eq: "🍒", eqName: "체리" },
        { one: "🧁", oneName: "컵케이크", eq: "🍬", eqName: "사탕" }
      ]);
      q = {
        type: "balanceEq", kind: "measure", k, apples, ans, choices, pair,
        prompt: `${pair.oneName} 1개는 ${pair.eqName} ${k}개와 무게가 같아요. ${pair.oneName} 2개는 ${pair.eqName} 몇 개와 같을까요?`,
        hint: `${pair.oneName} 1개에 ${pair.eqName} ${k}개가 필요해요. ${pair.oneName} 2개라면 ${pair.eqName}가 두 묶음, 모두 몇 개일까요?`,
        sig: `measure:balance:${pair.one}:${k}`
      };
    } else {
      // triple: 세 막대 중 가장 긴/짧은 것
      const base = [ri(2, 4), ri(5, 6), ri(3, 5)];
      const set = new Set(base);
      while (set.size < 3) set.add(ri(2, 7));
      const lens = shuffle([...set]);
      const maxI = lens.indexOf(Math.max(...lens));
      const minI = lens.indexOf(Math.min(...lens));
      const mode = Math.random() < 0.5 ? "long" : "short";
      const sides = ["a", "b", "c"];
      q = {
        type: "triple", kind: "measure", mode, lens,
        bars: lens.map((len, i) => ({ len, col: RIBBON_COLORS[i % RIBBON_COLORS.length] })),
        correct: sides[mode === "long" ? maxI : minI],
        prompt: mode === "long" ? "블록이 가장 긴 막대를 눌러 보세요!" : "블록이 가장 짧은 막대를 눌러 보세요!",
        hint: "각 막대의 칸을 하나씩 세어 보고 가장 긴(또는 짧은) 막대를 찾아요.",
        sig: `measure:triple:${lens.join("-")}:${mode}`
      };
    }
    return q;
  }

  function renderMeasure(root, q, api) {
    if (q.type === "len2") {
      const ribbonSvg = (len, col) => {
        const w = 64 + len * 25;
        return (
          `<svg class="ribbon-svg" viewBox="0 0 340 120" aria-hidden="true">` +
            `<defs><linearGradient id="rb${len}${col[1].replace("#", "")}" x1="0" y1="0" x2="1" y2="0">` +
              `<stop offset="0%" stop-color="${col[0]}"/><stop offset="100%" stop-color="${col[1]}"/>` +
            `</linearGradient></defs>` +
            `<g stroke="rgba(255,255,255,0.18)" stroke-width="1.5" stroke-dasharray="4 8">` +
              `<path d="M18 96 H322"/><path d="M18 86 V106M322 86 V106"/>` +
            `</g>` +
            `<path d="M18 56 C ${18 + w * 0.3} 34, ${18 + w * 0.6} 78, ${18 + w} 54" fill="none" stroke="rgba(5,10,35,0.45)" stroke-width="30" stroke-linecap="round" opacity="0.4"/>` +
            `<path d="M18 52 C ${18 + w * 0.3} 30, ${18 + w * 0.6} 74, ${18 + w} 50" fill="none" stroke="url(#rb${len}${col[1].replace("#", "")})" stroke-width="26" stroke-linecap="round"/>` +
            `<path d="M18 52 C ${18 + w * 0.3} 30, ${18 + w * 0.6} 74, ${18 + w} 50" fill="none" stroke="rgba(255,255,255,0.5)" stroke-width="5" stroke-linecap="round" stroke-dasharray="12 18" opacity="0.6"/>` +
            `<path d="M${18 + w} 38 L${30 + w} 50 L${18 + w} 62" fill="none" stroke="${col[1]}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>` +
          `</svg>`
        );
      };
      root.innerHTML =
        `<div class="measure-two">` +
          ["a", "b"].map((side) =>
            `<button type="button" class="opt measure-card" data-val="${side}" aria-label="${side === "a" ? "왼쪽" : "오른쪽"} 리본">` +
              ribbonSvg(q[side].len, q[side].col) +
              `<span class="mc-label">${side === "a" ? "왼쪽 리본" : "오른쪽 리본"}</span>` +
            `</button>`
          ).join("") +
        `</div>`;
      bindValueOptions(root, api, q.correct);
      return;
    }
    if (q.type === "height2") {
      const castleSvg = (h, col) => {
        const hp = 44 + h * 11;
        const base = 188;
        const top = base - hp;
        const gid = "cs" + Math.random().toString(36).slice(2, 7);
        return (
          `<svg class="castle-svg" viewBox="0 0 140 200" aria-hidden="true">` +
            `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="0">` +
              `<stop offset="0%" stop-color="${col}"/><stop offset="100%" stop-color="#ffffff" stop-opacity="0.55"/>` +
            `</linearGradient></defs>` +
            `<ellipse cx="70" cy="${base + 6}" rx="52" ry="10" fill="rgba(6,12,40,0.4)"/>` +
            `<rect x="36" y="${top}" width="68" height="${hp}" rx="8" fill="url(#${gid})" stroke="rgba(10,20,50,0.5)" stroke-width="3"/>` +
            `<path d="M36 ${top + 2} l8 -10 l8 10 l9 -10 l9 10 l9 -10 l9 10 l8 -10 l8 10" fill="${col}" stroke="rgba(10,20,50,0.5)" stroke-width="2.5" stroke-linejoin="round"/>` +
            `<rect x="61" y="${top + 34}" width="18" height="26" rx="9" fill="rgba(20,32,70,0.55)"/>` +
            `<rect x="60" y="${base - 34}" width="20" height="34" rx="9" fill="rgba(20,32,70,0.5)"/>` +
            `<path d="M70 ${top - 8} V${top - 30}" stroke="#fff7e6" stroke-width="3" stroke-linecap="round"/>` +
            `<path d="M70 ${top - 30} l20 6 l-20 7 z" fill="#ff7a7a"/>` +
          `</svg>`
        );
      };
      root.innerHTML =
        `<div class="measure-two">` +
          ["a", "b"].map((side) =>
            `<button type="button" class="opt measure-card" data-val="${side}" aria-label="${side === "a" ? "왼쪽" : "오른쪽"} 모래성">` +
              castleSvg(q[side].h, q[side].col) +
              `<span class="mc-label">${side === "a" ? "왼쪽 모래성" : "오른쪽 모래성"}</span>` +
            `</button>`
          ).join("") +
        `</div>`;
      bindValueOptions(root, api, q.correct);
      return;
    }
    if (q.type === "weight2") {
      root.innerHTML =
        `<div class="scale-stage">` +
          `<div class="scale-stand"></div>` +
          `<div class="scale-beam" id="scaleBeam">` +
            `<span class="scale-pan left"><span>${q.a.e}</span></span>` +
            `<span class="scale-pan right"><span>${q.b.e}</span></span>` +
          `</div>` +
        `</div>` +
        `<div class="measure-two">` +
          ["a", "b"].map((side) =>
            `<button type="button" class="opt measure-card weight-card" data-val="${side}">` +
              `<span class="wc-emoji">${q[side].e}</span><span class="mc-label">${q[side].name}</span>` +
            `</button>`
          ).join("") +
        `</div>`;
      const beam = root.querySelector("#scaleBeam");
      root.querySelectorAll(".opt[data-val]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (api.locked()) return;
          const deg = q.heavy === "a" ? -9 : 9;
          beam.style.transform = `rotate(${deg}deg)`;
          const ok = btn.dataset.val === q.correct;
          if (ok) api.answer(true, btn);
          else api.answer(false, btn, { disableOnWrong: true });
        });
      });
      return;
    }
    if (q.type === "capacity2") {
      const vesselHtml = (v) => {
        const w = 54 + v.cap * 7;
        const h = 52 + v.cap * 9;
        return (
          `<span class="vessel" style="width:${w}px;height:${h}px">` +
            `<span class="vessel-water" style="height:68%"></span>` +
            `<span class="vessel-shine"></span>` +
          `</span>`
        );
      };
      root.innerHTML =
        `<div class="measure-two">` +
          ["a", "b"].map((side) =>
            `<button type="button" class="opt measure-card vessel-card" data-val="${side}">` +
              vesselHtml(q[side]) +
              `<span class="mc-label">${q[side].e} ${q[side].name}</span>` +
            `</button>`
          ).join("") +
        `</div>`;
      bindValueOptions(root, api, q.correct);
      return;
    }
    if (q.type === "unitlen") {
      let blocks = "";
      for (let i = 0; i < q.n; i++) blocks += `<span class="unit-block" style="--i:${i}"></span>`;
      root.innerHTML =
        `<div class="unit-stage">` +
          `<div class="unit-title">${q.kindName.title}</div>` +
          `<div class="unit-rope" aria-label="길이를 재는 막대">` +
            `<div class="unit-strip">${blocks}</div>` +
          `</div>` +
          `<div class="unit-question">블록 <b>?</b>개 길이</div>` +
        `</div>` +
        `<div class="option-row num-row">${q.choices.map(numOptionBtn).join("")}</div>`;
      bindValueOptions(root, api, q.n);
      return;
    }
    if (q.type === "balanceEq") {
      const p = q.pair;
      let eqIcons = "";
      for (let i = 0; i < q.k; i++) eqIcons += `<span class="eq-icon">${p.eq}</span>`;
      root.innerHTML =
        `<div class="eq-stage">` +
          `<div class="eq-row">` +
            `<div class="eq-group"><span class="eq-icon big">${p.one}</span></div>` +
            `<span class="eq-symbol">=</span>` +
            `<div class="eq-group wrap">${eqIcons}</div>` +
          `</div>` +
          `<div class="eq-rule"><span>1개 = ${p.eqName} ${q.k}개</span></div>` +
          `<div class="eq-row question">` +
            `<div class="eq-group"><span class="eq-icon big">${p.one}</span><span class="eq-icon big">${p.one}</span></div>` +
            `<span class="eq-symbol">=</span>` +
            `<div class="eq-group mystery"><span class="eq-unknown">?</span><span class="eq-q-label">${p.eqName} 몇 개?</span></div>` +
          `</div>` +
        `</div>` +
        `<div class="option-row num-row">${q.choices.map(numOptionBtn).join("")}</div>`;
      bindValueOptions(root, api, q.ans);
      return;
    }
    // triple
    root.innerHTML =
      `<div class="triple-stage">` +
        q.bars.map((bar, i) => {
          const side = ["a", "b", "c"][i];
          let cells = "";
          for (let c = 0; c < bar.len; c++) cells += `<span class="unit-block" style="--i:${c}"></span>`;
          return (
            `<button type="button" class="opt bar-card" data-val="${side}" aria-label="${side.toUpperCase()} 막대">` +
              `<span class="bar-letter">${side.toUpperCase()}</span>` +
              `<span class="bar-strip">${cells}</span>` +
            `</button>`
          );
        }).join("") +
      `</div>`;
    bindValueOptions(root, api, q.correct);
  }

  /* ============================================================
     6. 이야기 수 지도 — Graphs, Word Problems, Ordinal
     ============================================================ */
  const GRAPH_CATS = [
    { e: "🐚", n: "조개" }, { e: "⭐", n: "별" }, { e: "🐠", n: "물고기" },
    { e: "🍎", n: "사과" }, { e: "🍋", n: "레몬" }, { e: "🌸", n: "꽃" },
    { e: "🦀", n: "게" }, { e: "🍇", n: "포도" }, { e: "🧁", n: "컵케이크" }
  ];
  const STORY_ITEMS = [
    { e: "🐦", n: "갈매기", c: "마리" }, { e: "🐟", n: "물고기", c: "마리" },
    { e: "🐚", n: "조개", c: "개" }, { e: "🦀", n: "게", c: "마리" },
    { e: "🌸", n: "꽃", c: "송이" }, { e: "⛵", n: "배", c: "척" },
    { e: "🍎", n: "사과", c: "개" }, { e: "⭐", n: "별", c: "개" },
    { e: "🐢", n: "거북이", c: "마리" }, { e: "🧁", n: "컵케이크", c: "개" }
  ];
  const ORD_ANIMALS = [
    { e: "🐰", n: "토끼" }, { e: "🐢", n: "거북이" }, { e: "🦀", n: "게" },
    { e: "🐧", n: "펭귄" }, { e: "🐬", n: "돌고래" }, { e: "🦊", n: "여우" },
    { e: "🐻", n: "곰" }, { e: "🐸", n: "개구리" }, { e: "🐙", n: "문어" }
  ];

  function makeGraphQuestion(level, askOverride) {
    const cats = shuffle(GRAPH_CATS).slice(0, 3);
    const maxC = level === 1 ? 5 : level === 2 ? 6 : 7;
    let counts;
    let guard = 0;
    do {
      counts = cats.map(() => ri(level === 1 ? 1 : 2, maxC));
      guard++;
    } while (guard < 40 && new Set(counts).size < 3);
    if (new Set(counts).size < 3) counts = [2, 4, 6];
    const total = counts.reduce((a, b) => a + b, 0);
    const askPool = level === 1 ? ["most", "least", "count"]
      : level === 2 ? ["most", "least", "count", "more", "total"]
        : ["more", "less", "total", "count", "most"];
    let ask = askOverride === "simple" ? pick(["most", "least", "count"]) : pick(askPool);
    if (ask === "total" && total > 15) ask = "count";
    const data = cats.map((c, i) => ({ emoji: c.e, name: c.n, count: counts[i] }));
    const sorted = data.slice().sort((a, b) => a.count - b.count);
    let prompt, correct, options, optionKind;

    if (ask === "most" || ask === "least") {
      const targetCat = ask === "most" ? sorted[2] : sorted[0];
      correct = targetCat.name;
      optionKind = "category";
      prompt = ask === "most" ? "그래프에서 가장 많은 것은 무엇일까요?" : "그래프에서 가장 적은 것은 무엇일까요?";
      options = data.map((d) => ({ val: d.name, emoji: d.emoji, label: d.name }));
    } else if (ask === "count") {
      const target = pick(data);
      correct = target.count;
      optionKind = "number";
      prompt = `${target.emoji} ${target.name}은 모두 몇 개일까요?`;
      const maxAns = Math.max(7, target.count + 3);
      options = numOptions(correct, 1, maxAns, 4);
    } else if (ask === "total") {
      correct = total;
      optionKind = "number";
      prompt = "그래프에 있는 것을 모두 합하면 몇 개일까요?";
      options = numOptions(correct, 1, Math.max(10, total + 3), 4);
    } else {
      let big = sorted[2], small = sorted[0];
      const a = pick(data), b = pick(data.filter((d) => d.name !== a.name));
      if (ask === "more" && a.count < b.count) { const t = a; big = b; small = a; }
      if (ask === "more" && a.count === b.count) { return makeGraphQuestion(level, "count"); }
      if (a.count === b.count) return makeGraphQuestion(level, "count");
      const diff = Math.abs(a.count - b.count);
      const first = ask === "more" ? (a.count > b.count ? a : b) : (a.count < b.count ? a : b);
      const second = first === a ? b : a;
      correct = diff;
      optionKind = "number";
      prompt = `${first.emoji} ${first.name}은 ${second.emoji} ${second.name}보다 몇 개 더 ${ask === "more" ? "많을까요?" : "적을까요?"}`;
      options = numOptions(correct, 1, Math.max(5, diff + 3), 4);
    }
    return {
      type: "story:graph:" + ask,
      kind: "stories", subtask: "graph",
      data, ask, optionKind, prompt, options, correct,
      hint: "그래프의 아이콘을 하나씩 짝지어 세어 보고, 묻는 것을 확인해요.",
      sig: `story:graph:${ask}:${data.map((d) => d.name + d.count).join(",")}:${correct}`
    };
  }

  function makeWordQuestion(level) {
    const item = pick(STORY_ITEMS);
    let op = Math.random() < 0.5 ? "add" : "sub";
    if (level === 3 && Math.random() < 0.3) op = "missing";
    let a, b, sum, prompt, ans;

    if (op === "add") {
      if (level === 1) { a = ri(1, 3); b = ri(1, Math.min(3, 5 - a)); if (b < 1) { a = 2; b = 1; } }
      else if (level === 2) { a = ri(2, 6); b = ri(1, Math.min(5, 10 - a)); if (b < 1) b = 1; }
      else { a = ri(6, 13); b = ri(Math.max(2, 11 - a), Math.min(8, 20 - a)); }
      sum = a + b;
      ans = sum;
      prompt = `바다에 ${item.e} ${item.n} ${a}${item.c}가 있었어요. ${item.e} ${item.n} ${b}${item.c}가 더 놀러 왔어요. 모두 몇 ${item.c}일까요?`;
    } else if (op === "sub") {
      if (level === 1) { sum = ri(3, 5); b = ri(1, sum - 1); }
      else if (level === 2) { sum = ri(5, 10); b = ri(1, sum - 2); }
      else { sum = ri(10, 18); b = ri(2, sum - 3); }
      a = sum;
      ans = sum - b;
      prompt = `등대 앞에 ${item.e} ${item.n} ${a}${item.c}가 있었어요. 그중 ${b}${item.c}가 집으로 돌아갔어요. 남은 ${item.e} ${item.n}은 몇 ${item.c}일까요?`;
    } else {
      a = ri(3, 7);
      const add = ri(2, 6);
      sum = a + add;
      b = add;
      ans = add;
      prompt = `${item.e} ${item.n} ${a}${item.c}가 있었어요. 친구가 몇 ${item.c} 더 와서 모두 ${sum}${item.c}가 되었어요. 친구는 몇 ${item.c} 왔을까요?`;
    }
    const choices = numOptions(ans, 0, Math.max(ans + 4, sum + 2), 4);
    return {
      type: "story:word:" + op,
      kind: "stories", subtask: "word",
      op, a, b, sum, ans, item, choices, prompt,
      hint: op === "add" ? "두 무리를 합쳐요. 그림 속 아이콘을 모두 세어 보세요." : op === "sub" ? "돌아간 아이콘을 빼고 남은 것만 세어 보세요." : `전체 ${sum}${item.c}에서 처음 있던 ${a}${item.c}를 빼면 친구가 온 수를 알 수 있어요.`,
      sig: `story:word:${op}:${item.e}:${a}:${b}:${sum}`
    };
  }

  function makeOrdinalQuestion(level) {
    const line = shuffle(ORD_ANIMALS).slice(0, 5);
    const variant = Math.random() < 0.5 ? "findAnimal" : "findPos";
    if (variant === "findAnimal") {
      const pos = ri(1, 5);
      const correct = line[pos - 1];
      const distract = shuffle(line.filter((x) => x.e !== correct.e)).slice(0, 3);
      const options = shuffle([correct, ...distract]).map((x) => ({ val: x.e, emoji: x.e, label: x.n }));
      return {
        type: "story:ord:animal",
        kind: "stories", subtask: "ordinal", variant, line, focusIdx: -1, pos,
        prompt: `왼쪽에서 ${pos}번째에 있는 동물은 무엇일까요?`,
        hint: "맨 왼쪽부터 하나, 둘, 셋 세며 손가락으로 짚어 보세요.",
        optionKind: "category", options, correct: correct.e,
        sig: `story:ord:a:${line.map((x) => x.e).join("")}:${pos}`
      };
    }
    const idx = ri(0, 4);
    const focus = line[idx];
    const optNums = numOptions(idx + 1, 1, 5, 4);
    return {
      type: "story:ord:pos",
      kind: "stories", subtask: "ordinal", variant, line, focusIdx: idx, pos: idx + 1,
      prompt: `반짝이는 ${focus.e} ${focus.n}은 왼쪽에서 몇 번째일까요?`,
      hint: "맨 왼쪽부터 하나씩 세어 반짝이는 동물이 몇 번째인지 찾아요.",
      optionKind: "number", options: optNums, correct: idx + 1,
      sig: `story:ord:p:${line.map((x) => x.e).join("")}:${idx}`
    };
  }

  function genStories(level, lastType) {
    let subtask;
    if (level === 1) subtask = pick(["graph", "word", "graph", "word", "ordinal"]);
    else if (level === 2) subtask = pick(["graph", "word", "ordinal", "graph", "word"]);
    else subtask = pick(["graph", "word", "ordinal", "word", "graph"]);
    if (lastType && lastType.startsWith("story:" + subtask) && Math.random() < 0.7) {
      subtask = subtask === "graph" ? "word" : subtask === "word" ? "ordinal" : "graph";
    }
    if (subtask === "graph") {
      const q = makeGraphQuestion(level);
      return q;
    }
    if (subtask === "word") return makeWordQuestion(level);
    return makeOrdinalQuestion(level);
  }

  function renderStories(root, q, api) {
    if (q.subtask === "graph") {
      const maxCount = Math.max(...q.data.map((d) => d.count));
      const rows = q.data.map((d) => {
        let icons = "";
        for (let i = 0; i < d.count; i++) icons += `<span class="picto-icon" style="--d:${i}">${d.emoji}</span>`;
        return (
          `<div class="picto-row">` +
            `<div class="picto-cat"><span class="picto-cat-emoji">${d.emoji}</span><span>${d.name}</span></div>` +
            `<div class="picto-cells">${icons}</div>` +
          `</div>`
        );
      }).join("");
      let optsHtml = "";
      if (q.optionKind === "category") {
        optsHtml = q.options.map((o) => textOptionBtn(o.val, o.emoji, o.label)).join("");
      } else {
        optsHtml = q.options.map(numOptionBtn).join("");
      }
      root.innerHTML =
        `<div class="picto-card" role="img" aria-label="그림그래프">` +
          `<div class="picto-title">🌠 항구 친구들이 모은 것</div>` +
          rows +
        `</div>` +
        `<div class="option-row${q.optionKind === "category" ? " text-row" : " num-row"}">${optsHtml}</div>`;
      bindValueOptions(root, api, q.correct);
      return;
    }
    if (q.subtask === "word") {
      const it = q.item;
      let visual = "";
      if (q.op === "add") {
        let g1 = "", g2 = "";
        for (let i = 0; i < q.a; i++) g1 += `<span class="story-icon">${it.e}</span>`;
        for (let i = 0; i < q.b; i++) g2 += `<span class="story-icon">${it.e}</span>`;
        visual =
          `<div class="story-stage">` +
            `<div class="story-group"><div class="story-icons">${g1}</div><span class="story-tag">${q.a}${it.c}</span></div>` +
            `<span class="story-op">＋</span>` +
            `<div class="story-group"><div class="story-icons">${g2}</div><span class="story-tag">${q.b}${it.c}</span></div>` +
            `<span class="story-op">＝</span>` +
            `<div class="story-group mystery"><span class="story-unknown">?</span></div>` +
          `</div>`;
      } else if (q.op === "sub") {
        let all = "";
        for (let i = 0; i < q.sum; i++) {
          const leaving = i >= q.a - q.b;
          all += `<span class="story-icon${leaving ? " leaving" : ""}">${it.e}</span>`;
        }
        visual =
          `<div class="story-stage column">` +
            `<div class="story-group wide"><div class="story-icons">${all}</div>` +
              `<span class="story-tag">처음 ${q.a}${it.c} · 돌아간 ${q.b}${it.c} (흐린 것)</span></div>` +
            `<div class="story-eq">남은 ${it.n} ＝ <span class="story-unknown inline">?</span></div>` +
          `</div>`;
      } else {
        let g1 = "", total = "";
        for (let i = 0; i < q.a; i++) g1 += `<span class="story-icon">${it.e}</span>`;
        for (let i = 0; i < q.sum; i++) total += `<span class="story-icon">${it.e}</span>`;
        visual =
          `<div class="story-stage">` +
            `<div class="story-group"><div class="story-icons">${g1}</div><span class="story-tag">${q.a}${it.c}</span></div>` +
            `<span class="story-op">＋</span>` +
            `<div class="story-group mystery"><span class="story-unknown">?</span><span class="story-tag">친구</span></div>` +
            `<span class="story-op">＝</span>` +
            `<div class="story-group"><div class="story-icons">${total}</div><span class="story-tag">모두 ${q.sum}${it.c}</span></div>` +
          `</div>`;
      }
      root.innerHTML = visual +
        `<div class="option-row num-row">${q.choices.map(numOptionBtn).join("")}</div>`;
      bindValueOptions(root, api, q.ans);
      return;
    }
    // ordinal
    const items = q.line.map((animal, i) =>
      `<div class="ord-animal${q.focusIdx === i ? " focus" : ""}">` +
        (q.focusIdx === i ? '<span class="ord-crown">✨</span>' : "") +
        `<span class="ord-emoji">${animal.e}</span>` +
        `<span class="ord-name">${animal.n}</span>` +
      `</div>`
    ).join("");
    let optsHtml = "";
    if (q.optionKind === "category") {
      optsHtml = q.options.map((o) => textOptionBtn(o.val, o.emoji, o.label)).join("");
    } else {
      optsHtml = q.options.map((v) => `<button type="button" class="opt num-opt small" data-val="${v}"><span>${v}</span></button>`).join("");
    }
    root.innerHTML =
      `<div class="ordinal-stage">` +
        `<div class="ordinal-direction"><span>왼쪽</span><span class="ord-arrow">→</span><span>오른쪽</span></div>` +
        `<div class="ordinal-line">${items}</div>` +
      `</div>` +
      `<div class="option-row${q.optionKind === "category" ? " text-row" : " num-row"}">${optsHtml}</div>`;
    bindValueOptions(root, api, q.correct);
  }

  /* ============================================================
     세션 팩토리
     ============================================================ */
  const GENERATORS = {
    subitize: genSubitize,
    bonds: genBonds,
    patterns: genPatterns,
    shapes: genShapes,
    measure: genMeasure,
    stories: genStories
  };
  const RENDERERS = {
    subitize: renderSubitize,
    bonds: renderBonds,
    patterns: renderPatterns,
    shapes: renderShapes,
    measure: renderMeasure,
    stories: renderStories
  };

  function createSession(stationId, level) {
    const used = new Set();
    let lastType = "";
    const gen = GENERATORS[stationId];
    return {
      next() {
        for (let tries = 0; tries < 60; tries++) {
          const q = gen(level, lastType);
          const sig = q.sig || (q.prompt + ":" + tries);
          if (!used.has(sig)) {
            used.add(sig);
            lastType = q.type || "";
            return q;
          }
        }
        const q = gen(level, "");
        lastType = q.type || "";
        return q;
      }
    };
  }

  function render(stationId, q, api) {
    const fn = RENDERERS[stationId];
    if (fn) fn(api.root, q, api);
  }

  return { createSession, render, SHAPE_LABELS };
})();
