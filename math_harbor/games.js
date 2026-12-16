"use strict";

/* ============================================================
   수빛 항구 — 6개 코스믹 AAA 수 감각 미니게임 엔진
   1) subitize  번쩍 조개        — 5/10틀 구조화 서비타이징 & 별빛 버블 캐치
   2) bonds     진주 나눔 접시   — 보존 법칙 진주 투척 & 10의 친구 저울
   3) patterns  무늬 산호 정원   — 음악 시퀀서 산호 레일 & 마디 브리지
   4) shapes    모양 조각 공방   — 홀로그램 탱그램 용접 & 별빛 드론 위치 조종
   5) measure   별빛 측정 실험실 — 끝선 레이저 정렬·물리 천칭·물약 붓기·블록 다리
   6) stories   이야기 수 지도   — 인터랙티브 그래프·동화 시뮬레이터·퍼레이드 서수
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
     공용 SVG — 도형 세트 & 속성 메타
     ============================================================ */
  const SHAPE_LABELS = {
    circle: "동그라미", triangle: "세모", square: "네모", rectangle: "긴 네모",
    oval: "타원", diamond: "마름모", pentagon: "오각형", hexagon: "육각형",
    star: "별", heart: "하트", semicircle: "반원", rtri: "직각삼각형", house: "집 모양"
  };
  const SHAPE_ATTRS = {
    circle: "둥근 곡선 · 꼭짓점 0개",
    oval: "길쭉한 둥근 곡선 · 꼭짓점 0개",
    triangle: "곧은 변 3개 · 꼭짓점 3개",
    rtri: "직각이 있는 변 3개 · 꼭짓점 3개",
    square: "똑같은 길이 변 4개 · 꼭짓점 4개",
    rectangle: "마주 보는 변이 같은 네모 · 꼭짓점 4개",
    diamond: "기울어진 네 변 · 꼭짓점 4개",
    pentagon: "곧은 변 5개 · 꼭짓점 5개",
    hexagon: "곧은 변 6개 · 꼭짓점 6개",
    star: "반짝이는 뾰족한 팔 5개",
    semicircle: "반으로 자른 동그라미",
    house: "세모 지붕 + 네모 집"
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
      case "oval": return '<ellipse cx="60" cy="60" rx="48" ry="31"/>';
      case "triangle": return '<polygon points="60,14 104,100 16,100"/>';
      case "square": return '<rect x="18" y="18" width="84" height="84" rx="10"/>';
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
      case "house":
        return '<polygon points="60,12 106,52 94,52 94,104 26,104 26,52 14,52"/>';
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
    const isGhost = Boolean(opts.ghost);
    if (isGhost) {
      return (
        `<svg class="shape-svg ghost" viewBox="0 0 120 120" aria-hidden="true">` +
        `<g${transform} fill="rgba(125,211,252,0.1)" stroke="#7dd3fc" stroke-width="3.5" stroke-dasharray="7 5" stroke-linejoin="round">${geo}</g>` +
        `</svg>`
      );
    }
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
     1. 번쩍 조개 — 구조화 서비타이징 + 별빛 버블 캐치
     ============================================================ */
  function genSubitize(level, lastType) {
    let n, pattern;
    if (level === 1) {
      n = ri(1, 5);
      pattern = n <= 5 && Math.random() < 0.72 ? "dice" : "pair5";
    } else if (level === 2) {
      n = ri(3, 10);
      pattern = n <= 6 && Math.random() < 0.35 ? "dice" : "tenframe";
    } else {
      n = ri(6, 12);
      if (n > 10) pattern = Math.random() < 0.7 ? "double10" : "grouped";
      else pattern = Math.random() < 0.55 ? "grouped" : "tenframe";
    }
    if (lastType === "sub:" + n + ":" + pattern) {
      n = level === 1 ? (n % 5) + 1 : level === 2 ? 3 + ((n - 2) % 8) : 6 + ((n - 5) % 7);
    }
    if (pattern === "dice" && n > 6) pattern = "tenframe";
    if (level === 3 && n <= 10 && pattern === "double10") pattern = "grouped";
    const maxN = level === 1 ? 6 : 12;
    const choices = numOptions(n, 1, maxN, 4);
    const peekMs = level === 1 ? 2500 : level === 2 ? 2200 : 1950;
    const anchor = n > 10 ? 10 : n > 5 ? 5 : n;
    const rem = n - anchor;
    const groupHint = n > 5 ? `${anchor}개 묶음과 ${rem}개! 합쳐서 몇 개일까요?` : "한눈에 쏙! 몇 개인지 바로 알아맞혀 보세요.";
    const prompt = level === 1
      ? "조개가 열릴 때 진주가 몇 개인지 보고, 맞는 버블을 터뜨려요!"
      : level === 2
        ? "노란 5칸과 파란 칸을 함께 보고 몇 개인지 빠르게 맞혀 보세요!"
        : "묶음 진주를 보고 한눈에 개수를 찾아 별빛 버블을 터뜨려요!";
    return {
      type: "sub:" + n + ":" + pattern,
      kind: "subitize",
      n, pattern, choices, peekMs, anchor, rem,
      prompt,
      hint: `${groupHint} 👀 다시 보기를 눌러 5개씩 묶어 세어 보세요.`,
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
          const grp = idx < 5 ? "g1" : idx < 10 ? "g2" : "g3";
          html += `<span class="tf-cell${filled ? " filled " + grp : ""}" data-idx="${idx}">${filled ? '<i class="tf-dot"></i>' : ""}</span>`;
        }
        html += "</div>";
      }
      html += "</div>";
      return html;
    }
    if (q.pattern === "dice") {
      const layouts = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
      const set = new Set(layouts[q.n] || []);
      let html = '<div class="dice-grid">';
      for (let i = 0; i < 9; i++) {
        html += `<span class="dice-cell${set.has(i) ? " filled g1" : ""}" data-idx="${i}">${set.has(i) ? '<i class="tf-dot"></i>' : ""}</span>`;
      }
      html += "</div>";
      return html;
    }
    if (q.pattern === "pair5") {
      let html = '<div class="pair-grid">';
      for (let i = 0; i < 6; i++) {
        const filled = i < q.n;
        html += `<span class="tf-cell${filled ? " filled g1" : ""}" data-idx="${i}">${filled ? '<i class="tf-dot"></i>' : ""}</span>`;
      }
      html += "</div>";
      return html;
    }
    // grouped: 구조화된 두 묶음 (예: 5 + rem 또는 10 + rem)
    const a = q.anchor;
    const b = q.rem;
    const renderGroup = (cnt, cls, offset) => {
      let s = `<div class="sub-cluster ${cls}">`;
      for (let i = 0; i < cnt; i++) {
        s += `<span class="tf-cell filled ${cls}" data-idx="${offset + i}"><i class="tf-dot"></i></span>`;
      }
      return s + "</div>";
    };
    return `<div class="grouped-wrap">${renderGroup(a, "g1", 0)}<span class="grp-plus">＋</span>${renderGroup(b, "g2", a)}</div>`;
  }

  function renderSubitize(root, q, api) {
    const r = 46;
    const circ = (2 * Math.PI * r).toFixed(1);
    root.innerHTML =
      `<div class="sub-stage">` +
        `<div class="clam-arena">` +
          `<svg class="clam-timer-ring" viewBox="0 0 110 110" aria-hidden="true">` +
            `<circle cx="55" cy="55" r="${r}" fill="none" stroke="rgba(125,211,252,0.16)" stroke-width="6"/>` +
            `<circle id="clamRing" cx="55" cy="55" r="${r}" fill="none" stroke="#5eead4" stroke-width="6" stroke-linecap="round" stroke-dasharray="${circ}" stroke-dashoffset="0" transform="rotate(-90 55 55)"/>` +
          `</svg>` +
          `<div class="pearl-card" id="dotCard">` +
            `<div class="clam-halo" aria-hidden="true"></div>` +
            `<div class="dot-pattern">${dotPatternHtml(q)}</div>` +
            `<div class="shell-cover" aria-hidden="true">` +
              `<div class="shell-svg-wrap">` +
                `<svg viewBox="0 0 120 90" width="84" height="64"><defs><linearGradient id="shG" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#a5f3fc"/><stop offset="100%" stop-color="#0e7490"/></linearGradient></defs><path d="M12 64 C12 22, 108 22, 108 64 Q85 78 60 78 Q35 78 12 64 Z" fill="url(#shG)" stroke="#ecfeff" stroke-width="3"/><path d="M60 28 V76 M38 34 L48 74 M82 34 L72 74 M22 48 L36 70 M98 48 L84 70" stroke="rgba(255,255,255,0.45)" stroke-width="2.5" stroke-linecap="round"/></svg>` +
              `</div>` +
              `<span class="shell-caption">몇 개였을까요?</span>` +
            `</div>` +
            `<div class="sub-reveal-eq" id="subRevealEq" hidden></div>` +
          `</div>` +
        `</div>` +
        `<button type="button" class="peek-btn" id="btnPeek">👀 다시 보기</button>` +
      `</div>` +
      `<div class="option-row bubble-row">` +
        q.choices.map((v, i) => `<button type="button" class="opt num-opt bubble-opt" data-val="${v}" style="--bi:${i}"><span>${v}</span></button>`).join("") +
      `</div>`;

    const card = root.querySelector("#dotCard");
    const peekBtn = root.querySelector("#btnPeek");
    const ring = root.querySelector("#clamRing");
    const revealEq = root.querySelector("#subRevealEq");
    let hideTimer = null;
    const wrapPeek = () => Math.round(q.peekMs * (api.slow && api.slow() ? 1.8 : 1));

    function startCountdown(ms) {
      if (ring) {
        ring.style.transition = "none";
        ring.style.strokeDashoffset = "0";
        requestAnimationFrame(() => {
          ring.style.transition = `stroke-dashoffset ${ms}ms linear`;
          ring.style.strokeDashoffset = circ;
        });
      }
      api.sfx("clamOpen");
      hideTimer = api.timer(() => {
        card.classList.add("hidden-dots");
        api.sfx("clamClose");
      }, ms);
    }
    startCountdown(wrapPeek());

    peekBtn.addEventListener("click", () => {
      if (api.locked()) return;
      if (hideTimer) clearTimeout(hideTimer);
      card.classList.remove("hidden-dots");
      startCountdown(Math.round(wrapPeek() * 0.72));
    });

    root.querySelectorAll(".opt[data-val]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (api.locked()) return;
        const ok = Number(btn.dataset.val) === q.n;
        if (ok) {
          if (hideTimer) clearTimeout(hideTimer);
          card.classList.remove("hidden-dots");
          card.classList.add("all-glow");
          if (revealEq) {
            revealEq.hidden = false;
            revealEq.textContent = q.n > 5 ? `${q.anchor} ＋ ${q.rem} ＝ ${q.n}!` : `모두 ${q.n}개!`;
          }
          // 진주를 1~n 순서대로 반짝이며 카운트 음계 재생
          const cells = [...card.querySelectorAll(".tf-cell.filled, .dice-cell.filled")];
          cells.slice(0, Math.min(cells.length, 10)).forEach((c, idx) => {
            api.timer(() => {
              c.classList.add("pop-lit");
              api.sfx("count", { step: idx + 1 });
            }, idx * 75);
          });
          api.answer(true, btn);
        } else {
          card.classList.remove("hidden-dots");
          if (hideTimer) clearTimeout(hideTimer);
          startCountdown(Math.round(wrapPeek() * 0.9));
          api.answer(false, btn, { disableOnWrong: true });
        }
      });
    });
  }

  /* ============================================================
     2. 진주 나눔 접시 — 보존 법칙 드래그 투척 + 10의 친구 저울
     ============================================================ */
  function genBonds(level, lastType) {
    let whole, known, interactive, mode = "fill";
    if (level === 1) {
      whole = ri(3, 5);
      known = ri(1, whole - 1);
      interactive = "right";
    } else if (level === 2) {
      whole = Math.random() < 0.55 ? 10 : ri(6, 9);
      known = ri(1, whole - 1);
      interactive = "right";
    } else {
      whole = ri(6, 10);
      if (Math.random() < 0.35) {
        mode = "open";
        known = 0;
        interactive = "both";
      } else {
        known = ri(2, whole - 2);
        interactive = Math.random() < 0.5 ? "left" : "right";
      }
    }
    const sigBase = `bond:${mode}:${whole}:${known}:${interactive}`;
    if (lastType === sigBase) {
      whole = whole === 10 ? 8 : whole + 1;
      known = mode === "open" ? 0 : Math.min(known, whole - 1);
    }
    const finalTarget = mode === "open" ? whole : whole - known;
    const prompt = mode === "open"
      ? `진주 ${whole}개를 두 접시에 모두 나누어 담아요! (한 접시에 1개 이상씩)`
      : interactive === "right"
        ? `진주 ${whole}개를 나누어 담아요. 왼쪽에 ${known}개가 있으니 오른쪽 접시에는 몇 개일까요?`
        : `진주 ${whole}개를 나누어 담아요. 오른쪽에 ${known}개가 있으니 왼쪽 접시에는 몇 개일까요?`;
    return {
      type: "bond",
      kind: "bonds",
      mode, whole, known, interactive, target: finalTarget,
      prompt,
      hint: mode === "open"
        ? `두 접시의 진주를 합쳐서 꼭 ${whole}개가 되게 놓아 보세요. 예: 1개와 ${whole - 1}개!`
        : `전체 ${whole}개 막대에서 빈 칸만큼 진주를 끌어다 놓아 보세요! (${whole} - ${known} = ${finalTarget})`,
      sig: `bond:${mode}:${whole}:${known}:${interactive}`
    };
  }

  function renderBonds(root, q, api) {
    const isOpen = q.mode === "open";
    const leftFixed = !isOpen && q.interactive === "right";
    const rightFixed = !isOpen && q.interactive === "left";
    let leftCount = leftFixed ? q.known : 0;
    let rightCount = rightFixed ? q.known : 0;

    const pearlHtml = (count, cls = "") => {
      let s = "";
      for (let i = 0; i < count; i++) s += `<span class="pearl ${cls}" style="--pi:${i}"></span>`;
      return s;
    };

    root.innerHTML =
      `<div class="bond-stage">` +
        `<div class="bond-top-row">` +
          `<div class="bond-diagram" aria-hidden="true">` +
            `<div class="bond-whole" id="bondWhole">${q.whole}</div>` +
            `<div class="bond-branches"><i></i><i></i></div>` +
            `<div class="bond-parts">` +
              `<div class="bond-part${leftFixed ? " fixed" : ""}" id="bondPartLeft">${leftFixed ? q.known : leftCount}</div>` +
              `<div class="bond-part${rightFixed ? " fixed" : ""}" id="bondPartRight">${rightFixed ? q.known : rightCount}</div>` +
            `</div>` +
          `</div>` +
          `<div class="bond-meter-card" aria-label="전체 개수 막대">` +
            `<div class="bm-head"><span>전체 <b>${q.whole}</b>개</span><span id="bmStatus"></span></div>` +
            `<div class="bm-slots" id="bmSlots"></div>` +
            `<div class="pearl-pool" id="pearlPool" title="진주를 접시로 끌어 놓으세요">` +
              `<span class="pool-pearl" id="dragPearl" draggable="false" aria-hidden="true"></span>` +
              `<span class="pool-txt">✨ 진주를 눌러 담거나 접시로 끌어 보세요!</span>` +
            `</div>` +
          `</div>` +
        `</div>` +
        `<div class="trays">` +
          `<div class="tray${leftFixed ? " locked" : " interactive"}" id="trayLeft" role="button" tabindex="${leftFixed ? "-1" : "0"}" aria-label="왼쪽 접시 진주 ${leftCount}개">` +
            `<div class="tray-pearls" id="pearlsLeft">${pearlHtml(leftCount, "gold")}</div>` +
            `<div class="tray-label">접시 1 · <b id="cntLeft">${leftCount}</b>개</div>` +
            (!leftFixed ? `<div class="tray-mini-btns"><button type="button" class="tmb" data-side="left" data-op="-1" aria-label="왼쪽 진주 하나 빼기">−</button><button type="button" class="tmb plus" data-side="left" data-op="1" aria-label="왼쪽 진주 하나 놓기">＋</button></div>` : `<span class="tray-lock-badge">고정 ${q.known}개</span>`) +
          `</div>` +
          `<div class="tray${rightFixed ? " locked" : " interactive"}" id="trayRight" role="button" tabindex="${rightFixed ? "-1" : "0"}" aria-label="오른쪽 접시 진주 ${rightCount}개">` +
            `<div class="tray-pearls" id="pearlsRight">${pearlHtml(rightCount, "gold")}</div>` +
            `<div class="tray-label">접시 2 · <b id="cntRight">${rightCount}</b>개</div>` +
            (!rightFixed ? `<div class="tray-mini-btns"><button type="button" class="tmb" data-side="right" data-op="-1" aria-label="오른쪽 진주 하나 빼기">−</button><button type="button" class="tmb plus" data-side="right" data-op="1" aria-label="오른쪽 진주 하나 놓기">＋</button></div>` : `<span class="tray-lock-badge">고정 ${q.known}개</span>`) +
          `</div>` +
        `</div>` +
        `<div class="confirm-row"><button type="button" class="confirm-btn" id="btnBondConfirm">⚖️ 개수 확인!</button></div>` +
      `</div>`;

    const trayLeft = root.querySelector("#trayLeft");
    const trayRight = root.querySelector("#trayRight");
    const pearlsLeft = root.querySelector("#pearlsLeft");
    const pearlsRight = root.querySelector("#pearlsRight");
    const cntLeft = root.querySelector("#cntLeft");
    const cntRight = root.querySelector("#cntRight");
    const partLeft = root.querySelector("#bondPartLeft");
    const partRight = root.querySelector("#bondPartRight");
    const bmSlots = root.querySelector("#bmSlots");
    const bmStatus = root.querySelector("#bmStatus");
    const dragPearl = root.querySelector("#dragPearl");
    const btnConfirm = root.querySelector("#btnBondConfirm");

    function paint() {
      pearlsLeft.innerHTML = pearlHtml(leftCount, leftFixed ? "gold" : "cyan");
      pearlsRight.innerHTML = pearlHtml(rightCount, rightFixed ? "gold" : "cyan");
      cntLeft.textContent = String(leftCount);
      cntRight.textContent = String(rightCount);
      partLeft.textContent = String(leftCount);
      partRight.textContent = String(rightCount);

      const sum = leftCount + rightCount;
      let slots = "";
      const totalSlots = Math.max(q.whole, sum);
      for (let i = 0; i < totalSlots; i++) {
        let cls = "bm-slot";
        if (i >= q.whole) cls += " over";
        else if (i < leftCount) cls += leftFixed ? " gold" : " cyan";
        else if (i < sum) cls += rightFixed ? " gold" : " mint";
        slots += `<span class="${cls}"></span>`;
      }
      bmSlots.innerHTML = slots;
      if (sum === q.whole && (!isOpen || (leftCount >= 1 && rightCount >= 1))) {
        bmStatus.innerHTML = `<b class="ok">✨ 딱 ${q.whole}개 맞았어요!</b>`;
      } else if (isOpen && sum === q.whole && (leftCount === 0 || rightCount === 0)) {
        bmStatus.innerHTML = `<b class="over">한 접시가 비었어요! 양쪽 모두 1개 이상 놓아요</b>`;
      } else if (sum > q.whole) {
        bmStatus.innerHTML = `<b class="over">앗, ${sum - q.whole}개 넘쳤어요!</b>`;
      } else {
        bmStatus.innerHTML = `<span>${q.whole - sum}개 더 필요해요</span>`;
      }
    }

    function changeSide(side, delta) {
      if (api.locked()) return;
      if (side === "left" && !leftFixed) {
        const next = leftCount + delta;
        if (next < 0 || next > q.whole + 2) return;
        leftCount = next;
      } else if (side === "right" && !rightFixed) {
        const next = rightCount + delta;
        if (next < 0 || next > q.whole + 2) return;
        rightCount = next;
      } else return;
      if (delta > 0) api.sfx("count", { step: Math.min(12, leftCount + rightCount) });
      else api.sfx("remove");
      paint();
    }

    root.querySelectorAll(".tmb").forEach((b) => {
      b.addEventListener("click", (e) => {
        e.stopPropagation();
        changeSide(b.dataset.side, Number(b.dataset.op));
      });
    });
    if (!leftFixed) trayLeft.addEventListener("click", () => changeSide("left", 1));
    if (!rightFixed) trayRight.addEventListener("click", () => changeSide("right", 1));

    // 드래그 투척 지원
    if (dragPearl) {
      let dragging = false, ghost = null;
      dragPearl.addEventListener("pointerdown", (e) => {
        if (api.locked()) return;
        e.preventDefault();
        dragging = true;
        api.sfx("grab");
        ghost = document.createElement("span");
        ghost.className = "pearl-ghost";
        ghost.style.left = e.clientX + "px";
        ghost.style.top = e.clientY + "px";
        document.body.appendChild(ghost);
      });
      const onMove = (e) => {
        if (!dragging || !ghost) return;
        ghost.style.left = e.clientX + "px";
        ghost.style.top = e.clientY + "px";
      };
      const onUp = (e) => {
        if (!dragging) return;
        dragging = false;
        if (ghost) { ghost.remove(); ghost = null; }
        const rL = trayLeft.getBoundingClientRect();
        const rR = trayRight.getBoundingClientRect();
        const inL = e.clientX >= rL.left && e.clientX <= rL.right && e.clientY >= rL.top && e.clientY <= rL.bottom;
        const inR = e.clientX >= rR.left && e.clientX <= rR.right && e.clientY >= rR.top && e.clientY <= rR.bottom;
        if (inL && !leftFixed) changeSide("left", 1);
        else if (inR && !rightFixed) changeSide("right", 1);
        else if (!isOpen) changeSide(q.interactive, 1);
      };
      window.addEventListener("pointermove", onMove, { passive: true });
      window.addEventListener("pointerup", onUp, { passive: true });
    }

    btnConfirm.addEventListener("click", () => {
      if (api.locked()) return;
      const sum = leftCount + rightCount;
      const ok = isOpen
        ? (sum === q.whole && leftCount >= 1 && rightCount >= 1)
        : (sum === q.whole && (q.interactive === "right" ? rightCount === q.target : leftCount === q.target));
      if (ok) {
        partLeft.classList.add("revealed");
        partRight.classList.add("revealed");
        api.sfx("balance");
        api.answer(true, btnConfirm);
      } else {
        api.answer(false, btnConfirm, { disableOnWrong: false });
      }
    });
    paint();
  }

  /* ============================================================
     3. 무늬 산호 정원 — 음악 시퀀서 + 무작위 빈칸/2칸 다리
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

  function genPatterns(level, lastType) {
    const pools = {
      1: ["AB", "AAB"],
      2: ["ABB", "ABC", "AAB", "AB"],
      3: ["ABC", "AABB", "ABCB", "AABC"]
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
    const uniqueKeys = [...new Set(unitCode)];
    const chosenItems = shuffle(PAT_ITEMS).slice(0, Math.max(uniqueKeys.length, 3));
    const map = {};
    uniqueKeys.forEach((k, i) => { map[k] = chosenItems[i]; });
    const unit = unitCode.map((k) => map[k]);
    const noteMap = {};
    uniqueKeys.forEach((k, i) => { noteMap[map[k].id] = i * 2; });

    // 2단계·3단계는 앞·중간·끝 다양하게 빈칸 출제 (항상 unit[0]만 답이 되는 문제 해결!)
    const doubleBlank = level === 3 && Math.random() < 0.4;
    const seqLen = doubleBlank ? unit.length * 2 + 2 : Math.max(6, unit.length * 2 + ri(1, unit.length));
    const blankIndices = doubleBlank
      ? [seqLen - 2, seqLen - 1]
      : [ri(unit.length, seqLen - 1)];

    const sequence = [];
    for (let i = 0; i < seqLen; i++) {
      sequence.push(blankIndices.includes(i) ? null : unit[i % unit.length]);
    }
    const answers = blankIndices.map((idx) => unit[idx % unit.length]);
    const correct = answers[0];
    const pool = [...unit, ...chosenItems].filter((v, i, arr) => arr.findIndex((x) => x.id === v.id) === i);
    const options = shuffle(pool).slice(0, 3);
    answers.forEach((ans) => {
      if (!options.some((o) => o.id === ans.id)) options[options.length - 1] = ans;
    });
    const finalOptions = shuffle(options);

    const prompt = doubleBlank
      ? "산호 다리에 빈칸이 2개 있어요! 규칙에 맞게 차례대로 2개를 놓아 보세요."
      : level === 1
        ? "리듬에 맞춰 반복되는 무늬 규칙을 찾고, 반짝이는 ? 칸을 채워요!"
        : "몇 개씩 같은 무늬가 반복될까요? 규칙을 찾아 ? 칸에 들어갈 무늬를 골라요!";
    return {
      type: "pat:" + code,
      kind: "patterns",
      code, unitLen: unit.length, sequence, blankIndices, answers, correct, options: finalOptions, noteMap, doubleBlank,
      prompt,
      hint: `앞에서부터 ${unit.length}개(${unit.map((u) => u.name).join("·")})가 하나의 규칙 마디예요. 소리 내어 읽어 보세요!`,
      sig: "pat:" + code + ":" + blankIndices.join("-") + ":" + unit.map((u) => u.id).join("")
    };
  }

  function patChip(item, extraCls = "") {
    return `<span class="pat-chip ${extraCls}" style="--chip:${item.color}"><span class="pat-orb">${item.emoji}</span><span class="pat-name">${item.name}</span></span>`;
  }

  function renderPatterns(root, q, api) {
    let fillPos = 0;
    const filled = [];
    const strip = q.sequence.map((it, i) => {
      const cycleGroup = Math.floor(i / q.unitLen) % 2;
      if (!it) {
        const bIdx = q.blankIndices.indexOf(i);
        return `<span class="pat-slot${bIdx === 0 ? " active" : ""}" data-bidx="${bIdx}" id="patBlank${bIdx}" aria-label="빈칸 ${bIdx + 1}">?</span>`;
      }
      return `<span class="pat-item grp${cycleGroup}" data-id="${it.id}" aria-label="${it.name}">${it.emoji}</span>`;
    }).join("");

    root.innerHTML =
      `<div class="pattern-stage">` +
        `<div class="pat-toolbar">` +
          `<button type="button" class="mini-btn pat-play-btn" id="btnPlayRhythm">🎵 리듬 듣기</button>` +
          `<span class="pat-unit-badge" id="patUnitBadge">규칙 마디: ${q.unitLen}개씩 반복</span>` +
        `</div>` +
        `<div class="pattern-strip" id="patStrip" role="group" aria-label="무늬 순서">${strip}</div>` +
        `<div class="pattern-options option-row">` +
          q.options.map((o) => `<button type="button" class="opt pat-opt" data-val="${o.id}" aria-label="${o.name}">${patChip(o)}</button>`).join("") +
        `</div>` +
      `</div>`;

    const stripEls = [...root.querySelectorAll("#patStrip > span")];
    function playRhythm(showBrackets) {
      if (showBrackets) root.querySelector("#patStrip").classList.add("show-brackets");
      stripEls.forEach((el, i) => {
        api.timer(() => {
          el.classList.add("pulse");
          api.timer(() => el.classList.remove("pulse"), 260);
          const id = el.dataset.id;
          if (id && q.noteMap[id] != null) api.sfx("note", { idx: q.noteMap[id] });
          else api.sfx("tick");
        }, i * (api.slow && api.slow() ? 320 : 220));
      });
    }

    root.querySelector("#btnPlayRhythm").addEventListener("click", () => {
      if (api.locked()) return;
      playRhythm(true);
    });
    api.timer(() => playRhythm(false), 360);

    root.querySelectorAll(".opt[data-val]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (api.locked()) return;
        const id = btn.dataset.val;
        const expected = q.answers[fillPos];
        const ok = id === expected.id;
        if (ok) {
          const slot = root.querySelector(`#patBlank${fillPos}`);
          if (slot) {
            slot.classList.remove("active");
            slot.classList.add("filled");
            slot.dataset.id = expected.id;
            slot.innerHTML = expected.emoji;
          }
          filled.push(expected);
          fillPos++;
          if (fillPos < q.answers.length) {
            api.sfx("count", { step: fillPos + 2 });
            const nextSlot = root.querySelector(`#patBlank${fillPos}`);
            if (nextSlot) nextSlot.classList.add("active");
            return;
          }
          root.querySelector("#patStrip").classList.add("show-brackets");
          api.answer(true, btn);
        } else {
          api.answer(false, btn, { disableOnWrong: !q.doubleBlank });
        }
      });
    });
  }

  /* ============================================================
     4. 모양 조각 공방 — 속성 탐험 · 다중 회전 캐치 · 탱그램 용접 · 드론
     ============================================================ */
  const BASIC_SHAPES = ["circle", "triangle", "square", "rectangle", "oval"];
  const EXT_SHAPES = ["circle", "triangle", "square", "rectangle", "oval", "diamond", "pentagon", "hexagon", "star"];
  const REAL_SHAPES = [
    { emoji: "🕰️", name: "벽시계", shape: "circle" },
    { emoji: "📘", name: "동화책", shape: "rectangle" },
    { emoji: "🍕", name: "피자 조각", shape: "triangle" },
    { emoji: "🛞", name: "자동차 바퀴", shape: "circle" },
    { emoji: "🎁", name: "선물 상자", shape: "square" },
    { emoji: "🍉", name: "수박 조각", shape: "triangle" }
  ];
  const COMPOSE_PAIRS = [
    { id: "semi-circle", pieces: [{ kind: "semicircle", rotate: 0 }, { kind: "semicircle", rotate: 180 }], answer: "circle", label: "반원 2개" },
    { id: "rtri-square", pieces: [{ kind: "rtri", rotate: 0 }, { kind: "rtri", rotate: 180 }], answer: "square", label: "직각삼각형 2개" },
    { id: "square-rect", pieces: [{ kind: "square", rotate: 0 }, { kind: "square", rotate: 0 }], answer: "rectangle", label: "네모 2개" },
    { id: "tri-sq-house", pieces: [{ kind: "triangle", rotate: 0 }, { kind: "square", rotate: 0 }], answer: "house", label: "세모 + 네모" }
  ];
  const POSITIONS = [
    { id: "above", label: "위", arrow: "⬆️" },
    { id: "below", label: "아래", arrow: "⬇️" },
    { id: "inside", label: "안", arrow: "📦" },
    { id: "left", label: "왼쪽", arrow: "⬅️" },
    { id: "right", label: "오른쪽", arrow: "➡️" }
  ];
  const ROTATIONS = [0, 20, 35, 45, 70, 90, 135, 180, -30, -45, -90];
  let posUid = 0;

  function genShapes(level, lastType) {
    if (level === 1) {
      const target = pick(BASIC_SHAPES);
      const others = shuffle(BASIC_SHAPES.filter((s) => s !== target)).slice(0, 3);
      const options = shuffle([target, ...others]).map((kind) => ({
        kind, colorIdx: ri(0, SHAPE_PALETTES.length - 1), rotate: 0, scale: 0.86 + Math.random() * 0.14
      }));
      return {
        type: "shape-find", kind: "shapes", subtask: "find", multi: 1,
        target, options, showPreview: true,
        prompt: `${SHAPE_LABELS[target]} 모양을 찾아서 눌러 보세요!`,
        hint: `${SHAPE_LABELS[target]}는 ${SHAPE_ATTRS[target]}예요.`,
        sig: "shape1:" + target + ":" + options.map((o) => o.kind).join("")
      };
    }
    if (level === 2) {
      const target = pick(EXT_SHAPES);
      const multi = Math.random() < 0.45 ? 2 : 1;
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
      const distractors = shuffle(similar.filter((s) => s !== target && EXT_SHAPES.includes(s))).slice(0, multi === 2 ? 2 : 3);
      while (distractors.length < (multi === 2 ? 2 : 3)) {
        const c = pick(EXT_SHAPES);
        if (c !== target && !distractors.includes(c)) distractors.push(c);
      }
      const raw = multi === 2 ? [target, target, ...distractors] : [target, ...distractors];
      const options = shuffle(raw).map((kind, idx) => ({
        kind,
        colorIdx: (ri(0, SHAPE_PALETTES.length - 1) + idx * 2) % SHAPE_PALETTES.length,
        rotate: kind === "circle" ? 0 : pick(ROTATIONS),
        scale: 0.72 + Math.random() * 0.28
      }));
      return {
        type: "shape-find2:" + multi, kind: "shapes", subtask: "find", multi,
        target, options, showPreview: false,
        prompt: multi === 2
          ? `크기와 방향이 달라도 같은 ${SHAPE_LABELS[target]} 2개를 모두 찾아 잡아요!`
          : `돌아가고 크기가 달라졌어요! ${SHAPE_LABELS[target]} 모양을 찾아 눌러 보세요.`,
        hint: `${SHAPE_LABELS[target]}는 ${SHAPE_ATTRS[target]}! 돌리거나 작아져도 변하지 않아요.`,
        sig: `shape2:${multi}:${target}:${options.map((o) => o.kind).join("")}`
      };
    }
    // level 3
    const kinds = ["compose", "pos_pilot", "position", "reallife"];
    let kind = pick(kinds);
    if (lastType === "shape3:" + kind) kind = kinds[(kinds.indexOf(kind) + 1) % kinds.length];
    if (kind === "compose") {
      const pair = pick(COMPOSE_PAIRS);
      const pool = [...EXT_SHAPES, "house"].filter((s) => s !== pair.answer);
      const others = shuffle(pool).slice(0, 2);
      const options = shuffle([pair.answer, ...others]);
      return {
        type: "shape3:compose", kind: "shapes", subtask: "compose",
        pair, options,
        prompt: `조각 2개를 눌러 설계도에 합친 뒤, 어떤 모양이 되었는지 골라요!`,
        hint: "두 조각을 먼저 눌러 설계도에 딱 붙여 보고 완성된 모양을 골라요.",
        sig: "shape3:compose:" + pair.id + ":" + options.join("")
      };
    }
    if (kind === "pos_pilot" || kind === "position") {
      const pos = pick(POSITIONS);
      const opts = shuffle([pos, ...shuffle(POSITIONS.filter((p) => p.id !== pos.id)).slice(0, 3)]);
      const pilot = kind === "pos_pilot";
      return {
        type: "shape3:" + kind, kind: "shapes", subtask: pilot ? "pos_pilot" : "position",
        pos, options: opts,
        prompt: pilot
          ? `반짝이는 별빛 드론을 상자 「${pos.label}」으로 날려 보내세요!`
          : "반짝이는 별은 상자 어디에 있을까요?",
        hint: "상자의 위, 아래, 안, 왼쪽, 오른쪽 위치를 잘 살펴보세요.",
        sig: `shape3:${kind}:${pos.id}:${opts.map((o) => o.id).join("")}`
      };
    }
    const real = pick(REAL_SHAPES);
    const others = shuffle(BASIC_SHAPES.filter((s) => s !== real.shape)).slice(0, 2);
    const options = shuffle([real.shape, ...others]);
    return {
      type: "shape3:reallife", kind: "shapes", subtask: "reallife",
      real, options,
      prompt: `${real.emoji} ${real.name}와 같은 모양은 무엇일까요?`,
      hint: `${real.name}의 테두리 모양을 따라가며 꼭짓점이 몇 개인지 세어 보세요.`,
      sig: "shape3:real:" + real.name + ":" + options.join("")
    };
  }

  function positionSceneSvg(posId, interactive = false) {
    const uid = "pst" + (++posUid);
    const coords = {
      above: [170, 46], below: [170, 212], inside: [170, 116], left: [48, 124], right: [292, 124]
    };
    const [sx, sy] = coords[posId] || coords.above;
    const starPts = [];
    for (let i = 0; i < 10; i++) {
      const rr = i % 2 === 0 ? 22 : 9.5;
      const a = -Math.PI / 2 + i * Math.PI / 5;
      starPts.push(`${(sx + Math.cos(a) * rr).toFixed(1)},${(sy + Math.sin(a) * rr).toFixed(1)}`);
    }
    const starSvg = interactive ? "" : (
      `<g class="pos-star">` +
        `<circle cx="${sx}" cy="${sy}" r="32" fill="rgba(255,224,138,0.28)"/>` +
        `<polygon points="${starPts.join(" ")}" fill="url(#${uid}Star)" stroke="#b45309" stroke-width="3" stroke-linejoin="round"/>` +
      `</g>`
    );
    const backPanel = `<rect x="108" y="84" width="124" height="96" rx="10" fill="#3b2a55" stroke="#1e1638" stroke-width="4"/>`;
    const innerShadow = `<rect x="116" y="92" width="108" height="52" rx="6" fill="#231738"/>`;
    const frontPanel =
      `<g>` +
        `<rect x="104" y="128" width="132" height="58" rx="10" fill="#7a523d" stroke="#3a2216" stroke-width="4"/>` +
        `<path d="M112 144h116M112 160h116M112 176h116" stroke="rgba(255,214,170,0.28)" stroke-width="4" stroke-linecap="round"/>` +
        `<rect x="104" y="124" width="132" height="12" rx="6" fill="#a8714f" stroke="#3a2216" stroke-width="3"/>` +
      `</g>`;
    const zones = interactive
      ? POSITIONS.map((p) => {
          const [zx, zy] = coords[p.id];
          return (
            `<g class="pos-zone" data-pos="${p.id}" role="button" tabindex="0" aria-label="상자 ${p.label}">` +
              `<circle cx="${zx}" cy="${zy}" r="28" fill="rgba(125,211,252,0.16)" stroke="#7dd3fc" stroke-width="2.5" stroke-dasharray="5 4"/>` +
              `<text x="${zx}" y="${zy + 5}" text-anchor="middle" font-size="18" fill="#e0f2fe" font-weight="800">✦</text>` +
            `</g>`
          );
        }).join("")
      : "";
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
        zones +
      `</svg>`
    );
  }

  function renderShapes(root, q, api) {
    if (q.subtask === "find") {
      const hintChip = q.showPreview ? `<span class="target-preview">${shapeSvg(q.target, { neutral: true })}</span>` : "";
      let caught = 0;
      root.innerHTML =
        `<div class="shape-target-chip">찾는 모양 <b>${SHAPE_LABELS[q.target]}</b>${hintChip}` +
          (q.multi > 1 ? `<span class="multi-badge" id="multiBadge">0 / ${q.multi}</span>` : "") +
        `</div>` +
        `<div class="shape-grid ${q.options.length === 4 ? "four" : "three"}">` +
          q.options.map((o, i) =>
            `<button type="button" class="opt shape-opt" data-i="${i}" aria-label="${SHAPE_LABELS[o.kind]} 모양">` +
              shapeSvg(o.kind, { colorIdx: o.colorIdx, rotate: o.rotate, scale: o.scale }) +
            `</button>`
          ).join("") +
        `</div>` +
        `<div class="shape-attr-toast" id="shapeAttrToast" hidden></div>`;
      const attrToast = root.querySelector("#shapeAttrToast");
      const multiBadge = root.querySelector("#multiBadge");
      root.querySelectorAll(".shape-opt").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (api.locked() || btn.classList.contains("caught")) return;
          const o = q.options[Number(btn.dataset.i)];
          const ok = o.kind === q.target;
          if (ok) {
            caught++;
            btn.classList.add("caught", "correct");
            if (multiBadge) multiBadge.textContent = `${caught} / ${q.multi}`;
            if (attrToast) {
              attrToast.hidden = false;
              attrToast.textContent = `✨ ${SHAPE_LABELS[q.target]}: ${SHAPE_ATTRS[q.target]}`;
            }
            if (caught < q.multi) {
              api.sfx("weld");
              return;
            }
            api.sfx("weld");
            api.answer(true, btn);
          } else {
            api.answer(false, btn, { disableOnWrong: true });
          }
        });
      });
      return;
    }
    if (q.subtask === "compose") {
      const p = q.pair;
      let welded = [false, false];
      root.innerHTML =
        `<div class="compose-forge">` +
          `<div class="forge-pieces">` +
            `<button type="button" class="piece-card interactive" data-piece="0" aria-label="첫 번째 조각 붙이기">${shapeSvg(p.pieces[0].kind, { colorIdx: 0, rotate: p.pieces[0].rotate })}<span class="pc-tap">눌러서 붙이기</span></button>` +
            `<span class="compose-op">＋</span>` +
            `<button type="button" class="piece-card interactive" data-piece="1" aria-label="두 번째 조각 붙이기">${shapeSvg(p.pieces[1].kind, { colorIdx: 3, rotate: p.pieces[1].rotate })}<span class="pc-tap">눌러서 붙이기</span></button>` +
          `</div>` +
          `<span class="compose-op">→</span>` +
          `<div class="forge-blueprint" id="forgeBlueprint">` +
            `<div class="bp-ghost">${shapeSvg(p.answer, { ghost: true })}</div>` +
            `<div class="bp-assembled" id="bpAssembled" hidden>${shapeSvg(p.answer, { colorIdx: 2 })}</div>` +
            `<span class="bp-status" id="bpStatus">조각 0 / 2 합체</span>` +
          `</div>` +
        `</div>` +
        `<div class="option-row shape-opts-row">` +
          q.options.map((kind) =>
            `<button type="button" class="opt shape-opt small" data-val="${kind}" aria-label="${SHAPE_LABELS[kind]}">` +
              shapeSvg(kind, { colorIdx: Math.max(0, EXT_SHAPES.indexOf(kind)) }) +
              `<span class="shape-label">${SHAPE_LABELS[kind]}</span>` +
            `</button>`
          ).join("") +
        `</div>`;

      const bpStatus = root.querySelector("#bpStatus");
      const bpAssembled = root.querySelector("#bpAssembled");
      root.querySelectorAll(".piece-card[data-piece]").forEach((card) => {
        card.addEventListener("click", () => {
          if (api.locked()) return;
          const idx = Number(card.dataset.piece);
          if (welded[idx]) return;
          welded[idx] = true;
          card.classList.add("welded");
          api.sfx("weld");
          const cnt = (welded[0] ? 1 : 0) + (welded[1] ? 1 : 0);
          bpStatus.textContent = cnt === 2 ? "✨ 합체 완료! 아래에서 이름을 골라요" : `조각 ${cnt} / 2 합체`;
          if (cnt === 2 && bpAssembled) {
            bpAssembled.hidden = false;
            bpAssembled.classList.add("pop-in");
          }
        });
      });
      bindValueOptions(root, api, p.answer);
      return;
    }
    if (q.subtask === "pos_pilot") {
      root.innerHTML =
        `<div class="pilot-badge">🌟 목표 위치: <b>${q.pos.arrow} 상자 ${q.pos.label}</b></div>` +
        positionSceneSvg(q.pos.id, true);
      root.querySelectorAll(".pos-zone[data-pos]").forEach((zone) => {
        const trigger = () => {
          if (api.locked()) return;
          const ok = zone.dataset.pos === q.pos.id;
          if (ok) {
            zone.classList.add("hit");
            api.sfx("weld");
            api.answer(true, zone);
          } else {
            zone.classList.add("miss");
            api.answer(false, zone);
          }
        };
        zone.addEventListener("click", trigger);
        zone.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") { e.preventDefault(); trigger(); }
        });
      });
      return;
    }
    if (q.subtask === "position") {
      root.innerHTML =
        positionSceneSvg(q.pos.id, false) +
        `<div class="option-row pos-row">` +
          q.options.map((p) => textOptionBtn(p.id, p.arrow, p.label, "pos-opt")).join("") +
        `</div>`;
      bindValueOptions(root, api, q.pos.id);
      return;
    }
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
     5. 별빛 측정 실험실 — 끝선 정렬 · 물리 저울 · 물약 붓기 · 블록 다리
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
      1: ["len2", "height2", "weight2", "capacity2", "len2", "weight2"],
      2: ["unitlen", "balanceEq", "unitlen", "capacity2", "balanceEq"],
      3: ["triple", "unitlen", "balanceEq", "triple", "balanceEq"]
    };
    let type = pick(pools[level]);
    if ("measure:" + type === lastType) {
      const p = pools[level].filter((x) => x !== type);
      type = pick(p);
    }
    if (type === "len2") {
      const a = ri(2, 6), b = a + ri(1, 3);
      const swap = Math.random() < 0.5;
      const longSide = swap ? "a" : "b";
      const mode = Math.random() < 0.5 ? "long" : "short";
      const lenA = swap ? b : a, lenB = swap ? a : b;
      return {
        type: "len2", kind: "measure", mode,
        a: { len: lenA, col: pick(RIBBON_COLORS), offset: ri(0, 14) },
        b: { len: lenB, col: pick(RIBBON_COLORS), offset: ri(28, 52) },
        correct: mode === "long" ? longSide : (longSide === "a" ? "b" : "a"),
        prompt: mode === "long" ? "끝선을 맞춘 뒤, 두 리본 중에서 더 긴 리본을 눌러 보세요!" : "끝선을 맞춘 뒤, 두 리본 중에서 더 짧은 리본을 눌러 보세요!",
        hint: "「📏 끝선 맞추기」 버튼을 눌러 두 리본의 시작점을 나란히 맞춘 뒤 비교해 보세요.",
        sig: `measure:len2:${lenA}:${lenB}:${swap}:${mode}`
      };
    }
    if (type === "height2") {
      const a = ri(3, 7), b = a + ri(1, 3);
      const swap = Math.random() < 0.5;
      const tallSide = swap ? "a" : "b";
      const mode = Math.random() < 0.5 ? "tall" : "short";
      return {
        type: "height2", kind: "measure", mode,
        a: { h: swap ? b : a, col: pick(["#fda4af", "#93c5fd", "#86efac", "#fcd34d"]) },
        b: { h: swap ? a : b, col: pick(["#fda4af", "#93c5fd", "#86efac", "#fcd34d"]) },
        correct: mode === "tall" ? tallSide : (tallSide === "a" ? "b" : "a"),
        prompt: mode === "tall" ? "두 모래성 중 더 높은 것을 눌러 보세요!" : "두 모래성 중 더 낮은 것을 눌러 보세요!",
        hint: "두 모래성의 바닥이 같은 선에 있어요. 꼭대기가 더 높은 성을 찾아요.",
        sig: `measure:height2:${a}:${b}:${swap}:${mode}`
      };
    }
    if (type === "weight2") {
      let A = pick(WEIGHT_OBJS), B = pick(WEIGHT_OBJS);
      let guard = 0;
      while ((A.e === B.e || Math.abs(A.w - B.w) < 2) && guard++ < 30) B = pick(WEIGHT_OBJS);
      if (Math.random() < 0.5) { const t = A; A = B; B = t; }
      const heavy = A.w > B.w ? "a" : "b";
      const mode = Math.random() < 0.5 ? "heavy" : "light";
      return {
        type: "weight2", kind: "measure", mode,
        a: A, b: B, heavy, correct: mode === "heavy" ? heavy : (heavy === "a" ? "b" : "a"),
        prompt: mode === "heavy" ? "저울에 달아 보고, 더 무거운 것을 눌러 보세요!" : "저울에 달아 보고, 더 가벼운 것을 눌러 보세요!",
        hint: "「⚖️ 저울로 달기」를 누르면 무거운 쪽이 아래로 내려가요!",
        sig: `measure:weight2:${A.e}:${B.e}:${mode}`
      };
    }
    if (type === "capacity2") {
      let A = pick(VESSELS), B = pick(VESSELS);
      let guard = 0;
      while ((A.e === B.e || Math.abs(A.cap - B.cap) < 2) && guard++ < 30) B = pick(VESSELS);
      if (Math.random() < 0.5) { const t = A; A = B; B = t; }
      const bigger = A.cap > B.cap ? "a" : "b";
      const mode = Math.random() < 0.5 ? "more" : "less";
      return {
        type: "capacity2", kind: "measure", mode,
        a: A, b: B, correct: mode === "more" ? bigger : (bigger === "a" ? "b" : "a"),
        prompt: mode === "more" ? "어느 그릇에 별빛 물약이 더 많이 담길까요?" : "어느 그릇에 별빛 물약이 더 적게 담길까요?",
        hint: "그릇이 더 넓고 깊을수록 물이 많이 담겨요. 「🧪 물약 부어 보기」를 눌러 보세요!",
        sig: `measure:cap2:${A.e}:${B.e}:${mode}`
      };
    }
    if (type === "unitlen") {
      const n = level === 2 ? ri(3, 6) : ri(5, 9);
      const kindName = pick([
        { title: "🧱 등대 다리", ask: "블록을 빈틈없이 놓아 다리를 잇고, 몇 블록 길이인지 맞혀요!", unit: "블록" },
        { title: "🪵 통나무 다리", ask: "블록을 한 개씩 이어 놓아 통나무 길이를 재어 보세요!", unit: "블록" }
      ]);
      const choices = numOptions(n, 2, 11, 4);
      return {
        type: "unitlen", kind: "measure", n, kindName, choices,
        prompt: kindName.ask,
        hint: `「＋ 블록 놓기」를 눌러 깃발까지 빈틈없이 채운 뒤 블록 개수를 세어 보세요. (정답: ${n}개)`,
        sig: `measure:unitlen:${n}:${kindName.title}`
      };
    }
    if (type === "balanceEq") {
      const k = level === 2 ? ri(2, 4) : ri(2, 5);
      const apples = level === 3 && k <= 3 ? 3 : 2;
      const ans = k * apples;
      const pair = pick([
        { one: "🍎", oneName: "사과", eq: "🍓", eqName: "딸기" },
        { one: "🍋", oneName: "레몬", eq: "🫐", eqName: "블루베리" },
        { one: "🍊", oneName: "귤", eq: "🍒", eqName: "체리" },
        { one: "🧁", oneName: "컵케이크", eq: "🍬", eqName: "사탕" }
      ]);
      return {
        type: "balanceEq", kind: "measure", k, apples, ans, pair,
        prompt: `${pair.oneName} 1개 = ${pair.eqName} ${k}개예요. ${pair.oneName} ${apples}개와 수평이 되게 ${pair.eqName}를 저울에 올려요!`,
        hint: `${pair.oneName} 1개당 ${pair.eqName} ${k}개씩! ${apples}개라면 모두 ${ans}개를 올리면 저울이 수평이 돼요.`,
        sig: `measure:balance:${pair.one}:${k}:${apples}`
      };
    }
    const base = [ri(2, 4), ri(5, 6), ri(3, 5)];
    const set = new Set(base);
    while (set.size < 3) set.add(ri(2, 7));
    const lens = shuffle([...set]);
    const maxI = lens.indexOf(Math.max(...lens));
    const minI = lens.indexOf(Math.min(...lens));
    const mode = Math.random() < 0.5 ? "long" : "short";
    const sides = ["a", "b", "c"];
    return {
      type: "triple", kind: "measure", mode, lens,
      bars: lens.map((len, i) => ({ len, col: RIBBON_COLORS[i % RIBBON_COLORS.length] })),
      correct: sides[mode === "long" ? maxI : minI],
      prompt: mode === "long" ? "블록 칸이 가장 긴 막대를 눌러 보세요!" : "블록 칸이 가장 짧은 막대를 눌러 보세요!",
      hint: "각 막대의 블록 칸을 왼쪽부터 하나씩 세어 보고 비교해요.",
      sig: `measure:triple:${lens.join("-")}:${mode}`
    };
  }

  function renderMeasure(root, q, api) {
    if (q.type === "len2") {
      const ribbonRow = (side) => {
        const item = q[side];
        const w = 54 + item.len * 26;
        return (
          `<button type="button" class="opt align-ribbon-row" data-val="${side}" aria-label="${side === "a" ? "위쪽" : "아래쪽"} 리본">` +
            `<span class="arr-tag">${side === "a" ? "위 리본" : "아래 리본"}</span>` +
            `<span class="arr-track">` +
              `<span class="arr-ribbon" id="rib_${side}" style="--off:${item.offset}px;--w:${w}px;--c1:${item.col[0]};--c2:${item.col[1]}"></span>` +
            `</span>` +
          `</button>`
        );
      };
      root.innerHTML =
        `<div class="align-stage" id="alignStage">` +
          `<div class="align-laser" aria-hidden="true"><span>기준선</span></div>` +
          ribbonRow("a") + ribbonRow("b") +
        `</div>` +
        `<div class="measure-actions"><button type="button" class="mini-btn align-btn" id="btnAlign">📏 끝선 맞추기!</button></div>`;
      const stage = root.querySelector("#alignStage");
      root.querySelector("#btnAlign").addEventListener("click", () => {
        stage.classList.add("aligned");
        api.sfx("weld");
      });
      bindValueOptions(root, api, q.correct);
      return;
    }
    if (q.type === "height2") {
      const castleSvg = (h, col) => {
        const hp = 44 + h * 11;
        const base = 188, top = base - hp;
        const gid = "cs" + Math.random().toString(36).slice(2, 7);
        return (
          `<svg class="castle-svg" viewBox="0 0 140 200" aria-hidden="true">` +
            `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="${col}"/><stop offset="100%" stop-color="#ffffff" stop-opacity="0.55"/></linearGradient></defs>` +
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
        `<div class="measure-actions"><button type="button" class="mini-btn align-btn" id="btnWeigh">⚖️ 저울로 달아 보기!</button></div>` +
        `<div class="measure-two">` +
          ["a", "b"].map((side) =>
            `<button type="button" class="opt measure-card weight-card" data-val="${side}">` +
              `<span class="wc-emoji">${q[side].e}</span><span class="mc-label">${q[side].name}</span>` +
            `</button>`
          ).join("") +
        `</div>`;
      const beam = root.querySelector("#scaleBeam");
      const weighNow = () => {
        const deg = q.heavy === "a" ? -11 : 11;
        beam.style.transform = `rotate(${deg}deg)`;
        api.sfx("scaleTilt");
      };
      root.querySelector("#btnWeigh").addEventListener("click", weighNow);
      root.querySelectorAll(".opt[data-val]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (api.locked()) return;
          weighNow();
          const ok = btn.dataset.val === q.correct;
          if (ok) api.answer(true, btn);
          else api.answer(false, btn, { disableOnWrong: true });
        });
      });
      return;
    }
    if (q.type === "capacity2") {
      const vesselHtml = (v, side) => {
        const w = 54 + v.cap * 7;
        const h = 52 + v.cap * 9;
        return (
          `<span class="vessel" style="width:${w}px;height:${h}px">` +
            `<span class="vessel-water" id="vw_${side}" style="height:24%"></span>` +
            `<span class="vessel-shine"></span>` +
          `</span>`
        );
      };
      root.innerHTML =
        `<div class="measure-actions"><button type="button" class="mini-btn align-btn" id="btnPour">🧪 별빛 물약 가득 부어 보기!</button></div>` +
        `<div class="measure-two">` +
          ["a", "b"].map((side) =>
            `<button type="button" class="opt measure-card vessel-card" data-val="${side}">` +
              vesselHtml(q[side], side) +
              `<span class="mc-label">${q[side].e} ${q[side].name}</span>` +
            `</button>`
          ).join("") +
        `</div>`;
      const pourNow = () => {
        api.sfx("pour");
        const va = root.querySelector("#vw_a");
        const vb = root.querySelector("#vw_b");
        if (va) va.style.height = "78%";
        if (vb) vb.style.height = "78%";
      };
      root.querySelector("#btnPour").addEventListener("click", pourNow);
      root.querySelectorAll(".opt[data-val]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (api.locked()) return;
          pourNow();
          const ok = btn.dataset.val === q.correct;
          if (ok) api.answer(true, btn);
          else api.answer(false, btn, { disableOnWrong: true });
        });
      });
      return;
    }
    if (q.type === "unitlen") {
      let placed = 0;
      const maxSlots = Math.max(q.n + 2, 9);
      root.innerHTML =
        `<div class="unit-stage interactive">` +
          `<div class="unit-title">${q.kindName.title} · 목표 🚩 깃발까지 블록을 놓아요!</div>` +
          `<div class="bridge-arena">` +
            `<div class="bridge-track" id="bridgeTrack" style="--cols:${maxSlots}"></div>` +
          `</div>` +
          `<div class="bridge-controls">` +
            `<button type="button" class="bond-btn add" id="btnAddBlock">＋ 블록 놓기</button>` +
            `<button type="button" class="bond-btn remove" id="btnRemBlock">↩ 하나 빼기</button>` +
            `<span class="bridge-status" id="bridgeStatus">놓은 블록: <b>0</b>개</span>` +
          `</div>` +
        `</div>` +
        `<div class="option-row num-row">${q.choices.map(numOptionBtn).join("")}</div>`;

      const track = root.querySelector("#bridgeTrack");
      const status = root.querySelector("#bridgeStatus");
      function paintBridge() {
        let html = "";
        for (let i = 0; i < maxSlots; i++) {
          const isTargetEnd = i === q.n - 1;
          const isPlaced = i < placed;
          const isOver = i >= q.n && isPlaced;
          html += `<span class="bridge-cell${i < q.n ? " goal-zone" : ""}${isTargetEnd ? " flag" : ""}">` +
            (isPlaced ? `<span class="unit-block built${isOver ? " over" : ""}">${i + 1}</span>` : "") +
            (isTargetEnd ? `<span class="bridge-flag" aria-hidden="true">🚩</span>` : "") +
          `</span>`;
        }
        track.innerHTML = html;
        if (placed === q.n) status.innerHTML = `<b class="ok">✨ 깃발까지 딱 맞았어요! 아래에서 숫자를 골라요</b>`;
        else if (placed > q.n) status.innerHTML = `<b class="over">깃발을 지나쳤어요! ↩ 빼 보세요</b>`;
        else status.innerHTML = `놓은 블록: <b>${placed}</b>개`;
      }
      root.querySelector("#btnAddBlock").addEventListener("click", () => {
        if (api.locked() || placed >= maxSlots) return;
        placed++;
        api.sfx("count", { step: Math.min(12, placed) });
        paintBridge();
      });
      root.querySelector("#btnRemBlock").addEventListener("click", () => {
        if (api.locked() || placed <= 0) return;
        placed--;
        api.sfx("remove");
        paintBridge();
      });
      paintBridge();
      bindValueOptions(root, api, q.n);
      return;
    }
    if (q.type === "balanceEq") {
      const p = q.pair;
      let rightCount = 0;
      const maxRight = q.ans + 4;
      let ruleIcons = "";
      for (let i = 0; i < q.k; i++) ruleIcons += `<span class="eq-icon">${p.eq}</span>`;
      let leftIcons = "";
      for (let i = 0; i < q.apples; i++) leftIcons += `<span class="eq-icon big">${p.one}</span>`;
      root.innerHTML =
        `<div class="eq-stage interactive">` +
          `<div class="eq-rule"><span>규칙: ${p.one} 1개 ＝ ${ruleIcons} (${p.eqName} ${q.k}개)</span></div>` +
          `<div class="alchemy-scale">` +
            `<div class="scale-stand"></div>` +
            `<div class="alch-beam" id="alchBeam">` +
              `<div class="alch-pan left"><div class="pan-items">${leftIcons}</div><span class="pan-cap">${p.oneName} ${q.apples}개</span></div>` +
              `<div class="alch-pan right" id="rightPan" role="button" tabindex="0"><div class="pan-items wrap" id="rightPanItems"></div><span class="pan-cap">${p.eqName} <b id="rightPanCnt">0</b>개</span></div>` +
            `</div>` +
          `</div>` +
          `<div class="bond-controls">` +
            `<button type="button" class="bond-btn add" id="btnAddEq">＋ ${p.eq} 올리기</button>` +
            `<button type="button" class="bond-btn remove" id="btnRemEq">↩ 하나 빼기</button>` +
          `</div>` +
          `<div class="confirm-row"><button type="button" class="confirm-btn" id="btnEqConfirm">⚖️ 수평 확인!</button></div>` +
        `</div>`;

      const beam = root.querySelector("#alchBeam");
      const itemsEl = root.querySelector("#rightPanItems");
      const cntEl = root.querySelector("#rightPanCnt");
      const btnConfirm = root.querySelector("#btnEqConfirm");

      function paintEq() {
        let s = "";
        for (let i = 0; i < rightCount; i++) s += `<span class="eq-icon">${p.eq}</span>`;
        itemsEl.innerHTML = s || '<span class="pan-empty">여기를 눌러 올려요</span>';
        cntEl.textContent = String(rightCount);
        const diff = q.ans - rightCount;
        const deg = Math.max(-13, Math.min(13, -diff * 3.5));
        beam.style.transform = `rotate(${deg}deg)`;
        beam.classList.toggle("balanced", diff === 0);
      }
      const addOne = () => {
        if (api.locked() || rightCount >= maxRight) return;
        rightCount++;
        api.sfx(rightCount === q.ans ? "balance" : "count", { step: Math.min(12, rightCount) });
        paintEq();
      };
      const remOne = () => {
        if (api.locked() || rightCount <= 0) return;
        rightCount--;
        api.sfx("remove");
        paintEq();
      };
      root.querySelector("#rightPan").addEventListener("click", addOne);
      root.querySelector("#btnAddEq").addEventListener("click", addOne);
      root.querySelector("#btnRemEq").addEventListener("click", remOne);
      btnConfirm.addEventListener("click", () => {
        if (api.locked()) return;
        if (rightCount === q.ans) {
          api.sfx("balance");
          api.answer(true, btnConfirm);
        } else {
          api.answer(false, btnConfirm, { disableOnWrong: false });
        }
      });
      paintEq();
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
     6. 이야기 수 지도 — 그래프 만들기/비교 · 살아있는 문장제 · 양방향 서수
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
    let counts, guard = 0;
    do {
      counts = cats.map(() => ri(level === 1 ? 1 : 2, maxC));
      guard++;
    } while (guard < 40 && new Set(counts).size < 3);
    if (new Set(counts).size < 3) counts = [2, 4, 6];
    const total = counts.reduce((a, b) => a + b, 0);

    // 30% 확률로 직접 그래프 채우기 미션!
    if (!askOverride && Math.random() < 0.3) {
      const targetIdx = ri(0, 2);
      const data = cats.map((c, i) => ({ emoji: c.e, name: c.n, count: counts[i] }));
      const target = data[targetIdx];
      return {
        type: "story:graph:build",
        kind: "stories", subtask: "graph_build",
        data, targetIdx, targetCount: target.count,
        prompt: `${target.emoji} ${target.name}를 ${target.count}개 모았어요! 그래프에 알맞게 채워 보세요.`,
        hint: `${target.emoji} ${target.name} 줄의 ＋ 버튼을 눌러 ${target.count}개가 되도록 채운 뒤 확인을 눌러요.`,
        sig: `story:gbuild:${target.name}:${target.count}:${data.map((d) => d.count).join(",")}`
      };
    }

    const askPool = level === 1 ? ["most", "least", "count"]
      : level === 2 ? ["most", "least", "count", "more", "total"]
        : ["more", "less", "total", "count", "most"];
    let ask = askOverride === "simple" ? pick(["most", "least", "count"]) : pick(askPool);
    if (ask === "total" && total > 15) ask = "count";
    const data = cats.map((c, i) => ({ emoji: c.e, name: c.n, count: counts[i] }));
    const sorted = data.slice().sort((a, b) => a.count - b.count);
    let prompt, correct, options, optionKind, pair = null;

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
      options = numOptions(correct, 1, Math.max(7, target.count + 3), 4);
    } else if (ask === "total") {
      correct = total;
      optionKind = "number";
      prompt = "그래프에 있는 것을 모두 합하면 몇 개일까요?";
      options = numOptions(correct, 1, Math.max(10, total + 3), 4);
    } else {
      const a = pick(data), b = pick(data.filter((d) => d.name !== a.name));
      if (a.count === b.count) return makeGraphQuestion(level, "simple");
      const diff = Math.abs(a.count - b.count);
      const first = ask === "more" ? (a.count > b.count ? a : b) : (a.count < b.count ? a : b);
      const second = first === a ? b : a;
      pair = [first.name, second.name];
      correct = diff;
      optionKind = "number";
      prompt = `${first.emoji} ${first.name}은 ${second.emoji} ${second.name}보다 몇 개 더 ${ask === "more" ? "많을까요?" : "적을까요?"}`;
      options = numOptions(correct, 1, Math.max(5, diff + 3), 4);
    }
    return {
      type: "story:graph:" + ask,
      kind: "stories", subtask: "graph",
      data, ask, pair, optionKind, prompt, options, correct,
      hint: "그래프의 아이콘을 왼쪽부터 하나씩 짝지어 세어 보고 차이를 확인해요.",
      sig: `story:graph:${ask}:${data.map((d) => d.name + d.count).join(",")}:${correct}`
    };
  }

  function makeWordQuestion(level) {
    const item = pick(STORY_ITEMS);
    let op = Math.random() < 0.5 ? "add" : "sub";
    if (level === 3 && Math.random() < 0.35) op = "missing";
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
      hint: op === "add" ? "두 무리를 합쳐서 모두 세어 보세요." : op === "sub" ? "돌아간 것을 빼고 남은 것만 세어 보세요." : `전체 ${sum}${item.c}에서 처음 ${a}${item.c}를 빼면 친구 수를 알 수 있어요.`,
      sig: `story:word:${op}:${item.e}:${a}:${b}:${sum}`
    };
  }

  function makeOrdinalQuestion(level) {
    const line = shuffle(ORD_ANIMALS).slice(0, 5);
    const dir = level >= 2 && Math.random() < 0.45 ? "right" : "left";
    const dirLabel = dir === "left" ? "왼쪽" : "오른쪽";
    const variant = Math.random() < 0.55 ? "findAnimalTap" : "findPos";
    if (variant === "findAnimalTap") {
      const pos = ri(1, 5);
      const targetIdx = dir === "left" ? pos - 1 : 5 - pos;
      const correct = line[targetIdx];
      return {
        type: "story:ord:tap",
        kind: "stories", subtask: "ordinal", variant, line, focusIdx: -1, pos, dir, dirLabel, targetIdx,
        prompt: `${dirLabel}에서 ${pos}번째에 있는 동물을 직접 눌러 보세요!`,
        hint: `${dirLabel} 끝부터 하나, 둘, 셋 세면서 ${pos}번째 동물을 터치해요.`,
        optionKind: "tap", correct: correct.e,
        sig: `story:ord:t:${dir}:${line.map((x) => x.e).join("")}:${pos}`
      };
    }
    const idx = ri(0, 4);
    const pos = dir === "left" ? idx + 1 : 5 - idx;
    const focus = line[idx];
    const optNums = numOptions(pos, 1, 5, 4);
    return {
      type: "story:ord:pos",
      kind: "stories", subtask: "ordinal", variant, line, focusIdx: idx, pos, dir, dirLabel, targetIdx: idx,
      prompt: `반짝이는 ${focus.e} ${focus.n}은 ${dirLabel}에서 몇 번째일까요?`,
      hint: `${dirLabel} 끝부터 하나씩 세어 반짝이는 동물이 몇 번째인지 찾아요.`,
      optionKind: "number", options: optNums, correct: pos,
      sig: `story:ord:p:${dir}:${line.map((x) => x.e).join("")}:${idx}`
    };
  }

  function genStories(level, lastType) {
    let subtask = pick(["graph", "word", "ordinal", "graph", "word"]);
    if (lastType && lastType.startsWith("story:" + subtask) && Math.random() < 0.7) {
      subtask = subtask === "graph" ? "word" : subtask === "word" ? "ordinal" : "graph";
    }
    if (subtask === "graph") return makeGraphQuestion(level);
    if (subtask === "word") return makeWordQuestion(level);
    return makeOrdinalQuestion(level);
  }

  function renderStories(root, q, api) {
    if (q.subtask === "graph_build") {
      let cur = 0;
      const maxBuild = Math.max(7, q.targetCount + 2);
      const target = q.data[q.targetIdx];
      const rows = q.data.map((d, i) => {
        if (i === q.targetIdx) {
          return (
            `<div class="picto-row active-build">` +
              `<div class="picto-cat"><span class="picto-cat-emoji">${d.emoji}</span><span>${d.name}</span></div>` +
              `<div class="picto-cells" id="buildRowCells"></div>` +
              `<div class="picto-build-btns">` +
                `<button type="button" class="tmb" id="btnGRem" aria-label="하나 빼기">−</button>` +
                `<button type="button" class="tmb plus" id="btnGAdd" aria-label="하나 추가">＋</button>` +
              `</div>` +
            `</div>`
          );
        }
        let icons = "";
        for (let k = 0; k < d.count; k++) icons += `<span class="picto-icon" style="--d:${k}">${d.emoji}</span>`;
        return (
          `<div class="picto-row">` +
            `<div class="picto-cat"><span class="picto-cat-emoji">${d.emoji}</span><span>${d.name}</span></div>` +
            `<div class="picto-cells">${icons}</div>` +
          `</div>`
        );
      }).join("");
      root.innerHTML =
        `<div class="picto-card" role="img" aria-label="그림그래프 만들기">` +
          `<div class="picto-title">🌠 ${target.emoji} ${target.name} ${q.targetCount}개를 그래프에 올려요!</div>` +
          rows +
        `</div>` +
        `<div class="confirm-row"><button type="button" class="confirm-btn" id="btnGConfirm">📊 그래프 확인!</button></div>`;
      const cellsEl = root.querySelector("#buildRowCells");
      const paintG = () => {
        let s = "";
        for (let i = 0; i < cur; i++) s += `<span class="picto-icon" style="--d:${i}">${target.emoji}</span>`;
        cellsEl.innerHTML = s || `<span class="pan-empty">＋를 눌러 ${target.name}를 채워요</span>`;
      };
      root.querySelector("#btnGAdd").addEventListener("click", () => {
        if (api.locked() || cur >= maxBuild) return;
        cur++;
        api.sfx("count", { step: cur });
        paintG();
      });
      root.querySelector("#btnGRem").addEventListener("click", () => {
        if (api.locked() || cur <= 0) return;
        cur--;
        api.sfx("remove");
        paintG();
      });
      root.querySelector("#btnGConfirm").addEventListener("click", () => {
        if (api.locked()) return;
        if (cur === q.targetCount) api.answer(true, root.querySelector("#btnGConfirm"));
        else api.answer(false, root.querySelector("#btnGConfirm"), { disableOnWrong: false });
      });
      paintG();
      return;
    }

    if (q.subtask === "graph") {
      const pairMin = q.pair
        ? Math.min(...q.data.filter((d) => q.pair.includes(d.name)).map((d) => d.count))
        : 99;
      const rows = q.data.map((d) => {
        const isPair = q.pair && q.pair.includes(d.name);
        let icons = "";
        for (let i = 0; i < d.count; i++) {
          const extra = isPair && i >= pairMin ? " diff-hi" : "";
          icons += `<span class="picto-icon${extra}" style="--d:${i}">${d.emoji}</span>`;
        }
        return (
          `<div class="picto-row${isPair ? " pair-hi" : ""}">` +
            `<div class="picto-cat"><span class="picto-cat-emoji">${d.emoji}</span><span>${d.name}</span></div>` +
            `<div class="picto-cells">${icons}</div>` +
          `</div>`
        );
      }).join("");
      const optsHtml = q.optionKind === "category"
        ? q.options.map((o) => textOptionBtn(o.val, o.emoji, o.label)).join("")
        : q.options.map(numOptionBtn).join("");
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
        for (let i = 0; i < q.b; i++) g2 += `<span class="story-icon arrive" style="--si:${i}">${it.e}</span>`;
        visual =
          `<div class="story-stage">` +
            `<div class="story-group"><div class="story-icons">${g1}</div><span class="story-tag">${q.a}${it.c}</span></div>` +
            `<span class="story-op">＋</span>` +
            `<div class="story-group"><div class="story-icons">${g2}</div><span class="story-tag">${q.b}${it.c} (더 왔어요!)</span></div>` +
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
              `<span class="story-tag">처음 ${q.a}${it.c} · 집으로 간 ${q.b}${it.c} (흐린 것)</span></div>` +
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

    // ordinal: 직접 터치 퍼레이드 or 번호 고르기
    const isTap = q.variant === "findAnimalTap";
    const items = q.line.map((animal, i) => {
      const tag = isTap
        ? `<button type="button" class="opt ord-animal tap-ord" data-val="${animal.e}" aria-label="${animal.n}">`
        : `<div class="ord-animal${q.focusIdx === i ? " focus" : ""}">`;
      const endTag = isTap ? `</button>` : `</div>`;
      return tag +
        (q.focusIdx === i ? '<span class="ord-crown">👑</span>' : "") +
        `<span class="ord-emoji">${animal.e}</span>` +
        `<span class="ord-name">${animal.n}</span>` +
      endTag;
    }).join("");

    const dirBanner = q.dir === "left"
      ? `<div class="ordinal-direction left"><span>✨ <b>왼쪽</b>부터 세어요!</span><span class="ord-arrow">→</span><span>오른쪽</span></div>`
      : `<div class="ordinal-direction right"><span>왼쪽</span><span class="ord-arrow">←</span><span>✨ <b>오른쪽</b>부터 세어요!</span></div>`;

    if (isTap) {
      root.innerHTML =
        `<div class="ordinal-stage">${dirBanner}<div class="ordinal-line">${items}</div></div>`;
      bindValueOptions(root, api, q.correct);
      return;
    }

    const optsHtml = q.options.map((v) => `<button type="button" class="opt num-opt small" data-val="${v}"><span>${v}</span></button>`).join("");
    root.innerHTML =
      `<div class="ordinal-stage">${dirBanner}<div class="ordinal-line">${items}</div></div>` +
      `<div class="option-row num-row">${optsHtml}</div>`;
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

  return { createSession, render, SHAPE_LABELS, SHAPE_ATTRS };
})();
