"use strict";

/* ============================================================
   해피24 편의점 실습실
   업무: 유통기한 점검 · 선입선출 진열 · 계산대 응대 · 매장 정리 · 재고 세기
   ============================================================ */
(() => {
  const $ = (id) => document.getElementById(id);

  const STARS_KEY = "happy24.store.stars.v1";
  const COMPLETED_KEY = "happy24.store.completed.v1";
  const KV_COMPLETED_KEY = "happy24.store.completed";
  const TODAY_MM = 12;
  const TODAY_DD = 15;

  const PRODUCTS = {
    milk: { emoji: "🥛", name: "바나나맛 우유", price: 1700 },
    kimbap: { emoji: "🍙", name: "참치마요 삼각김밥", price: 1400 },
    juice: { emoji: "🧃", name: "포도주스", price: 1800 },
    ramen: { emoji: "🍜", name: "컵라면", price: 1300 },
    choco: { emoji: "🍫", name: "초코바", price: 1500 },
    bread: { emoji: "🍞", name: "소금빵", price: 2200 },
    coffee: { emoji: "☕", name: "따뜻한 커피", price: 2500 },
    cookie: { emoji: "🍪", name: "버터 쿠키", price: 1600 },
    soda: { emoji: "🥤", name: "탄산음료", price: 2000 }
  };

  const JOB_ORDER = ["intake", "expiry", "fifo", "checkout", "clean", "count"];
  const DAILY_ORDER = ["intake", "expiry", "fifo", "count", "clean", "checkout"];

  const JOB_META = {
    intake: {
      num: 1, emoji: "📦", label: "물류 입고 검수", short: "물류 검수",
      title: "들어온 물건을 확인하고 분류해요",
      desc: "거래명세서 수량을 확인하고 냉장·상온 상품으로 나누어 보관해요"
    },
    expiry: {
      num: 2, emoji: "🧺", label: "유통기한 점검", short: "유통기한 점검",
      title: "유통기한을 확인해요",
      desc: "오늘보다 이전 날짜 상품을 찾아 폐기함에 넣어요"
    },
    fifo: {
      num: 3, emoji: "🥛", label: "선입선출·전면 진열", short: "선입선출 진열",
      title: "먼저 온 상품을 앞에 바르게 세워요",
      desc: "가장 먼저 팔 상품을 맨 앞으로 옮기고 앞면을 정면으로 맞춰요"
    },
    checkout: {
      num: 4, emoji: "🧾", label: "계산대 응대", short: "계산대 응대",
      title: "손님의 물건을 계산해요",
      desc: "상품 스캔 → 봉투 확인 → 결제 → 영수증 건네며 인사해요"
    },
    clean: {
      num: 5, emoji: "🧽", label: "매장 정리·청소", short: "매장 정리",
      title: "매장을 깨끗하고 안전하게 점검해요",
      desc: "도구를 골라 매장을 닦고 냉장고 온도(0~10℃)까지 확인해요"
    },
    count: {
      num: 6, emoji: "🔢", label: "재고 세기", short: "재고 세기",
      title: "남은 상품 수를 세어요",
      desc: "상품을 하나씩 누르며 세고 알맞은 수를 골라요"
    }
  };

  const INTAKE_ITEMS = [
    { id: "in_milk", product: "milk", qty: 6, zone: "cold" },
    { id: "in_kimbap", product: "kimbap", qty: 4, zone: "cold" },
    { id: "in_ramen", product: "ramen", qty: 8, zone: "ambient" },
    { id: "in_juice", product: "juice", qty: 5, zone: "cold" },
    { id: "in_choco", product: "choco", qty: 10, zone: "ambient" },
    { id: "in_cookie", product: "cookie", qty: 6, zone: "ambient" }
  ];

  const MODE_LABELS = { auto: "자동연습", manual: "수동연습", practicum: "실습모드" };

  const EXPIRY_ITEMS = [
    { id: "e_milk", product: "milk", date: "12/14" },
    { id: "e_kimbap", product: "kimbap", date: "12/15" },
    { id: "e_juice", product: "juice", date: "12/18" },
    { id: "e_ramen", product: "ramen", date: "12/20" },
    { id: "e_choco", product: "choco", date: "12/13" },
    { id: "e_bread", product: "bread", date: "12/15" },
    { id: "e_coffee", product: "coffee", date: "12/16" },
    { id: "e_cookie", product: "cookie", date: "12/17" }
  ];

  const FIFO_SLOTS = [
    {
      product: "milk",
      items: [
        { id: "f0a", date: "12/18" },
        { id: "f0b", date: "12/16" },
        { id: "f0c", date: "12/20" }
      ]
    },
    {
      product: "kimbap",
      items: [
        { id: "f1a", date: "12/22" },
        { id: "f1b", date: "12/17" },
        { id: "f1c", date: "12/19" }
      ]
    },
    {
      product: "juice",
      items: [
        { id: "f2a", date: "12/21" },
        { id: "f2b", date: "12/25" },
        { id: "f2c", date: "12/15" }
      ]
    }
  ];

  const SCENARIOS = [
    {
      avatar: "🐰", name: "토끼 손님",
      items: ["kimbap", "milk"],
      needsBag: false,
      method: "cash", tender: 5000,
      order: "참치마요 삼각김밥이랑 우유 계산해 주세요! 봉투는 괜찮아요."
    },
    {
      avatar: "🐻", name: "곰돌이 손님",
      items: ["ramen", "choco", "soda"],
      needsBag: true,
      method: "card", tender: 0,
      order: "컵라면, 초코바, 탄산음료에 봉투 하나 추가해서 카드로 계산할게요!"
    },
    {
      avatar: "🦊", name: "여우 손님",
      items: ["coffee", "bread"],
      needsBag: false,
      method: "cash", tender: 10000,
      order: "따뜻한 커피랑 소금빵 부탁해요. 봉투는 필요 없고 현금으로 낼게요!"
    },
    {
      avatar: "🐼", name: "판다 손님",
      items: ["juice", "cookie"],
      needsBag: true,
      method: "mobile", tender: 0,
      order: "포도주스랑 버터 쿠키에 봉투 하나 주시고, 모바일 페이로 계산할게요!"
    }
  ];

  const CLEAN_TOOLS = [
    { id: "cloth", emoji: "🧽", label: "걸레" },
    { id: "broom", emoji: "🧹", label: "쓰레기 줍기" },
    { id: "basket", emoji: "🧺", label: "바구니 정리" },
    { id: "fridge", emoji: "❄️", label: "냉장고 닫기" },
    { id: "temp", emoji: "🌡️", label: "온도계 확인" }
  ];

  const CLEAN_SPOTS = [
    { id: "drink", emoji: "🥤", label: "바닥에 쏟아진 음료", tool: "cloth", doneLabel: "반짝반짝!" },
    { id: "receipt", emoji: "🧾", label: "떨어진 영수증", tool: "broom", doneLabel: "깨끗!" },
    { id: "baskets", emoji: "🧺", label: "어질러진 바구니", tool: "basket", doneLabel: "가지런!" },
    { id: "fridge", emoji: "🚪", label: "열려 있는 냉장고 문", tool: "fridge", doneLabel: "냉장고 닫힘!" },
    { id: "tempcheck", emoji: "🌡️", label: "냉장고 온도 (4℃) 점검", tool: "temp", doneLabel: "4℃ 정상!" }
  ];

  const COUNT_ROUNDS = [
    { product: "milk", count: 7 },
    { product: "ramen", count: 9 },
    { product: "juice", count: 6 }
  ];

  const DEFAULT_PREFS = { easyMode: false, ttsAuto: false, slowPace: false };

  const state = {
    jobId: "expiry",
    courseMode: false,
    practiceMode: "auto",
    easyMode: false,
    voiceEnabled: false,
    soundEnabled: true,
    slowPace: false,
    paused: false,
    stars: 0,
    completedCount: 0,
    job: null,
    jobActive: false,
    jobToken: 0,
    jobMistakes: 0,
    jobSuccesses: 0,
    jobStartTime: 0,
    feedback: null,
    lastGuidanceKey: "",
    pendingNextJob: null
  };

  const sceneRoot = $("sceneRoot");
  const jobDrawer = $("jobDrawer");
  const jobPickerBtn = $("jobPickerBtn");
  const currentJobLabel = $("currentJobLabel");
  const scoreBadge = $("scoreBadge");
  const scheduleStrip = $("scheduleStrip");
  const firstThenBar = $("firstThenBar");
  const guidanceBanner = $("guidanceBanner");
  const guidanceEmoji = $("guidanceEmoji");
  const guidanceText = $("guidanceText");
  const actionBar = $("actionBar");
  const completeModal = $("completeModal");
  const transitionModal = $("transitionModal");
  const breakModal = $("breakModal");

  const isAuto = () => state.practiceMode === "auto";

  function esc(s) {
    return String(s ?? "").replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
    }[ch]));
  }

  function formatWon(n) {
    return Number(n || 0).toLocaleString("ko-KR") + "원";
  }

  function parseMMDD(str) {
    const parts = String(str || "").split("/");
    return (Number(parts[0]) || 0) * 100 + (Number(parts[1]) || 0);
  }

  function todayValue() {
    return TODAY_MM * 100 + TODAY_DD;
  }

  function oldestItem(items) {
    return items.reduce((best, it) => (parseMMDD(it.date) < parseMMDD(best.date) ? it : best), items[0]);
  }

  /* ============================================================
     소리 · 음성
     ============================================================ */
  let audioCtx = null;
  let audioMaster = null;

  function ensureAudio() {
    if (!state.soundEnabled) return null;
    try {
      if (!audioCtx) {
        const Ctor = window.AudioContext || window.webkitAudioContext;
        if (!Ctor) return null;
        audioCtx = new Ctor();
        const comp = audioCtx.createDynamicsCompressor();
        comp.threshold.value = -16;
        comp.knee.value = 18;
        comp.ratio.value = 4.5;
        comp.attack.value = 0.004;
        comp.release.value = 0.14;
        const masterGain = audioCtx.createGain();
        masterGain.gain.value = 0.94;

        const delay = audioCtx.createDelay(0.3);
        delay.delayTime.value = 0.065;
        const lp = audioCtx.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.value = 1900;
        const rvGain = audioCtx.createGain();
        rvGain.gain.value = 0.18;

        comp.connect(masterGain);
        comp.connect(delay);
        delay.connect(lp);
        lp.connect(rvGain);
        rvGain.connect(masterGain);
        masterGain.connect(audioCtx.destination);
        audioMaster = comp;
      }
      if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
      return audioCtx;
    } catch (_) {
      return null;
    }
  }

  function playTone(freq, duration = 0.12, delay = 0, gain = 0.05, type = "sine") {
    const ctx = ensureAudio();
    if (!ctx) return;
    try {
      const t0 = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = state.slowPace && (type === "sawtooth" || type === "square") ? "triangle" : type;
      osc.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(gain, t0 + 0.014);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
      osc.connect(g);
      g.connect(audioMaster || ctx.destination);
      osc.start(t0);
      osc.stop(t0 + duration + 0.04);
    } catch (_) {}
  }

  function sfx(kind) {
    if (!state.soundEnabled) return;
    if (kind === "ok") {
      playTone(587.33, 0.11, 0, 0.055, "triangle");
      playTone(783.99, 0.16, 0.085, 0.055, "sine");
      playTone(1174.66, 0.14, 0.14, 0.024, "sine");
    } else if (kind === "fanfare") {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
        playTone(f, 0.24, i * 0.095, 0.055, i % 2 ? "sine" : "triangle");
      });
    } else if (kind === "gentle") {
      playTone(392, 0.16, 0, 0.038, "sine");
      playTone(329.63, 0.2, 0.1, 0.032, "sine");
    } else if (kind === "beep") {
      // 실제 POS 바코드 레이저 이중음
      playTone(1760, 0.065, 0, 0.048, "sine");
      playTone(2349.32, 0.085, 0.055, 0.042, "sine");
    } else if (kind === "tick") {
      playTone(740, 0.06, 0, 0.035, "triangle");
    } else if (kind === "click") {
      playTone(620, 0.065, 0, 0.036, "sine");
      playTone(930, 0.05, 0.015, 0.018, "triangle");
    }
  }

  function stopSpeak() {
    try {
      if (window.D1Bridge && typeof window.D1Bridge.stopSpeak === "function") {
        window.D1Bridge.stopSpeak();
      } else if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    } catch (_) {}
  }

  function speakKorean(text, force = false) {
    if (!force && !state.voiceEnabled) return;
    if (!text) return;
    const rate = state.slowPace ? 0.82 : 0.94;
    try {
      if (window.D1Bridge && typeof window.D1Bridge.speakText === "function") {
        window.D1Bridge.speakText(text, rate, 1.02);
        return;
      }
      if ("speechSynthesis" in window) {
        const synth = window.speechSynthesis;
        synth.cancel();
        const u = new SpeechSynthesisUtterance(String(text));
        u.lang = "ko-KR";
        u.rate = rate;
        u.pitch = 1.02;
        synth.speak(u);
      }
    } catch (_) {}
  }

  function isBlockingModalOpen() {
    return !completeModal.classList.contains("hidden") || !transitionModal.classList.contains("hidden");
  }

  /* ============================================================
     피드백 · 안내 문장
     ============================================================ */
  let feedbackTimer = null;
  let feedbackSeq = 0;

  function clearFeedback() {
    if (feedbackTimer) clearTimeout(feedbackTimer);
    feedbackTimer = null;
    state.feedback = null;
  }

  function flashFeedback(emoji, text, easy, opts = {}) {
    if (feedbackTimer) clearTimeout(feedbackTimer);
    state.feedback = {
      id: ++feedbackSeq,
      emoji,
      text,
      easy: easy || text,
      gentle: Boolean(opts.gentle)
    };
    updateGuidance(false, true);
    const duration = opts.duration || 2600;
    feedbackTimer = setTimeout(() => {
      if (state.feedback && state.feedback.id === feedbackSeq) {
        state.feedback = null;
        feedbackTimer = null;
        updateGuidance(false, false);
      }
    }, duration);
  }

  function updateGuidance(forceSpeak = false, autoSpeak = true) {
    const g = state.feedback || getGuidanceInfo();
    const display = state.easyMode && g.easy ? g.easy : g.text;
    guidanceEmoji.textContent = g.emoji || "🏪";
    guidanceText.textContent = display;
    guidanceBanner.classList.toggle("gentle-hint", Boolean(state.feedback && state.feedback.gentle));
    const key = state.feedback ? "fb:" + state.feedback.id : "g:" + display;
    const changed = key !== state.lastGuidanceKey;
    state.lastGuidanceKey = key;
    if (!state.jobActive) return;
    if (state.voiceEnabled && (forceSpeak || (autoSpeak && changed)) && !state.paused && !isBlockingModalOpen()) {
      speakKorean(display, true);
    }
  }

  function getGuidanceInfo() {
    const job = state.job;
    const meta = JOB_META[state.jobId];
    if (!job || !meta) return { emoji: "🏪", text: "편의점 매장을 준비하고 있어요.", easy: "편의점 매장을 준비해요." };

    if (state.jobId === "intake") {
      if (!job.slipChecked) {
        return {
          emoji: "📋",
          text: "먼저 [거래명세서 수량 확인] 버튼을 눌러 도착한 박스 개수를 확인해요.",
          easy: "먼저 명세서 확인 버튼을 눌러요."
        };
      }
      const nextItem = job.items.find((it) => !it.zoneDone);
      if (!nextItem) {
        return { emoji: "✅", text: "모든 입고 상품을 냉장·상온으로 분류했어요!", easy: "물류 정리를 다 했어요." };
      }
      const p = PRODUCTS[nextItem.product];
      return {
        emoji: "📦",
        text: `${p.name}을 골라 [❄️ 냉장 보관함]이나 [📦 상온 보관함]에 넣어요.`,
        easy: `${p.name}을 고르고 냉장 또는 상온 상자를 눌러요.`
      };
    }

    if (state.jobId === "expiry") {
      return {
        emoji: "🔎",
        text: "오늘은 12월 15일이에요. 유통기한이 오늘보다 앞인 상품을 골라 폐기함에 넣어요.",
        easy: "오늘은 12월 15일. 날짜가 지난 상품을 눌러요."
      };
    }

    if (state.jobId === "fifo") {
      const idx = job.slots.findIndex((s) => !s.solved);
      if (idx < 0) {
        return { emoji: "✅", text: "모든 진열대의 선입선출과 전면 진열을 마쳤어요.", easy: "진열을 다 마쳤어요." };
      }
      const slot = job.slots[idx];
      if (!slot.frontMoved) {
        return {
          emoji: "🥛",
          text: `진열대 ${idx + 1}에서 가장 먼저 팔 상품을 골라 맨 앞으로 보내요.`,
          easy: `진열대 ${idx + 1}에서 날짜가 제일 빠른 상품을 눌러요.`
        };
      }
      return {
        emoji: "✨",
        text: `진열대 ${idx + 1}의 기울어진 상품을 눌러 앞면이 정면을 보게 세워요.`,
        easy: `기울어진 상품을 눌러 바르게 세워요.`
      };
    }

    if (state.jobId === "checkout") {
      if (job.phase === "scan") {
        return {
          emoji: "📦",
          text: "손님이 주신 상품을 하나씩 눌러 바코드를 찍어요.",
          easy: "상품을 하나씩 눌러요. 삐 소리가 나요."
        };
      }
      if (job.phase === "bag") {
        return {
          emoji: "🛍️",
          text: "손님에게 봉투가 필요한지 확인하고 알맞은 버튼을 눌러요.",
          easy: "손님 말풍선을 보고 봉투 버튼을 눌러요."
        };
      }
      if (job.phase === "pay") {
        return {
          emoji: "💳",
          text: "결제 방법을 골라요. 손님이 원하는 방법을 확인해요.",
          easy: "카드·현금·모바일 페이 중에서 손님이 원하는 것을 눌러요."
        };
      }
      if (job.phase === "cash") {
        return {
          emoji: "💵",
          text: "받은 돈에서 물건 값을 빼고 거슬러 줄 돈을 골라요.",
          easy: "거슬러 줄 돈을 골라요. 받은 돈에서 물건 값을 빼요."
        };
      }
      if (job.phase === "receipt") {
        return {
          emoji: "🧾",
          text: "영수증을 건네며 밝게 인사해요.",
          easy: "영수증을 주고 '감사합니다'라고 말해요."
        };
      }
      return {
        emoji: "🙋",
        text: "다음 손님을 맞이할 준비를 해요.",
        easy: "다음 손님을 불러요."
      };
    }

    if (state.jobId === "clean") {
      if (job.selectedTool) {
        const tool = CLEAN_TOOLS.find((t) => t.id === job.selectedTool);
        return {
          emoji: tool ? tool.emoji : "🧽",
          text: `${tool ? tool.label : "고른 도구"}로 정리가 필요한 곳을 눌러요.`,
          easy: `${tool ? tool.label : "도구"}를 들고 정리할 곳을 눌러요.`
        };
      }
      return {
        emoji: "🧽",
        text: "아래에서 알맞은 도구를 고른 뒤 정리가 필요한 곳을 눌러요.",
        easy: "아래에서 도구를 고르고, 정리할 곳을 눌러요."
      };
    }

    if (state.jobId === "count") {
      const round = job.rounds[job.roundIndex];
      const p = PRODUCTS[round.product];
      return {
        emoji: "🔢",
        text: `${p.name}이 모두 몇 개인지 세어 보고 알맞은 숫자를 골라요.`,
        easy: `${p.name}을 하나씩 누르며 세고, 숫자를 눌러요.`
      };
    }

    return { emoji: meta.emoji, text: meta.desc, easy: meta.desc };
  }

  /* ============================================================
     순서표 · 지금→다음
     ============================================================ */
  function getScheduleItems() {
    const job = state.job;
    if (!job) return [];
    let labels = [];
    let current = 0;

    if (state.jobId === "intake") {
      labels = ["명세서 확인", "신선식품 냉장", "상온 상품 정리", "검수 완료"];
      const coldTotal = job.items.filter((i) => i.zone === "cold").length;
      const coldDone = job.items.filter((i) => i.zone === "cold" && i.zoneDone).length;
      const allDone = job.items.every((i) => i.zoneDone);
      current = !job.slipChecked ? 0 : allDone ? 4 : coldDone < coldTotal ? 1 : 2;
    } else if (state.jobId === "expiry") {
      labels = ["오늘 날짜 확인", "유통기한 점검", "폐기함에 담기", "점검 완료"];
      const total = job.items.filter((i) => i.expired).length;
      const found = job.items.filter((i) => i.expired && i.removed).length;
      current = found === 0 ? 1 : found >= total ? 4 : 2;
    } else if (state.jobId === "fifo") {
      labels = ["1번 진열대", "2번 진열대", "3번 진열대", "진열 완료"];
      const solved = job.slots.filter((s) => s.solved).length;
      current = solved >= 3 ? 4 : solved;
    } else if (state.jobId === "checkout") {
      labels = ["상품 스캔", "봉투 확인", "결제하기", "감사 인사"];
      if (job.phase === "scan") current = 0;
      else if (job.phase === "bag") current = 1;
      else if (job.phase === "pay" || job.phase === "cash" || job.phase === "finishing") current = 2;
      else if (job.phase === "receipt") current = 3;
      else current = 4;
    } else if (state.jobId === "clean") {
      labels = CLEAN_SPOTS.map((s) => s.label);
      const firstUndone = job.spots.findIndex((s) => !s.done);
      current = firstUndone < 0 ? CLEAN_SPOTS.length : firstUndone;
    } else if (state.jobId === "count") {
      labels = ["1번 상품 세기", "2번 상품 세기", "3번 상품 세기", "재고 확인 완료"];
      const solved = job.rounds.filter((r) => r.solved).length;
      current = solved >= 3 ? 4 : solved;
    }

    return labels.map((label, idx) => ({
      label,
      state: idx < current ? "done" : idx === current ? "current" : "todo"
    }));
  }

  function getNowNext() {
    const job = state.job;
    if (!job) return { now: "준비하기", next: "첫 업무" };

    if (state.jobId === "intake") {
      if (!job.slipChecked) return { now: "거래명세서 수량 확인", next: "신선·상온 상품 분류" };
      const allDone = job.items.every((i) => i.zoneDone);
      if (allDone) return { now: "물류 검수 마침", next: "업무 완료" };
      if (job.selectedId) {
        const it = job.items.find((x) => x.id === job.selectedId);
        return { now: `${PRODUCTS[it.product].name} 보관함 고르기`, next: "남은 입고 상품 분류" };
      }
      return { now: "입고 상품 고르기", next: "냉장·상온 보관함 넣기" };
    }

    if (state.jobId === "expiry") {
      const total = job.items.filter((i) => i.expired).length;
      const found = job.items.filter((i) => i.expired && i.removed).length;
      if (found >= total) return { now: "점검 마침", next: "업무 완료" };
      return {
        now: found === 0 ? "오늘 날짜와 상품 날짜 비교" : "남은 지난 상품 찾기",
        next: "폐기함에 담기"
      };
    }

    if (state.jobId === "fifo") {
      const idx = job.slots.findIndex((s) => !s.solved);
      if (idx < 0) return { now: "진열 마침", next: "업무 완료" };
      return {
        now: `${idx + 1}번 진열대에서 가장 빠른 날짜 고르기`,
        next: idx < 2 ? `${idx + 2}번 진열대 정리` : "진열 완료"
      };
    }

    if (state.jobId === "checkout") {
      const isLastCustomer = job.roundIndex >= job.roundScenarios.length - 1;
      if (job.phase === "scan") return { now: "상품 바코드 찍기", next: "봉투 필요 여부 확인" };
      if (job.phase === "bag") return { now: "봉투 필요 여부 확인", next: "결제 방법 고르기" };
      if (job.phase === "pay") return { now: "결제 방법 고르기", next: "영수증·인사" };
      if (job.phase === "cash") return { now: "거스름돈 고르기", next: "영수증·인사" };
      if (job.phase === "receipt") {
        return { now: "영수증 건네며 인사", next: isLastCustomer ? "업무 완료" : "다음 손님 맞이" };
      }
      return { now: "다음 손님 맞이", next: "상품 스캔" };
    }

    if (state.jobId === "clean") {
      const remaining = job.spots.filter((s) => !s.done).length;
      if (remaining === 0) return { now: "매장 정리 마침", next: "업무 완료" };
      if (job.selectedTool) {
        const tool = CLEAN_TOOLS.find((t) => t.id === job.selectedTool);
        return { now: `${tool ? tool.label : "도구"}로 정리하기`, next: "정리할 곳 누르기" };
      }
      return { now: "알맞은 도구 고르기", next: `남은 ${remaining}곳 정리하기` };
    }

    if (state.jobId === "count") {
      const round = job.rounds[job.roundIndex];
      const p = PRODUCTS[round.product];
      const nextRound = job.rounds[job.roundIndex + 1];
      return {
        now: `${p.name} 세기`,
        next: nextRound ? `${PRODUCTS[nextRound.product].name} 세기` : "재고 확인 완료"
      };
    }

    return { now: "실습하기", next: "업무 완료" };
  }

  /* ============================================================
     렌더링: 상단 · 순서표 · 장면
     ============================================================ */
  function syncTopControls() {
    const meta = JOB_META[state.jobId];
    if (currentJobLabel) {
      if (state.courseMode) {
        const idx = DAILY_ORDER.indexOf(state.jobId);
        currentJobLabel.textContent = `🏪 하루 근무 ${idx + 1}/${DAILY_ORDER.length} · ${meta.short}`;
      } else {
        currentJobLabel.textContent = `${meta.emoji} ${meta.num}. ${meta.label}`;
      }
    }
    if (scoreBadge) scoreBadge.textContent = `★ ${state.stars}`;
    document.querySelectorAll(".pmode-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.pmode === state.practiceMode);
    });
    const easyBtn = $("easyBtn");
    if (easyBtn) {
      easyBtn.textContent = `📖 쉬운 말: ${state.easyMode ? "켜짐" : "꺼짐"}`;
      easyBtn.classList.toggle("active", state.easyMode);
    }
    const voiceBtn = $("voiceBtn");
    if (voiceBtn) {
      voiceBtn.textContent = `🔊 음성: ${state.voiceEnabled ? "켜짐" : "꺼짐"}`;
      voiceBtn.classList.toggle("active", state.voiceEnabled);
    }
    const soundBtn = $("soundBtn");
    if (soundBtn) {
      soundBtn.textContent = `🔔 소리: ${state.soundEnabled ? "켜짐" : "꺼짐"}`;
      soundBtn.classList.toggle("active", state.soundEnabled);
    }
  }

  function renderSchedule() {
    const items = getScheduleItems();
    if (!scheduleStrip) return;
    scheduleStrip.innerHTML = items.map((it, idx) => (
      `<div class="step-card ${it.state}">` +
      `<span class="step-num">${it.state === "done" ? "✓" : idx + 1}</span>` +
      `<span>${esc(it.label)}</span></div>`
    )).join('<span class="step-arrow">›</span>');
  }

  function renderFirstThen() {
    if (!firstThenBar) return;
    const nn = getNowNext();
    firstThenBar.innerHTML =
      `<span class="ft-pill now">지금 · ${esc(nn.now)}</span>` +
      `<span class="ft-arrow">→</span>` +
      `<span class="ft-pill next">다음 · ${esc(nn.next)}</span>`;
  }

  function renderAll(autoSpeak = true) {
    syncTopControls();
    renderSchedule();
    renderScene();
    renderActionBar();
    renderFirstThen();
    updateGuidance(false, autoSpeak);
  }

  function renderScene() {
    if (!sceneRoot || !state.job) return;
    if (state.jobId === "intake") renderIntakeScene();
    else if (state.jobId === "expiry") renderExpiryScene();
    else if (state.jobId === "fifo") renderFifoScene();
    else if (state.jobId === "checkout") renderCheckoutScene();
    else if (state.jobId === "clean") renderCleanScene();
    else if (state.jobId === "count") renderCountScene();
  }

  function renderIntakeScene() {
    const meta = JOB_META.intake;
    const job = state.job;
    const totalBoxes = job.items.reduce((s, it) => s + it.qty, 0);
    const doneCount = job.items.filter((it) => it.zoneDone).length;
    const autoItem = isAuto() && job.slipChecked
      ? (job.items.find((it) => !it.zoneDone && it.zone === "cold") || job.items.find((it) => !it.zoneDone))
      : null;

    const slipHtml =
      `<div class="intake-slip">` +
        `<div class="intake-slip-head"><span>📋 오늘 입고 거래명세서</span><strong>총 ${job.items.length}종 · ${totalBoxes}개</strong></div>` +
        `<button type="button" class="intake-check-btn ${job.slipChecked ? "done" : (isAuto() ? "target-glow" : "")}" data-action="intake-slip" ${job.slipChecked ? "disabled" : ""}>` +
          `${job.slipChecked ? "✅ 거래명세서 수량 확인 완료!" : "📋 명세서 수량 확인하기"}` +
        `</button>` +
      `</div>`;

    const itemsHtml = job.items.map((it) => {
      const p = PRODUCTS[it.product];
      const isSelected = job.selectedId === it.id;
      const isTarget = isAuto() && job.slipChecked && !job.selectedId && autoItem && autoItem.id === it.id;
      const cls = [
        "product-card intake-card",
        it.zoneDone ? "removed" : "",
        isSelected ? "selected" : "",
        isTarget ? "target-glow" : "",
        job.gentleId === it.id ? "gentle" : ""
      ].join(" ").trim();
      return (
        `<button type="button" class="${cls}" data-action="intake-item" data-id="${it.id}" ${!job.slipChecked || it.zoneDone ? "disabled" : ""}>` +
          `<span class="p-emoji">${p.emoji}</span>` +
          `<span class="p-name">${esc(p.name)}</span>` +
          `<span class="p-date">📦 ${it.qty}개입</span>` +
          `<span class="p-date-label">${it.zoneDone ? (it.zone === "cold" ? "❄️ 냉장 완료" : "📦 상온 완료") : (it.zone === "cold" ? "신선·유제품" : "일반 상온")}</span>` +
        `</button>`
      );
    }).join("");

    const selectedObj = job.selectedId ? job.items.find((x) => x.id === job.selectedId) : null;
    const targetZone = isAuto() && selectedObj ? selectedObj.zone : null;
    const coldList = job.items.filter((i) => i.zoneDone && i.zone === "cold");
    const ambList = job.items.filter((i) => i.zoneDone && i.zone === "ambient");

    const zonesHtml =
      `<div class="intake-zones">` +
        `<button type="button" class="intake-zone cold ${targetZone === "cold" ? "target-glow" : ""} ${job.gentleId === "zone-cold" ? "gentle" : ""}" data-action="intake-zone" data-zone="cold">` +
          `<div class="iz-head"><span>❄️ 냉장 보관함 (0~10℃)</span><strong>${coldList.length}/3</strong></div>` +
          `<small>우유·삼각김밥·주스 등 신선식품은 먼저 냉장고에 넣어요</small>` +
          `<div class="iz-chips">${coldList.map((i) => `<span>${PRODUCTS[i.product].emoji} ${esc(PRODUCTS[i.product].name)}</span>`).join("") || "<span>여기를 눌러 넣어요</span>"}</div>` +
        `</button>` +
        `<button type="button" class="intake-zone ambient ${targetZone === "ambient" ? "target-glow" : ""} ${job.gentleId === "zone-ambient" ? "gentle" : ""}" data-action="intake-zone" data-zone="ambient">` +
          `<div class="iz-head"><span>📦 상온 보관함</span><strong>${ambList.length}/3</strong></div>` +
          `<small>라면·초코바·쿠키 등 상온 상품을 정리해요</small>` +
          `<div class="iz-chips">${ambList.map((i) => `<span>${PRODUCTS[i.product].emoji} ${esc(PRODUCTS[i.product].name)}</span>`).join("") || "<span>여기를 눌러 넣어요</span>"}</div>` +
        `</button>` +
      `</div>`;

    sceneRoot.innerHTML =
      `<div class="scene-head">` +
        `<div><span class="scene-kicker">${meta.emoji} ${meta.num}번 업무 · ${esc(meta.label)}</span><h2>${esc(meta.title)}</h2></div>` +
        `<div class="scene-chip">📦 분류 완료 <strong>${doneCount}/${job.items.length}</strong></div>` +
      `</div>` +
      slipHtml +
      `<div class="expiry-shelf intake-shelf">${itemsHtml}</div>` +
      zonesHtml;
  }

  function renderExpiryScene() {
    const meta = JOB_META.expiry;
    const job = state.job;
    const total = job.items.filter((i) => i.expired).length;
    const found = job.items.filter((i) => i.expired && i.removed).length;
    const autoTarget = isAuto() ? job.items.find((i) => i.expired && !i.removed) : null;
    const targetId = autoTarget ? autoTarget.id : null;

    const cards = job.items.map((it) => {
      const p = PRODUCTS[it.product];
      const target = targetId === it.id;
      const cls = [
        "product-card",
        it.removed ? "removed" : "",
        target ? "target-glow" : "",
        job.gentleId === it.id ? "gentle" : ""
      ].join(" ").trim();
      return (
        `<button type="button" class="${cls}" data-action="expiry" data-id="${it.id}" aria-label="${esc(p.name)} 유통기한 ${it.date}">` +
        `<span class="p-emoji">${p.emoji}</span>` +
        `<span class="p-name">${esc(p.name)}</span>` +
        `<span class="p-date-label">유통기한</span>` +
        `<span class="p-date">📅 ${it.date}</span>` +
        `</button>`
      );
    }).join("");

    const discardedHtml = job.discarded.length
      ? job.discarded.map((it) => {
          const p = PRODUCTS[it.product];
          return `<span class="discard-item">${p.emoji} ${esc(p.name)} · ${it.date}</span>`;
        }).join("")
      : "<span>아직 버린 상품이 없어요.</span>";

    sceneRoot.innerHTML =
      `<div class="scene-head">` +
        `<div><span class="scene-kicker">${meta.emoji} ${meta.num}번 업무 · ${esc(meta.label)}</span><h2>${esc(meta.title)}</h2></div>` +
        `<div class="scene-chip">📅 오늘 <strong>12월 15일</strong></div>` +
      `</div>` +
      `<div class="expiry-shelf">${cards}</div>` +
      `<div class="discard-row">` +
        `<span class="discard-title">🗑️ 폐기함 (${found}/${total})</span>` +
        `<div class="discard-bin">${discardedHtml}</div>` +
      `</div>`;
  }

  function renderFifoScene() {
    const meta = JOB_META.fifo;
    const job = state.job;
    const focusSlot = job.slots.findIndex((s) => !s.solved);

    const slotsHtml = job.slots.map((slot, si) => {
      const p = PRODUCTS[slot.product];
      const oldest = oldestItem(slot.items);
      const targetId = isAuto() && !slot.solved && si === focusSlot
        ? (!slot.frontMoved ? oldest.id : slot.tiltedId)
        : null;
      let ordered = slot.items;
      if (slot.frontMoved) {
        ordered = [slot.items.find((it) => it.id === slot.frontId), ...slot.items.filter((it) => it.id !== slot.frontId)];
      }
      const itemsHtml = ordered.map((it, idx) => {
        const isTilted = slot.frontMoved && !slot.faceupDone && it.id === slot.tiltedId;
        const cls = [
          "fifo-item",
          idx === 0 ? "front-item" : "",
          slot.frontMoved && idx === 0 ? "chosen" : "",
          isTilted ? "tilted" : "",
          targetId === it.id ? "target-glow" : "",
          job.gentleId === it.id ? "gentle" : ""
        ].join(" ").trim();
        return (
          `<button type="button" class="${cls}" data-action="fifo" data-slot="${si}" data-id="${it.id}" ${slot.solved ? "disabled" : ""}>` +
          `${idx === 0 ? '<span class="front-flag">맨 앞</span>' : ""}` +
          `<span class="f-emoji">${p.emoji}</span>` +
          `<span class="f-date">📅 ${it.date}</span>` +
          `${isTilted ? '<span class="tilt-badge">바르게 세우기</span>' : ""}` +
          `</button>`
        );
      }).join("");

      return (
        `<section class="shelf-slot ${slot.solved ? "solved" : ""}" data-slot="${si}">` +
          `<div class="shelf-slot-title">` +
            `<span>진열대 ${si + 1} · ${p.emoji} ${esc(p.name)}</span>` +
            `<span class="slot-check">${slot.solved ? "✅ 전면 진열 완료" : slot.frontMoved ? "✨ 기울어진 상품 세우기" : "⬅ 맨 앞"}</span>` +
          `</div>` +
          `<div class="shelf-items">${itemsHtml}</div>` +
        `</section>`
      );
    }).join("");

    sceneRoot.innerHTML =
      `<div class="scene-head">` +
        `<div><span class="scene-kicker">${meta.emoji} ${meta.num}번 업무 · ${esc(meta.label)}</span><h2>${esc(meta.title)}</h2></div>` +
        `<div class="scene-chip">⬅ 왼쪽이 <strong>맨 앞</strong></div>` +
      `</div>` +
      `<div class="fifo-grid">${slotsHtml}</div>` +
      `<div class="fifo-hint">💡 날짜가 가장 빠른 상품이 맨 앞에 와야 해요.</div>`;
  }

  function getCurrentScenario() {
    const job = state.job;
    return job.roundScenarios[job.roundIndex];
  }

  function scenarioTotal(sc, bagAdded = false) {
    return sc.items.reduce((sum, id) => sum + PRODUCTS[id].price, 0) + (bagAdded ? 100 : 0);
  }

  function getChangeOptions(sc, roundIndex, bagAdded = false) {
    const total = scenarioTotal(sc, bagAdded);
    const correct = sc.tender - total;
    let low = correct - 100;
    if (low <= 0) low = correct + 100;
    let high = correct + 200;
    if (high === low || high === correct) high = correct + 300;
    const opts = [low, correct, high];
    if (roundIndex % 2 === 1) opts.push(opts.shift());
    return opts;
  }

  function renderCheckoutScene() {
    const meta = JOB_META.checkout;
    const job = state.job;
    const sc = getCurrentScenario();
    const total = scenarioTotal(sc, job.bagAdded);
    const scannedOrder = job.scannedOrder.map((id) => PRODUCTS[id]);
    const nextUnscanned = sc.items.find((id) => !job.scanned.has(id));
    const totalCount = job.roundScenarios.length;

    const posRowsList = scannedOrder.map((p) => (
      `<div class="pos-row"><span class="pos-row-name">${p.emoji} ${esc(p.name)}</span><span class="pos-row-price">${formatWon(p.price)}</span></div>`
    ));
    if (job.bagAdded) {
      posRowsList.push(`<div class="pos-row"><span class="pos-row-name">🛍️ 비닐봉투</span><span class="pos-row-price">100원</span></div>`);
    }
    const posRows = posRowsList.length
      ? posRowsList.join("")
      : '<div class="pos-empty">🛒 상품을 하나씩 눌러<br>바코드를 찍어요</div>';

    const counterItems = sc.items.map((id) => {
      const p = PRODUCTS[id];
      const scanned = job.scanned.has(id);
      const target = isAuto() && job.phase === "scan" && !scanned && id === nextUnscanned;
      const cls = [
        "counter-item",
        scanned ? "scanned" : "",
        target ? "target-glow" : "",
        job.gentleId === id ? "gentle" : ""
      ].join(" ").trim();
      return (
        `<button type="button" class="${cls}" data-action="scan" data-id="${id}" aria-label="${esc(p.name)} ${formatWon(p.price)}">` +
          `${scanned ? '<span class="scan-mark">✓</span>' : ""}` +
          `<span class="c-emoji">${p.emoji}</span>` +
          `<span class="c-name">${esc(p.name)}</span>` +
          `<span class="c-price">${formatWon(p.price)}</span>` +
        `</button>`
      );
    }).join("");

    let payHtml = "";
    if (job.phase === "bag") {
      const yesTarget = isAuto() && sc.needsBag;
      const noTarget = isAuto() && !sc.needsBag;
      payHtml =
        `<div class="pay-panel">` +
          `<div class="pay-title">🛍️ "봉투 필요하세요?" 확인하기</div>` +
          `<div class="pay-sub">손님이 봉투가 필요하다고 했는지 말풍선을 확인해요.</div>` +
          `<div class="pay-methods">` +
            `<button type="button" class="pay-method-btn ${yesTarget ? "target-glow" : ""} ${job.gentleId === "bag-yes" ? "gentle" : ""}" data-action="bag" data-bag="yes">` +
              `<span class="pm-emoji">🛍️</span>봉투 필요 (+100원)<small>봉투를 추가해요</small></button>` +
            `<button type="button" class="pay-method-btn ${noTarget ? "target-glow" : ""} ${job.gentleId === "bag-no" ? "gentle" : ""}" data-action="bag" data-bag="no">` +
              `<span class="pm-emoji">🙋</span>봉투 괜찮아요<small>추가 없이 바로 결제</small></button>` +
          `</div>` +
        `</div>`;
    } else if (job.phase === "pay") {
      const cardTarget = isAuto() && sc.method === "card";
      const cashTarget = isAuto() && sc.method === "cash";
      const mobileTarget = isAuto() && sc.method === "mobile";
      const methodHint = sc.method === "card" ? "카드" : sc.method === "mobile" ? "모바일 페이" : "현금";
      payHtml =
        `<div class="pay-panel">` +
          `<div class="pay-title">💳 어떤 방법으로 계산할까요?</div>` +
          `<div class="pay-sub">손님은 ${methodHint}로 계산하려고 해요.</div>` +
          `<div class="pay-methods">` +
            `<button type="button" class="pay-method-btn ${cardTarget ? "target-glow" : ""} ${job.gentleId === "method-card" || job.method === "card" ? (job.method === "card" ? "selected" : "gentle") : ""}" data-action="method" data-method="card">` +
              `<span class="pm-emoji">💳</span>카드 결제<small>카드를 꽂아요</small></button>` +
            `<button type="button" class="pay-method-btn ${cashTarget ? "target-glow" : ""} ${job.gentleId === "method-cash" || job.method === "cash" ? (job.method === "cash" ? "selected" : "gentle") : ""}" data-action="method" data-method="cash">` +
              `<span class="pm-emoji">💵</span>현금 결제<small>돈을 받아요</small></button>` +
            `<button type="button" class="pay-method-btn ${mobileTarget ? "target-glow" : ""} ${job.gentleId === "method-mobile" || job.method === "mobile" ? (job.method === "mobile" ? "selected" : "gentle") : ""}" data-action="method" data-method="mobile">` +
              `<span class="pm-emoji">📱</span>모바일 페이<small>QR/바코드 스캔</small></button>` +
          `</div>` +
        `</div>`;
    } else if (job.phase === "cash") {
      const correct = sc.tender - total;
      const options = getChangeOptions(sc, job.roundIndex, job.bagAdded);
      payHtml =
        `<div class="pay-panel">` +
          `<div class="pay-title">💵 손님이 ${formatWon(sc.tender)}을 냈어요</div>` +
          `<div class="pay-sub">물건 값은 ${formatWon(total)}예요. 거슬러 줄 돈을 골라요.</div>` +
          `<div class="cash-box">` +
            `<div class="cash-equation"><span>${formatWon(sc.tender)}</span><span>−</span><span>${formatWon(total)}</span><span class="cash-arrow">=</span><span>?</span></div>` +
            `<div class="cash-options">` +
              options.map((opt) => (
                `<button type="button" class="change-option ${isAuto() && opt === correct ? "target-glow" : ""} ${job.gentleId === "change-" + opt ? "gentle" : ""}" data-action="change" data-amount="${opt}">${formatWon(opt)}</button>`
              )).join("") +
            `</div>` +
          `</div>` +
        `</div>`;
    } else if (job.phase === "receipt") {
      payHtml =
        `<div class="pay-panel">` +
          `<div class="pay-title">🧾 계산이 끝났어요!</div>` +
          `<div class="pay-sub">영수증을 건네며 밝게 인사해요.</div>` +
          `<button type="button" class="receipt-btn ${isAuto() ? "target-glow" : ""}" data-action="receipt">🧾 영수증 건네며 "감사합니다!"</button>` +
        `</div>`;
    } else if (job.phase === "roundDone") {
      payHtml =
        `<div class="pay-panel">` +
          `<div class="pay-title">👏 손님 한 명을 잘 응대했어요!</div>` +
          `<div class="pay-sub">다음 손님이 기다리고 있어요.</div>` +
          `<button type="button" class="receipt-btn ${isAuto() ? "target-glow" : ""}" data-action="next-customer">🙋 다음 손님 맞이하기</button>` +
        `</div>`;
    }

    const ledText = job.phase === "scan" ? "스캔 대기" : (job.phase === "receipt" || job.phase === "roundDone" || job.phase === "finishing") ? "결제 완료" : "결제 진행";

    sceneRoot.innerHTML =
      `<div class="scene-head">` +
        `<div><span class="scene-kicker">${meta.emoji} ${meta.num}번 업무 · ${esc(meta.label)}</span><h2>${esc(meta.title)}</h2></div>` +
        `<div class="scene-chip">🙋 손님 <strong>${job.roundIndex + 1} / ${totalCount}</strong></div>` +
      `</div>` +
      `<div class="checkout-layout">` +
        `<section class="pos-panel" aria-label="계산대 화면">` +
          `<div class="pos-top"><span>HAPPY POS</span><span class="pos-round">손님 ${job.roundIndex + 1}/${totalCount}</span></div>` +
          `<div class="pos-screen">` +
            `<div class="pos-list">${posRows}</div>` +
            `<div class="pos-total"><span>합계</span><strong>${formatWon(total)}</strong></div>` +
          `</div>` +
          `<div class="pos-note"><span class="pos-led">${ledText}</span><span>${scannedOrder.length}/${sc.items.length}개</span></div>` +
        `</section>` +
        `<section class="counter-panel">` +
          `<div class="customer-row">` +
            `<div class="customer-avatar">${sc.avatar}</div>` +
            `<div class="customer-bubble"><strong>${esc(sc.name)}</strong><span>${esc(sc.order)}</span></div>` +
          `</div>` +
          `<div class="counter-items">${counterItems}</div>` +
          `${payHtml}` +
        `</section>` +
      `</div>`;
  }

  function renderCleanScene() {
    const meta = JOB_META.clean;
    const job = state.job;
    const remaining = job.spots.filter((s) => !s.done).length;
    const autoTargetSpot = isAuto() && job.selectedTool
      ? job.spots.find((s) => !s.done && s.tool === job.selectedTool)
      : null;

    const spotsHtml = job.spots.map((sp) => {
      const target = autoTargetSpot && autoTargetSpot.id === sp.id;
      const cls = [
        "spot-card",
        sp.done ? "done" : "",
        sp.justCleaned ? "just-cleaned" : "",
        target ? "target-glow" : "",
        job.gentleId === sp.id ? "gentle" : ""
      ].join(" ").trim();
      return (
        `<button type="button" class="${cls}" data-action="spot" data-id="${sp.id}" aria-label="${esc(sp.label)} ${sp.done ? "정리 완료" : "정리 필요"}">` +
          `<span class="spot-emoji">${sp.emoji}</span>` +
          `<span class="spot-label">${esc(sp.label)}</span>` +
          `<span class="spot-state">${sp.done ? "✅ " + esc(sp.doneLabel) : "정리가 필요해요"}</span>` +
        `</button>`
      );
    }).join("");

    sceneRoot.innerHTML =
      `<div class="scene-head">` +
        `<div><span class="scene-kicker">${meta.emoji} ${meta.num}번 업무 · ${esc(meta.label)}</span><h2>${esc(meta.title)}</h2></div>` +
        `<div class="scene-chip">🧹 남은 곳 <strong>${remaining}곳</strong></div>` +
      `</div>` +
      `<div class="clean-map">${spotsHtml}</div>`;
  }

  function renderCountScene() {
    const meta = JOB_META.count;
    const job = state.job;
    const round = job.rounds[job.roundIndex];
    const p = PRODUCTS[round.product];
    const countedArr = [...round.counted];
    const nextUncounted = isAuto() && !round.solved
      ? Array.from({ length: round.count }, (_, i) => i).find((i) => !round.counted.has(i))
      : undefined;

    const itemsHtml = Array.from({ length: round.count }, (_, idx) => {
      const counted = round.counted.has(idx);
      const orderNo = counted ? countedArr.indexOf(idx) + 1 : 0;
      const cls = [
        "count-item",
        counted ? "counted" : "",
        isAuto() && !round.solved && idx === nextUncounted ? "target-glow" : ""
      ].join(" ").trim();
      return (
        `<button type="button" class="${cls}" data-action="count-item" data-index="${idx}" aria-label="${esc(p.name)} ${idx + 1}번째">` +
          `<span class="ci-badge">${orderNo || ""}</span>` +
          `<span class="ci-emoji">${p.emoji}</span>` +
          `<span class="ci-name">${esc(p.name)}</span>` +
        `</button>`
      );
    }).join("");

    const numsHtml = Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
      `<button type="button" class="num-btn" data-action="count-answer" data-n="${n}">${n}</button>`
    )).join("");

    sceneRoot.innerHTML =
      `<div class="scene-head">` +
        `<div><span class="scene-kicker">${meta.emoji} ${meta.num}번 업무 · ${esc(meta.label)}</span><h2>${esc(meta.title)}</h2></div>` +
        `<div class="scene-chip">📦 상품 <strong>${job.roundIndex + 1} / ${job.rounds.length}</strong></div>` +
      `</div>` +
      `<div class="count-shelf" aria-label="${esc(p.name)} 진열대">${itemsHtml}</div>` +
      `<div class="count-answer">` +
        `<div class="count-prompt">${p.emoji} ${esc(p.name)}은 모두 몇 개일까요?` +
          `<small>상품을 하나씩 누르면 세는 번호가 붙어요. (지금 ${round.counted.size}개 셈)</small>` +
        `</div>` +
        `<div class="number-pad">${numsHtml}</div>` +
      `</div>`;
  }

  function renderActionBar() {
    if (!actionBar) return;
    if (state.jobId !== "clean" || !state.job) {
      actionBar.classList.add("hidden");
      actionBar.innerHTML = "";
      return;
    }
    const job = state.job;
    const focusSpot = job.spots.find((s) => !s.done);
    const targetTool = isAuto() && !job.selectedTool && focusSpot ? focusSpot.tool : null;

    actionBar.classList.remove("hidden");
    actionBar.innerHTML = CLEAN_TOOLS.map((t) => {
      const spot = job.spots.find((s) => s.tool === t.id);
      const used = Boolean(spot && spot.done);
      const cls = [
        "tool-btn",
        job.selectedTool === t.id ? "selected" : "",
        used ? "used" : "",
        targetTool === t.id ? "highlighted" : ""
      ].join(" ").trim();
      return (
        `<button type="button" class="${cls}" data-tool="${t.id}" ${used ? "disabled" : ""}>` +
          `<span class="tool-emoji">${t.emoji}</span>${esc(t.label)}` +
        `</button>`
      );
    }).join("");
  }

  /* ============================================================
     업무 시작 · 완료
     ============================================================ */
  function createJobData(jobId) {
    if (jobId === "intake") {
      return {
        slipChecked: false,
        selectedId: null,
        items: INTAKE_ITEMS.map((it) => ({ ...it, zoneDone: false })),
        gentleId: null
      };
    }
    if (jobId === "expiry") {
      const tv = todayValue();
      const items = EXPIRY_ITEMS.map((it) => ({
        ...it,
        expired: parseMMDD(it.date) < tv,
        removed: false
      }));
      return { items, discarded: [], gentleId: null };
    }
    if (jobId === "fifo") {
      return {
        slots: FIFO_SLOTS.map((slot) => {
          const oldest = oldestItem(slot.items);
          const tilted = slot.items.find((it) => it.id !== oldest.id) || slot.items[0];
          return {
            product: slot.product,
            items: slot.items.map((it) => ({ ...it })),
            frontMoved: false,
            faceupDone: false,
            tiltedId: tilted.id,
            solved: false,
            frontId: null
          };
        }),
        gentleId: null
      };
    }
    if (jobId === "checkout") {
      const base = state.completedCount % SCENARIOS.length;
      const roundScenarios = [
        SCENARIOS[base],
        SCENARIOS[(base + 1) % SCENARIOS.length]
      ];
      return {
        roundScenarios,
        roundIndex: 0,
        phase: "scan",
        scanned: new Set(),
        scannedOrder: [],
        bagAdded: false,
        method: null,
        gentleId: null
      };
    }
    if (jobId === "clean") {
      return {
        spots: CLEAN_SPOTS.map((sp) => ({ ...sp, done: false, justCleaned: false })),
        selectedTool: null,
        gentleId: null
      };
    }
    if (jobId === "count") {
      return {
        rounds: COUNT_ROUNDS.map((r) => ({
          product: r.product,
          count: r.count,
          counted: new Set(),
          solved: false
        })),
        roundIndex: 0,
        gentleId: null
      };
    }
    return {};
  }

  function startJob(jobId, opts = {}) {
    const meta = JOB_META[jobId];
    if (!meta) return;
    clearFeedback();
    stopSpeak();
    if (opts.course !== undefined) state.courseMode = Boolean(opts.course);
    state.jobId = jobId;
    state.jobToken += 1;
    state.job = createJobData(jobId);
    state.jobActive = true;
    state.jobMistakes = 0;
    state.jobSuccesses = 0;
    state.jobStartTime = Date.now();
    state.paused = false;
    state.pendingNextJob = null;
    state.lastGuidanceKey = "";

    completeModal.classList.add("hidden");
    transitionModal.classList.add("hidden");
    breakModal.classList.add("hidden");
    closeJobDrawer();
    setGuidanceVisible(true);

    renderAll(opts.quiet ? false : true);
  }

  function scheduleComplete(delay = 650) {
    const token = state.jobToken;
    setTimeout(() => {
      if (token === state.jobToken && state.jobActive) completeJob();
    }, delay);
  }

  function saveLocalProgress() {
    try {
      localStorage.setItem(STARS_KEY, String(state.stars));
      localStorage.setItem(COMPLETED_KEY, String(state.completedCount));
    } catch (_) {}
  }

  function completeJob() {
    if (!state.jobActive) return;
    state.jobActive = false;
    clearFeedback();
    const meta = JOB_META[state.jobId];
    const mode = state.practiceMode;
    const mistakes = state.jobMistakes;
    const successes = state.jobSuccesses;
    const totalTries = successes + mistakes;
    const accuracy = totalTries > 0 ? Math.round((successes / totalTries) * 100) : 100;
    const durationSec = Math.max(1, Math.round((Date.now() - state.jobStartTime) / 1000));
    const stars = mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;

    state.stars += stars;
    state.completedCount += 1;
    saveLocalProgress();

    const courseIdx = DAILY_ORDER.indexOf(state.jobId);
    const hasNext = state.courseMode && courseIdx >= 0 && courseIdx < DAILY_ORDER.length - 1;
    const nextJobId = hasNext ? DAILY_ORDER[courseIdx + 1] : null;
    state.pendingNextJob = nextJobId;

    // 완료 카드 채우기
    $("completeBurst").textContent = stars === 3 ? "🎉" : "👏";
    $("completeTitle").textContent = `${meta.emoji} ${meta.label} 완료!`;
    let desc = mistakes === 0
      ? `${meta.label} 업무를 한 번에 정확하게 해냈어요.`
      : `${meta.label} 업무를 끝까지 해냈어요. 다시 해보면 더 잘할 수 있어요.`;
    if (state.courseMode) {
      desc += ` (하루 근무 ${courseIdx + 1}/${DAILY_ORDER.length})`;
    }
    $("completeDesc").textContent = desc;
    $("completeStars").textContent = "★".repeat(stars) + "☆".repeat(3 - stars);
    $("completeStars").setAttribute("aria-label", `별 ${stars}개 획득`);

    const report = $("practicumReport");
    if (mode === "practicum") {
      report.classList.remove("hidden");
      let note = "모든 순서를 혼자서 정확하게 해냈어요!";
      if (mistakes > 0) {
        const hints = {
          intake: "우유·김밥·주스 같은 신선식품은 냉장 보관함, 라면·과자는 상온 보관함에 넣어요.",
          expiry: "상품 날짜가 오늘(12월 15일)보다 앞인지 다시 확인해 봐요.",
          fifo: "가장 빠른 날짜를 맨 앞으로 옮기고, 기울어진 상품을 눌러 정면을 보게 세워요.",
          checkout: "손님이 원하는 봉투·결제 방법과 거스름돈을 차근차근 확인해요.",
          clean: "도구의 이름과 정리할 곳(냉장고 온도 점검 포함)을 하나씩 맞춰 봐요.",
          count: "상품을 하나씩 누르며 세면 수를 정확하게 셀 수 있어요."
        };
        note = mistakes <= 2 ? "거의 다 해냈어요! " + hints[state.jobId] : "천천히 다시 해보면 더 잘할 수 있어요. " + hints[state.jobId];
      }
      report.innerHTML =
        `<div class="report-stat"><span>정확도</span><strong>${accuracy}%</strong></div>` +
        `<div class="report-stat"><span>실수</span><strong>${mistakes}번</strong></div>` +
        `<div class="report-stat"><span>걸린 시간</span><strong>${durationSec}초</strong></div>` +
        `<div class="report-note">📝 ${esc(note)}</div>`;
    } else {
      report.classList.add("hidden");
      report.innerHTML = "";
    }

    const nextJobBtn = $("nextJobBtn");
    nextJobBtn.classList.toggle("hidden", !hasNext);
    if (hasNext) nextJobBtn.textContent = "▶ 다음 업무 보기";

    // D1 저장
    const payload = {
      jobId: state.jobId,
      jobLabel: meta.label,
      mode,
      mistakes,
      successes,
      accuracy,
      durationSec,
      stars,
      courseMode: state.courseMode,
      courseStep: state.courseMode ? courseIdx + 1 : null
    };
    try {
      if (window.D1Bridge && typeof window.D1Bridge.saveRecord === "function") {
        Promise.resolve(window.D1Bridge.saveRecord({
          game: "store",
          stage: `${meta.label} (${MODE_LABELS[mode]})`,
          score: Math.max(0, stars * 100 - mistakes * 10),
          summary: `${meta.label} 완료 · 별 ${stars}개 · 실수 ${mistakes}번 · 정확도 ${accuracy}%`,
          payload
        })).catch(() => {});
      }
      if (window.D1Bridge && typeof window.D1Bridge.setKV === "function") {
        Promise.resolve(window.D1Bridge.setKV(KV_COMPLETED_KEY, state.completedCount)).catch(() => {});
      }
    } catch (_) {}

    syncTopControls();
    sfx("fanfare");
    completeModal.classList.remove("hidden");
    if (state.voiceEnabled) {
      speakKorean(`${meta.label} 업무를 마쳤어요. 별 ${stars}개를 받았어요!`, true);
    }
  }

  function showTransition(nextJobId) {
    const nextMeta = JOB_META[nextJobId];
    const doneMeta = JOB_META[state.jobId];
    if (!nextMeta) return;
    $("transitionEmoji").textContent = nextMeta.emoji;
    $("transitionTitle").textContent = "다음 업무를 준비해요";
    $("transitionDesc").textContent = `${doneMeta.label}를 마쳤어요. 다음은 ${nextMeta.label}이에요. 준비가 되면 시작해요.`;
    $("transitionNextPreview").innerHTML =
      `<span class="np-emoji">${nextMeta.emoji}</span>` +
      `<span class="np-info"><small>다음 업무</small><strong>${esc(nextMeta.label)}</strong><span>${esc(nextMeta.desc)}</span></span>`;
    completeModal.classList.add("hidden");
    transitionModal.classList.remove("hidden");
    if (state.voiceEnabled) {
      speakKorean(`다음 업무는 ${nextMeta.label}이에요. 준비가 되면 시작해요.`, true);
    }
  }

  /* ============================================================
     업무 선택 드로어
     ============================================================ */
  function renderJobDrawer() {
    const courseActive = state.courseMode;
    const jobButtons = JOB_ORDER.map((id) => {
      const m = JOB_META[id];
      const active = !state.courseMode && state.jobId === id;
      return (
        `<button type="button" class="job-btn ${active ? "active" : ""}" data-job="${id}">` +
          `<span class="jb-emoji">${m.emoji}</span>` +
          `<span class="jb-info"><strong>${m.num}. ${esc(m.label)}</strong><small>${esc(m.desc)}</small></span>` +
        `</button>`
      );
    }).join("");

    jobDrawer.innerHTML =
      `<div class="job-cat-title">🏪 하루 근무 코스 (${DAILY_ORDER.length}가지 업무를 차례대로)</div>` +
      `<div class="job-grid">` +
        `<button type="button" class="job-btn course ${courseActive ? "active" : ""}" data-job="course">` +
          `<span class="jb-emoji">🏪</span>` +
          `<span class="jb-info"><strong>하루 근무 코스</strong><small>물류 검수 → 유통기한 → 진열 → 재고 → 정리 → 계산대 순서로 이어서 해요</small></span>` +
        `</button>` +
      `</div>` +
      `<div class="job-cat-title">🧺 낱개 업무 연습</div>` +
      `<div class="job-grid">${jobButtons}</div>`;
  }

  function openJobDrawer() {
    completeModal.classList.add("hidden");
    transitionModal.classList.add("hidden");
    stopSpeak();
    renderJobDrawer();
    jobDrawer.classList.remove("hidden");
    jobPickerBtn.setAttribute("aria-expanded", "true");
  }

  function closeJobDrawer() {
    jobDrawer.classList.add("hidden");
    jobPickerBtn.setAttribute("aria-expanded", "false");
  }

  /* ============================================================
     장면 클릭 처리
     ============================================================ */
  function handleIntakeSlip() {
    const job = state.job;
    if (!job || job.slipChecked) return;
    clearFeedback();
    job.slipChecked = true;
    state.jobSuccesses += 1;
    sfx("ok");
    renderAll(false);
    flashFeedback("📋", "거래명세서 수량(6종 39개)이 모두 맞아요! 이제 냉장·상온으로 분류해요.", "명세서 확인 끝! 냉장·상온으로 나누어요.");
  }

  function handleIntakeItem(id) {
    const job = state.job;
    if (!job || !job.slipChecked) return;
    const it = job.items.find((x) => x.id === id);
    if (!it || it.zoneDone) return;
    clearFeedback();
    job.selectedId = it.id;
    job.gentleId = null;
    sfx("click");
    renderAll(false);
  }

  function handleIntakeZone(zone) {
    const job = state.job;
    if (!job || !job.slipChecked) return;
    if (!job.selectedId) {
      sfx("click");
      flashFeedback("👇", "먼저 위에서 분류할 상품을 하나 눌러 골라요.", "먼저 위에서 상품을 골라요.", { gentle: true });
      return;
    }
    const it = job.items.find((x) => x.id === job.selectedId);
    if (!it || it.zoneDone) return;
    clearFeedback();
    if (it.zone === zone) {
      it.zoneDone = true;
      job.selectedId = null;
      job.gentleId = null;
      state.jobSuccesses += 1;
      sfx("ok");
      renderAll(false);
      const remaining = job.items.filter((x) => !x.zoneDone).length;
      if (remaining === 0) {
        flashFeedback("🎉", "모든 물류 상품을 냉장·상온으로 정확히 분류했어요!", "물류 검수와 정리를 모두 마쳤어요!", { duration: 5000 });
        scheduleComplete(700);
      } else {
        flashFeedback("✅", `${PRODUCTS[it.product].name}을 ${zone === "cold" ? "냉장" : "상온"} 보관함에 잘 넣었어요!`, "잘 넣었어요!");
      }
    } else {
      state.jobMistakes += 1;
      job.gentleId = "zone-" + zone;
      sfx("gentle");
      renderAll(false);
      flashFeedback(
        "🤔",
        `${PRODUCTS[it.product].name}은 ${it.zone === "cold" ? "신선식품이라 냉장 보관함" : "상온 상품이라 상온 보관함"}에 넣어야 해요.`,
        `${it.zone === "cold" ? "차가운 냉장 보관함" : "상온 보관함"}을 눌러요.`,
        { gentle: true }
      );
      const token = state.jobToken;
      setTimeout(() => {
        if (token === state.jobToken && job.gentleId === "zone-" + zone) {
          job.gentleId = null;
          renderScene();
        }
      }, 800);
    }
  }

  function handleExpiryClick(id) {
    const job = state.job;
    const it = job.items.find((x) => x.id === id);
    if (!it || it.removed) return;
    clearFeedback();
    if (it.expired) {
      it.removed = true;
      job.discarded.push(it);
      job.gentleId = null;
      state.jobSuccesses += 1;
      sfx("ok");
      renderAll(false);
      const remaining = job.items.filter((x) => x.expired && !x.removed).length;
      if (remaining === 0) {
        flashFeedback("🎉", "유통기한이 지난 상품을 모두 찾았어요!", "지난 상품을 모두 찾았어요!", { duration: 5000 });
        scheduleComplete(700);
      } else {
        flashFeedback("✅", "잘 찾았어요! 버릴 상품을 폐기함에 담았어요.", "잘 찾았어요! 폐기함에 담았어요.");
      }
    } else {
      state.jobMistakes += 1;
      job.gentleId = id;
      sfx("gentle");
      renderAll(false);
      flashFeedback(
        "🤔",
        "아직 괜찮은 상품이에요. 오늘(12월 15일)보다 앞 날짜인지 다시 확인해요.",
        "아직 괜찮아요. 오늘 12월 15일보다 앞 날짜를 눌러요.",
        { gentle: true }
      );
      const token = state.jobToken;
      setTimeout(() => {
        if (token === state.jobToken && job.gentleId === id) {
          job.gentleId = null;
          renderScene();
        }
      }, 800);
    }
  }

  function handleFifoClick(slotIndex, itemId) {
    const job = state.job;
    const slot = job.slots[slotIndex];
    if (!slot || slot.solved) return;
    clearFeedback();

    if (!slot.frontMoved) {
      const oldest = oldestItem(slot.items);
      if (itemId === oldest.id) {
        slot.frontMoved = true;
        slot.frontId = oldest.id;
        job.gentleId = null;
        state.jobSuccesses += 1;
        sfx("ok");
        renderAll(false);
        flashFeedback("✨", "맨 앞으로 잘 옮겼어요! 이제 기울어진 상품을 눌러 정면으로 세워요.", "맨 앞으로 옮겼어요! 기울어진 상품을 세워요.");
      } else {
        state.jobMistakes += 1;
        job.gentleId = itemId;
        sfx("gentle");
        renderAll(false);
        flashFeedback(
          "🤔",
          "더 먼저 팔 상품이 있어요. 세 날짜 중 가장 앞 날짜를 골라요.",
          "세 날짜 중 가장 빠른 날짜를 골라요.",
          { gentle: true }
        );
        const token = state.jobToken;
        setTimeout(() => {
          if (token === state.jobToken && job.gentleId === itemId) {
            job.gentleId = null;
            renderScene();
          }
        }, 800);
      }
      return;
    }

    if (itemId === slot.tiltedId) {
      slot.faceupDone = true;
      slot.solved = true;
      job.gentleId = null;
      state.jobSuccesses += 1;
      sfx("ok");
      renderAll(false);
      const remaining = job.slots.filter((s) => !s.solved).length;
      if (remaining === 0) {
        flashFeedback("🎉", "세 진열대 모두 선입선출과 전면 진열을 마쳤어요!", "세 진열대를 모두 정리했어요!", { duration: 5000 });
        scheduleComplete(700);
      } else {
        flashFeedback("✅", "전면 진열까지 완료! 다음 진열대도 정리해요.", "바르게 세웠어요!");
      }
    } else {
      state.jobMistakes += 1;
      job.gentleId = itemId;
      sfx("gentle");
      renderAll(false);
      flashFeedback("🤔", "기울어져 있는 상품을 눌러 앞면을 정면으로 맞춰요.", "기울어진 상품을 눌러요.", { gentle: true });
      const token = state.jobToken;
      setTimeout(() => {
        if (token === state.jobToken && job.gentleId === itemId) {
          job.gentleId = null;
          renderScene();
        }
      }, 800);
    }
  }

  function handleScan(id) {
    const job = state.job;
    if (job.phase !== "scan") return;
    const sc = getCurrentScenario();
    if (!sc.items.includes(id) || job.scanned.has(id)) return;
    clearFeedback();
    job.scanned.add(id);
    job.scannedOrder.push(id);
    state.jobSuccesses += 1;
    sfx("beep");
    renderAll(false);
    if (job.scanned.size === sc.items.length) {
      job.phase = "bag";
      sfx("ok");
      renderAll(false);
      flashFeedback("🛍️", "모두 스캔했어요! 손님에게 봉투가 필요한지 확인해요.", "다 찍었어요! 봉투가 필요한지 눌러요.");
    }
  }

  function handleBag(choice) {
    const job = state.job;
    if (job.phase !== "bag") return;
    const sc = getCurrentScenario();
    const wantBag = choice === "yes";
    clearFeedback();
    if (wantBag !== Boolean(sc.needsBag)) {
      state.jobMistakes += 1;
      job.gentleId = "bag-" + choice;
      sfx("gentle");
      renderAll(false);
      flashFeedback(
        "🤔",
        sc.needsBag ? "손님이 봉투를 달라고 했어요. [봉투 필요]를 눌러요." : "손님이 봉투는 괜찮다고 했어요. [봉투 괜찮아요]를 눌러요.",
        sc.needsBag ? "[봉투 필요]를 눌러요." : "[봉투 괜찮아요]를 눌러요.",
        { gentle: true }
      );
      const token = state.jobToken;
      setTimeout(() => {
        if (token === state.jobToken && job.gentleId === "bag-" + choice) {
          job.gentleId = null;
          renderScene();
        }
      }, 800);
      return;
    }
    job.gentleId = null;
    job.bagAdded = wantBag;
    job.phase = "pay";
    state.jobSuccesses += 1;
    sfx("ok");
    renderAll(false);
    flashFeedback("💳", "좋아요! 이제 손님이 원하는 결제 방법을 골라요.", "어떻게 계산할지 골라요.");
  }

  function handleMethod(method) {
    const job = state.job;
    if (job.phase !== "pay") return;
    const sc = getCurrentScenario();
    const methodNames = { card: "카드", cash: "현금", mobile: "모바일 페이" };
    clearFeedback();
    if (method !== sc.method) {
      state.jobMistakes += 1;
      job.gentleId = "method-" + method;
      sfx("gentle");
      renderAll(false);
      flashFeedback(
        "🤔",
        `손님은 ${methodNames[sc.method] || "다른 방법"}로 계산하려고 해요. 다시 골라요.`,
        `손님은 ${methodNames[sc.method] || "다른 방법"}로 내고 싶어 해요.`,
        { gentle: true }
      );
      const token = state.jobToken;
      setTimeout(() => {
        if (token === state.jobToken && job.gentleId === "method-" + method) {
          job.gentleId = null;
          renderScene();
        }
      }, 800);
      return;
    }
    job.gentleId = null;
    job.method = method;
    state.jobSuccesses += 1;
    sfx("ok");
    if (method === "card" || method === "mobile") {
      job.phase = "receipt";
      renderAll(false);
      flashFeedback("✅", `${methodNames[method]} 결제가 끝났어요! 영수증을 건네요.`, `${methodNames[method]} 계산이 끝났어요!`);
    } else {
      job.phase = "cash";
      renderAll(false);
      flashFeedback("💵", "현금을 받았어요. 거슬러 줄 돈을 골라요.", "받은 돈에서 물건 값을 빼요.");
    }
  }

  function handleChange(amount) {
    const job = state.job;
    if (job.phase !== "cash") return;
    const sc = getCurrentScenario();
    const total = scenarioTotal(sc, job.bagAdded);
    const correct = sc.tender - total;
    clearFeedback();
    if (Number(amount) === correct) {
      job.gentleId = null;
      job.phase = "receipt";
      state.jobSuccesses += 1;
      sfx("ok");
      renderAll(false);
      flashFeedback("✅", `거스름돈 ${formatWon(correct)}을 바르게 줬어요!`, `거스름돈 ${formatWon(correct)}을 맞게 줬어요!`);
    } else {
      state.jobMistakes += 1;
      job.gentleId = "change-" + amount;
      sfx("gentle");
      renderAll(false);
      flashFeedback(
        "🤔",
        `조금 달라요. ${formatWon(sc.tender)}에서 ${formatWon(total)}을 빼요.`,
        "다시 계산해요. 받은 돈에서 물건 값을 빼요.",
        { gentle: true }
      );
      const token = state.jobToken;
      setTimeout(() => {
        if (token === state.jobToken && job.gentleId === "change-" + amount) {
          job.gentleId = null;
          renderScene();
        }
      }, 800);
    }
  }

  function handleReceipt() {
    const job = state.job;
    if (job.phase !== "receipt") return;
    const isLast = job.roundIndex >= job.roundScenarios.length - 1;
    clearFeedback();
    state.jobSuccesses += 1;
    sfx("ok");
    if (isLast) {
      job.phase = "finishing";
      renderAll(false);
      flashFeedback("🎉", "마지막 손님까지 정성껏 응대했어요!", "손님 응대를 모두 마쳤어요!", { duration: 5000 });
      scheduleComplete(700);
    } else {
      job.phase = "roundDone";
      renderAll(false);
      flashFeedback("👏", "영수증을 건네고 인사했어요! 다음 손님을 맞이해요.", "인사 잘했어요! 다음 손님을 불러요.");
    }
  }

  function handleNextCustomer() {
    const job = state.job;
    if (job.phase !== "roundDone") return;
    clearFeedback();
    job.roundIndex += 1;
    job.phase = "scan";
    job.scanned = new Set();
    job.scannedOrder = [];
    job.bagAdded = false;
    job.method = null;
    job.gentleId = null;
    sfx("click");
    renderAll(false);
    flashFeedback("🙋", "새 손님이 왔어요. 주문한 상품을 스캔해요.", "새 손님이 왔어요. 상품을 찍어요.");
  }

  function handleSelectTool(toolId) {
    const job = state.job;
    if (state.jobId !== "clean" || !state.jobActive) return;
    const toolSpot = job.spots.find((s) => s.tool === toolId);
    if (toolSpot && toolSpot.done) return;
    clearFeedback();
    job.gentleId = null;
    job.selectedTool = toolId;
    sfx("click");
    renderAll(true);
  }

  function handleSpotClick(spotId) {
    const job = state.job;
    const sp = job.spots.find((s) => s.id === spotId);
    if (!sp || sp.done) return;
    clearFeedback();
    if (!job.selectedTool) {
      sfx("click");
      flashFeedback("👇", "아래에서 알맞은 도구를 먼저 골라요.", "먼저 아래에서 도구를 골라요.", { gentle: true });
      return;
    }
    if (job.selectedTool !== sp.tool) {
      state.jobMistakes += 1;
      job.gentleId = sp.id;
      job.selectedTool = null;
      sfx("gentle");
      renderAll(false);
      flashFeedback("🤔", "이 도구는 맞지 않아요. 다른 도구를 골라요.", "다른 도구를 골라요.", { gentle: true });
      const token = state.jobToken;
      setTimeout(() => {
        if (token === state.jobToken && job.gentleId === sp.id) {
          job.gentleId = null;
          renderScene();
        }
      }, 800);
      return;
    }
    sp.done = true;
    sp.justCleaned = true;
    job.gentleId = null;
    job.selectedTool = null;
    state.jobSuccesses += 1;
    sfx("ok");
    renderAll(false);
    const remaining = job.spots.filter((s) => !s.done).length;
    const token = state.jobToken;
    setTimeout(() => {
      if (token === state.jobToken && sp.justCleaned) {
        sp.justCleaned = false;
        if (state.jobActive) renderScene();
      }
    }, 650);
    if (remaining === 0) {
      flashFeedback("🎉", "매장이 반짝반짝 깨끗해졌어요!", "매장 정리를 다 했어요!", { duration: 5000 });
      scheduleComplete(750);
    } else {
      flashFeedback("✨", `${sp.label} 정리를 마쳤어요!`, `${sp.label} 정리 끝!`);
    }
  }

  function handleCountItem(index) {
    const job = state.job;
    if (state.jobId !== "count") return;
    const round = job.rounds[job.roundIndex];
    if (round.solved || round.counted.has(index)) return;
    if (state.feedback) clearFeedback();
    round.counted.add(index);
    sfx("tick");
    renderScene();
    renderFirstThen();
    updateGuidance(false, false);
  }

  function handleCountAnswer(n) {
    const job = state.job;
    if (state.jobId !== "count") return;
    const round = job.rounds[job.roundIndex];
    if (round.solved) return;
    clearFeedback();
    if (Number(n) === round.count) {
      round.solved = true;
      state.jobSuccesses += 1;
      sfx("ok");
      const isLast = job.roundIndex >= job.rounds.length - 1;
      if (isLast) {
        job.phase = "finishing";
        renderAll(false);
        flashFeedback("🎉", "세 상품의 재고를 모두 정확하게 셌어요!", "재고 세기를 다 했어요!", { duration: 5000 });
        scheduleComplete(700);
      } else {
        job.roundIndex += 1;
        renderAll(false);
        flashFeedback("✅", "정답이에요! 다음 상품도 세어 봐요.", "맞았어요! 다음 상품을 세어요.");
      }
    } else {
      state.jobMistakes += 1;
      round.counted = new Set();
      sfx("gentle");
      renderAll(false);
      flashFeedback("🤔", "조금 달라요. 상품을 하나씩 다시 눌러 세어 봐요.", "다시 세어 봐요. 상품을 하나씩 눌러요.", { gentle: true });
    }
  }

  sceneRoot.addEventListener("click", (e) => {
    const el = e.target.closest("[data-action]");
    if (!el) return;
    if (isBlockingModalOpen() || state.paused) return;
    if (!state.jobActive) return;
    ensureAudio();
    const action = el.dataset.action;
    if (action === "intake-slip") handleIntakeSlip();
    else if (action === "intake-item") handleIntakeItem(el.dataset.id);
    else if (action === "intake-zone") handleIntakeZone(el.dataset.zone);
    else if (action === "expiry") handleExpiryClick(el.dataset.id);
    else if (action === "fifo") handleFifoClick(Number(el.dataset.slot), el.dataset.id);
    else if (action === "scan") handleScan(el.dataset.id);
    else if (action === "bag") handleBag(el.dataset.bag);
    else if (action === "method") handleMethod(el.dataset.method);
    else if (action === "change") handleChange(Number(el.dataset.amount));
    else if (action === "receipt") handleReceipt();
    else if (action === "next-customer") handleNextCustomer();
    else if (action === "spot") handleSpotClick(el.dataset.id);
    else if (action === "count-item") handleCountItem(Number(el.dataset.index));
    else if (action === "count-answer") handleCountAnswer(Number(el.dataset.n));
  });

  actionBar.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-tool]");
    if (!btn || btn.disabled) return;
    if (isBlockingModalOpen() || state.paused) return;
    ensureAudio();
    handleSelectTool(btn.dataset.tool);
  });

  /* ============================================================
     상단 · 모달 이벤트
     ============================================================ */
  function setGuidanceVisible(visible) {
    guidanceBanner.classList.toggle("hidden", !visible);
    $("reopenGuidanceBtn").classList.toggle("hidden", visible);
  }

  jobPickerBtn.addEventListener("click", () => {
    ensureAudio();
    sfx("click");
    if (jobDrawer.classList.contains("hidden")) openJobDrawer();
    else closeJobDrawer();
  });

  jobDrawer.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-job]");
    if (!btn) return;
    ensureAudio();
    sfx("click");
    const jobKey = btn.dataset.job;
    if (jobKey === "course") startJob(DAILY_ORDER[0], { course: true });
    else startJob(jobKey, { course: false });
  });

  document.addEventListener("pointerdown", (e) => {
    if (jobDrawer.classList.contains("hidden")) return;
    if (jobDrawer.contains(e.target) || jobPickerBtn.contains(e.target)) return;
    closeJobDrawer();
  }, true);

  document.querySelectorAll(".pmode-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const nextMode = btn.dataset.pmode;
      if (!nextMode || state.practiceMode === nextMode) return;
      ensureAudio();
      sfx("click");
      state.practiceMode = nextMode;
      startJob(state.jobId, { course: state.courseMode, quiet: true });
      const modeTexts = {
        auto: "자동연습이에요. 반짝이는 곳을 따라가며 해요.",
        manual: "수동연습이에요. 안내 문장만 보고 스스로 해요.",
        practicum: "실습모드예요. 자유롭게 해 보고 평가를 받아요."
      };
      flashFeedback("🧭", modeTexts[nextMode], modeTexts[nextMode], { duration: 2600 });
    });
  });

  function getLocalPrefs() {
    return { easyMode: state.easyMode, ttsAuto: state.voiceEnabled, slowPace: state.slowPace };
  }

  function updatePref(patch) {
    if (window.D1Bridge && typeof window.D1Bridge.setSpedPrefs === "function") {
      window.D1Bridge.setSpedPrefs(patch);
    } else {
      applyPrefs({ ...getLocalPrefs(), ...patch });
    }
  }

  function applyPrefs(prefs) {
    if (!prefs) return;
    state.easyMode = Boolean(prefs.easyMode);
    state.voiceEnabled = Boolean(prefs.ttsAuto);
    state.slowPace = Boolean(prefs.slowPace);
    syncTopControls();
    if (state.job) updateGuidance(false, false);
  }

  $("easyBtn").addEventListener("click", () => {
    const next = !state.easyMode;
    updatePref({ easyMode: next });
    if (state.voiceEnabled) updateGuidance(true, true);
  });

  $("voiceBtn").addEventListener("click", () => {
    const next = !state.voiceEnabled;
    updatePref({ ttsAuto: next });
    if (next) updateGuidance(true, true);
    else stopSpeak();
  });

  $("soundBtn").addEventListener("click", () => {
    state.soundEnabled = !state.soundEnabled;
    syncTopControls();
    if (state.soundEnabled) {
      ensureAudio();
      sfx("click");
    }
  });

  $("speakStepBtn").addEventListener("click", () => {
    updateGuidance(true, true);
  });

  $("closeGuidanceBtn").addEventListener("click", () => {
    setGuidanceVisible(false);
    stopSpeak();
  });

  $("reopenGuidanceBtn").addEventListener("click", () => {
    setGuidanceVisible(true);
  });

  // 완료 카드 버튼
  $("nextJobBtn").addEventListener("click", () => {
    ensureAudio();
    sfx("click");
    if (state.pendingNextJob) showTransition(state.pendingNextJob);
  });

  $("repeatJobBtn").addEventListener("click", () => {
    ensureAudio();
    sfx("click");
    startJob(state.jobId, { course: state.courseMode });
  });

  $("chooseJobBtn").addEventListener("click", () => {
    ensureAudio();
    sfx("click");
    completeModal.classList.add("hidden");
    transitionModal.classList.add("hidden");
    stopSpeak();
    openJobDrawer();
  });

  // 전환 예고 카드 버튼
  $("startNextJobBtn").addEventListener("click", () => {
    ensureAudio();
    sfx("click");
    const nextId = state.pendingNextJob;
    if (nextId) startJob(nextId, { course: true });
  });

  $("repeatTransitionBtn").addEventListener("click", () => {
    ensureAudio();
    sfx("click");
    transitionModal.classList.add("hidden");
    stopSpeak();
    openJobDrawer();
  });

  $("breakTransitionBtn").addEventListener("click", () => {
    openBreak();
  });

  // 잠깐 쉬기
  function openBreak() {
    state.paused = true;
    breakModal.classList.remove("hidden");
    stopSpeak();
  }

  function closeBreak() {
    state.paused = false;
    breakModal.classList.add("hidden");
    if (state.jobActive && state.voiceEnabled && !isBlockingModalOpen()) {
      updateGuidance(true, true);
    }
  }

  $("quickBreakBtn").addEventListener("click", () => {
    ensureAudio();
    sfx("click");
    openBreak();
  });
  $("resumeBreakBtn").addEventListener("click", () => {
    ensureAudio();
    sfx("click");
    closeBreak();
  });
  breakModal.addEventListener("click", (e) => {
    if (e.target === breakModal) closeBreak();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (!breakModal.classList.contains("hidden")) closeBreak();
      else if (!jobDrawer.classList.contains("hidden")) closeJobDrawer();
    }
  });

  const fullscreenBtn = $("fullscreenBtn");
  if (fullscreenBtn && window.D1Bridge && typeof window.D1Bridge.bindFullscreenButton === "function") {
    window.D1Bridge.bindFullscreenButton(fullscreenBtn, {
      enterText: "⛶ 전체화면",
      exitText: "⛶ 창모드"
    });
  }

  /* ============================================================
     초기화
     ============================================================ */
  function loadLocalProgress() {
    try {
      const stars = Number(localStorage.getItem(STARS_KEY));
      const completed = Number(localStorage.getItem(COMPLETED_KEY));
      state.stars = Number.isFinite(stars) && stars > 0 ? stars : 0;
      state.completedCount = Number.isFinite(completed) && completed > 0 ? completed : 0;
    } catch (_) {
      state.stars = 0;
      state.completedCount = 0;
    }
  }

  function init() {
    loadLocalProgress();
    if (window.D1Bridge && typeof window.D1Bridge.getSpedPrefs === "function") {
      try { applyPrefs(window.D1Bridge.getSpedPrefs()); } catch (_) {}
    }
    if (window.D1Bridge && typeof window.D1Bridge.onSpedPrefsChange === "function") {
      window.D1Bridge.onSpedPrefsChange(applyPrefs);
    }
    if (window.D1Bridge && typeof window.D1Bridge.getKV === "function") {
      try {
        Promise.resolve(window.D1Bridge.getKV(KV_COMPLETED_KEY)).then((val) => {
          const n = Number(val);
          if (Number.isFinite(n) && n > state.completedCount) {
            state.completedCount = n;
            saveLocalProgress();
          }
        }).catch(() => {});
      } catch (_) {}
    }
    startJob("intake", { course: false });
  }

  init();
})();
