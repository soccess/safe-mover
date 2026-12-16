"use strict";

/* ============================================================
   수빛 항구 — 앱 컨트롤러
   - 허브(6개 스테이션 지도) · 레벨 선택 · 플레이 루프 · 결과
   - 진척도/설정 localStorage + Cloudflare D1 기록 저장
   - 저자극/큰글자/느린말 맞춤 지원, TTS, 전체화면
   ============================================================ */
(() => {
  const STORAGE_KEY = "math_harbor_progress_v1";
  const QUESTIONS_PER_LEVEL = 5;
  const MAX_STARS = 54;

  const STATIONS = [
    {
      id: "subitize", name: "번쩍 조개", emoji: "🐚", tag: "수 감각 · 빠른 수 인식",
      accent: "#22d3ee", accent2: "#0e7490", glow: "rgba(34,211,238,0.38)",
      colors: ["#67e8f9", "#38bdf8", "#fde68a", "#a5f3fc", "#f0abfc"],
      desc: "점이 번쩍 나타났다가 조개 속으로 사라져요! 보자마자 몇 개인지 알아맞혀요.",
      skill: "1:1 대응 · 수량과 숫자 연결 · 빠른 수 인식(Subitizing)",
      levels: [
        { no: 1, name: "1~5 빠르게", hint: "주사위·쌍 무늬를 보고 1~5를 한눈에 맞혀요" },
        { no: 2, name: "1~10 (5+n) 십칸판", hint: "노란 5칸과 파란 칸으로 10까지 빠르게!" },
        { no: 3, name: "6~12 묶음 수", hint: "5묶음·10묶음으로 12까지 한눈에 알아봐요" }
      ]
    },
    {
      id: "bonds", name: "진주 나눔 접시", emoji: "🦪", tag: "수 분해 · 모으기와 가르기",
      accent: "#fbbf24", accent2: "#b45309", glow: "rgba(251,191,36,0.36)",
      colors: ["#fde68a", "#fbbf24", "#fef3c7", "#fb923c", "#f9a8d4"],
      desc: "진주를 두 접시에 나누어 담으며 전체와 부분의 관계를 손으로 익혀요.",
      skill: "수 분해(Number Bonds) · 10의 친구 · 부분과 전체",
      levels: [
        { no: 1, name: "5까지 나누기", hint: "진주 3~5개를 두 접시로 나누어 담아요" },
        { no: 2, name: "10의 친구 나누기", hint: "6~10, 특히 10의 짝꿍을 완성해요" },
        { no: 3, name: "거꾸로 · 자유 나누기", hint: "빈 접시 채우기와 자유 나누기에 도전해요" }
      ]
    },
    {
      id: "patterns", name: "무늬 산호 정원", emoji: "🪸", tag: "반복 규칙 · 패턴",
      accent: "#f472b6", accent2: "#be185d", glow: "rgba(244,114,182,0.36)",
      colors: ["#f9a8d4", "#f0abfc", "#fde68a", "#86efac", "#93c5fd"],
      desc: "산호 정원의 무늬가 어떤 순서로 반복되는지 찾아 다음 차례를 골라요.",
      skill: "반복 패턴(AB·AAB·ABB·ABC·AABB) · 규칙성 인식 · 추론",
      levels: [
        { no: 1, name: "AB · AAB 리듬", hint: "리듬을 들으며 짧은 반복 무늬를 이어요" },
        { no: 2, name: "ABB · ABC 규칙", hint: "규칙 마디를 찾아 중간·끝 빈칸을 채워요" },
        { no: 3, name: "2칸 산호 다리", hint: "AABB·ABCB 규칙과 2칸 다리를 완성해요" }
      ]
    },
    {
      id: "shapes", name: "모양 조각 공방", emoji: "🧩", tag: "도형 · 공간",
      accent: "#a78bfa", accent2: "#6d28d9", glow: "rgba(167,139,250,0.38)",
      colors: ["#c4b5fd", "#a78bfa", "#f0abfc", "#93c5fd", "#fde68a"],
      desc: "크기와 방향이 달라도 같은 모양을 찾고, 조각을 합치고, 위치를 말해요.",
      skill: "도형 인식과 회전 불변 · 도형 합성 · 공간 위치어(위/아래/안/옆)",
      levels: [
        { no: 1, name: "기본 도형과 속성", hint: "동그라미·세모·네모의 변과 꼭짓점을 찾아요" },
        { no: 2, name: "회전 불변 · 다중 캐치", hint: "돌리고 줄여도 같은 도형을 모두 잡아요" },
        { no: 3, name: "탱그램 합체 · 드론 위치", hint: "조각을 붙이고 별빛 드론을 원하는 위치로 날려요" }
      ]
    },
    {
      id: "measure", name: "별빛 측정 실험실", emoji: "⚖️", tag: "측정 · 비교",
      accent: "#34d399", accent2: "#047857", glow: "rgba(52,211,153,0.36)",
      colors: ["#6ee7b7", "#34d399", "#fde68a", "#93c5fd", "#fda4af"],
      desc: "리본 길이, 모래성 높이, 무게, 그릇 용량, 블록 단위를 직접 비교하고 재어요.",
      skill: "길이·높이·무게·들이 비교 · 비표준 단위 측정 · 등가 추론",
      levels: [
        { no: 1, name: "끝선 정렬 · 저울 · 물약", hint: "끝선을 맞추고 저울과 물약으로 직접 비교해요" },
        { no: 2, name: "블록 다리 · 수평 천칭", hint: "블록을 직접 놓아 재고 천칭 수평을 맞춰요" },
        { no: 3, name: "세 막대 · 등가 마스터", hint: "세 막대 비교와 심화 무게 추론에 도전해요" }
      ]
    },
    {
      id: "stories", name: "이야기 수 지도", emoji: "🗺️", tag: "자료 · 문제해결",
      accent: "#fb923c", accent2: "#c2410c", glow: "rgba(251,146,60,0.36)",
      colors: ["#fdba74", "#fb923c", "#fde68a", "#fca5a5", "#93c5fd"],
      desc: "그림그래프를 읽고, 생활 속 이야기를 수로 만들고, 서수도 찾아요.",
      skill: "그림그래프 해석(최대/최소/차이/합계) · 덧셈·뺄셈 문장제 · 서수",
      levels: [
        { no: 1, name: "그래프 · 5까지 이야기", hint: "그래프를 읽고 채우며 5 이내 이야기를 풀어요" },
        { no: 2, name: "차이 비교 · 양방향 서수", hint: "차이 비교, 10 이내 이야기, 왼쪽·오른쪽 서수" },
        { no: 3, name: "20까지 이야기 · 모르는 수", hint: "20 이내 덧셈·뺄셈과 모르는 수 추론" }
      ]
    }
  ];

  const PRAISE = ["정확해요!", "멋져요!", "딩동댕!", "완벽해요!", "최고예요!", "똑똑해요!", "척척박사!", "별빛이 반짝!", "대단해요!"];
  const ENCOURAGE = ["괜찮아요, 한 번 더 생각해 볼까요?", "조금만 더! 할 수 있어요!", "다시 천천히 살펴봐요!", "틀려도 괜찮아요, 다시 도전!"];

  function mascotSvg(uid) {
    return (
      `<svg class="mascot-svg" viewBox="0 0 160 160" role="img" aria-label="등대지기 수달 루미">` +
      `<defs>` +
        `<radialGradient id="${uid}Body" cx="38%" cy="28%" r="82%"><stop offset="0%" stop-color="#fff4de"/><stop offset="58%" stop-color="#ffd9a3"/><stop offset="100%" stop-color="#e6a366"/></radialGradient>` +
        `<radialGradient id="${uid}Belly" cx="45%" cy="30%" r="80%"><stop offset="0%" stop-color="#fffdf6"/><stop offset="100%" stop-color="#ffe9c9"/></radialGradient>` +
        `<linearGradient id="${uid}Scarf" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#5eead4"/><stop offset="100%" stop-color="#0e7490"/></linearGradient>` +
        `<radialGradient id="${uid}Star" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fffbd6"/><stop offset="100%" stop-color="#fbbf24"/></radialGradient>` +
        `<radialGradient id="${uid}Glow"><stop offset="0%" stop-color="#fff3b0" stop-opacity="0.95"/><stop offset="55%" stop-color="#ffd166" stop-opacity="0.35"/><stop offset="100%" stop-color="#ffd166" stop-opacity="0"/></radialGradient>` +
      `</defs>` +
      `<ellipse cx="80" cy="150" rx="46" ry="7.5" fill="rgba(4,10,30,0.35)"/>` +
      `<g class="mascot-body">` +
        `<path d="M32 120 q-24 8 -20 -14 q15 4 24 -1" fill="#e8a86a" stroke="#b97a45" stroke-width="3" stroke-linejoin="round"/>` +
        `<circle cx="43" cy="45" r="13" fill="#f6be83" stroke="#b97a45" stroke-width="3.2"/><circle cx="43" cy="45" r="6" fill="#ffb3b3"/>` +
        `<circle cx="117" cy="45" r="13" fill="#f6be83" stroke="#b97a45" stroke-width="3.2"/><circle cx="117" cy="45" r="6" fill="#ffb3b3"/>` +
        `<ellipse cx="80" cy="108" rx="42" ry="38" fill="url(#${uid}Body)" stroke="#b97a45" stroke-width="3.4"/>` +
        `<ellipse cx="80" cy="115" rx="27" ry="25" fill="url(#${uid}Belly)"/>` +
        `<path d="M46 88 q34 17 68 0 l-4 12 q-30 14 -60 0 z" fill="url(#${uid}Scarf)" stroke="#0f766e" stroke-width="2.6" stroke-linejoin="round"/>` +
        `<path d="M108 97 l16 19 l-12 3 l-8 -12 z" fill="#5eead4" stroke="#0f766e" stroke-width="2.4" stroke-linejoin="round"/>` +
        `<ellipse cx="80" cy="61" rx="42" ry="38" fill="url(#${uid}Body)" stroke="#b97a45" stroke-width="3.4"/>` +
        `<ellipse cx="80" cy="74" rx="25" ry="16.5" fill="#fff8ec"/>` +
        `<ellipse class="eye" cx="63" cy="56" rx="5.4" ry="6.5" fill="#2a1b12"/>` +
        `<ellipse class="eye" cx="97" cy="56" rx="5.4" ry="6.5" fill="#2a1b12"/>` +
        `<circle cx="61.2" cy="53.8" r="1.9" fill="#ffffff"/><circle cx="95.2" cy="53.8" r="1.9" fill="#ffffff"/>` +
        `<ellipse cx="51" cy="70" rx="7.5" ry="4.4" fill="#ff9aa2" opacity="0.55"/><ellipse cx="109" cy="70" rx="7.5" ry="4.4" fill="#ff9aa2" opacity="0.55"/>` +
        `<path d="M74.5 68.5 q5.5 -4 11 0 q-1.5 6 -5.5 6 q-4 0 -5.5 -6z" fill="#3b2416"/>` +
        `<path class="mascot-mouth" d="M80 74.5 q0 7 -9 6 M80 74.5 q0 7 9 6" fill="none" stroke="#3b2416" stroke-width="2.6" stroke-linecap="round"/>` +
        `<path d="M50 73 l-12 -3 M50 78 l-13 2 M110 73 l12 -3 M110 78 l13 2" stroke="#8a5a36" stroke-width="1.8" stroke-linecap="round" opacity="0.65"/>` +
        `<ellipse cx="57" cy="128" rx="12" ry="8" fill="#f6be83" stroke="#b97a45" stroke-width="2.6"/>` +
        `<ellipse cx="102" cy="128" rx="12" ry="8" fill="#f6be83" stroke="#b97a45" stroke-width="2.6"/>` +
        `<g class="mascot-lantern">` +
          `<path d="M102 120 L121 101" stroke="#b97a45" stroke-width="3.4" stroke-linecap="round"/>` +
          `<circle cx="125" cy="91" r="27" fill="url(#${uid}Glow)" class="lantern-glow"/>` +
          `<polygon points="125,77 129,86.5 139,87.5 131,94.5 133.5,104.5 125,99 116.5,104.5 119,94.5 111,87.5 121,86.5" fill="url(#${uid}Star)" stroke="#b45309" stroke-width="2.2" stroke-linejoin="round"/>` +
        `</g>` +
      `</g></svg>`
    );
  }

  /* ---------- DOM ---------- */
  const $ = (id) => document.getElementById(id);
  const bgCanvas = $("bgCanvas");
  const hubScreen = $("hubScreen");
  const playScreen = $("playScreen");
  const stationGrid = $("stationGrid");
  const backdrop = $("modalBackdrop");
  const stationModal = $("stationModal");
  const resultModal = $("resultModal");
  const helpModal = $("helpModal");
  const settingsModal = $("settingsModal");
  const toastEl = $("toast");
  const ariaLive = $("ariaLive");

  const hudStars = $("hudStars");
  const btnMusic = $("btnMusic");
  const btnSfx = $("btnSfx");
  const btnVoice = $("btnVoice");
  const btnSettings = $("btnSettings");
  const btnHelp = $("btnHelp");
  const btnFullscreen = $("btnFullscreen");

  const heroMascotArt = $("heroMascotArt");
  const heroBubble = $("heroBubble");
  const btnContinue = $("btnContinue");
  const hubStarsBig = $("hubStarsBig");
  const lanternFill = $("lanternFill");
  const lanternLabel = $("lanternLabel");

  const coachMascot = $("coachMascot");
  const promptText = $("promptText");
  const speechCard = $("speechCard");
  const btnReplay = $("btnReplay");
  const btnHint = $("btnHint");
  const playEmblem = $("playEmblem");
  const playStationName = $("playStationName");
  const playLevelName = $("playLevelName");
  const playPips = $("playPips");
  const playCombo = $("playCombo");
  const playScore = $("playScore");
  const gameBoard = $("gameBoard");
  const feedbackLine = $("feedbackLine");
  const btnLeavePlay = $("btnLeavePlay");

  /* ---------- 진행도 & 설정 ---------- */
  const defaultProgress = () => ({
    best: {},
    plays: 0,
    settings: { music: true, sfx: true, voice: true, calm: false, big: false }
  });
  let progress = defaultProgress();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      progress = { ...defaultProgress(), ...parsed, settings: { ...defaultProgress().settings, ...(parsed.settings || {}) } };
    }
  } catch (_) {}
  let settings = progress.settings;
  let d1Slow = false;

  function saveProgress() {
    progress.settings = settings;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(progress)); } catch (_) {}
  }
  function getBest(stationId, level) {
    return Number(progress.best[`${stationId}:${level}`] || 0);
  }
  function totalStars() {
    return Object.values(progress.best).reduce((a, b) => a + (Number(b) || 0), 0);
  }
  function stationStars(stationId) {
    let s = 0;
    for (let lv = 1; lv <= 3; lv++) s += getBest(stationId, lv);
    return s;
  }
  function getStation(id) { return STATIONS.find((s) => s.id === id); }
  function isSlowMode() { return Boolean(settings.calm || d1Slow); }
  function starStr(n) { return "★".repeat(n) + "☆".repeat(3 - n); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }

  /* ---------- 설정 & 오디오 동기화 ---------- */
  function syncHudToggles() {
    const pairs = [[btnMusic, settings.music], [btnSfx, settings.sfx], [btnVoice, settings.voice]];
    pairs.forEach(([btn, on]) => {
      if (!btn) return;
      btn.classList.toggle("on", Boolean(on));
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
    const setCalmBtn = $("setCalm");
    const setBigBtn = $("setBig");
    if (setCalmBtn) { setCalmBtn.classList.toggle("on", settings.calm); setCalmBtn.setAttribute("aria-pressed", settings.calm ? "true" : "false"); }
    if (setBigBtn) { setBigBtn.classList.toggle("on", settings.big); setBigBtn.setAttribute("aria-pressed", settings.big ? "true" : "false"); }
  }

  function applySettings(save = true) {
    document.body.classList.toggle("calm", Boolean(settings.calm));
    document.body.classList.toggle("big-text", Boolean(settings.big));
    document.body.classList.toggle("sped-slow", Boolean(d1Slow || settings.calm));
    if (window.HarborAudio) {
      window.HarborAudio.setSfx(settings.sfx);
      window.HarborAudio.setVoice(settings.voice);
      window.HarborAudio.setMusic(settings.music);
      window.HarborAudio.setCalm(settings.calm);
      window.HarborAudio.setSlow(Boolean(d1Slow || settings.calm));
    }
    if (window.HarborScene) window.HarborScene.setCalm(Boolean(settings.calm));
    syncHudToggles();
    if (save) saveProgress();
  }

  function updateMascot(container, mood) {
    if (container) container.dataset.mood = mood || "idle";
  }
  function setMascot(mood) { updateMascot(coachMascot, mood); }
  function setFeedback(msg, tone = "") {
    if (!feedbackLine) return;
    feedbackLine.textContent = msg || "";
    feedbackLine.className = "feedback-line" + (tone ? " " + tone : "");
    if (msg) ariaLive.textContent = msg;
  }
  let toastTimer = null;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2200);
  }
  function sfx(name, opts) { if (window.HarborAudio) window.HarborAudio.play(name, opts); }
  function speak(text, force) { if (window.HarborAudio) window.HarborAudio.speak(text, force); }

  /* ---------- 모달 ---------- */
  let activeModal = null;
  let lastFocus = null;
  function showModal(modal) {
    if (!modal) return;
    lastFocus = document.activeElement;
    closeModals(true);
    backdrop.hidden = false;
    document.querySelectorAll(".modal").forEach((m) => { m.classList.remove("open"); m.hidden = true; });
    modal.hidden = false;
    modal.classList.add("open");
    activeModal = modal;
    const focusTarget = modal.querySelector("[data-autofocus]") || modal.querySelector("button");
    if (focusTarget) setTimeout(() => { try { focusTarget.focus({ preventScroll: true }); } catch (_) {} }, 40);
  }
  function closeModals(keepBackdrop) {
    if (activeModal === resultModal) return; // 결과는 반드시 버튼으로 닫기
    document.querySelectorAll(".modal").forEach((m) => { m.classList.remove("open"); m.hidden = true; });
    if (!keepBackdrop) backdrop.hidden = true;
    activeModal = null;
    if (!keepBackdrop && lastFocus && lastFocus.focus) {
      try { lastFocus.focus({ preventScroll: true }); } catch (_) {}
    }
  }
  function forceCloseAllModals() {
    document.querySelectorAll(".modal").forEach((m) => { m.classList.remove("open"); m.hidden = true; });
    backdrop.hidden = true;
    activeModal = null;
  }

  /* ---------- 허브 ---------- */
  function nextTarget() {
    for (const st of STATIONS) {
      for (const L of st.levels) {
        if (getBest(st.id, L.no) === 0) return { stationId: st.id, level: L.no };
      }
    }
    return { stationId: STATIONS[0].id, level: 1 };
  }

  function updateHubProgress() {
    const total = totalStars();
    if (hudStars) hudStars.textContent = String(total);
    if (hubStarsBig) hubStarsBig.textContent = String(total);
    if (lanternFill) lanternFill.style.width = Math.round((total / MAX_STARS) * 100) + "%";
    if (window.HarborScene && typeof window.HarborScene.setProgress === "function") {
      window.HarborScene.setProgress(total, MAX_STARS);
    }
    if (lanternLabel) {
      lanternLabel.textContent = total >= MAX_STARS ? "등대가 환하게 빛나요!" : total >= 27 ? "항구가 반짝반짝 밝아졌어요" : total >= 9 ? "등대 불빛이 자라고 있어요" : "별빛을 모아 등대를 밝혀요";
    }
    if (btnContinue) {
      btnContinue.textContent = total === 0 ? "▶ 첫 모험 시작하기" : "▶ 이어서 탐험하기";
    }
  }

  function renderHub() {
    if (!stationGrid) return;
    stationGrid.innerHTML = STATIONS.map((st) => {
      const stStars = stationStars(st.id);
      const lvlChips = st.levels.map((L) => {
        const b = getBest(st.id, L.no);
        return `<span class="sc-lvl${b > 0 ? " done" : ""}" title="${esc(st.name)} ${L.no}단계"><i>${L.no}</i><em>${starStr(b)}</em></span>`;
      }).join("");
      return (
        `<article class="station-card" role="button" tabindex="0" data-station="${st.id}" ` +
          `style="--accent:${st.accent};--accent2:${st.accent2};--glow:${st.glow}" ` +
          `aria-label="${esc(st.name)} ${esc(st.tag)} 체험하기">` +
          `<div class="sc-aura" aria-hidden="true"></div>` +
          `<div class="sc-top"><span class="sc-emblem" aria-hidden="true">${st.emoji}</span>` +
            `<span class="sc-total">⭐ <b>${stStars}</b><small>/9</small></span></div>` +
          `<div class="sc-tag">${esc(st.tag)}</div>` +
          `<h3>${esc(st.name)}</h3>` +
          `<p>${esc(st.desc)}</p>` +
          `<div class="sc-levels">${lvlChips}</div>` +
          `<span class="sc-play">${stStars > 0 ? "다시 도전" : "도전하기"} <b aria-hidden="true">→</b></span>` +
        `</article>`
      );
    }).join("");

    stationGrid.querySelectorAll(".station-card").forEach((card) => {
      const open = () => {
        sfx("click");
        openStationModal(card.dataset.station);
      };
      card.addEventListener("click", open);
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); }
      });
    });
    updateHubProgress();
  }

  function openStationModal(stationId) {
    const st = getStation(stationId);
    if (!st) return;
    stationModal.innerHTML =
      `<button type="button" class="modal-close" data-close aria-label="닫기">✕</button>` +
      `<div class="sm-head" style="--accent:${st.accent};--accent2:${st.accent2};--glow:${st.glow}">` +
        `<div class="sm-emblem" aria-hidden="true">${st.emoji}</div>` +
        `<div><div class="sm-tag">${esc(st.tag)}</div><h2 id="modalTitle">${esc(st.name)}</h2></div>` +
      `</div>` +
      `<p class="sm-desc">${esc(st.desc)}</p>` +
      `<div class="sm-skill"><b>🌱 기르는 힘</b><span>${esc(st.skill)}</span></div>` +
      `<div class="sm-levels">` +
      st.levels.map((L) => {
        const b = getBest(st.id, L.no);
        return (
          `<button type="button" class="level-btn${b > 0 ? " cleared" : ""}" data-level="${L.no}" data-autofocus="${L.no === nextTarget().level && st.id === nextTarget().stationId ? "1" : ""}" style="--accent:${st.accent}">` +
            `<span class="lb-no">${L.no}단계</span>` +
            `<span class="lb-main"><b>${esc(L.name)}</b><small>${esc(L.hint)}</small></span>` +
            `<span class="lb-stars" aria-label="별 ${b}개">${starStr(b)}</span>` +
            `<span class="lb-go">시작 ▶</span>` +
          `</button>`
        );
      }).join("") +
      `</div>`;
    stationModal.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => { sfx("click"); closeModals(); }));
    stationModal.querySelectorAll(".level-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        sfx("click");
        startLevel(st.id, Number(btn.dataset.level));
      });
    });
    showModal(stationModal);
  }

  /* ---------- 플레이 루프 ---------- */
  let play = null;

  function clearPlayTimers() {
    if (!play || !play.timers) return;
    play.timers.forEach((id) => clearTimeout(id));
    play.timers = [];
  }

  function updatePlayHeader() {
    if (!play) return;
    const st = play.station;
    playEmblem.textContent = st.emoji;
    playEmblem.style.background = `radial-gradient(circle at 35% 30%, ${st.accent}, ${st.accent2})`;
    playStationName.textContent = st.name;
    playLevelName.textContent = `${play.level}단계 · ${play.levelInfo.name}`;
    playScore.textContent = `${Math.min(play.idx + 1, play.qs.length)}/${play.qs.length}`;
    speechCard.style.setProperty("--accent", st.accent);
    if (playCombo) {
      if (play.combo >= 2) {
        playCombo.hidden = false;
        playCombo.textContent = `🔥 x${play.combo}`;
      } else {
        playCombo.hidden = true;
      }
    }
  }

  function renderPips() {
    if (!play) return;
    playPips.innerHTML = play.qs.map((_, i) => {
      const cls = i < play.idx ? "pip done" : i === play.idx ? "pip current" : "pip";
      return `<span class="${cls}" aria-hidden="true"></span>`;
    }).join("") + `<span class="pip-label">${Math.min(play.idx + 1, play.qs.length)} / ${play.qs.length}</span>`;
  }

  function startLevel(stationId, level) {
    const st = getStation(stationId);
    if (!st) return;
    closeModals();
    forceCloseAllModals();
    if (window.HarborAudio) window.HarborAudio.unlock();
    const session = window.HarborGames.createSession(stationId, level);
    const qs = [];
    for (let i = 0; i < QUESTIONS_PER_LEVEL; i++) qs.push(session.next());
    play = {
      station: st,
      level,
      levelInfo: st.levels.find((L) => L.no === level) || st.levels[0],
      qs, idx: 0, mistakes: 0, locked: false, combo: 0, timers: []
    };
    hubScreen.hidden = true;
    playScreen.hidden = false;
    playScreen.scrollTop = 0;
    if (window.HarborAudio && typeof window.HarborAudio.setIntensity === "function") {
      window.HarborAudio.setIntensity(0.72);
    }
    sfx("whoosh");
    renderQuestion();
  }

  function renderQuestion() {
    if (!play) return;
    clearPlayTimers();
    const q = play.qs[play.idx];
    play.locked = false;
    const qIdx = play.idx;
    updatePlayHeader();
    renderPips();
    setFeedback("", "");
    setMascot("idle");
    updateMascot(heroMascot, "idle");
    promptText.textContent = q.prompt;
    btnHint.hidden = !q.hint;
    gameBoard.innerHTML = "";
    gameBoard.className = "game-board station-" + play.station.id;
    gameBoard.dataset.station = play.station.id;
    gameBoard.scrollTop = 0;

    const api = {
      root: gameBoard,
      locked: () => !play || play.locked || play.idx !== qIdx,
      answer: handleAnswer,
      sfx: (name, opts) => sfx(name, opts),
      speak: (text, force) => speak(text, force),
      timer: (fn, ms) => {
        const id = setTimeout(() => {
          if (play && play.idx === qIdx) fn();
        }, ms);
        if (play) play.timers.push(id);
        return id;
      },
      slow: () => isSlowMode()
    };
    try {
      window.HarborGames.render(play.station.id, q, api);
    } catch (err) {
      console.error("렌더 오류:", err);
      gameBoard.innerHTML = '<div class="render-fallback">문제를 준비하는 중이에요. 잠시 후 다시 시도해 주세요.</div>';
    }
    play.timers.push(setTimeout(() => {
      if (play && play.idx === qIdx && !play.locked) speak(q.prompt, true);
    }, 420));
  }

  function handleAnswer(correct, el, opts = {}) {
    if (!play || play.locked) return;
    const q = play.qs[play.idx];
    if (correct) {
      play.locked = true;
      play.combo++;
      if (el) el.classList.add("correct");
      sfx("correct", { combo: play.combo });
      if (window.HarborAudio && typeof window.HarborAudio.setIntensity === "function") {
        window.HarborAudio.setIntensity(Math.min(1, 0.65 + play.combo * 0.08));
      }
      if (window.HarborScene) {
        window.HarborScene.burstAt(el || gameBoard, {
          colors: play.station.colors,
          count: 20 + Math.min(20, play.combo * 5),
          ringR: 92,
          size: 7,
          speed: 320
        });
        if (play.combo >= 2) {
          const r = (el || gameBoard).getBoundingClientRect();
          window.HarborScene.popup(r.left + r.width / 2, r.top - 4, "콤보 x" + play.combo + "!", "#ffe08a", 26);
          if (play.combo >= 3 && typeof window.HarborScene.rocket === "function") {
            window.HarborScene.rocket(r.left + r.width / 2, Math.max(120, r.top - 80), play.station.accent);
          }
        }
      }
      setMascot("happy");
      updateMascot(heroMascot, "happy");
      const praise = PRAISE[Math.floor(Math.random() * PRAISE.length)];
      setFeedback(praise, "good");
      updatePlayHeader();
      renderPips();
      const delay = play.station.id === "patterns" ? 1650 : 1500;
      play.timers.push(setTimeout(() => {
        if (!play) return;
        play.idx++;
        if (play.idx >= play.qs.length) finishLevel();
        else renderQuestion();
      }, delay));
    } else {
      play.mistakes++;
      play.combo = 0;
      updatePlayHeader();
      if (window.HarborAudio && typeof window.HarborAudio.setIntensity === "function") {
        window.HarborAudio.setIntensity(0.65);
      }
      sfx("wrong");
      if (window.HarborScene) window.HarborScene.shake(5);
      setMascot("think");
      if (el) {
        el.classList.add("wrong");
        if (opts && opts.disableOnWrong) el.disabled = true;
        setTimeout(() => { try { el.classList.remove("wrong"); } catch (_) {} }, 560);
      }
      setFeedback((q.hint ? "괜찮아요! " + q.hint : ENCOURAGE[Math.floor(Math.random() * ENCOURAGE.length)]), "try");
    }
  }

  function finishLevel() {
    if (!play) return;
    clearPlayTimers();
    const st = play.station;
    const level = play.level;
    const levelInfo = play.levelInfo;
    const mistakes = play.mistakes;
    const stars = mistakes === 0 ? 3 : mistakes === 1 ? 2 : 1;
    const key = `${st.id}:${level}`;
    const prev = getBest(st.id, level);
    const isNew = stars > prev;
    if (isNew) progress.best[key] = stars;
    progress.plays = (progress.plays || 0) + 1;
    saveProgress();
    renderHub();
    showResult({ station: st, level, levelInfo, mistakes, stars, prev, isNew });
    sfx("win");
    if (window.HarborScene) window.HarborScene.celebrate();
    const say = stars === 3 ? "완벽해요! 별 세 개를 모두 모았어요!" : stars === 2 ? "멋져요! 별 두 개를 모았어요!" : "해냈어요! 별 하나를 모았어요!";
    setTimeout(() => speak(say, true), 600);
    saveToD1({ station: st, level, levelInfo, mistakes, stars });
  }

  function nextAfter(stationId, level) {
    const stIdx = STATIONS.findIndex((s) => s.id === stationId);
    if (level < 3) return { type: "level", stationId, level: level + 1 };
    if (stIdx < STATIONS.length - 1) return { type: "level", stationId: STATIONS[stIdx + 1].id, level: 1 };
    return { type: "home" };
  }

  function showResult(rec) {
    const st = rec.station;
    const title = rec.stars === 3 ? "완벽해요! 별빛이 환해졌어요!" : rec.stars === 2 ? "멋져요! 등대가 반짝여요!" : "해냈어요! 한 걸음 더 밝아졌어요!";
    const next = nextAfter(st.id, rec.level);
    const nextLabel = next.type === "home" ? "🏝️ 항구로 돌아가기" : (rec.level < 3 ? "▶ 다음 단계 도전" : "▶ 다음 섬으로");
    const starHtml = [1, 2, 3].map((i) => `<span class="res-star${i <= rec.stars ? " on" : ""}" style="--i:${i}">★</span>`).join("");
    resultModal.style.setProperty("--accent", st.accent);
    resultModal.style.setProperty("--glow", st.glow);
    resultModal.innerHTML =
      `<div class="res-glow" style="--accent:${st.accent};--glow:${st.glow}" aria-hidden="true"></div>` +
      `<div class="res-emblem" aria-hidden="true">${st.emoji}</div>` +
      `<div class="res-kicker">${esc(st.name)} · ${rec.level}단계 ${esc(rec.levelInfo.name)}</div>` +
      `<h2 id="resultTitle">${title}</h2>` +
      `<div class="res-stars" aria-label="별 ${rec.stars}개">${starHtml}</div>` +
      (rec.isNew && rec.prev > 0 ? `<div class="res-new">✨ 최고 기록 갱신! ✨</div>` : rec.prev === 0 && rec.stars === 3 ? `<div class="res-new">✨ 첫 도전에 별 3개! ✨</div>` : "") +
      `<p class="res-sub">${rec.mistakes === 0 ? "한 번도 틀리지 않고 모두 맞혔어요!" : `실수 ${rec.mistakes}번 만에 모두 맞혔어요. 다시 해 보면 더 좋아져요!`}</p>` +
      `<div class="res-stats">` +
        `<div class="res-stat"><b>${QUESTIONS_PER_LEVEL}/${QUESTIONS_PER_LEVEL}</b><span>푼 문제</span></div>` +
        `<div class="res-stat"><b>${rec.mistakes}</b><span>실수</span></div>` +
        `<div class="res-stat"><b>${rec.stars} / 3</b><span>모은 별</span></div>` +
      `</div>` +
      `<div class="res-actions">` +
        `<button type="button" class="res-btn soft" data-res="home">🏝️ 항구로</button>` +
        `<button type="button" class="res-btn warn" data-res="retry">↻ 다시 도전</button>` +
        `<button type="button" class="res-btn primary" data-res="next" data-autofocus="1">${nextLabel}</button>` +
      `</div>`;
    resultModal.querySelectorAll(".res-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        sfx("click");
        const action = btn.dataset.res;
        if (action === "home") {
          forceCloseAllModals();
          showHub();
        } else if (action === "retry") {
          forceCloseAllModals();
          startLevel(st.id, rec.level);
        } else if (action === "next") {
          forceCloseAllModals();
          if (next.type === "home") showHub();
          else startLevel(next.stationId, next.level);
        }
      });
    });
    showModal(resultModal);
  }

  async function saveToD1(rec) {
    if (!window.D1Bridge || typeof window.D1Bridge.saveRecord !== "function") return;
    try {
      const res = await window.D1Bridge.saveRecord({
        game: "math_harbor",
        stage: `${rec.station.name} ${rec.level}단계`,
        score: rec.stars * 100 - rec.mistakes * 10,
        summary: `${rec.station.name} ${rec.level}단계(${rec.levelInfo.name}) · 별 ${rec.stars}/3 · 실수 ${rec.mistakes}회`,
        payload: {
          station: rec.station.id,
          level: rec.level,
          stars: rec.stars,
          mistakes: rec.mistakes,
          totalStars: totalStars(),
          plays: progress.plays
        }
      });
      if (res && res.ok) toast("학습 기록이 저장되었어요!");
    } catch (_) {}
  }

  function showHub() {
    if (play) {
      clearPlayTimers();
      play = null;
    }
    if (window.HarborAudio) window.HarborAudio.stopSpeak();
    forceCloseAllModals();
    playScreen.hidden = true;
    hubScreen.hidden = false;
    hubScreen.scrollTop = 0;
    if (window.HarborAudio && typeof window.HarborAudio.setIntensity === "function") {
      window.HarborAudio.setIntensity(0.35);
    }
    if (window.HarborScene) window.HarborScene.clearFx();
    renderHub();
  }

  /* ---------- 플레이 버튼 & HUD ---------- */
  function bindUI() {
    heroMascotArt.innerHTML = mascotSvg("heroM");
    coachMascot.innerHTML = mascotSvg("coachM");

    // 전체화면
    if (window.D1Bridge && typeof window.D1Bridge.bindFullscreenButton === "function" && btnFullscreen) {
      window.D1Bridge.bindFullscreenButton(btnFullscreen, {
        enterText: "⛶ 전체화면",
        exitText: "⛶ 창모드"
      });
    } else if (btnFullscreen) {
      btnFullscreen.addEventListener("click", () => {
        try {
          if (!document.fullscreenElement) document.documentElement.requestFullscreen();
          else document.exitFullscreen();
        } catch (_) {}
      });
    }

    // HUD 토글
    btnMusic.addEventListener("click", () => {
      settings.music = !settings.music;
      if (window.HarborAudio) window.HarborAudio.unlock();
      applySettings();
      if (settings.music) sfx("star");
      else sfx("click");
    });
    btnSfx.addEventListener("click", () => {
      settings.sfx = !settings.sfx;
      if (window.HarborAudio) window.HarborAudio.unlock();
      applySettings();
      if (settings.sfx) sfx("correct");
    });
    btnVoice.addEventListener("click", () => {
      settings.voice = !settings.voice;
      if (window.HarborAudio) window.HarborAudio.unlock();
      applySettings();
      sfx("click");
      if (settings.voice) speak("음성 안내를 켰어요.", true);
    });

    btnHelp.addEventListener("click", () => { sfx("click"); showModal(helpModal); });
    btnSettings.addEventListener("click", () => { sfx("click"); syncHudToggles(); showModal(settingsModal); });

    // 허브 이어하기
    btnContinue.addEventListener("click", () => {
      sfx("click");
      if (window.HarborAudio) window.HarborAudio.unlock();
      const t = nextTarget();
      startLevel(t.stationId, t.level);
    });

    // 플레이 화면
    btnLeavePlay.addEventListener("click", () => {
      sfx("click");
      showHub();
    });
    btnReplay.addEventListener("click", () => {
      if (!play) return;
      sfx("click");
      speak(play.qs[play.idx].prompt, true);
    });
    btnHint.addEventListener("click", () => {
      if (!play) return;
      const q = play.qs[play.idx];
      if (!q || !q.hint) return;
      sfx("flip");
      setFeedback("💡 " + q.hint, "hint");
      speak(q.hint, true);
    });

    // 모달 공통 닫기
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) closeModals();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeModals();
    });
    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", () => { sfx("click"); closeModals(); });
    });

    // 설정 모달
    const setCalmBtn = $("setCalm");
    const setBigBtn = $("setBig");
    if (setCalmBtn) setCalmBtn.addEventListener("click", () => {
      settings.calm = !settings.calm;
      sfx("click");
      applySettings();
      toast(settings.calm ? "저자극 모드를 켰어요" : "저자극 모드를 껐어요");
    });
    if (setBigBtn) setBigBtn.addEventListener("click", () => {
      settings.big = !settings.big;
      sfx("click");
      applySettings();
    });
    const btnOpenSped = $("btnOpenSped");
    const btnOpenAac = $("btnOpenAac");
    if (btnOpenSped) btnOpenSped.addEventListener("click", () => {
      if (window.D1Bridge && window.D1Bridge.openSpedSettingsModal) {
        closeModals();
        window.D1Bridge.openSpedSettingsModal();
      } else toast("맞춤 지원 설정을 사용할 수 없어요");
    });
    if (btnOpenAac) btnOpenAac.addEventListener("click", () => {
      if (window.D1Bridge && window.D1Bridge.openAacModal) {
        closeModals();
        window.D1Bridge.openAacModal();
      } else toast("도움 말판을 사용할 수 없어요");
    });

    // 첫 상호작용에서 오디오 잠금 해제
    const unlockOnce = () => {
      if (window.HarborAudio) window.HarborAudio.unlock();
      window.removeEventListener("pointerdown", unlockOnce);
      window.removeEventListener("keydown", unlockOnce);
    };
    window.addEventListener("pointerdown", unlockOnce, { passive: true });
    window.addEventListener("keydown", unlockOnce);

    // D1 맞춤 지원 설정과 동기화
    if (window.D1Bridge) {
      try {
        const prefs = window.D1Bridge.getSpedPrefs ? window.D1Bridge.getSpedPrefs() : null;
        if (prefs) d1Slow = Boolean(prefs.slowPace || prefs.easyMode);
        if (typeof window.D1Bridge.onSpedPrefsChange === "function") {
          window.D1Bridge.onSpedPrefsChange((p) => {
            d1Slow = Boolean(p && (p.slowPace || p.easyMode));
            applySettings();
          });
        }
      } catch (_) {}
    }
  }

  function init() {
    if (window.HarborScene) window.HarborScene.init(bgCanvas);
    bindUI();
    applySettings(false);
    renderHub();
    updateMascot(heroMascot, "idle");
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
