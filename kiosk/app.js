"use strict";

/* ============================================================================
   마음카페 키오스크 - 일반 키오스크 + 화폐 짝짓기 · 거스름돈 계산 실습
   - 카페 메뉴 데이터 기반 22종(음료 18종 + 베이커리 4종)
   - Web Audio API 다층 신스 음향 + 선택형 카페 BGM
   - Canvas VFX(파티클·링·컨페티·팝업 텍스트) + 장바구니 비행 애니메이션
   - 현금 계산 시 [상품별 화폐 짝짓기] / [거스름돈 계산 & 금고 꺼내기] 활동
   ============================================================================ */

(() => {
  // ==========================================================================
  // 1. 메뉴 데이터 (마음카페 18종 음료 + 4종 베이커리)
  // ==========================================================================
  const CATEGORIES = [
    { id: "all", label: "✨ 전체 메뉴" },
    { id: "coffee", label: "☕ 에스프레소 커피" },
    { id: "latte_tea", label: "🥛 라떼 · 전통차" },
    { id: "ade_smoothie", label: "🫧 에이드 · 스무디 · 프라페" },
    { id: "bakery", label: "🥐 베이커리 · 디저트" }
  ];

  const MENU_ITEMS = [
    // 에스프레소 커피 (7종)
    { id: "hot_americano", name: "따뜻한 아메리카노", price: 3000, category: "coffee", temp: "HOT", best: true, color: "#5c3317", accent: "#8d5524", desc: "향긋한 원두를 깊게 추출한 클래식 아메리카노", easyDesc: "따뜻하고 구수한 기본 커피예요." },
    { id: "iced_americano", name: "아이스 아메리카노", price: 3500, category: "coffee", temp: "ICE", best: true, color: "#4a2511", accent: "#93c5fd", desc: "얼음 가득 시원하고 깔끔한 한국 카페 대표 메뉴", easyDesc: "얼음이 들어간 시원한 커피예요." },
    { id: "hot_latte", name: "따뜻한 카페라떼", price: 4000, category: "coffee", temp: "HOT", best: false, color: "#b07d56", accent: "#fff7ed", desc: "부드러운 스팀 우유와 에스프레소의 조화", easyDesc: "따뜻한 우유가 들어간 부드러운 커피예요." },
    { id: "iced_latte", name: "아이스 카페라떼", price: 4500, category: "coffee", temp: "ICE", best: true, color: "#c2926b", accent: "#fef3c7", desc: "고소한 찬 우유 위로 에스프레소가 어우러진 라떼", easyDesc: "차가운 우유를 넣은 고소한 커피예요." },
    { id: "iced_vanilla_latte", name: "아이스 바닐라라떼", price: 4800, category: "coffee", temp: "ICE", best: false, color: "#d6a87c", accent: "#fde68a", desc: "달콤한 바닐라 시럽이 들어간 향긋한 라떼", easyDesc: "달콤한 바닐라 향이 나는 차가운 커피예요." },
    { id: "iced_caramel_macchiato", name: "카라멜 마끼아또", price: 5200, category: "coffee", temp: "ICE", best: false, color: "#c68b59", accent: "#d97706", desc: "진한 카라멜 소스가 듬뿍 올라간 달콤한 커피", easyDesc: "달콤한 카라멜 시럽이 올라간 커피예요." },
    { id: "iced_cafe_mocha", name: "아이스 카페모카", price: 5500, category: "coffee", temp: "ICE", best: false, color: "#6d3f26", accent: "#fef9c3", whip: true, desc: "초콜릿과 휘핑크림이 어우러진 진한 모카", easyDesc: "초콜릿과 생크림이 올라간 달콤한 커피예요." },

    // 라떼 · 전통차 (5종)
    { id: "hot_choco", name: "따뜻한 핫초코", price: 3800, category: "latte_tea", temp: "HOT", best: true, color: "#5d3420", accent: "#d97706", desc: "진하고 달콤한 코코아와 따뜻한 우유", easyDesc: "커피 없이 달콤하게 마시는 초코 우유예요." },
    { id: "hot_tea", name: "따뜻한 녹차", price: 3000, category: "latte_tea", temp: "HOT", best: false, color: "#84a955", accent: "#bbf7d0", isTea: true, desc: "은은하고 깔끔하게 우려낸 따뜻한 녹차", easyDesc: "몸이 따뜻해지는 향긋한 녹차예요." },
    { id: "hot_yuja_tea", name: "따뜻한 유자차", price: 3500, category: "latte_tea", temp: "HOT", best: false, color: "#f59e0b", accent: "#fef08a", isTea: true, desc: "새콤달콤한 유자청을 듬뿍 넣은 전통차", easyDesc: "달콤상큼한 노란 유자차예요." },
    { id: "iced_matcha_latte", name: "아이스 말차라떼", price: 4500, category: "latte_tea", temp: "ICE", best: false, color: "#4d7c0f", accent: "#ecfccb", desc: "진한 제주 말차와 고소한 우유의 만남", easyDesc: "초록색 말차와 우유가 섞인 음료예요." },
    { id: "strawberry_latte", name: "딸기 라떼", price: 4800, category: "latte_tea", temp: "ICE", best: true, color: "#fb7185", accent: "#ffe4e6", garnish: "strawberry", desc: "달콤한 수제 딸기청과 신선한 우유", easyDesc: "달콤한 딸기가 가득 들어간 분홍 우유예요." },

    // 에이드 · 스무디 · 프라페 (6종)
    { id: "iced_lemonade", name: "아이스 레몬에이드", price: 4200, category: "ade_smoothie", temp: "ICE", best: false, color: "#facc15", accent: "#fef9c3", garnish: "lemon", desc: "톡 쏘는 탄산수와 상큼한 레몬의 청량함", easyDesc: "톡 쏘고 상큼한 노란 레몬 음료예요." },
    { id: "grapefruit_ade", name: "아이스 자몽에이드", price: 4500, category: "ade_smoothie", temp: "ICE", best: false, color: "#fb923c", accent: "#ffedd5", garnish: "grapefruit", desc: "새콤달콤 붉은 자몽이 톡톡 터지는 에이드", easyDesc: "새콤달콤한 주황색 자몽 음료예요." },
    { id: "strawberry_smoothie", name: "딸기 스무디", price: 5300, category: "ade_smoothie", temp: "ICE", best: true, color: "#f43f5e", accent: "#fecdd3", smoothie: true, desc: "얼음과 딸기를 곱게 갈아 만든 시원한 스무디", easyDesc: "얼음과 딸기를 같이 간 시원한 음료예요." },
    { id: "mango_smoothie", name: "망고 스무디", price: 5300, category: "ade_smoothie", temp: "ICE", best: false, color: "#f59e0b", accent: "#fef3c7", smoothie: true, desc: "달콤한 열대 망고를 부드럽게 갈아낸 스무디", easyDesc: "달콤한 망고와 얼음을 간 노란 음료예요." },
    { id: "choco_frappe", name: "초코 휘핑 프라페", price: 5800, category: "ade_smoothie", temp: "ICE", best: false, color: "#6b3e26", accent: "#fffbeb", smoothie: true, whip: true, desc: "진한 초코 스무디 위에 달콤한 휘핑크림 듬뿍", easyDesc: "초코 얼음 음료 위에 생크림이 올라가요." },
    { id: "green_tea_frappe", name: "말차 휘핑 프라페", price: 5800, category: "ade_smoothie", temp: "ICE", best: false, color: "#3f6212", accent: "#f0fdf4", smoothie: true, whip: true, desc: "시원한 말차 프라페와 부드러운 휘핑크림", easyDesc: "초록 말차 음료 위에 생크림이 올라가요." },

    // 베이커리 · 디저트 (4종)
    { id: "croissant", name: "버터 크루아상", price: 3200, category: "bakery", temp: "BAKERY", best: true, color: "#d97706", accent: "#fde68a", bakeryType: "croissant", desc: "겹겹이 바삭하고 고소한 프랑스 정통 크루아상", easyDesc: "바삭하고 고소한 초승달 모양 빵이에요." },
    { id: "choco_donut", name: "초코 글레이즈 도넛", price: 2800, category: "bakery", temp: "BAKERY", best: true, color: "#5c3317", accent: "#f472b6", bakeryType: "donut", desc: "달콤한 초콜릿 코팅이 올라간 폭신한 도넛", easyDesc: "동그란 구멍이 있는 달콤한 초코 도넛이에요." },
    { id: "choco_cake", name: "달콤 초코 브라우니", price: 4500, category: "bakery", temp: "BAKERY", best: false, color: "#451a03", accent: "#f59e0b", bakeryType: "cake", desc: "꾸덕하고 진한 다크 초콜릿 조각 케이크", easyDesc: "진하고 부드러운 초콜릿 케이크예요." },
    { id: "cheese_muffin", name: "촉촉 치즈 머핀", price: 3000, category: "bakery", temp: "BAKERY", best: false, color: "#eab308", accent: "#fef9c3", bakeryType: "muffin", desc: "고소한 체다 치즈가 들어간 부드러운 머핀", easyDesc: "고소한 치즈 맛이 나는 작은 빵이에요." }
  ];

  // 한국 화폐 메타데이터 (동전·지폐 직접 입력 & 짝짓기 & 거스름돈 공용)
  const BILL_DENOMS = [50000, 10000, 5000, 1000];
  const COIN_DENOMS = [500, 100, 50, 10];
  const DENOMINATIONS = [10000, 5000, 1000, 500, 100, 50, 10];
  const MONEY_INFO = {
    50000: { label: "50,000원", type: "bill", bg: "#ca8a04", light: "#fef9c3", border: "#eab308", person: "신사임당" },
    10000: { label: "10,000원", type: "bill", bg: "#15803d", light: "#dcfce7", border: "#22c55e", person: "세종대왕" },
    5000:  { label: "5,000원",  type: "bill", bg: "#c2410c", light: "#ffedd5", border: "#f97316", person: "율곡 이이" },
    1000:  { label: "1,000원",  type: "bill", bg: "#1d4ed8", light: "#dbeafe", border: "#3b82f6", person: "퇴계 이황" },
    500:   { label: "500원",    type: "coin", bg: "#e2e8f0", rim: "#94a3b8", text: "#0f172a", size: 54 },
    100:   { label: "100원",    type: "coin", bg: "#f1f5f9", rim: "#cbd5e1", text: "#1e293b", size: 48 },
    50:    { label: "50원",     type: "coin", bg: "#f8fafc", rim: "#94a3b8", text: "#334155", size: 44 },
    10:    { label: "10원",     type: "coin", bg: "#fdba74", rim: "#c2410c", text: "#7c2d12", size: 40 }
  };

  const MISSION_CUSTOMERS = [
    { avatar: "🐰", name: "토끼 손님" },
    { avatar: "🐻", name: "곰돌이 손님" },
    { avatar: "🦊", name: "여우 손님" },
    { avatar: "🐱", name: "고양이 손님" },
    { avatar: "🐼", name: "판다 손님" },
    { avatar: "🐥", name: "병아리 손님" }
  ];

  // 따라하기 코스(한 단계씩 주문·결제 연습) 데이터
  const GUIDE_STEPS = [
    { id: "dining", label: "매장/포장 고르기", emoji: "🍽️" },
    { id: "menu", label: "메뉴 담기", emoji: "☕" },
    { id: "cart", label: "장바구니 확인", emoji: "🛒" },
    { id: "pay", label: "결제하기", emoji: "💳" },
    { id: "receipt", label: "영수증 확인", emoji: "🧾" }
  ];
  const GUIDE_COURSES = {
    card: { id: "card", title: "카드 결제 코스", payLabel: "💳 카드로 계산", methodLabel: "카드 결제" },
    cash: { id: "cash", title: "현금 결제 코스", payLabel: "💵 현금으로 계산", methodLabel: "현금 결제" },
    qr: { id: "qr", title: "간편결제(QR) 코스", payLabel: "📱 모바일 페이 · QR", methodLabel: "모바일 간편결제" }
  };
  const HELP_PHRASES = [
    { emoji: "🙋", text: "주문하는 것을 도와주세요." },
    { emoji: "🔎", text: "메뉴를 찾기 어려워요. 알려주세요." },
    { emoji: "💳", text: "카드 넣는 방법을 알려주세요." },
    { emoji: "💵", text: "현금으로 계산하고 싶어요." },
    { emoji: "⏳", text: "잠시만 기다려 주세요." }
  ];

  // ==========================================================================
  // 2. 경쾌한 게임형 Web Audio API 신스 음향 엔진 + 카페 타이쿤 BGM
  // ==========================================================================
  const SoundFX = (() => {
    let ctx = null;
    let master = null;
    let bgmTimer = null;
    let bgmStep = 0;

    function getCtx() {
      if (!state.soundEnabled && !state.bgmEnabled) return null;
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) {
          ctx = new AC();
          const comp = ctx.createDynamicsCompressor();
          comp.threshold.value = -16;
          comp.knee.value = 18;
          comp.ratio.value = 6;
          comp.attack.value = 0.005;
          comp.release.value = 0.14;
          const out = ctx.createGain();
          out.gain.value = 0.92;
          const delay = ctx.createDelay(0.3);
          delay.delayTime.value = 0.065;
          const lp = ctx.createBiquadFilter();
          lp.type = "lowpass";
          lp.frequency.value = 2100;
          const rv = ctx.createGain();
          rv.gain.value = 0.16;
          comp.connect(out);
          comp.connect(delay);
          delay.connect(lp);
          lp.connect(rv);
          rv.connect(out);
          out.connect(ctx.destination);
          master = comp;
        }
      }
      if (ctx && ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
      return ctx;
    }

    function tone(freq, dur, type = "sine", vol = 0.09, delay = 0, endFreq = null) {
      if (!state.soundEnabled) return;
      const c = getCtx();
      if (!c) return;
      const t = c.currentTime + delay;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      if (endFreq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t + dur);
      }
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(vol, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain);
      gain.connect(master || c.destination);
      osc.start(t);
      osc.stop(t + dur + 0.025);
    }

    function noiseBurst(dur, filterFreq, vol = 0.08, delay = 0) {
      if (!state.soundEnabled) return;
      const c = getCtx();
      if (!c) return;
      const len = Math.max(1, Math.floor(c.sampleRate * dur));
      const buf = c.createBuffer(1, len, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);

      const src = c.createBufferSource();
      src.buffer = buf;
      const filter = c.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = filterFreq;
      filter.Q.value = 1.6;

      const gain = c.createGain();
      const t = c.currentTime + delay;
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(master || c.destination);
      src.start(t);
    }

    function touchPop() {
      // 경쾌한 게임 마림바 버블 팝!
      tone(660, 0.075, "triangle", 0.085, 0, 990);
      tone(1320, 0.06, "sine", 0.045, 0.02);
    }

    function categorySwipe() {
      // 빠른 하프/스위시 아르페지오
      tone(523.25, 0.06, "triangle", 0.07, 0);
      tone(659.25, 0.06, "triangle", 0.07, 0.035);
      tone(783.99, 0.08, "sine", 0.065, 0.07);
      noiseBurst(0.05, 2200, 0.03);
    }

    function optionSelect() {
      // 반짝이는 게임 토글음
      tone(659.25, 0.075, "triangle", 0.08, 0);
      tone(987.77, 0.11, "sine", 0.07, 0.04);
      tone(1318.5, 0.09, "sine", 0.035, 0.075);
    }

    function flyToCart() {
      // 아이템 획득 4음 상행 글리산도 + 착지 벨!
      tone(523.25, 0.07, "triangle", 0.08, 0);
      tone(659.25, 0.07, "triangle", 0.08, 0.05);
      tone(783.99, 0.07, "triangle", 0.08, 0.1);
      tone(1046.5, 0.16, "sine", 0.09, 0.15);
      tone(1567.98, 0.14, "sine", 0.045, 0.22);
    }

    function surpriseRoll() {
      // 룰렛/랜덤 추천 스핀음
      const seq = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
      seq.forEach((f, i) => {
        tone(f, 0.065, "triangle", 0.075, i * 0.045);
      });
      tone(1318.5, 0.22, "sine", 0.09, 0.28);
    }

    function cardRotate() {
      tone(420, 0.07, "triangle", 0.075, 0, 680);
      noiseBurst(0.045, 2400, 0.04);
    }

    function cardFlip() {
      tone(580, 0.08, "sine", 0.075, 0, 360);
      tone(720, 0.09, "triangle", 0.06, 0.05);
    }

    function cardInsert() {
      tone(587.33, 0.09, "triangle", 0.085, 0);
      tone(880, 0.11, "triangle", 0.085, 0.06);
      tone(1174.66, 0.16, "sine", 0.08, 0.12);
    }

    function billSnap() {
      // 바삭한 지폐 스냅 + 경쾌한 실로폰 업!
      noiseBurst(0.075, 2800, 0.1, 0);
      tone(330, 0.06, "triangle", 0.075, 0, 520);
      tone(783.99, 0.09, "sine", 0.06, 0.035);
    }

    function coinClink(value) {
      // 경쾌한 아케이드 2음 코인 사운드! (500원은 묵직, 작은 동전은 맑고 높게)
      const base = value >= 500 ? 987.77 : value >= 100 ? 1174.66 : value >= 50 ? 1318.5 : 1479.98;
      tone(base, 0.085, "triangle", 0.09, 0);
      tone(base * 1.334, 0.22, "sine", 0.095, 0.065);
      tone(base * 2.0, 0.14, "sine", 0.035, 0.08);
    }

    function comboDing(step = 0) {
      // 콤보 상승 팬타토닉 + 반짝 화음
      const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5];
      const f = scale[Math.min(scale.length - 1, Math.max(0, step))];
      tone(f, 0.14, "triangle", 0.085, 0);
      tone(f * 1.25, 0.15, "sine", 0.055, 0.03);
      tone(f * 1.5, 0.18, "sine", 0.045, 0.06);
    }

    function acceptorMotor() {
      // 경쾌한 지폐 투입기 스캔 + 승인 삐빅!
      tone(220, 0.28, "triangle", 0.055, 0, 380);
      noiseBurst(0.24, 1400, 0.045, 0.02);
      tone(1046.5, 0.08, "triangle", 0.09, 0.32);
      tone(1318.5, 0.08, "triangle", 0.09, 0.41);
      tone(1567.98, 0.16, "sine", 0.09, 0.5);
    }

    function cardBeep() {
      // POS 카드 단말기 경쾌한 삐빅 + 승인 4연음!
      tone(1567.98, 0.075, "square", 0.038, 0);
      tone(1567.98, 0.075, "square", 0.038, 0.11);
      tone(783.99, 0.1, "triangle", 0.085, 0.26);
      tone(987.77, 0.1, "triangle", 0.085, 0.35);
      tone(1174.66, 0.1, "triangle", 0.085, 0.44);
      tone(1567.98, 0.24, "sine", 0.095, 0.53);
    }

    function registerChaChing() {
      // 금고 열림 차르릉-땡!
      noiseBurst(0.11, 3400, 0.08, 0);
      tone(1318.5, 0.22, "triangle", 0.095, 0.05);
      tone(1975.5, 0.38, "sine", 0.09, 0.12);
      tone(2637.0, 0.36, "sine", 0.055, 0.16);
    }

    function receiptPrint() {
      // 리드미컬한 영수증 출력 사운드
      for (let i = 0; i < 6; i++) {
        noiseBurst(0.05, 2000 + i * 180, 0.045, i * 0.075);
        tone(600 + i * 70, 0.04, "triangle", 0.035, i * 0.075);
      }
      tone(1046.5, 0.11, "sine", 0.08, 0.48);
    }

    function fanfare() {
      // 신나는 아케이드 스테이지 클리어 팡파레!
      const lead = [
        [523.25, 0, 0.11],
        [659.25, 0.09, 0.11],
        [783.99, 0.18, 0.11],
        [1046.5, 0.28, 0.24],
        [880.00, 0.46, 0.11],
        [1046.5, 0.56, 0.14],
        [1318.5, 0.70, 0.46]
      ];
      lead.forEach(([f, d, len]) => {
        tone(f, len, "triangle", 0.095, d);
        tone(f * 0.5, len, "sine", 0.055, d);
        tone(f * 1.5, len * 0.7, "sine", 0.035, d + 0.015);
      });
      // 마지막 화음 반짝임
      tone(523.25, 0.48, "sine", 0.05, 0.70);
      tone(783.99, 0.48, "sine", 0.05, 0.70);
      tone(1567.98, 0.35, "sine", 0.035, 0.80);
    }

    function gentleBoing() {
      // 귀엽고 부드러운 고무 튕김음
      tone(340, 0.11, "triangle", 0.075, 0, 220);
      tone(250, 0.15, "sine", 0.06, 0.07, 185);
    }

    function startBgm() {
      stopBgm();
      if (!state.bgmEnabled) return;
      // 128 BPM 경쾌한 카페 타이쿤 게임 BGM (마림바 멜로디 + 워킹 베이스)
      const chords = [
        [261.63, 329.63, 392.00], // C
        [220.00, 261.63, 329.63], // Am
        [174.61, 220.00, 261.63], // F
        [196.00, 246.94, 293.66]  // G
      ];
      const bass = [130.81, 130.81, 110.00, 110.00, 87.31, 87.31, 98.00, 98.00];
      const melody = [
        523.25, 659.25, 783.99, 659.25,
        523.25, 659.25, 880.00, 783.99,
        698.46, 659.25, 587.33, 523.25,
        587.33, 659.25, 783.99, 659.25
      ];
      bgmTimer = setInterval(() => {
        if (!state.bgmEnabled) return;
        const c = getCtx();
        if (!c) return;
        const t = c.currentTime;
        const dest = master || c.destination;

        // 마림바 리드
        const mFreq = melody[bgmStep % melody.length];
        const mOsc = c.createOscillator();
        const mGain = c.createGain();
        mOsc.type = "triangle";
        mOsc.frequency.setValueAtTime(mFreq, t);
        mGain.gain.setValueAtTime(0.0001, t);
        mGain.gain.linearRampToValueAtTime(0.024, t + 0.015);
        mGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.19);
        mOsc.connect(mGain);
        mGain.connect(dest);
        mOsc.start(t);
        mOsc.stop(t + 0.21);

        // 바운시 베이스 (매 2스텝)
        if (bgmStep % 2 === 0) {
          const bFreq = bass[Math.floor(bgmStep / 2) % bass.length];
          const bOsc = c.createOscillator();
          const bGain = c.createGain();
          bOsc.type = "sine";
          bOsc.frequency.setValueAtTime(bFreq, t);
          bGain.gain.setValueAtTime(0.0001, t);
          bGain.gain.linearRampToValueAtTime(0.022, t + 0.02);
          bGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
          bOsc.connect(bGain);
          bGain.connect(dest);
          bOsc.start(t);
          bOsc.stop(t + 0.28);
        }

        // 오프비트 코드 스탭
        if (bgmStep % 4 === 2) {
          const chord = chords[Math.floor(bgmStep / 4) % chords.length];
          chord.forEach((f) => {
            const cOsc = c.createOscillator();
            const cGain = c.createGain();
            cOsc.type = "sine";
            cOsc.frequency.setValueAtTime(f * 2, t);
            cGain.gain.setValueAtTime(0.0001, t);
            cGain.gain.linearRampToValueAtTime(0.008, t + 0.015);
            cGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
            cOsc.connect(cGain);
            cGain.connect(dest);
            cOsc.start(t);
            cOsc.stop(t + 0.18);
          });
        }
        bgmStep++;
      }, 235);
    }

    function stopBgm() {
      if (bgmTimer) {
        clearInterval(bgmTimer);
        bgmTimer = null;
      }
    }

    return {
      touchPop,
      categorySwipe,
      optionSelect,
      flyToCart,
      surpriseRoll,
      cardRotate,
      cardFlip,
      cardInsert,
      billSnap,
      coinClink,
      comboDing,
      acceptorMotor,
      cardBeep,
      registerChaChing,
      receiptPrint,
      fanfare,
      gentleBoing,
      startBgm,
      stopBgm
    };
  })();

  // ==========================================================================
  // 3. 풀스크린 Canvas VFX 엔진 (파티클 · 2중 충격파 링 · 폭죽 컨페티 · 팝업 텍스트)
  // ==========================================================================
  const VFX = (() => {
    const canvas = document.getElementById("vfxCanvas");
    const ctx = canvas.getContext("2d");
    const particles = [];
    const rings = [];
    const popups = [];
    const confetti = [];
    let rafId = null;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    window.addEventListener("resize", resize);
    resize();

    function ensureLoop() {
      if (!rafId) {
        rafId = requestAnimationFrame(tick);
      }
    }

    function burst(x, y, colors = ["#fbbf24", "#10b981", "#38bdf8", "#ec4899"], count = 22) {
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
        const spd = 120 + Math.random() * 240;
        particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 55,
          size: 4.5 + Math.random() * 5.5,
          color: colors[i % colors.length],
          alpha: 1,
          life: 0,
          maxLife: 0.48 + Math.random() * 0.34,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 8,
          star: i % 2 === 0
        });
      }
      rings.push({ x, y, r: 8, maxR: 86, color: colors[0], alpha: 0.9, width: 3.5 });
      rings.push({ x, y, r: 4, maxR: 54, color: colors[1 % colors.length], alpha: 0.75, width: 2.5 });
      ensureLoop();
    }

    function floatText(x, y, text, color = "#059669", big = false) {
      popups.push({
        x, y,
        vy: big ? -95 : -78,
        text,
        color,
        big,
        life: 0,
        maxLife: big ? 1.15 : 0.95
      });
      ensureLoop();
    }

    function launchConfetti(count = 110) {
      const palette = ["#f97316", "#fbbf24", "#10b981", "#38bdf8", "#ec4899", "#8b5cf6"];
      const w = window.innerWidth;
      const h = window.innerHeight;
      for (let i = 0; i < count; i++) {
        const fromSide = i < count * 0.45;
        const leftSide = i % 2 === 0;
        confetti.push({
          x: fromSide ? (leftSide ? 24 : w - 24) : Math.random() * w,
          y: fromSide ? h * 0.68 : -20 - Math.random() * 140,
          vx: fromSide ? (leftSide ? 160 + Math.random() * 280 : -(160 + Math.random() * 280)) : (Math.random() - 0.5) * 200,
          vy: fromSide ? -(420 + Math.random() * 300) : 170 + Math.random() * 260,
          w: 8 + Math.random() * 8,
          h: 5 + Math.random() * 7,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 12,
          color: palette[i % palette.length],
          life: 0,
          maxLife: 2.5 + Math.random() * 1.2
        });
      }
      ensureLoop();
    }

    function shakeScreen() {
      const shell = document.getElementById("app");
      shell.classList.remove("shake-hit");
      void shell.offsetWidth;
      shell.classList.add("shake-hit");
    }

    let lastTime = performance.now();
    function tick(now) {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      for (let i = rings.length - 1; i >= 0; i--) {
        const r = rings[i];
        r.r += (r.maxR - r.r) * 0.18;
        r.alpha -= dt * 2.2;
        if (r.alpha <= 0.02) {
          rings.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = r.alpha;
        ctx.strokeStyle = r.color;
        ctx.lineWidth = r.width || 3;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          particles.splice(i, 1);
          continue;
        }
        p.vy += 430 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vRot * dt;
        p.alpha = 1 - p.life / p.maxLife;
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        if (p.star) {
          ctx.beginPath();
          for (let k = 0; k < 5; k++) {
            const a1 = (k * 2 * Math.PI) / 5 - Math.PI / 2;
            const a2 = a1 + Math.PI / 5;
            ctx.lineTo(Math.cos(a1) * p.size * 1.45, Math.sin(a1) * p.size * 1.45);
            ctx.lineTo(Math.cos(a2) * p.size * 0.62, Math.sin(a2) * p.size * 0.62);
          }
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      for (let i = confetti.length - 1; i >= 0; i--) {
        const c = confetti[i];
        c.life += dt;
        if (c.life >= c.maxLife || c.y > window.innerHeight + 50) {
          confetti.splice(i, 1);
          continue;
        }
        c.vy += 320 * dt;
        c.vx *= 0.992;
        c.x += c.vx * dt + Math.sin(c.life * 7) * 0.9;
        c.y += c.vy * dt;
        c.rot += c.vRot * dt;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - Math.max(0, c.life - 1.8) / 1.5);
        ctx.translate(c.x, c.y);
        ctx.rotate(c.rot);
        ctx.fillStyle = c.color;
        ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
        ctx.restore();
      }

      for (let i = popups.length - 1; i >= 0; i--) {
        const t = popups[i];
        t.life += dt;
        if (t.life >= t.maxLife) {
          popups.splice(i, 1);
          continue;
        }
        t.y += t.vy * dt;
        t.vy *= 0.93;
        const p = t.life / t.maxLife;
        const popScale = p < 0.18 ? 0.6 + (p / 0.18) * 0.55 : p < 0.34 ? 1.15 - ((p - 0.18) / 0.16) * 0.15 : 1;
        const alpha = Math.min(1, (1 - p) * 1.45);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(t.x, t.y);
        ctx.scale(popScale, popScale);
        ctx.font = t.big
          ? "900 22px 'Jua','Pretendard','Malgun Gothic',sans-serif"
          : "900 18px 'Jua','Pretendard','Malgun Gothic',sans-serif";
        ctx.textAlign = "center";
        ctx.lineWidth = 5;
        ctx.strokeStyle = "#ffffff";
        ctx.strokeText(t.text, 0, 0);
        ctx.fillStyle = t.color;
        ctx.fillText(t.text, 0, 0);
        ctx.restore();
      }

      if (particles.length || rings.length || popups.length || confetti.length) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    }

    function elementCenter(el) {
      if (!el) return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    }

    return { burst, floatText, launchConfetti, shakeScreen, elementCenter };
  })();

  function getActiveMenuItems() {
    let cfg = { overrides: {}, added: [] };
    if (window.D1Bridge && typeof window.D1Bridge.getKioskMenuConfig === "function") {
      cfg = window.D1Bridge.getKioskMenuConfig();
    } else {
      try {
        const raw = localStorage.getItem("safe_mover.kiosk.custom_menu.v1");
        if (raw) cfg = JSON.parse(raw) || cfg;
      } catch {}
    }
    const overrides = (cfg && cfg.overrides) || {};
    const added = Array.isArray(cfg && cfg.added) ? cfg.added : [];

    const baseList = MENU_ITEMS
      .filter((m) => !(overrides[m.id] && overrides[m.id].hidden))
      .map((m) => {
        const ov = overrides[m.id];
        if (!ov) return m;
        return {
          ...m,
          price: ov.price !== undefined ? Math.max(100, Number(ov.price) || m.price) : m.price,
          name: ov.name || m.name
        };
      });

    const customList = added
      .filter((m) => m && m.id && m.name)
      .map((m) => ({
        id: m.id,
        name: m.name,
        price: Math.max(100, Number(m.price) || 3500),
        category: m.category || "latte_tea",
        temp: m.temp || (m.category === "bakery" ? "BAKERY" : "ICE"),
        best: false,
        isCustom: true,
        color: m.color || "#f97316",
        accent: m.accent || "#fef3c7",
        desc: m.desc || `${m.name} 메뉴예요.`,
        easyDesc: m.easyDesc || m.desc || `${m.name} 메뉴예요.`,
        svgPreset: m.svgPreset || "bubble_tea",
        imageId: m.imageId || "",
        imageUrl: m.imageUrl || "",
        imageData: m.imageData || ""
      }));

    return [...customList, ...baseList];
  }

  // ==========================================================================
  // 4. SVG 일러스트 생성기 (기본 22종 + 교사 추가 18종 SVG + 초저용량 D1 이미지)
  // ==========================================================================
  function renderItemSvg(item, size = 88) {
    if (!item) return "";
    const imgSrc = item.imageData || item.imageUrl;
    if (imgSrc) {
      const fallbackSvg = (window.D1KioskSvg && item.svgPreset)
        ? window.D1KioskSvg.renderPresetSvg(item.svgPreset, item.color, size)
        : "";
      return `<img class="kiosk-custom-img" src="${imgSrc}" alt="${item.name}" width="${size}" height="${size}" style="width:${size}px;height:${size}px" onerror="this.style.display='none'" />`;
    }
    if (item.svgPreset && window.D1KioskSvg && typeof window.D1KioskSvg.renderPresetSvg === "function") {
      return window.D1KioskSvg.renderPresetSvg(item.svgPreset, item.color, size);
    }
    if (item.category === "bakery") {
      if (item.bakeryType === "croissant") {
        return `<svg viewBox="0 0 96 96" width="${size}" height="${size}">
          <circle cx="48" cy="50" r="38" fill="#fef3c7"/>
          <path d="M20 56c8-18 22-26 28-26s20 8 28 26c-8 10-18 13-28 13s-20-3-28-13z" fill="#d97706" stroke="#92400e" stroke-width="2.5"/>
          <path d="M34 36c3 9 3 22 0 30M48 31v38M62 36c-3 9-3 22 0 30" stroke="#fef3c7" stroke-width="2.2" fill="none" stroke-linecap="round"/>
        </svg>`;
      }
      if (item.bakeryType === "donut") {
        return `<svg viewBox="0 0 96 96" width="${size}" height="${size}">
          <circle cx="48" cy="50" r="38" fill="#fce7f3"/>
          <circle cx="48" cy="50" r="28" fill="#d97706" stroke="#78350f" stroke-width="2.5"/>
          <path d="M22 46c4-14 14-24 26-24s22 10 26 24c-5 4-10 1-14 4-4 3-7-2-12 0-5 2-8-3-13-1-5 2-9-1-13-3z" fill="#5c3317"/>
          <circle cx="48" cy="50" r="9.5" fill="#fce7f3" stroke="#78350f" stroke-width="2.2"/>
          <rect x="35" y="33" width="6" height="2.5" rx="1" fill="#f472b6" transform="rotate(-20 35 33)"/>
          <rect x="55" y="32" width="6" height="2.5" rx="1" fill="#fde047" transform="rotate(25 55 32)"/>
          <rect x="47" y="27" width="6" height="2.5" rx="1" fill="#38bdf8" transform="rotate(10 47 27)"/>
        </svg>`;
      }
      if (item.bakeryType === "cake") {
        return `<svg viewBox="0 0 96 96" width="${size}" height="${size}">
          <circle cx="48" cy="50" r="38" fill="#ffedd5"/>
          <polygon points="22,68 74,68 74,44 22,52" fill="#5c3317" stroke="#2a1608" stroke-width="2.4" stroke-linejoin="round"/>
          <polygon points="22,52 74,44 62,28 22,42" fill="#7c4a2d" stroke="#2a1608" stroke-width="2.4" stroke-linejoin="round"/>
          <line x1="23" y1="60" x2="73" y2="56" stroke="#f59e0b" stroke-width="3"/>
          <circle cx="44" cy="36" r="5" fill="#fde047"/>
        </svg>`;
      }
      return `<svg viewBox="0 0 96 96" width="${size}" height="${size}">
        <circle cx="48" cy="50" r="38" fill="#fef9c3"/>
        <path d="M30 48h36l-5 24H35z" fill="#b45309" stroke="#78350f" stroke-width="2.4"/>
        <path d="M25 48c0-13 10-22 23-22s23 9 23 22z" fill="#facc15" stroke="#ca8a04" stroke-width="2.4"/>
        <circle cx="41" cy="37" r="3" fill="#fffbeb"/>
        <circle cx="56" cy="40" r="2.5" fill="#fffbeb"/>
      </svg>`;
    }

    // 음료: HOT vs ICE
    if (item.temp === "HOT") {
      return `<svg viewBox="0 0 96 96" width="${size}" height="${size}">
        <circle cx="48" cy="52" r="37" fill="#f5ebe0"/>
        <path d="M36 27c-3-4 3-8 0-12M48 25c-3-5 3-8 0-13M60 27c-3-4 3-8 0-12" fill="none" stroke="#a88b73" stroke-width="2.4" stroke-linecap="round"/>
        <ellipse cx="48" cy="77" rx="26" ry="5" fill="#d6c5b3"/>
        <path d="M67 44h6c4.5 0 7.5 3 7.5 7.5S77.5 59 73 59h-6" fill="none" stroke="#487555" stroke-width="4.5" stroke-linecap="round"/>
        <path d="M27 38h42v21c0 10-7 15-21 15s-21-5-21-15z" fill="#fff" stroke="#487555" stroke-width="2.8" stroke-linejoin="round"/>
        <ellipse cx="48" cy="38" rx="21" ry="5.5" fill="${item.color}" stroke="#487555" stroke-width="2"/>
        ${item.isTea
          ? `<line x1="58" y1="38" x2="65" y2="56" stroke="#64748b" stroke-width="1.5"/><rect x="61" y="54" width="8" height="9" rx="2" fill="#84cc16" stroke="#3f6212" stroke-width="1.2"/>`
          : `<path d="M48 36.5c-1.5-1.8-4-.7-4 1.3 0 2 4 4 4 4s4-2 4-4c0-2-2.5-3.1-4-1.3z" fill="#fff7ed" opacity="0.9"/>`}
      </svg>`;
    }

    // ICE 컵 (투명 아이스컵 + 빨대 + 얼음 + 휘핑/과일 토핑)
    return `<svg viewBox="0 0 96 96" width="${size}" height="${size}">
      <circle cx="48" cy="52" r="37" fill="#eef6ff"/>
      <line x1="56" y1="12" x2="49" y2="42" stroke="#10b981" stroke-width="4.5" stroke-linecap="round"/>
      <path d="M29 34h38l-5 44c-.5 3.5-3 5-14 5s-13.5-1.5-14-5z" fill="rgba(255,255,255,0.65)" stroke="#64748b" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M31 44h34l-4 32c-.4 2.8-2.5 4-13 4s-12.6-1.2-13-4z" fill="${item.color}" opacity="0.9"/>
      <rect x="36" y="45" width="9" height="9" rx="2" fill="rgba(255,255,255,0.55)" transform="rotate(-12 36 45)"/>
      <rect x="49" y="47" width="9" height="9" rx="2" fill="rgba(255,255,255,0.5)" transform="rotate(14 49 47)"/>
      ${item.whip
        ? `<path d="M31 34c0-9 8-14 17-14s17 5 17 14z" fill="#fffdf9" stroke="#cbd5e1" stroke-width="2"/><path d="M36 28c4-3 20-3 24 0" fill="none" stroke="#e2e8f0" stroke-width="2" stroke-linecap="round"/>`
        : `<ellipse cx="48" cy="34" rx="19" ry="4.5" fill="#ffffff" fill-opacity="0.8" stroke="#64748b" stroke-width="2"/>`}
      ${item.id === "iced_caramel_macchiato" ? `<path d="M34 45q7 5 14 0t14 0" fill="none" stroke="#d97706" stroke-width="2.6" stroke-linecap="round"/>` : ""}
      ${item.garnish === "lemon" ? `<circle cx="64" cy="34" r="8" fill="#facc15" stroke="#ca8a04" stroke-width="1.8"/>` : ""}
      ${item.garnish === "grapefruit" ? `<circle cx="64" cy="34" r="8" fill="#fb923c" stroke="#c2410c" stroke-width="1.8"/>` : ""}
      ${item.garnish === "strawberry" ? `<circle cx="38" cy="67" r="5" fill="#e11d48"/><circle cx="54" cy="64" r="4.5" fill="#e11d48"/>` : ""}
    </svg>`;
  }

  // 선택한 수량만큼 음료·빵 그림을 1:1로 늘려 그려주는 헬퍼 (×2, ×4 대신 실제 그림 여러 개)
  function renderVisualItemStack(item, qty, context = "cart") {
    const count = Math.max(1, Number(qty) || 1);
    const sizeMap = {
      modal:   count === 1 ? 68 : count <= 4 ? 52 : count <= 10 ? 38 : count <= 20 ? 28 : 22,
      cart:    count === 1 ? 42 : count <= 4 ? 30 : count <= 10 ? 23 : count <= 20 ? 19 : 16,
      match:   count === 1 ? 42 : count <= 4 ? 28 : count <= 12 ? 21 : 17,
      card:    count <= 4 ? 22 : count <= 12 ? 17 : 14,
      receipt: count <= 6 ? 22 : count <= 20 ? 16 : 13
    };
    const iconSize = sizeMap[context] || 24;
    const svgOnce = renderItemSvg(item, iconSize);
    let html = "";
    for (let i = 0; i < count; i++) {
      html += `<span class="visual-cup-unit" title="${item.name} (${i + 1}/${count})">${svgOnce}</span>`;
    }
    return html;
  }

  function renderMoneySvg(value, scale = 1) {
    const info = MONEY_INFO[value];
    if (!info) return "";
    if (info.type === "coin") {
      const s = Math.round(info.size * scale);
      const strokeColor = value === 10 ? "#9a3412" : "#64748b";
      const subColor = value === 10 ? "#9a3412" : "#475569";
      return `<svg viewBox="0 0 60 60" width="${s}" height="${s}" aria-label="${info.label}">
        <defs>
          <radialGradient id="coinGrad${value}" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="45%" stop-color="${info.bg}"/>
            <stop offset="100%" stop-color="${info.rim}"/>
          </radialGradient>
        </defs>
        <circle cx="30" cy="30" r="27" fill="url(#coinGrad${value})" stroke="${strokeColor}" stroke-width="2.4"/>
        <circle cx="30" cy="30" r="22" fill="none" stroke="rgba(255,255,255,0.75)" stroke-width="1.5" stroke-dasharray="3 2"/>
        <text x="30" y="34" text-anchor="middle" font-size="${value >= 100 ? 15 : 16}" font-weight="900" fill="${info.text}">${value}</text>
        <text x="30" y="46" text-anchor="middle" font-size="8.5" font-weight="800" fill="${subColor}">원</text>
      </svg>`;
    }
    const w = Math.round(108 * scale);
    const h = Math.round(54 * scale);
    return `<svg viewBox="0 0 116 58" width="${w}" height="${h}" aria-label="${info.label}">
      <rect x="2" y="2" width="112" height="54" rx="7" fill="${info.light}" stroke="${info.border}" stroke-width="2.6"/>
      <rect x="6" y="6" width="104" height="46" rx="4" fill="none" stroke="${info.bg}" stroke-opacity="0.32" stroke-width="1.5"/>
      <rect x="44" y="5" width="4" height="48" fill="rgba(255,255,255,0.7)"/>
      <circle cx="90" cy="29" r="14" fill="${info.bg}" fill-opacity="0.16"/>
      <circle cx="90" cy="24" r="5" fill="${info.bg}" fill-opacity="0.55"/>
      <path d="M81 39c2-5 16-5 18 0" fill="${info.bg}" fill-opacity="0.55"/>
      <text x="12" y="24" font-size="13.5" font-weight="900" fill="${info.bg}">${value.toLocaleString()}</text>
      <text x="12" y="41" font-size="10" font-weight="800" fill="${info.bg}">${info.label}</text>
    </svg>`;
  }

  // ==========================================================================
  // 5. 앱 상태
  // ==========================================================================
  const KIOSK_COUNT_KEY = "safe_mover.kiosk.count.v1";
  const KIOSK_ORDERS_KEY = "safe_mover.kiosk.orders.v1";
  const KIOSK_GUIDE_KEY = "safe_mover.kiosk.guide.v1";
  const CAFE_MADE_DRINKS_KEY = "safe_mover.cafe.made_drinks.v1";
  const MAX_ITEM_QTY = 50;

  function loadGuideStats() {
    try {
      const raw = localStorage.getItem(KIOSK_GUIDE_KEY);
      if (!raw) return { card: 0, cash: 0 };
      const parsed = JSON.parse(raw);
      return {
        card: Math.max(0, Number(parsed && parsed.card) || 0),
        cash: Math.max(0, Number(parsed && parsed.cash) || 0)
      };
    } catch {
      return { card: 0, cash: 0 };
    }
  }

  function loadKioskOrders() {
    try {
      const raw = localStorage.getItem(KIOSK_ORDERS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  function saveKioskOrder(order) {
    const list = loadKioskOrders();
    list.unshift(order);
    const trimmed = list.slice(0, 30);
    try { localStorage.setItem(KIOSK_ORDERS_KEY, JSON.stringify(trimmed)); } catch {}
    if (window.D1Bridge && typeof window.D1Bridge.setKV === "function") {
      window.D1Bridge.setKV(KIOSK_ORDERS_KEY, trimmed);
    }
    try {
      const base = (window.D1Bridge && window.D1Bridge.getApiBase)
        ? window.D1Bridge.getApiBase()
        : "https://safe-mover-d1-api.school-guardian.workers.dev";
      fetch(base + "/api/kv", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: "safe_mover.kiosk.orders.public.v1", value: trimmed })
      }).catch(() => {});
    } catch {}
  }

  function loadCount() {
    try { return Math.max(0, Number(localStorage.getItem(KIOSK_COUNT_KEY) || 0) || 0); } catch { return 0; }
  }
  function saveCount(n) {
    try { localStorage.setItem(KIOSK_COUNT_KEY, String(n)); } catch {}
  }
  function loadMadeDrinks() {
    try {
      const raw = localStorage.getItem(CAFE_MADE_DRINKS_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }

  const state = {
    screen: "welcome", // 'welcome' | 'menu' | 'receipt'
    playMode: "free",  // 'free' | 'mission'
    diningType: "dine_in", // 'dine_in' | 'take_out'
    category: "all",
    cart: [], // { uid, itemId, name, basePrice, unitPrice, qty, optionsLabel, temp, category }
    madeDrinks: loadMadeDrinks(),
    completedCount: loadCount(),
    orderNumber: 101 + (loadCount() % 80),
    combo: 0,
    lastComboAt: 0,
    displayedTotalPrice: 0,
    soundEnabled: true,
    bgmEnabled: false,
    voiceEnabled: false,
    easyMode: false,

    // 옵션 모달 상태
    optionItem: null,
    optSelections: { size: 0, extra: 0 },
    optQty: 1,

    // 미션 상태
    mission: null,

    // 따라하기 코스 상태
    guide: {
      active: false,
      courseId: "card",
      stepIndex: 0,
      itemId: "hot_americano",
      itemName: "따뜻한 아메리카노",
      startedAt: 0,
      hints: 0,
      gentleTaps: 0,
      payInfo: null,
      completedByCourse: loadGuideStats()
    },

    // 카드 결제 상태 (올바른 방향 맞추기 + 삽입 + 결제 버튼)
    card: {
      face: "front", // 'front' | 'back'
      rotation: 180, // 0 | 90 | 180 | 270
      inserted: false,
      paying: false
    },

    // 현금 결제 활동 상태
    cashMode: "direct", // 'direct' | 'match' | 'change'
    cashReceipt: "none", // 'none' | 'personal'
    directCashPlaced: [], // [denom...]
    directChangeBreakdown: [],
    qr: { scanned: false, paying: false },
    matchSlots: [], // [{ uid, itemId, name, qty, targetAmount, placed: [denom...] }]
    selectedSlotUid: null,
    matchCombo: 0,

    // 거스름돈 계산 상태
    changeCustomPlaced: [],
    changeTender: 0,
    changeTarget: 0,
    changeQuizSolved: false,
    changePlaced: [],
    blindSum: false
  };

  // ==========================================================================
  // 6. DOM 요소 및 유틸리티
  // ==========================================================================
  const $ = (id) => document.getElementById(id);
  const formatWon = (n) => `${Number(n || 0).toLocaleString("ko-KR")}원`;

  function speakKorean(text, force = false) {
    if (!state.voiceEnabled && !force) return;
    if (window.D1Bridge && typeof window.D1Bridge.speakText === "function") {
      window.D1Bridge.speakText(text, 0.92, 1.03);
      return;
    }
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "ko-KR";
      u.rate = 0.92;
      window.speechSynthesis.speak(u);
    }
  }

  function getCartTotals() {
    let totalQty = 0;
    let totalPrice = 0;
    for (const line of state.cart) {
      totalQty += line.qty;
      totalPrice += line.unitPrice * line.qty;
    }
    return { totalQty, totalPrice };
  }

  function setStepTracker(stepName) {
    const order = ["welcome", "menu", "pay", "receipt"];
    const idx = order.indexOf(stepName);
    document.querySelectorAll(".step-pill").forEach((pill) => {
      const pIdx = order.indexOf(pill.dataset.step);
      pill.classList.toggle("active", pIdx === idx);
      pill.classList.toggle("done", pIdx < idx);
    });
  }

  function showScreen(screenName) {
    state.screen = screenName;
    $("welcomeScreen").classList.toggle("active", screenName === "welcome");
    $("kioskScreen").classList.toggle("active", screenName === "menu");
    $("receiptScreen").classList.toggle("active", screenName === "receipt");
    setStepTracker(screenName === "menu" ? "menu" : screenName === "receipt" ? "receipt" : "welcome");
  }

  // ==========================================================================
  // 6-2. 따라하기 코스 (한 단계씩 안내 · 부드러운 강조 · 도움 카드)
  // ==========================================================================
  function getGuideItem() {
    const items = getActiveMenuItems();
    return items.find((m) => m.id === "hot_americano")
      || items.find((m) => m.category === "coffee")
      || items[0]
      || { id: "hot_americano", name: "따뜻한 아메리카노", category: "coffee" };
  }

  function getGuideCourse() {
    return GUIDE_COURSES[state.guide.courseId] || GUIDE_COURSES.card;
  }

  function clearGuideTargets() {
    document.querySelectorAll(".guide-target").forEach((el) => el.classList.remove("guide-target"));
  }

  function setGuideTargets(selectors) {
    clearGuideTargets();
    let first = null;
    (selectors || []).forEach((sel) => {
      try {
        document.querySelectorAll(sel).forEach((el) => {
          if (el.offsetParent !== null) {
            el.classList.add("guide-target");
            if (!first) first = el;
          }
        });
      } catch {}
    });
    return first;
  }

  function setPlayMode(mode) {
    state.playMode = mode;
    document.querySelectorAll(".play-mode-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.playmode === mode);
    });
    const badge = $("modeBadge");
    if (badge) {
      badge.textContent = mode === "mission"
        ? "🎯 손님 미션"
        : mode === "guide"
          ? "🧭 따라하기 코스"
          : "🛒 자유 주문";
    }
  }

  function updateGuideCoursePicker() {
    const course = getGuideCourse();
    document.querySelectorAll(".guide-course-chip").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.guidecourse === course.id);
    });
    const stepsEl = $("guideCourseSteps");
    if (stepsEl) {
      stepsEl.textContent = course.id === "cash"
        ? "🍽️ 매장/포장 고르기 → ☕ 메뉴·옵션 담기 → 🛒 장바구니 확인 → 💵 현금·영수증 → 🧾 대기번호 확인"
        : course.id === "qr"
          ? "🍽️ 매장/포장 고르기 → ☕ 메뉴·옵션 담기 → 🛒 장바구니 확인 → 📱 QR 바코드 스캔 → 🧾 대기번호 확인"
          : "🍽️ 매장/포장 고르기 → ☕ 메뉴·옵션 담기 → 🛒 장바구니 확인 → 💳 카드 결제 → 🧾 대기번호 확인";
    }
    const statsEl = $("guideCourseStats");
    if (statsEl) {
      const stats = state.guide.completedByCourse || {};
      const total = (Number(stats.card) || 0) + (Number(stats.cash) || 0) + (Number(stats.qr) || 0);
      statsEl.textContent = total > 0 ? `지금까지 ${total}번 완료했어요!` : "처음 연습해요";
    }
  }

  function getGuideCoachContent() {
    const step = GUIDE_STEPS[state.guide.stepIndex] || GUIDE_STEPS[0];
    const course = getGuideCourse();
    const item = getGuideItem();
    const itemId = item ? item.id : "hot_americano";
    const itemName = item ? item.name : state.guide.itemName;
    const nextStep = GUIDE_STEPS[state.guide.stepIndex + 1];
    const base = {
      stepId: step.id,
      step,
      nextLabel: nextStep ? nextStep.label : "코스 완료",
      showDone: false,
      targets: []
    };

    if (step.id === "dining") {
      return {
        ...base,
        emoji: "🍽️",
        title: "어디에서 드실지 골라요",
        text: `매장에서 마시면 [🍽️ 매장 식사], 가져가면 [🛍️ 포장 주문]을 눌러요. ${course.title}로 연습해요.`,
        easyText: "매장 식사나 포장 주문 중 하나를 눌러요.",
        targets: ["#btnDineIn", "#btnTakeOut"]
      };
    }

    if (step.id === "menu") {
      const optionOpen = $("optionModal") && !$("optionModal").classList.contains("hidden");
      if (optionOpen && state.optionItem && state.optionItem.id === itemId) {
        return {
          ...base,
          emoji: "🛒",
          title: "수량을 확인하고 담아요",
          text: "수량이 1개인지 확인하고 [🛒 장바구니에 쏙 담기]를 눌러요.",
          easyText: "[장바구니에 쏙 담기]를 눌러요.",
          targets: ["#btnAddToCartConfirm"]
        };
      }
      return {
        ...base,
        emoji: "☕",
        title: "메뉴를 찾아 담아요",
        text: `${state.category === "coffee" ? "☕ 에스프레소 커피" : "메뉴"}에서 [${itemName}] 카드를 찾아 [＋ 1개 담기]를 눌러요.`,
        easyText: `[${itemName}]의 [＋ 1개 담기]를 눌러요.`,
        targets: [
          `[data-quick="${itemId}"]`,
          `.menu-card[data-item-id="${itemId}"]`
        ]
      };
    }

    if (step.id === "cart") {
      const totals = getCartTotals();
      if (totals.totalQty !== 1) {
        return {
          ...base,
          emoji: "🔢",
          title: "수량을 1개로 맞춰요",
          text: "장바구니의 [−] 버튼을 눌러 1개로 맞춰요. 천천히 해도 괜찮아요.",
          easyText: "장바구니에서 [−]를 눌러 1개로 맞춰요.",
          targets: [`.cart-item .ci-qty-btn[data-act="minus"]`]
        };
      }
      return {
        ...base,
        emoji: "🛒",
        title: "장바구니를 확인해요",
        text: `장바구니에 [${itemName} 1개]와 총 금액이 맞는지 확인하고 [${course.payLabel}]를 눌러요.`,
        easyText: "담긴 음료와 금액을 보고 결제 버튼을 눌러요.",
        targets: [course.id === "card" ? "#btnPayCard" : course.id === "qr" ? "#btnPayQr" : "#btnPayCash"]
      };
    }

    if (step.id === "pay") {
      if (course.id === "qr") {
        const qrModal = $("mobilePayModal");
        if (!qrModal || qrModal.classList.contains("hidden")) {
          return {
            ...base,
            emoji: "📱",
            title: "모바일 페이로 계산해요",
            text: "[📱 모바일 페이 · QR] 버튼을 눌러 간편결제를 시작해요.",
            easyText: "[모바일 페이 · QR]을 눌러요.",
            targets: ["#btnPayQr"]
          };
        }
        if (state.qr.paying) {
          return {
            ...base,
            emoji: "⏳",
            title: "간편결제 중이에요",
            text: "잠시만 기다려요. 곧 결제가 끝나요.",
            easyText: "잠시만 기다려요.",
            targets: []
          };
        }
        if (!state.qr.scanned) {
          return {
            ...base,
            emoji: "📷",
            title: "바코드를 스캔해요",
            text: "[📱 휴대폰 바코드 스캔하기]를 눌러 스캐너에 대어요.",
            easyText: "[휴대폰 바코드 스캔하기]를 눌러요.",
            targets: ["#btnScanMobileQr"]
          };
        }
        return {
          ...base,
          emoji: "✅",
          title: "결제하기를 눌러요",
          text: "바코드가 확인되었어요! [📱 간편결제 완료하기]를 눌러요.",
          easyText: "[간편결제 완료하기]를 눌러요.",
          targets: ["#btnConfirmQrPay"]
        };
      }
      if (course.id === "card") {
        const modalEl = $("cardPayModal");
        if (!modalEl || modalEl.classList.contains("hidden")) {
          return {
            ...base,
            emoji: "💳",
            title: "카드로 계산을 시작해요",
            text: "[💳 카드로 계산]을 눌러 카드 결제를 시작해요.",
            easyText: "[카드로 계산]을 눌러요.",
            targets: ["#btnPayCard"]
          };
        }
        if (state.card.paying) {
          return {
            ...base,
            emoji: "⏳",
            title: "결제하고 있어요",
            text: "잠시만 기다려요. 곧 결제가 끝나요.",
            easyText: "잠시만 기다려요.",
            targets: []
          };
        }
        if (state.card.face === "back") {
          return {
            ...base,
            emoji: "🔄",
            title: "카드 앞면이 보이게 해요",
            text: "금색 IC칩이 보이도록 [🔄 앞/뒤 뒤집기]를 눌러요.",
            easyText: "[앞/뒤 뒤집기]를 눌러요.",
            targets: ["#btnFlipCard"]
          };
        }
        if ((state.card.rotation % 360) !== 0) {
          return {
            ...base,
            emoji: "↻",
            title: "IC칩을 위쪽(▲)으로 맞춰요",
            text: "금색 IC칩이 위쪽(▲)을 보이게 [↻ 90° 돌리기]를 눌러요.",
            easyText: "[90° 돌리기]를 눌러 IC칩을 위로 맞춰요.",
            targets: ["#btnRotateCard"]
          };
        }
        if (!state.card.inserted) {
          return {
            ...base,
            emoji: "📥",
            title: "카드를 단말기에 넣어요",
            text: "방향이 맞았어요! [📥 단말기에 카드 넣기]를 눌러요.",
            easyText: "[단말기에 카드 넣기]를 눌러요.",
            targets: ["#btnInsertCard"]
          };
        }
        return {
          ...base,
          emoji: "✅",
          title: "결제하기를 눌러요",
          text: "카드 인식이 끝났어요. [💳 결제하기] 버튼을 눌러요.",
          easyText: "[결제하기]를 눌러요.",
          targets: ["#btnConfirmCardPay"]
        };
      }

      const cashModal = $("cashPayModal");
      if (!cashModal || cashModal.classList.contains("hidden")) {
        return {
          ...base,
          emoji: "💵",
          title: "현금으로 계산을 시작해요",
          text: "[💵 현금으로 계산]을 눌러 현금 결제를 시작해요.",
          easyText: "[현금으로 계산]을 눌러요.",
          targets: ["#btnPayCash"]
        };
      }
      const changePanel = $("directChangePanel");
      if (changePanel && !changePanel.classList.contains("hidden")) {
        return {
          ...base,
          emoji: "💰",
          title: "거스름돈을 확인해요",
          text: "거스름돈을 확인하고 [🎉 거스름돈 받고 영수증 출력하기]를 눌러요.",
          easyText: "[거스름돈 받고 영수증 출력하기]를 눌러요.",
          targets: ["#btnFinishDirectChange"]
        };
      }
      const { totalPrice } = getCartTotals();
      const paid = state.directCashPlaced.reduce((a, b) => a + b, 0);
      const rem = totalPrice - paid;
      if (paid >= totalPrice && totalPrice > 0) {
        return {
          ...base,
          emoji: "✨",
          title: "금액이 준비됐어요",
          text: "[💵 현금 결제하기] 버튼을 눌러 결제를 마쳐요.",
          easyText: "[현금 결제하기]를 눌러요.",
          targets: ["#btnConfirmDirectCash"]
        };
      }
      const denom = [10000, 5000, 1000, 500, 100, 50, 10].find((d) => d <= rem) || 1000;
      return {
        ...base,
        emoji: "💵",
        title: "현금을 알맞게 넣어요",
        text: `주문 금액은 ${formatWon(totalPrice)}이에요. [${formatWon(denom)}]을 눌러 넣어요. ${formatWon(rem)} 남았어요.`,
        easyText: `[${formatWon(denom)}]을 눌러요. ${formatWon(rem)} 남았어요.`,
        targets: [`#cashDirectView [data-dir-denom="${denom}"]`]
      };
    }

    return {
      ...base,
      emoji: "🧾",
      title: "영수증과 대기번호를 확인해요",
      text: `영수증의 대기번호 [${state.orderNumber}번]을 확인했으면 [✅ 확인했어요]를 눌러요.`,
      easyText: `대기번호 ${state.orderNumber}번을 확인하고 [확인했어요]를 눌러요.`,
      targets: ["#orderNumberText"],
      showDone: true
    };
  }

  function getGuideCoachText(content) {
    const c = content || getGuideCoachContent();
    return state.easyMode ? (c.easyText || c.text) : c.text;
  }

  function speakGuideCurrent(force = false) {
    if (state.playMode !== "guide") return;
    const content = getGuideCoachContent();
    speakKorean(`${content.title}. ${getGuideCoachText(content)}`, force);
  }

  function updateGuideCoach(scrollToTarget = false) {
    const bar = $("guideCoachBar");
    if (!bar) return;
    if (state.playMode !== "guide") {
      bar.classList.add("hidden");
      clearGuideTargets();
      return;
    }
    bar.classList.remove("hidden");
    const content = getGuideCoachContent();
    const idx = Math.min(GUIDE_STEPS.length - 1, Math.max(0, state.guide.stepIndex));
    const dotsEl = $("guideStepDots");
    if (dotsEl) {
      dotsEl.innerHTML = GUIDE_STEPS.map((s, i) =>
        `<span class="gcb-dot ${i < idx ? "done" : i === idx ? "current" : ""}" title="${s.label}"></span>`
      ).join("");
    }
    const labelEl = $("guideStepLabel");
    if (labelEl) labelEl.textContent = `${idx + 1}/5 · ${content.step.label}`;
    const emojiEl = $("guideEmoji");
    if (emojiEl) emojiEl.textContent = content.emoji;
    const titleEl = $("guideTitle");
    if (titleEl) titleEl.textContent = content.title;
    const textEl = $("guideText");
    if (textEl) textEl.textContent = getGuideCoachText(content);
    const ftEl = $("guideFirstThen");
    if (ftEl) {
      ftEl.innerHTML =
        `<span class="gcb-ft-now">지금: ${content.emoji} ${content.title}</span>` +
        `<span class="gcb-ft-arrow">→</span>` +
        `<span class="gcb-ft-next">다음: ${content.nextLabel}</span>`;
    }
    const doneBtn = $("guideDoneBtn");
    if (doneBtn) doneBtn.classList.toggle("hidden", !content.showDone);
    const target = setGuideTargets(content.targets);
    if (scrollToTarget && target && target.scrollIntoView) {
      try {
        target.scrollIntoView({ behavior: "smooth", block: "center", inline: "nearest" });
      } catch {}
    }
  }

  function guideGentleHint(message) {
    if (state.playMode === "guide") {
      state.guide.gentleTaps = (state.guide.gentleTaps || 0) + 1;
    }
    SoundFX.gentleBoing();
    const bar = $("guideCoachBar");
    if (bar) {
      bar.classList.remove("guide-nudge");
      void bar.offsetWidth;
      bar.classList.add("guide-nudge");
      setTimeout(() => bar.classList.remove("guide-nudge"), 650);
    }
    const textEl = $("guideText");
    if (textEl) {
      const content = getGuideCoachContent();
      const prev = getGuideCoachText(content);
      textEl.textContent = message ? `${message} ${prev}` : prev;
    }
    if (message) speakKorean(message);
  }

  function advanceGuideStep(stepIndex, scroll = true) {
    state.guide.stepIndex = stepIndex;
    updateGuideCoach(scroll);
    speakGuideCurrent(false);
  }

  function enterGuideMode() {
    const appEl = $("app");
    if (appEl) appEl.classList.add("guide-mode");
    const picker = $("guideCoursePicker");
    if (picker) picker.classList.remove("hidden");
    const banner = $("missionBanner");
    if (banner) banner.classList.add("hidden");
    state.guide.active = false;
    state.guide.stepIndex = 0;
    state.guide.hints = 0;
    state.guide.gentleTaps = 0;
    state.guide.payInfo = null;
    updateGuideCoursePicker();
    updateGuideCoach();
  }

  function exitGuideMode() {
    const appEl = $("app");
    if (appEl) appEl.classList.remove("guide-mode");
    const picker = $("guideCoursePicker");
    if (picker) picker.classList.add("hidden");
    state.guide.active = false;
    clearGuideTargets();
    const bar = $("guideCoachBar");
    if (bar) bar.classList.add("hidden");
    const modal = $("guideCompleteModal");
    if (modal) modal.classList.add("hidden");
  }

  function beginGuideOrder() {
    const item = getGuideItem();
    state.guide.active = true;
    state.guide.stepIndex = 1;
    state.guide.itemId = item.id;
    state.guide.itemName = item.name;
    state.guide.startedAt = Date.now();
    state.guide.hints = 0;
    state.guide.gentleTaps = 0;
    state.guide.payInfo = null;
    state.category = item.category === "coffee" ? "coffee" : "all";
  }

  function syncGuideCartState() {
    if (state.playMode !== "guide" || !state.guide.active || state.screen !== "menu") return;
    if (state.guide.stepIndex === 2 && !state.cart.length) {
      state.guide.stepIndex = 1;
      updateGuideCoach(true);
      return;
    }
    if (state.guide.stepIndex === 2) updateGuideCoach(false);
  }

  function restartGuideCourse(nextCourseId = null) {
    const modal = $("guideCompleteModal");
    if (modal) modal.classList.add("hidden");
    if (nextCourseId && GUIDE_COURSES[nextCourseId]) {
      state.guide.courseId = nextCourseId;
    }
    state.cart = [];
    state.guide.active = false;
    state.guide.stepIndex = 0;
    state.guide.payInfo = null;
    state.diningType = "dine_in";
    ["optionModal", "cardPayModal", "cashPayModal", "mobilePayModal"].forEach((id) => {
      const el = $(id);
      if (el) el.classList.add("hidden");
    });
    showScreen("welcome");
    updateGuideCoursePicker();
    updateGuideCoach(true);
    speakGuideCurrent(false);
  }

  function completeGuideCourse() {
    if (state.playMode !== "guide" || !state.guide.active) return;
    const course = getGuideCourse();
    const stats = state.guide.completedByCourse || { card: 0, cash: 0, qr: 0 };
    stats[course.id] = (Number(stats[course.id]) || 0) + 1;
    state.guide.completedByCourse = stats;
    try { localStorage.setItem(KIOSK_GUIDE_KEY, JSON.stringify(stats)); } catch {}
    if (window.D1Bridge && typeof window.D1Bridge.setKV === "function") {
      window.D1Bridge.setKV(KIOSK_GUIDE_KEY, stats);
    }
    const durationSec = Math.max(1, Math.round((Date.now() - (state.guide.startedAt || Date.now())) / 1000));
    const { totalPrice } = getCartTotals();
    const itemSummary = state.cart.map((c) => `${c.name}(${c.qty}개)`).join(", ");
    if (window.D1Bridge && typeof window.D1Bridge.saveRecord === "function") {
      window.D1Bridge.saveRecord({
        game: "kiosk",
        stage: `따라하기 코스 · ${course.title}`,
        score: 3,
        summary: `${course.title} 5단계 완료 · ${itemSummary} · ${formatWon(totalPrice)} · ${durationSec}초`,
        payload: {
          playMode: "guide",
          courseId: course.id,
          courseTitle: course.title,
          diningType: state.diningType,
          methodCode: (state.guide.payInfo && state.guide.payInfo.methodCode) || "",
          totalPrice,
          itemId: state.guide.itemId,
          itemName: state.guide.itemName,
          hints: state.guide.hints,
          gentleTaps: state.guide.gentleTaps,
          durationSec,
          stepsCompleted: GUIDE_STEPS.map((s) => s.id)
        }
      });
    }
    updateGuideCoursePicker();
    const titleEl = $("guideCompleteTitle");
    if (titleEl) titleEl.textContent = `${course.title} 완료!`;
    const descEl = $("guideCompleteDesc");
    if (descEl) {
      descEl.textContent = state.guide.gentleTaps > 0
        ? "천천히 다시 확인하며 주문부터 영수증 확인까지 끝까지 해냈어요!"
        : "한 번에 차분하게 주문부터 영수증 확인까지 끝까지 해냈어요!";
    }
    const summaryEl = $("guideCompleteSummary");
    if (summaryEl) {
      summaryEl.innerHTML = `
        <div class="gcc-row"><span>1</span> 매장/포장 고르기 <b>${state.diningType === "dine_in" ? "매장 식사" : "포장 주문"}</b></div>
        <div class="gcc-row"><span>2</span> 메뉴 담기 <b>${state.guide.itemName}</b></div>
        <div class="gcc-row"><span>3</span> 장바구니 확인 <b>${formatWon(totalPrice)}</b></div>
        <div class="gcc-row"><span>4</span> 결제하기 <b>${course.methodLabel}</b></div>
        <div class="gcc-row"><span>5</span> 영수증 확인 <b>대기번호 ${state.orderNumber}번</b></div>
        <div class="gcc-foot">💡 도움 받은 횟수 ${state.guide.hints}번 · 천천히 다시 확인 ${state.guide.gentleTaps}번 · ${durationSec}초</div>
      `;
    }
    const otherBtn = $("guideOtherCourseBtn");
    if (otherBtn) {
      otherBtn.textContent = course.id === "card"
        ? "💵 현금 결제 코스로 바꾸기"
        : course.id === "cash"
          ? "📱 간편결제(QR) 코스로 바꾸기"
          : "💳 카드 결제 코스로 바꾸기";
    }
    const modal = $("guideCompleteModal");
    if (modal) modal.classList.remove("hidden");
    const doneBtn = $("guideDoneBtn");
    if (doneBtn) doneBtn.classList.add("hidden");
    clearGuideTargets();
    SoundFX.fanfare();
    VFX.launchConfetti(45);
    speakKorean("따라하기 코스를 완료했어요! 정말 잘했어요.", true);
  }

  function renderHelpPhrases() {
    const list = $("helpPhraseList");
    if (!list) return;
    list.innerHTML = HELP_PHRASES.map((p, idx) => `
      <button type="button" class="help-phrase-btn" data-help-idx="${idx}">
        <span class="hp-icon" aria-hidden="true">${p.emoji}</span>
        <span>${p.text}</span>
        <span class="hp-say">🔊 눌러서 듣기</span>
      </button>
    `).join("");
    list.querySelectorAll("[data-help-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const phrase = HELP_PHRASES[Number(btn.dataset.helpIdx)];
        if (!phrase) return;
        SoundFX.touchPop();
        speakKorean(phrase.text, true);
      });
    });
  }

  let priceRollRaf = null;
  function animatePriceRoll(targetVal) {
    const el = $("cartTotalPrice");
    if (!el) return;
    if (priceRollRaf) cancelAnimationFrame(priceRollRaf);
    const startVal = state.displayedTotalPrice || 0;
    const diff = targetVal - startVal;
    if (diff === 0) {
      el.textContent = formatWon(targetVal);
      return;
    }
    const startT = performance.now();
    const dur = 300;
    function step(now) {
      const t = Math.min(1, (now - startT) / dur);
      const eased = 1 - Math.pow(1 - t, 3);
      const cur = Math.round(startVal + diff * eased);
      state.displayedTotalPrice = cur;
      el.textContent = formatWon(cur);
      if (t < 1) {
        priceRollRaf = requestAnimationFrame(step);
      } else {
        state.displayedTotalPrice = targetVal;
        el.textContent = formatWon(targetVal);
        priceRollRaf = null;
      }
    }
    priceRollRaf = requestAnimationFrame(step);
  }

  let comboHideTimer = null;
  function triggerCombo(anchorEl = null, labelPrefix = "COMBO") {
    const now = Date.now();
    state.combo = (now - state.lastComboAt < 3400) ? state.combo + 1 : 1;
    state.lastComboAt = now;
    const badge = $("comboBadge");
    if (badge && state.combo >= 2) {
      badge.classList.remove("hidden");
      badge.textContent = state.combo >= 5 ? `⚡ ${state.combo} FEVER!` : `🔥 ${state.combo} ${labelPrefix}!`;
      badge.style.animation = "none";
      void badge.offsetWidth;
      badge.style.animation = "";
      if (comboHideTimer) clearTimeout(comboHideTimer);
      comboHideTimer = setTimeout(() => badge.classList.add("hidden"), 2600);
      if (anchorEl) {
        const pt = VFX.elementCenter(anchorEl);
        VFX.floatText(pt.x, pt.y - 42, state.combo >= 5 ? `⚡ ${state.combo} FEVER!` : `🔥 ${state.combo} COMBO!`, "#f97316", true);
      }
    }
  }

  function updateScoreBadge(pop = false) {
    const count = state.completedCount;
    const badge = $("scoreBadge");
    if (badge) badge.textContent = `★ ${count}`;

    const ranks = [
      { min: 0, label: "Lv.1 새내기" },
      { min: 3, label: "Lv.2 인기 캐셔" },
      { min: 7, label: "Lv.3 스피드 매니저" },
      { min: 12, label: "Lv.4 카페 스타" },
      { min: 20, label: "Lv.5 전설의 마스터" }
    ];
    let rankLabel = ranks[0].label;
    let nextGoal = 3;
    let prevGoal = 0;
    for (let i = 0; i < ranks.length; i++) {
      if (count >= ranks[i].min) {
        rankLabel = ranks[i].label;
        prevGoal = ranks[i].min;
        nextGoal = ranks[i + 1] ? ranks[i + 1].min : ranks[i].min + 10;
      }
    }
    const rankEl = $("rankBadge");
    if (rankEl) rankEl.textContent = rankLabel;
    const xpFill = $("xpFill");
    if (xpFill) {
      const pct = Math.min(100, Math.max(12, Math.round(((count - prevGoal) / Math.max(1, nextGoal - prevGoal)) * 100)));
      xpFill.style.width = `${pct}%`;
    }

    if (pop && badge) {
      badge.classList.remove("pop");
      void badge.offsetWidth;
      badge.classList.add("pop");
    }
  }

  // ==========================================================================
  // 7. 미션 생성 및 체크
  // ==========================================================================
  function generateMission() {
    const allItems = getActiveMenuItems();
    const customer = MISSION_CUSTOMERS[Math.floor(Math.random() * MISSION_CUSTOMERS.length)];
    const drinks = allItems.filter((m) => m.category !== "bakery");
    const bakeries = allItems.filter((m) => m.category === "bakery");
    const pick1 = drinks[Math.floor(Math.random() * drinks.length)] || allItems[0];
    const wantSecond = bakeries.length > 0 && Math.random() < 0.72;
    const pool2 = wantSecond ? bakeries : drinks.filter((d) => d.id !== pick1.id);
    const pick2 = pool2[Math.floor(Math.random() * pool2.length)];
    const cashActivity = Math.random() < 0.5 ? "match" : "change";

    const targets = [{ itemId: pick1.id, name: pick1.name, qty: 1 }];
    if (wantSecond && pick2) {
      targets.push({ itemId: pick2.id, name: pick2.name, qty: 1 });
    }
    state.mission = {
      customer,
      targets,
      cashActivity,
      text: wantSecond
        ? `"안녕하세요! ${pick1.name} 1개랑 ${pick2.name} 1개 주문할게요. ${cashActivity === "match" ? "현금으로 상품별 화폐 짝짓기" : "현금으로 거스름돈 계산"} 해주세요!"`
        : `"안녕하세요! ${pick1.name} 1잔 주문하고 싶어요. ${cashActivity === "match" ? "상품에 맞는 화폐를 짝지어" : "현금을 넣고 거스름돈을 계산해"} 주세요!"`
    };
    renderMissionBanner();
  }

  function renderMissionBanner() {
    const banner = $("missionBanner");
    if (state.playMode !== "mission" || !state.mission) {
      banner.classList.add("hidden");
      return;
    }
    banner.classList.remove("hidden");
    $("missionAvatar").textContent = state.mission.customer.avatar;
    $("missionCustomerName").textContent = state.mission.customer.name;
    $("missionText").textContent = state.mission.text;

    const listEl = $("missionChecklist");
    const allTargetsDone = state.mission.targets.every((t) => {
      const inCart = state.cart
        .filter((c) => c.itemId === t.itemId)
        .reduce((acc, c) => acc + c.qty, 0);
      return inCart >= t.qty;
    });
    banner.classList.toggle("quest-ready", allTargetsDone);

    listEl.innerHTML = state.mission.targets.map((t) => {
      const inCart = state.cart
        .filter((c) => c.itemId === t.itemId)
        .reduce((acc, c) => acc + c.qty, 0);
      const ok = inCart >= t.qty;
      return `<span class="mission-chip ${ok ? "done" : ""}">${ok ? "✅" : "⬜"} ${t.name} (${Math.min(inCart, t.qty)}/${t.qty})</span>`;
    }).join("") + `<span class="mission-chip ${allTargetsDone ? "done" : ""}">${allTargetsDone ? "🎉 준비 완료! 이제 결제 버튼을 누르세요!" : (state.mission.cashActivity === "match" ? "🪙 현금: 화폐 짝짓기" : "💰 현금: 거스름돈 계산")}</span>`;
  }

  // ==========================================================================
  // 8. 전체 메뉴 + 카테고리 & 메뉴 그리드 렌더링 + 비행 애니메이션
  // ==========================================================================
  function getMadeStats() {
    const allItems = getActiveMenuItems();
    const entries = Object.values(state.madeDrinks || {}).filter((d) => d && d.count > 0 && allItems.some((m) => m.id === d.id));
    const totalCups = entries.reduce((acc, d) => acc + (Number(d.count) || 0), 0);
    return { kinds: entries.length, totalCups, entries };
  }

  function renderCafeSyncStatus() {
    const allItems = getActiveMenuItems();
    const stats = getMadeStats();
    const welcomeBadge = $("welcomeCafeSyncBadge");
    if (welcomeBadge) {
      welcomeBadge.innerHTML = stats.kinds > 0
        ? `☕ 전체 ${allItems.length}종 메뉴 오픈! (3D 실습 완성 ${stats.kinds}종 반영됨)`
        : `☕ 전체 ${allItems.length}종 메뉴 오픈! 지금 바로 골라보세요!`;
    }
    const syncText = $("cafeSyncText");
    if (syncText) {
      syncText.innerHTML = `음료 · 디저트 <strong>전체 ${allItems.length}가지 메뉴</strong>가 모두 열려 있어요!`;
    }
  }

  function renderCategories() {
    const bar = $("categoryBar");
    const allItems = getActiveMenuItems();
    renderCafeSyncStatus();

    bar.innerHTML = CATEGORIES.map((c) => {
      const cnt = c.id === "all"
        ? allItems.length
        : allItems.filter((m) => m.category === c.id).length;

      return `<button type="button" class="cat-tab ${state.category === c.id ? "active" : ""}" data-cat="${c.id}" role="tab" aria-selected="${state.category === c.id}">
        <span>${c.label}</span>
        <span class="cat-cnt">${cnt}</span>
      </button>`;
    }).join("");

    bar.querySelectorAll(".cat-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (state.playMode === "guide" && state.guide.active && state.guide.stepIndex === 1 && btn.dataset.cat !== state.category) {
          const item = getGuideItem();
          guideGentleHint(`이번에는 [${item.name}]을 찾아 담아요. 지금 메뉴 그대로 다시 찾아볼까요?`);
          return;
        }
        state.category = btn.dataset.cat;
        SoundFX.categorySwipe();
        const pt = VFX.elementCenter(btn);
        VFX.burst(pt.x, pt.y, ["#f97316", "#fde047", "#10b981"], 14);
        renderCategories();
        renderMenuGrid();
        if (state.playMode === "guide" && state.guide.active) updateGuideCoach(false);
      });
    });
  }

  function getItemCartQty(itemId) {
    return state.cart.filter((c) => c.itemId === itemId).reduce((acc, c) => acc + c.qty, 0);
  }

  function renderMenuGrid() {
    const grid = $("menuGrid");
    const allItems = getActiveMenuItems();
    const items = state.category === "all"
      ? allItems
      : allItems.filter((m) => m.category === state.category);

    const missionIds = new Set(
      state.playMode === "mission" && state.mission
        ? state.mission.targets.map((t) => t.itemId)
        : []
    );

    grid.innerHTML = items.map((item, idx) => {
      const tempBadge = item.temp === "HOT"
        ? `<span class="item-badge hot">HOT</span>`
        : item.temp === "ICE"
          ? `<span class="item-badge ice">ICE</span>`
          : `<span class="item-badge dessert">빵·디저트</span>`;
      const madeInfo = state.madeDrinks[item.id];
      const madeBadge = madeInfo && madeInfo.count > 0
        ? `<span class="item-badge crafted" title="3D 카페실습에서도 만든 음료">🏅 3D완성</span>`
        : "";
      const customBadge = item.isCustom ? `<span class="item-badge crafted">🆕 추가</span>` : "";
      const bestBadge = item.best ? `<span class="item-badge best">★ 인기</span>` : "";
      const isMission = missionIds.has(item.id);
      const isGuideTarget = state.playMode === "guide" && state.guide.active
        && state.guide.stepIndex === 1 && state.guide.itemId === item.id;
      const cartQty = getItemCartQty(item.id);
      const cartCupsHtml = cartQty > 0
        ? `<div class="menu-cart-cups" aria-label="담긴 수량 ${cartQty}개">
            ${renderVisualItemStack(item, cartQty, "card")}
          </div>`
        : "";

      return `<article class="menu-card ${isMission ? "mission-target" : ""} ${isGuideTarget ? "guide-target" : ""} ${cartQty > 0 ? "in-cart" : ""}" data-item-id="${item.id}" style="--card-tint:${item.color}28; animation-delay:${Math.min(idx * 22, 240)}ms">
        <div class="menu-badges">${tempBadge}${bestBadge}${customBadge}${madeBadge}</div>
        <div class="menu-illust">${renderItemSvg(item, 88)}</div>
        <div class="menu-name">${item.name}</div>
        <div class="menu-price">${formatWon(item.price)}</div>
        ${cartCupsHtml}
        <div class="menu-card-actions">
          <button type="button" class="btn-quick-add" data-quick="${item.id}">＋ 1개 담기</button>
          <button type="button" class="btn-opt-open" data-opt="${item.id}" title="수량·옵션 고르기">수량·옵션</button>
        </div>
      </article>`;
    }).join("");

    grid.querySelectorAll(".menu-card").forEach((card) => {
      const id = card.dataset.itemId;
      const item = allItems.find((m) => m.id === id);
      card.addEventListener("click", (e) => {
        if (!item) return;
        if (state.playMode === "guide" && state.guide.active && state.guide.stepIndex === 1 && item.id !== state.guide.itemId) {
          guideGentleHint(`이번에는 [${state.guide.itemName}]을 찾아 담아요. 괜찮아요, 다시 해볼까요?`);
          return;
        }
        if (e.target.closest("[data-quick]")) {
          e.stopPropagation();
          addItemToCart(item, 1, [], 0, card);
          return;
        }
        SoundFX.touchPop();
        openOptionModal(item);
      });
    });
  }

  function animateFlyToCart(sourceEl, item) {
    const cartPanel = document.querySelector(".cart-panel");
    const badgeEl = $("cartCountBadge");
    if (!sourceEl || !badgeEl) return;

    const fromRect = sourceEl.getBoundingClientRect();
    const toRect = badgeEl.getBoundingClientRect();

    const clone = document.createElement("div");
    clone.className = "flying-clone";
    clone.innerHTML = renderItemSvg(item, 68);
    clone.style.left = `${fromRect.left + fromRect.width / 2 - 34}px`;
    clone.style.top = `${fromRect.top + fromRect.height / 2 - 34}px`;
    document.body.appendChild(clone);

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        clone.style.left = `${toRect.left - 14}px`;
        clone.style.top = `${toRect.top - 14}px`;
        clone.style.transform = "scale(0.32) rotate(22deg)";
        clone.style.opacity = "0.2";
      });
    });

    setTimeout(() => {
      clone.remove();
      cartPanel.classList.remove("bump");
      void cartPanel.offsetWidth;
      cartPanel.classList.add("bump");
      const pt = VFX.elementCenter(badgeEl);
      VFX.burst(pt.x, pt.y, ["#f59e0b", "#10b981", "#fde047"], 14);
    }, 520);
  }

  function addItemToCart(item, qty = 1, optLabels = [], extraPrice = 0, sourceEl = null) {
    const unitPrice = item.price + extraPrice;
    const optionsLabel = optLabels.length ? optLabels.join(" · ") : "기본";
    const existing = state.cart.find((c) => c.itemId === item.id && c.optionsLabel === optionsLabel);
    if (existing) {
      existing.qty += qty;
    } else {
      state.cart.push({
        uid: `${item.id}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        itemId: item.id,
        name: item.name,
        basePrice: item.price,
        unitPrice,
        qty,
        optionsLabel,
        temp: item.temp,
        category: item.category
      });
    }

    SoundFX.flyToCart();
    triggerCombo(sourceEl, "ORDER");
    if (sourceEl) {
      const pt = VFX.elementCenter(sourceEl);
      VFX.burst(pt.x, pt.y, ["#fbbf24", "#10b981", "#38bdf8", "#ec4899"], 18);
      VFX.floatText(pt.x, pt.y - 24, `+ ${item.name}!`, "#059669", true);
      animateFlyToCart(sourceEl, item);
    }
    speakKorean(`${item.name} ${qty}개를 장바구니에 담았어요.`);
    renderCart();
    renderMenuGrid();
    renderMissionBanner();
    if (state.playMode === "guide" && state.guide.active) {
      if (state.guide.stepIndex === 1 && item.id === state.guide.itemId) {
        advanceGuideStep(2, true);
      } else if (state.guide.stepIndex >= 2) {
        syncGuideCartState();
      }
    }
  }

  // ==========================================================================
  // 9. 장바구니 렌더링 (×2 대신 음료 그림 2개, 3개, 34개 1:1 표시!)
  // ==========================================================================
  function renderCart() {
    const list = $("cartList");
    const { totalQty, totalPrice } = getCartTotals();
    $("cartCountBadge").textContent = String(totalQty);
    $("cartTotalQty").textContent = `${totalQty}개`;
    animatePriceRoll(totalPrice);
    $("toggleDiningBtn").textContent = state.diningType === "dine_in" ? "🍽️ 매장" : "🛍️ 포장";

    const disabled = state.cart.length === 0;
    $("btnPayCard").disabled = disabled;
    $("btnPayCash").disabled = disabled;
    if ($("btnPayQr")) $("btnPayQr").disabled = disabled;

    if (!state.cart.length) {
      list.innerHTML = `<div class="cart-empty">
        <div class="cart-empty-icon">☕</div>
        <p>메뉴를 터치하면<br>여기에 쏙! 담겨요</p>
      </div>`;
      return;
    }

    const allItems = getActiveMenuItems();
    list.innerHTML = state.cart.map((line) => {
      const item = allItems.find((m) => m.id === line.itemId) || MENU_ITEMS.find((m) => m.id === line.itemId);
      return `<div class="cart-item" data-uid="${line.uid}">
        <div class="ci-top-row">
          <div class="ci-info">
            <div class="ci-name">${line.name} <span class="ci-qty-pill">${line.qty}개</span></div>
            <div class="ci-opts">${line.optionsLabel} · 개당 ${formatWon(line.unitPrice)}</div>
          </div>
          <div class="ci-price">${formatWon(line.unitPrice * line.qty)}</div>
        </div>
        <div class="ci-visual-cups" aria-label="${line.name} 그림 ${line.qty}개">
          ${renderVisualItemStack(item, line.qty, "cart")}
        </div>
        <div class="ci-controls">
          <button type="button" class="ci-qty-btn" data-act="minus" data-uid="${line.uid}" aria-label="1개 빼기">−</button>
          <span class="ci-qty">${line.qty}개</span>
          <button type="button" class="ci-qty-btn" data-act="plus" data-uid="${line.uid}" aria-label="1개 더하기">＋</button>
          <button type="button" class="ci-del-btn" data-act="del" data-uid="${line.uid}" title="삭제">🗑️</button>
        </div>
      </div>`;
    }).join("");

    list.querySelectorAll("[data-act]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const uid = btn.dataset.uid;
        const act = btn.dataset.act;
        const idx = state.cart.findIndex((c) => c.uid === uid);
        if (idx < 0) return;
        SoundFX.touchPop();
        if (act === "plus") {
          if (state.cart[idx].qty < MAX_ITEM_QTY) state.cart[idx].qty++;
        } else if (act === "minus") {
          state.cart[idx].qty--;
          if (state.cart[idx].qty <= 0) state.cart.splice(idx, 1);
        } else if (act === "del") {
          state.cart.splice(idx, 1);
        }
        renderCart();
        renderMenuGrid();
        renderMissionBanner();
        syncGuideCartState();
      });
    });
  }

  // ==========================================================================
  // 10. 옵션 모달
  // ==========================================================================
  function openOptionModal(item) {
    state.optionItem = item;
    state.optSelections = { size: 0, extra: 0 };
    state.optQty = 1;

    $("optPreviewSvg").innerHTML = renderItemSvg(item, 86);
    $("optModalTitle").textContent = item.name;
    $("optModalDesc").textContent = state.easyMode ? item.easyDesc : item.desc;
    $("optBasePrice").textContent = formatWon(item.price);

    const badge = $("optBadge");
    badge.className = `item-badge ${item.temp === "HOT" ? "hot" : item.temp === "ICE" ? "ice" : "dessert"}`;
    badge.textContent = item.temp === "BAKERY" ? "베이커리" : item.temp;

    renderOptionGroups();
    updateOptionPrice();
    $("optionModal").classList.remove("hidden");
    if (state.playMode === "guide" && state.guide.active) updateGuideCoach(false);
  }

  function getOptionDefs(item) {
    if (item.category === "bakery") {
      return [
        {
          key: "size",
          title: "준비 방법",
          choices: [
            { label: "그대로 포장/제공", delta: 0 },
            { label: "따뜻하게 데우기", delta: 0 }
          ]
        },
        {
          key: "extra",
          title: "추가 토핑",
          choices: [
            { label: "기본", delta: 0 },
            { label: "생크림 곁들이기", delta: 500 }
          ]
        }
      ];
    }
    return [
      {
        key: "size",
        title: "컵 크기 (사이즈)",
        choices: [
          { label: "보통 (M)", delta: 0 },
          { label: "크게 (L)", delta: 500 }
        ]
      },
      {
        key: "extra",
        title: item.category === "coffee" ? "커피 추가" : "토핑 추가",
        choices: item.category === "coffee"
          ? [
              { label: "기본", delta: 0 },
              { label: "샷 추가", delta: 500 },
              { label: "연하게", delta: 0 }
            ]
          : [
              { label: "기본", delta: 0 },
              { label: "휘핑크림 추가", delta: 500 }
            ]
      }
    ];
  }

  function renderOptionGroups() {
    const item = state.optionItem;
    const defs = getOptionDefs(item);
    $("optGroups").innerHTML = defs.map((g) => `
      <div>
        <div class="opt-group-title">${g.title}</div>
        <div class="opt-choices">
          ${g.choices.map((ch, idx) => `
            <button type="button" class="opt-choice-btn ${state.optSelections[g.key] === idx ? "active" : ""}" data-okey="${g.key}" data-oidx="${idx}">
              <span>${ch.label}</span>
              <small>${ch.delta > 0 ? `+${formatWon(ch.delta)}` : "+0원"}</small>
            </button>
          `).join("")}
        </div>
      </div>
    `).join("");

    $("optGroups").querySelectorAll(".opt-choice-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.optSelections[btn.dataset.okey] = Number(btn.dataset.oidx);
        SoundFX.optionSelect();
        renderOptionGroups();
        updateOptionPrice();
      });
    });
  }

  function updateOptionPrice() {
    const item = state.optionItem;
    const defs = getOptionDefs(item);
    let delta = 0;
    const labels = [];
    defs.forEach((g) => {
      const ch = g.choices[state.optSelections[g.key]] || g.choices[0];
      delta += ch.delta;
      if (ch.label !== "기본" && ch.label !== "보통 (M)" && ch.label !== "그대로 포장/제공") {
        labels.push(ch.label);
      }
    });
    const final = (item.price + delta) * state.optQty;
    $("optQtyValue").textContent = `${state.optQty}개`;
    $("optFinalPrice").textContent = formatWon(final);

    // 1:1 음료 그림 수량 미리보기 업데이트 (2개, 3개, 34개 등)
    const gallery = $("optPreviewGallery");
    const countBadge = $("optVisualCountBadge");
    if (gallery) {
      gallery.innerHTML = renderVisualItemStack(item, state.optQty, "modal");
    }
    if (countBadge) {
      countBadge.textContent = `그림 ${state.optQty}개`;
    }
    return { delta, labels };
  }

  // ==========================================================================
  // 11. 카드 결제 모달 (카드 모양·방향 맞추기 + 단말기 삽입 + 결제 버튼)
  // ==========================================================================
  const INITIAL_WRONG_CARDS = [
    { face: "back", rotation: 0 },
    { face: "front", rotation: 180 },
    { face: "front", rotation: 90 },
    { face: "front", rotation: 270 },
    { face: "back", rotation: 180 }
  ];

  function isCardOrientedCorrectly() {
    return state.card.face === "front" && (state.card.rotation % 360) === 0;
  }

  function updateCardPayUI() {
    const { totalPrice } = getCartTotals();
    const cardEl = $("interactiveCard");
    const statusEl = $("cardOrientationStatus");
    const screenEl = $("terminalScreenText");
    const payBtn = $("btnConfirmCardPay");
    const insertBtn = $("btnInsertCard");
    const ejectBtn = $("btnEjectCard");
    const rotateBtn = $("btnRotateCard");
    const flipBtn = $("btnFlipCard");
    const slotCard = $("insertedCardInSlot");
    const led = $("terminalLed");

    if (cardEl) {
      const flipY = state.card.face === "back" ? 180 : 0;
      cardEl.style.transform = `rotate(${state.card.rotation}deg) rotateY(${flipY}deg)`;
      cardEl.classList.toggle("inserted-hidden", state.card.inserted);
      cardEl.classList.toggle("ready-glow", !state.card.inserted && isCardOrientedCorrectly());
    }
    if (slotCard) slotCard.classList.toggle("hidden", !state.card.inserted);
    if (insertBtn) insertBtn.classList.toggle("hidden", state.card.inserted);
    if (ejectBtn) ejectBtn.classList.toggle("hidden", !state.card.inserted || state.card.paying);
    if (rotateBtn) rotateBtn.disabled = state.card.inserted || state.card.paying;
    if (flipBtn) flipBtn.disabled = state.card.inserted || state.card.paying;

    if (state.card.inserted) {
      if (led) led.className = "slot-led ready";
      if (!state.card.paying) {
        screenEl.innerHTML = "✅ 카드 인식 완료!<br><small>아래 [결제하기] 버튼을 눌러 주세요</small>";
        screenEl.classList.add("success");
      }
      statusEl.className = "card-status-banner ok";
      statusEl.textContent = "✅ 카드가 올바르게 들어갔어요! 이제 [결제하기] 버튼을 눌러 결제를 완료하세요.";
      payBtn.disabled = state.card.paying;
      payBtn.textContent = state.card.paying
        ? "⏳ 결제 승인 중..."
        : `💳 결제하기 (${formatWon(totalPrice)})`;
    } else {
      if (led) led.className = "slot-led";
      screenEl.innerHTML = "카드를 올바로 넣어주세요<br><small>금색 IC칩이 앞면 위쪽(▲)</small>";
      screenEl.classList.remove("success");
      payBtn.disabled = true;
      payBtn.textContent = "💳 카드를 먼저 올바로 넣어주세요";

      if (isCardOrientedCorrectly()) {
        statusEl.className = "card-status-banner ready";
        statusEl.textContent = "👍 카드 방향이 올바르게 맞춰졌어요! [단말기에 카드 넣기]를 누르거나 위로 끌어놓으세요.";
      } else if (state.card.face === "back") {
        statusEl.className = "card-status-banner warn";
        statusEl.textContent = "⚠️ 지금은 카드 뒷면이에요! [앞/뒤 뒤집기]를 눌러 금색 IC칩이 보이게 해주세요.";
      } else {
        statusEl.className = "card-status-banner warn";
        statusEl.textContent = "🧭 금색 IC칩이 위쪽(▲)을 향하도록 [90° 돌리기]를 눌러 방향을 맞춰 주세요!";
      }
    }
    if (state.playMode === "guide" && state.guide.active && state.guide.stepIndex === 3) {
      updateGuideCoach(false);
    }
  }

  function openCardPayModal() {
    const { totalPrice } = getCartTotals();
    setStepTracker("pay");
    $("cardPayAmount").textContent = formatWon(totalPrice);
    const pick = INITIAL_WRONG_CARDS[Math.floor(Math.random() * INITIAL_WRONG_CARDS.length)];
    state.card = {
      face: pick.face,
      rotation: pick.rotation,
      inserted: false,
      paying: false
    };
    updateCardPayUI();
    $("cardPayModal").classList.remove("hidden");
    if (state.playMode === "guide" && state.guide.active) {
      state.guide.stepIndex = 3;
      updateGuideCoach(true);
    }
    speakKorean(`총 ${totalPrice.toLocaleString()}원입니다. 금색 IC칩이 앞면 위쪽을 향하도록 카드를 맞춘 뒤 단말기에 넣어 주세요.`);
  }

  function tryInsertCard() {
    if (state.card.inserted || state.card.paying) return;
    if (!isCardOrientedCorrectly()) {
      if (state.playMode === "guide") state.guide.gentleTaps = (state.guide.gentleTaps || 0) + 1;
      SoundFX.gentleBoing();
      const cardEl = $("interactiveCardScene");
      if (cardEl) {
        cardEl.classList.remove("card-shake");
        void cardEl.offsetWidth;
        cardEl.classList.add("card-shake");
      }
      const led = $("terminalLed");
      if (led) led.className = "slot-led error";
      const pt = VFX.elementCenter($("terminalSlotDrop"));
      if (state.card.face === "back") {
        VFX.floatText(pt.x, pt.y - 16, "뒷면이에요! 앞면으로 뒤집어요", "#e11d48");
        speakKorean("카드가 뒷면이에요. 앞뒤 뒤집기 버튼을 눌러 금색 IC칩이 보이게 해주세요.", true);
      } else {
        VFX.floatText(pt.x, pt.y - 16, "IC칩이 위쪽(▲)을 향해야 해요!", "#e11d48");
        speakKorean("금색 IC칩이 위쪽을 향하도록 돌리기 버튼을 눌러 주세요.", true);
      }
      updateCardPayUI();
      return;
    }

    state.card.inserted = true;
    SoundFX.cardInsert();
    const pt = VFX.elementCenter($("terminalSlotDrop"));
    VFX.burst(pt.x, pt.y, ["#22c55e", "#38bdf8", "#fde047", "#ec4899"], 24);
    VFX.floatText(pt.x, pt.y - 20, "카드 인식 완료! 💳", "#15803d", true);
    updateCardPayUI();
    speakKorean("카드가 올바르게 들어갔어요. 아래 결제하기 버튼을 눌러 주세요.");
  }

  function triggerCardApproval() {
    if (!state.card.inserted || state.card.paying) return;
    state.card.paying = true;
    updateCardPayUI();
    SoundFX.cardBeep();

    const pt = VFX.elementCenter($("terminalUnit"));
    VFX.burst(pt.x, pt.y, ["#38bdf8", "#6366f1", "#4ade80"], 24);
    $("terminalScreenText").innerHTML = "승인 확인 중...<br><small>잠시만 기다려 주세요</small>";

    setTimeout(() => {
      $("terminalScreenText").innerHTML = "✅ 결제 승인 완료!<br><small>감사합니다</small>";
      $("terminalScreenText").classList.add("success");
      VFX.floatText(pt.x, pt.y - 40, "결제 승인 완료! 💳", "#16a34a");
    }, 480);

    setTimeout(() => {
      state.card.paying = false;
      $("cardPayModal").classList.add("hidden");
      completeOrder({
        methodLabel: "신용·체크카드",
        methodCode: "card",
        paidAmount: getCartTotals().totalPrice,
        changeAmount: 0
      });
    }, 1150);
  }

  // ==========================================================================
  // 12. 현금 결제 모달 (1: 동전·지폐 직접 입력 / 2: 상품별 화폐 짝짓기 / 3: 거스름돈 계산)
  // ==========================================================================
  function breakdownKoreanCurrency(amount) {
    let rem = Math.max(0, Math.round(amount));
    const list = [];
    const order = [50000, 10000, 5000, 1000, 500, 100, 50, 10];
    for (const d of order) {
      while (rem >= d) {
        list.push(d);
        rem -= d;
      }
    }
    return list;
  }

  function openCashPayModal() {
    const { totalPrice } = getCartTotals();
    setStepTracker("pay");
    $("cashTotalPill").textContent = `총 ${formatWon(totalPrice)}`;

    // 미션 모드면 미션 추천 활동 탭으로, 따라하기 코스는 직접 입력 탭으로, 자유 주문은 기본 동전·지폐 직접 입력 탭으로 진입
    const initialMode = state.playMode === "guide"
      ? "direct"
      : (state.playMode === "mission" && state.mission)
        ? state.mission.cashActivity
        : "direct";

    initDirectCashActivity();
    initMatchActivity();
    initChangeActivity();
    switchCashTab(initialMode);
    $("cashPayModal").classList.remove("hidden");
    if (state.playMode === "guide" && state.guide.active) {
      state.guide.stepIndex = 3;
      updateGuideCoach(true);
    }
    speakKorean(
      initialMode === "direct"
        ? "현금 결제입니다. 지폐와 동전을 선택해서 주문 금액을 입력해 주세요."
        : initialMode === "match"
          ? "현금 계산입니다. 장바구니 상품과 알맞은 지폐와 동전을 짝지어 올려 보세요."
          : "현금 계산입니다. 주문 금액보다 큰 돈을 넣고 거스름돈을 계산해 보세요."
    );
  }

  function switchCashTab(mode) {
    state.cashMode = mode;
    document.querySelectorAll(".cash-tab-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.cashmode === mode);
    });
    $("cashDirectView").classList.toggle("active", mode === "direct");
    $("cashMatchView").classList.toggle("active", mode === "match");
    $("cashChangeView").classList.toggle("active", mode === "change");
  }

  // ---------- 활동 1: 동전·지폐 선택해서 금액 입력 결제 ----------
  function initDirectCashActivity() {
    state.directCashPlaced = [];
    state.directChangeBreakdown = [];
    $("directChangePanel").classList.add("hidden");
    $("btnConfirmDirectCash").classList.remove("hidden");
    renderDirectCashActivity();
  }

  function addDirectCash(denom, sourceEl = null) {
    state.directCashPlaced.push(denom);
    if (denom >= 1000) SoundFX.billSnap();
    else SoundFX.coinClink(denom);

    const { totalPrice } = getCartTotals();
    const sum = state.directCashPlaced.reduce((a, b) => a + b, 0);
    const pt = VFX.elementCenter(sourceEl || $("directTrayBox"));
    VFX.burst(pt.x, pt.y, denom >= 1000 ? ["#10b981", "#fde047", "#38bdf8"] : ["#fbbf24", "#f97316", "#38bdf8"], 14);
    VFX.floatText(pt.x, pt.y - 16, `+${formatWon(denom)}`, "#047857");
    triggerCombo(sourceEl, "CASH");

    if (sum === totalPrice) {
      SoundFX.comboDing(5);
      VFX.burst(pt.x, pt.y, ["#22c55e", "#fde047", "#ec4899"], 26);
      VFX.floatText(pt.x, pt.y - 36, "✨ 딱 맞았어요!", "#15803d", true);
      speakKorean("금액을 딱 맞게 입력했어요! 현금 결제하기 버튼을 눌러 주세요.");
    }
    $("directChangePanel").classList.add("hidden");
    $("btnConfirmDirectCash").classList.remove("hidden");
    renderDirectCashActivity();
  }

  function renderDirectCashActivity() {
    const { totalPrice } = getCartTotals();
    const paid = state.directCashPlaced.reduce((a, b) => a + b, 0);
    const diff = paid - totalPrice;
    const billCnt = state.directCashPlaced.filter((v) => v >= 1000).length;
    const coinCnt = state.directCashPlaced.filter((v) => v < 1000).length;

    $("directDueAmount").textContent = formatWon(totalPrice);
    $("directPaidAmount").textContent = formatWon(paid);
    $("directCountSummary").textContent = `지폐 ${billCnt}장 · 동전 ${coinCnt}개`;

    const diffBox = $("directDiffBox");
    const diffLabel = $("directDiffLabel");
    const diffAmount = $("directDiffAmount");
    diffBox.classList.remove("lack", "exact", "change");

    if (diff < 0) {
      diffBox.classList.add("lack");
      diffLabel.textContent = "더 필요한 금액";
      diffAmount.textContent = formatWon(Math.abs(diff));
    } else if (diff === 0) {
      diffBox.classList.add("exact");
      diffLabel.textContent = "딱 맞음!";
      diffAmount.textContent = "거스름돈 0원";
    } else {
      diffBox.classList.add("change");
      diffLabel.textContent = "돌려받을 거스름돈";
      diffAmount.textContent = formatWon(diff);
    }

    const pct = Math.min(100, Math.round((paid / Math.max(1, totalPrice)) * 100));
    $("directProgressFill").style.width = `${pct}%`;

    const trayEl = $("directPlacedTray");
    if (!state.directCashPlaced.length) {
      trayEl.innerHTML = `<span class="tray-placeholder">아래 지폐와 동전을 눌러 금액을 입력해 주세요!</span>`;
    } else {
      trayEl.innerHTML = state.directCashPlaced.map((val, idx) => `
        <button type="button" class="placed-money-chip" data-dir-rem="${idx}" title="${MONEY_INFO[val].label} 빼기">
          ${renderMoneySvg(val, val >= 1000 ? 0.68 : 0.78)}
        </button>
      `).join("");
      trayEl.querySelectorAll("[data-dir-rem]").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.directCashPlaced.splice(Number(btn.dataset.dirRem), 1);
          SoundFX.touchPop();
          $("directChangePanel").classList.add("hidden");
          $("btnConfirmDirectCash").classList.remove("hidden");
          renderDirectCashActivity();
        });
      });
    }

    const billsEl = $("directWalletBills");
    const coinsEl = $("directWalletCoins");
    billsEl.innerHTML = BILL_DENOMS.map((d) => `
      <button type="button" class="money-btn money-btn-labeled" draggable="true" data-dir-denom="${d}" title="${MONEY_INFO[d].label}">
        ${renderMoneySvg(d, 0.86)}
        <span class="money-sub-lbl">${MONEY_INFO[d].label}</span>
      </button>
    `).join("");
    coinsEl.innerHTML = COIN_DENOMS.map((d) => `
      <button type="button" class="money-btn money-btn-labeled" draggable="true" data-dir-denom="${d}" title="${MONEY_INFO[d].label}">
        ${renderMoneySvg(d, 0.96)}
        <span class="money-sub-lbl">${MONEY_INFO[d].label}</span>
      </button>
    `).join("");

    document.querySelectorAll("#cashDirectView [data-dir-denom]").forEach((btn) => {
      const denom = Number(btn.dataset.dirDenom);
      btn.addEventListener("click", () => addDirectCash(denom, btn));
      btn.addEventListener("dragstart", (e) => {
        e.dataTransfer.setData("text/plain", String(denom));
      });
    });

    const payBtn = $("btnConfirmDirectCash");
    payBtn.disabled = paid < totalPrice;
    if (paid < totalPrice) {
      payBtn.textContent = `💵 ${formatWon(totalPrice - paid)} 더 넣어주세요`;
    } else if (diff === 0) {
      payBtn.textContent = `✨ ${formatWon(paid)} 딱 맞게 현금 결제하기!`;
    } else {
      payBtn.textContent = `💵 ${formatWon(paid)} 내고 결제하기 (거스름돈 ${formatWon(diff)})`;
    }
    if (state.playMode === "guide" && state.guide.active && state.guide.stepIndex === 3) {
      updateGuideCoach(false);
    }
  }

  function showDirectCashHint() {
    const { totalPrice } = getCartTotals();
    const paid = state.directCashPlaced.reduce((a, b) => a + b, 0);
    const rem = totalPrice - paid;
    if (rem <= 0) {
      SoundFX.optionSelect();
      speakKorean("결제할 금액이 충분해요! 아래 현금 결제하기 버튼을 눌러 주세요.", true);
      return;
    }
    const allDenoms = [50000, 10000, 5000, 1000, 500, 100, 50, 10];
    const rec = allDenoms.find((d) => d <= rem) || 100;
    const btn = document.querySelector(`#cashDirectView [data-dir-denom="${rec}"]`);
    if (btn) {
      document.querySelectorAll("#cashDirectView .money-btn").forEach((b) => b.classList.remove("hint-glow"));
      btn.classList.add("hint-glow");
      setTimeout(() => btn.classList.remove("hint-glow"), 2400);
    }
    SoundFX.optionSelect();
    speakKorean(`${rec.toLocaleString()}원을 눌러 넣어 보세요.`, true);
  }

  function confirmDirectCashPayment(sourceEl) {
    const { totalPrice } = getCartTotals();
    const paid = state.directCashPlaced.reduce((a, b) => a + b, 0);
    if (paid < totalPrice) return;

    const change = paid - totalPrice;
    SoundFX.registerChaChing();
    const pt = VFX.elementCenter(sourceEl);
    VFX.burst(pt.x, pt.y, ["#10b981", "#fde047", "#38bdf8"], 28);

    if (change === 0) {
      $("cashPayModal").classList.add("hidden");
      completeOrder({
        methodLabel: state.cashReceipt === "personal" ? "현금 (현금영수증 소득공제)" : "현금 (동전·지폐 직접 입력)",
        methodCode: "cash_direct",
        paidAmount: paid,
        changeAmount: 0
      });
      return;
    }

    // 초과 금액이면 거스름돈 화폐 구성을 눈으로 보여주고 영수증 출력
    state.directChangeBreakdown = breakdownKoreanCurrency(change);
    $("directChangeBadge").textContent = formatWon(change);
    $("directChangeMoneyList").innerHTML = state.directChangeBreakdown.map((val) => `
      <span class="placed-money-chip">${renderMoneySvg(val, val >= 1000 ? 0.68 : 0.78)}</span>
    `).join("");
    $("directChangePanel").classList.remove("hidden");
    $("btnConfirmDirectCash").classList.add("hidden");
    if (state.playMode === "guide" && state.guide.active) updateGuideCoach(false);
    speakKorean(`결제 완료! 거스름돈 ${change.toLocaleString()}원을 확인하고 받아 주세요.`);
  }

  // ---------- 활동 2: 상품별 화폐 짝짓기 ----------
  function initMatchActivity() {
    state.matchCombo = 0;
    state.matchSlots = state.cart.map((line) => ({
      uid: line.uid,
      itemId: line.itemId,
      name: line.name,
      qty: line.qty,
      sub: line.qty > 1 ? `${line.qty}개 · 개당 ${formatWon(line.unitPrice)}` : line.optionsLabel,
      targetAmount: line.unitPrice * line.qty,
      placed: []
    }));
    state.selectedSlotUid = state.matchSlots[0]?.uid || null;
    renderMatchActivity();
  }

  function getSlotSum(slot) {
    return slot.placed.reduce((acc, v) => acc + v, 0);
  }

  function placeMoneyOnSlot(slotUid, denom, sourceEl = null) {
    const slot = state.matchSlots.find((s) => s.uid === slotUid);
    if (!slot) return;
    slot.placed.push(denom);

    if (denom >= 1000) SoundFX.billSnap();
    else SoundFX.coinClink(denom);

    const sum = getSlotSum(slot);
    const slotEl = document.querySelector(`.match-slot-card[data-slot-uid="${slotUid}"]`);
    const pt = VFX.elementCenter(slotEl || sourceEl);

    if (sum === slot.targetAmount) {
      state.matchCombo++;
      SoundFX.comboDing(state.matchCombo);
      triggerCombo(slotEl || sourceEl, "MATCH");
      VFX.burst(pt.x, pt.y, ["#22c55e", "#fde047", "#10b981", "#38bdf8"], 28);
      VFX.floatText(pt.x, pt.y - 20, "✨ 딱 맞아요!", "#15803d", true);
      speakKorean(`${slot.name} 금액을 정확히 맞추었어요!`);
      // 다음 미완료 상품으로 자동 이동
      const next = state.matchSlots.find((s) => getSlotSum(s) !== s.targetAmount);
      if (next) state.selectedSlotUid = next.uid;
    } else if (sum > slot.targetAmount) {
      SoundFX.gentleBoing();
      VFX.floatText(pt.x, pt.y - 20, `${formatWon(sum - slot.targetAmount)} 넘었어요!`, "#e11d48");
    } else {
      VFX.burst(pt.x, pt.y, ["#fde047", "#38bdf8", "#fb923c"], 12);
      VFX.floatText(pt.x, pt.y - 16, `+${formatWon(denom)}`, "#0369a1");
    }

    renderMatchActivity();
  }

  function removeMoneyFromSlot(slotUid, index) {
    const slot = state.matchSlots.find((s) => s.uid === slotUid);
    if (!slot) return;
    slot.placed.splice(index, 1);
    SoundFX.touchPop();
    state.selectedSlotUid = slotUid;
    renderMatchActivity();
  }

  function renderMatchActivity() {
    const grid = $("matchSlotsGrid");
    let matchedCount = 0;

    const allItems = getActiveMenuItems();
    grid.innerHTML = state.matchSlots.map((slot) => {
      const item = allItems.find((m) => m.id === slot.itemId) || MENU_ITEMS.find((m) => m.id === slot.itemId);
      const sum = getSlotSum(slot);
      const isMatched = sum === slot.targetAmount;
      const isOver = sum > slot.targetAmount;
      const isSelected = state.selectedSlotUid === slot.uid;
      if (isMatched) matchedCount++;

      const pct = Math.min(100, Math.round((sum / Math.max(1, slot.targetAmount)) * 100));
      let statusText = `${formatWon(sum)} / ${formatWon(slot.targetAmount)}`;
      if (isMatched) statusText = "✅ 짝짓기 완료!";
      else if (isOver) statusText = `⚠️ ${formatWon(sum - slot.targetAmount)} 초과 (눌러서 빼기)`;

      const placedHtml = slot.placed.length
        ? slot.placed.map((val, i) => `
            <button type="button" class="placed-money-chip" data-remove-slot="${slot.uid}" data-remove-idx="${i}" title="눌러서 빼기">
              ${renderMoneySvg(val, val >= 1000 ? 0.56 : 0.62)}
            </button>
          `).join("")
        : `<span class="ms-placeholder">여기에 ${formatWon(slot.targetAmount)}을 올려 주세요</span>`;

      return `<div class="match-slot-card ${isSelected ? "selected" : ""} ${isMatched ? "matched" : ""} ${isOver ? "overpaid" : ""}" data-slot-uid="${slot.uid}">
        <div class="ms-top">
          <div class="ms-info">
            <div class="ms-title">${slot.name} <span class="ci-qty-pill">${slot.qty}개</span></div>
            <div class="ms-target">가격: ${formatWon(slot.targetAmount)}</div>
          </div>
          <span class="ms-status-pill">${statusText}</span>
        </div>
        <div class="ms-visual-cups" aria-label="${slot.name} 그림 ${slot.qty}개">
          ${renderVisualItemStack(item, slot.qty, "match")}
        </div>
        <div class="ms-progress-track">
          <div class="ms-progress-fill" style="width:${pct}%"></div>
        </div>
        <div class="ms-money-dropzone">${placedHtml}</div>
      </div>`;
    }).join("");

    // 카드 선택 & 드래그앤드롭 바인딩
    grid.querySelectorAll(".match-slot-card").forEach((card) => {
      const uid = card.dataset.slotUid;
      card.addEventListener("click", (e) => {
        const remBtn = e.target.closest("[data-remove-slot]");
        if (remBtn) {
          e.stopPropagation();
          removeMoneyFromSlot(remBtn.dataset.removeSlot, Number(remBtn.dataset.removeIdx));
          return;
        }
        state.selectedSlotUid = uid;
        SoundFX.touchPop();
        renderMatchActivity();
      });

      card.addEventListener("dragover", (e) => {
        e.preventDefault();
        card.classList.add("drag-over");
      });
      card.addEventListener("dragleave", () => card.classList.remove("drag-over"));
      card.addEventListener("drop", (e) => {
        e.preventDefault();
        card.classList.remove("drag-over");
        const denom = Number(e.dataTransfer.getData("text/plain"));
        if (MONEY_INFO[denom]) {
          state.selectedSlotUid = uid;
          placeMoneyOnSlot(uid, denom, card);
        }
      });
    });

    // 지갑 트레이 렌더링 (상품 합이 5만원 이상이면 5만원권도 포함)
    const maxTarget = Math.max(...state.matchSlots.map((s) => s.targetAmount), 0);
    const walletDenoms = maxTarget >= 20000 ? [50000, ...DENOMINATIONS] : DENOMINATIONS;
    const tray = $("matchWalletTray");
    tray.innerHTML = walletDenoms.map((d) => `
      <button type="button" class="money-btn" draggable="true" data-wallet-denom="${d}" title="${MONEY_INFO[d].label}">
        ${renderMoneySvg(d, d >= 1000 ? 0.88 : 0.96)}
      </button>
    `).join("");

    tray.querySelectorAll(".money-btn").forEach((btn) => {
      const denom = Number(btn.dataset.walletDenom);
      btn.addEventListener("click", () => {
        if (!state.selectedSlotUid && state.matchSlots[0]) {
          state.selectedSlotUid = state.matchSlots[0].uid;
        }
        placeMoneyOnSlot(state.selectedSlotUid, denom, btn);
      });
      btn.addEventListener("dragstart", (e) => {
        e.dataTransfer.setData("text/plain", String(denom));
      });
    });

    $("matchProgressBadge").textContent = `${matchedCount} / ${state.matchSlots.length} 상품 완료`;
    const allDone = state.matchSlots.length > 0 && matchedCount === state.matchSlots.length;
    $("btnConfirmMatchPay").disabled = !allDone;
    if (allDone) {
      $("matchGuideText").innerHTML = "🎉 <strong>모든 상품의 화폐 짝짓기를 완료했어요!</strong> 아래 결제하기 버튼을 눌러 영수증을 받으세요!";
    } else {
      $("matchGuideText").innerHTML = "아래 <strong>상품 카드</strong>를 고른 뒤, 지갑에서 알맞은 <strong>지폐·동전</strong>을 눌러 짝지어 올려 주세요! (드래그도 가능해요)";
    }
  }

  function showMatchHint() {
    const slot = state.matchSlots.find((s) => s.uid === state.selectedSlotUid)
      || state.matchSlots.find((s) => getSlotSum(s) !== s.targetAmount);
    if (!slot) return;
    state.selectedSlotUid = slot.uid;
    const diff = slot.targetAmount - getSlotSum(slot);
    if (diff < 0) {
      SoundFX.gentleBoing();
      speakKorean("금액이 조금 넘었어요. 올라간 화폐를 눌러서 빼보세요.");
      return;
    }
    if (diff === 0) return;

    const walletDenoms = [50000, 10000, 5000, 1000, 500, 100, 50, 10];
    const rec = walletDenoms.find((d) => d <= diff) || 100;
    const btn = document.querySelector(`#matchWalletTray .money-btn[data-wallet-denom="${rec}"]`);
    if (btn) {
      document.querySelectorAll("#matchWalletTray .money-btn").forEach((b) => b.classList.remove("hint-glow"));
      btn.classList.add("hint-glow");
      setTimeout(() => btn.classList.remove("hint-glow"), 2400);
    }
    SoundFX.optionSelect();
    speakKorean(`${slot.name}에 ${rec.toLocaleString()}원을 먼저 올려 보세요.`);
  }

  // ---------- 활동 3: 거스름돈 계산 & 금고에서 꺼내기 ----------
  function renderChangeCustomWallet() {
    const { totalPrice } = getCartTotals();
    const sum = state.changeCustomPlaced.reduce((a, b) => a + b, 0);
    const sumEl = $("changeCustomSum");
    const submitBtn = $("btnChangeCustomSubmit");
    if (sumEl) sumEl.textContent = formatWon(sum);
    if (submitBtn) {
      submitBtn.disabled = sum <= totalPrice;
      submitBtn.textContent = sum <= totalPrice
        ? `💵 ${formatWon(totalPrice)}보다 크게 넣어주세요`
        : `💵 ${formatWon(sum)} 내고 거스름돈 계산하기`;
    }

    const walletEl = $("changeCustomWallet");
    if (!walletEl) return;
    const allDenoms = [50000, 10000, 5000, 1000, 500, 100, 50, 10];
    walletEl.innerHTML = allDenoms.map((d) => `
      <button type="button" class="money-btn" data-cc-denom="${d}" title="${MONEY_INFO[d].label}">
        ${renderMoneySvg(d, d >= 1000 ? 0.68 : 0.8)}
      </button>
    `).join("");

    walletEl.querySelectorAll("[data-cc-denom]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const d = Number(btn.dataset.ccDenom);
        state.changeCustomPlaced.push(d);
        if (d >= 1000) SoundFX.billSnap();
        else SoundFX.coinClink(d);
        const pt = VFX.elementCenter(btn);
        VFX.floatText(pt.x, pt.y - 12, `+${formatWon(d)}`, "#047857");
        renderChangeCustomWallet();
      });
    });
  }

  function initChangeActivity() {
    state.changeCustomPlaced = [];
    state.changeTender = 0;
    state.changeTarget = 0;
    state.changeQuizSolved = false;
    state.changePlaced = [];
    $("changeInsertPhase").classList.add("active");
    $("changeCalcPhase").classList.remove("active");
    $("insertedBillAnim").classList.add("hidden");

    const { totalPrice } = getCartTotals();
    $("acceptorDueAmount").textContent = formatWon(totalPrice);

    // 주문 금액보다 큰 현실적인 지불 후보 3~4개 생성 (거스름돈이 반드시 존재하도록)
    const candidates = new Set();
    const nextThousand = Math.ceil((totalPrice + 100) / 1000) * 1000;
    const nextFiveThousand = Math.ceil((totalPrice + 100) / 5000) * 5000;
    const nextTenThousand = Math.ceil((totalPrice + 100) / 10000) * 10000;
    if (nextThousand > totalPrice) candidates.add(nextThousand);
    if (nextFiveThousand > totalPrice) candidates.add(nextFiveThousand);
    if (nextTenThousand > totalPrice) candidates.add(nextTenThousand);
    if (totalPrice < 5000) candidates.add(5000);
    if (totalPrice < 10000) candidates.add(10000);
    if (totalPrice < 20000) candidates.add(20000);
    candidates.add(50000);

    const tenders = [...candidates].filter((v) => v > totalPrice).sort((a, b) => a - b).slice(0, 4);

    const choicesEl = $("tenderChoices");
    choicesEl.innerHTML = tenders.map((amt) => {
      const iconSvg = amt === 50000 || amt === 10000 || amt === 5000
        ? renderMoneySvg(amt, 0.85)
        : `<div style="display:flex;gap:3px;align-items:center">${renderMoneySvg(amt >= 20000 ? 10000 : 1000, 0.78)}<span style="font-size:12px;color:#059669">${formatWon(amt)}</span></div>`;
      return `<button type="button" class="tender-btn" data-tender="${amt}">
        ${iconSvg}
        <span>💵 ${formatWon(amt)} 내기</span>
      </button>`;
    }).join("");

    choicesEl.querySelectorAll(".tender-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const amt = Number(btn.dataset.tender);
        insertCashTender(amt);
      });
    });

    renderChangeCustomWallet();
  }

  function insertCashTender(tenderAmt) {
    const { totalPrice } = getCartTotals();
    state.changeTender = tenderAmt;
    state.changeTarget = tenderAmt - totalPrice;
    state.changeQuizSolved = false;
    state.changePlaced = [];

    SoundFX.acceptorMotor();
    const animEl = $("insertedBillAnim");
    const billKind = tenderAmt >= 50000 ? 50000 : tenderAmt >= 10000 ? 10000 : tenderAmt >= 5000 ? 5000 : 1000;
    animEl.innerHTML = renderMoneySvg(billKind, 0.9);
    animEl.classList.remove("hidden");
    const pt = VFX.elementCenter($("acceptorMachine"));
    VFX.burst(pt.x, pt.y, ["#22c55e", "#fde047"], 18);
    VFX.floatText(pt.x, pt.y - 20, `${formatWon(tenderAmt)} 투입!`, "#10b981");

    setTimeout(() => {
      $("changeInsertPhase").classList.remove("active");
      $("changeCalcPhase").classList.add("active");
      renderChangeCalcPhase();
      speakKorean(`${tenderAmt.toLocaleString()}원을 냈어요. 거스름돈은 얼마일까요?`);
    }, 760);
  }

  function renderChangeCalcPhase() {
    const { totalPrice } = getCartTotals();
    $("eqPaidText").textContent = formatWon(state.changeTender);
    $("eqCostText").textContent = formatWon(totalPrice);

    const eqChangeBox = $("eqChangeBox");
    if (state.changeQuizSolved) {
      $("eqChangeText").textContent = formatWon(state.changeTarget);
      eqChangeBox.style.background = "#dcfce7";
      $("changeQuizStep").classList.add("hidden");
      $("changeTrayStep").classList.remove("hidden");
      renderChangeRegister();
    } else {
      $("eqChangeText").textContent = "? 원";
      eqChangeBox.style.background = "#ecfdf5";
      $("changeQuizStep").classList.remove("hidden");
      $("changeTrayStep").classList.add("hidden");
      renderChangeQuizChoices();
    }
  }

  function renderChangeQuizChoices() {
    const ans = state.changeTarget;
    const set = new Set([ans]);
    const offsets = [-1000, 1000, -500, 500, -200, 200, 2000, -2000];
    for (const off of offsets) {
      if (set.size >= 4) break;
      const cand = ans + off;
      if (cand > 0 && cand < state.changeTender) set.add(cand);
    }
    let bump = 100;
    while (set.size < 4) {
      set.add(ans + bump * 100);
      bump++;
    }
    const options = [...set].sort((a, b) => a - b);

    const wrap = $("changeQuizChoices");
    wrap.innerHTML = options.map((val) => `
      <button type="button" class="quiz-choice-btn" data-qval="${val}">${formatWon(val)}</button>
    `).join("");

    wrap.querySelectorAll(".quiz-choice-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const val = Number(btn.dataset.qval);
        const pt = VFX.elementCenter(btn);
        if (val === ans) {
          btn.classList.add("correct");
          SoundFX.registerChaChing();
          VFX.burst(pt.x, pt.y, ["#22c55e", "#fde047", "#38bdf8"], 26);
          VFX.floatText(pt.x, pt.y - 20, "정답! 금고가 열려요! 🗄️", "#15803d");
          speakKorean(`정답이에요! 거스름돈 ${ans.toLocaleString()}원을 금고에서 꺼내 주세요.`);
          setTimeout(() => {
            state.changeQuizSolved = true;
            renderChangeCalcPhase();
          }, 550);
        } else {
          btn.classList.add("wrong");
          SoundFX.gentleBoing();
          VFX.floatText(pt.x, pt.y - 16, "다시 계산해 봐요!", "#e11d48");
          speakKorean("조금 달라요. 낸 돈에서 주문 금액을 빼 보세요.");
        }
      });
    });
  }

  function renderChangeRegister() {
    $("targetChangeBadge").textContent = formatWon(state.changeTarget);
    const sum = state.changePlaced.reduce((a, b) => a + b, 0);
    const matched = sum === state.changeTarget;
    const over = sum > state.changeTarget;

    $("currentTraySum").textContent = state.blindSum
      ? `동전·지폐 ${state.changePlaced.length}장/개`
      : `현재: ${formatWon(sum)}`;
    $("currentTraySum").style.background = over ? "#ffe4e6" : matched ? "#22c55e" : "#ecfdf5";
    $("currentTraySum").style.color = over ? "#be123c" : matched ? "#fff" : "#047857";
    $("changeTrayBox").classList.toggle("matched", matched);

    const placedWrap = $("changePlacedMoney");
    if (!state.changePlaced.length) {
      placedWrap.innerHTML = `<span class="tray-placeholder">아래 금고에서 지폐와 동전을 눌러 거스름돈을 올려 주세요!</span>`;
    } else {
      placedWrap.innerHTML = state.changePlaced.map((val, idx) => `
        <button type="button" class="placed-money-chip" data-ch-rem="${idx}" title="눌러서 금고로 돌려놓기">
          ${renderMoneySvg(val, val >= 1000 ? 0.68 : 0.76)}
        </button>
      `).join("");
      placedWrap.querySelectorAll("[data-ch-rem]").forEach((b) => {
        b.addEventListener("click", () => {
          state.changePlaced.splice(Number(b.dataset.chRem), 1);
          SoundFX.touchPop();
          renderChangeRegister();
        });
      });
    }

    const regDenoms = state.changeTarget >= 20000 ? [50000, ...DENOMINATIONS] : DENOMINATIONS;
    const regTray = $("changeRegisterTray");
    regTray.innerHTML = regDenoms.map((d) => `
      <button type="button" class="money-btn" data-reg-denom="${d}" title="${MONEY_INFO[d].label}">
        ${renderMoneySvg(d, d >= 1000 ? 0.88 : 0.96)}
      </button>
    `).join("");

    regTray.querySelectorAll(".money-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const denom = Number(btn.dataset.regDenom);
        state.changePlaced.push(denom);
        if (denom >= 1000) SoundFX.billSnap();
        else SoundFX.coinClink(denom);

        const newSum = state.changePlaced.reduce((a, b) => a + b, 0);
        const pt = VFX.elementCenter($("changeTrayBox"));
        if (newSum === state.changeTarget) {
          SoundFX.comboDing(5);
          VFX.burst(pt.x, pt.y, ["#22c55e", "#fde047", "#10b981"], 28);
          VFX.floatText(pt.x, pt.y - 18, "🎉 거스름돈 완벽!", "#15803d");
          speakKorean("거스름돈을 정확히 맞추었어요! 영수증 받기를 눌러 주세요.");
        } else if (newSum > state.changeTarget) {
          SoundFX.gentleBoing();
          VFX.floatText(pt.x, pt.y - 16, "거스름돈이 넘쳤어요!", "#e11d48");
        } else {
          VFX.burst(pt.x, pt.y, ["#38bdf8", "#fde047"], 10);
          if (!state.blindSum) VFX.floatText(pt.x, pt.y - 14, `+${formatWon(denom)}`, "#1d4ed8");
        }
        renderChangeRegister();
      });
    });

    $("btnConfirmChangePay").disabled = !matched;
  }

  function showChangeHint() {
    if (!state.changeQuizSolved) {
      const { totalPrice } = getCartTotals();
      const tK = Math.floor(state.changeTender / 1000);
      const cK = Math.floor(totalPrice / 1000);
      const rem = totalPrice % 1000;
      SoundFX.optionSelect();
      const hintMsg = rem === 0
        ? `${tK}천원에서 ${cK}천원을 빼면 ${tK - cK}천원(${formatWon(state.changeTarget)})이에요!`
        : `${formatWon(state.changeTender)}에서 ${formatWon(totalPrice)}을 빼면 ${formatWon(state.changeTarget)}이에요!`;
      speakKorean(hintMsg, true);
      const pt = VFX.elementCenter($("changeQuizStep"));
      VFX.floatText(pt.x, pt.y - 10, `💡 ${hintMsg}`, "#b45309");
      return;
    }

    const sum = state.changePlaced.reduce((a, b) => a + b, 0);
    const diff = state.changeTarget - sum;
    if (diff <= 0) {
      SoundFX.gentleBoing();
      speakKorean("올라간 돈을 눌러 조금 빼 보세요.");
      return;
    }
    const rec = [50000, 10000, 5000, 1000, 500, 100, 50, 10].find((d) => d <= diff) || 100;
    const btn = document.querySelector(`#changeRegisterTray .money-btn[data-reg-denom="${rec}"]`);
    if (btn) {
      btn.classList.add("hint-glow");
      setTimeout(() => btn.classList.remove("hint-glow"), 2400);
    }
    SoundFX.optionSelect();
    speakKorean(`금고에서 ${rec.toLocaleString()}원을 꺼내 올려 보세요.`);
  }

  // ==========================================================================
  // 13. 주문 완료 · 영수증 출력 · D1 저장
  // ==========================================================================
  function completeOrder(payInfo) {
    const { totalQty, totalPrice } = getCartTotals();
    state.completedCount++;
    state.orderNumber = 100 + state.completedCount;
    saveCount(state.completedCount);
    updateScoreBadge(true);

    // 미션 성공 여부 평가
    let missionResultText = "";
    if (state.playMode === "guide") {
      missionResultText = "🧭 따라하기 코스 결제 완료!";
    } else if (state.playMode === "mission" && state.mission) {
      const allMatched = state.mission.targets.every((t) => {
        const cnt = state.cart.filter((c) => c.itemId === t.itemId).reduce((a, c) => a + c.qty, 0);
        return cnt >= t.qty;
      });
      missionResultText = allMatched ? "🎯 손님 미션 완벽 성공!" : "🛍️ 주문 완료 (미션 일부 다름)";
    }

    // 영수증 화면 채우기
    $("orderNumberText").textContent = String(state.orderNumber);
    $("orderStatusChip").textContent = missionResultText || `✨ ${payInfo.methodLabel} 완료`;
    const nowStr = new Date().toLocaleString("ko-KR", { hour12: false });
    $("receiptMeta").textContent = `${state.diningType === "dine_in" ? "매장 식사" : "포장 주문"} · ${nowStr}`;

    const allItems = getActiveMenuItems();
    $("receiptItems").innerHTML = state.cart.map((line) => {
      const item = allItems.find((m) => m.id === line.itemId) || MENU_ITEMS.find((m) => m.id === line.itemId);
      return `<div class="rc-item-block">
        <div class="rc-row">
          <span>${line.name} (${line.qty}개) <small style="color:#64748b">(${line.optionsLabel})</small></span>
          <strong>${formatWon(line.unitPrice * line.qty)}</strong>
        </div>
        <div class="rc-visual-cups">${item ? renderVisualItemStack(item, line.qty, "receipt") : ""}</div>
      </div>`;
    }).join("");

    $("receiptTotals").innerHTML = `
      <div class="rc-row big"><span>합계 (${totalQty}개)</span><span>${formatWon(totalPrice)}</span></div>
      <div class="rc-row"><span>결제 수단</span><span>${payInfo.methodLabel}</span></div>
      <div class="rc-row"><span>받은 금액</span><span>${formatWon(payInfo.paidAmount)}</span></div>
      <div class="rc-row"><span>거스름돈</span><span>${formatWon(payInfo.changeAmount)}</span></div>
    `;

    // 키오스크 주문 데이터 저장 (카페실습에서 불러와 제조할 수 있도록 연동)
    const savedOrder = {
      id: `ord_${Date.now()}_${state.orderNumber}`,
      orderNumber: state.orderNumber,
      diningType: state.diningType,
      methodLabel: payInfo.methodLabel,
      methodCode: payInfo.methodCode,
      totalPrice,
      createdAt: new Date().toISOString(),
      items: state.cart.map((c) => ({
        itemId: c.itemId,
        name: c.name,
        qty: c.qty,
        madeQty: 0,
        optionsLabel: c.optionsLabel,
        category: c.category,
        unitPrice: c.unitPrice
      }))
    };
    saveKioskOrder(savedOrder);

    // 카페 3D 연습실 연동 (주문한 음료 바로 만들기 + 주문서 연결)
    const firstDrink = state.cart.find((c) => c.category !== "bakery");
    const baristaBtn = $("btnGoBarista");
    if (firstDrink) {
      baristaBtn.href = `../cafe/index.html?drink=${encodeURIComponent(firstDrink.itemId)}&order=${encodeURIComponent(savedOrder.id)}`;
      baristaBtn.textContent = `☕ 3D 카페에서 '${firstDrink.name}' 만들어보기`;
      baristaBtn.classList.remove("hidden");
    } else {
      baristaBtn.href = `../cafe/index.html?order=${encodeURIComponent(savedOrder.id)}`;
      baristaBtn.textContent = `☕ 3D 카페 주문서 보러가기`;
      baristaBtn.classList.remove("hidden");
    }

    showScreen("receipt");
    SoundFX.receiptPrint();
    const isGuideFlow = state.playMode === "guide" && state.guide.active;
    if (isGuideFlow) {
      state.guide.stepIndex = 4;
      state.guide.payInfo = payInfo;
      updateGuideCoach(true);
    }
    setTimeout(() => {
      SoundFX.fanfare();
      VFX.launchConfetti(isGuideFlow ? 40 : 120);
      if (!isGuideFlow) VFX.shakeScreen();
    }, 300);
    if (!isGuideFlow) {
      setTimeout(() => {
        VFX.launchConfetti(60);
      }, 950);
    }

    if (isGuideFlow) {
      speakKorean(`결제가 끝났어요. 영수증의 대기번호 ${state.orderNumber}번을 확인하고 확인했어요 버튼을 눌러요.`);
      speakGuideCurrent(false);
    } else {
      speakKorean(`주문이 완료되었습니다. 대기번호는 ${state.orderNumber}번입니다. 감사합니다!`);
    }

    // Cloudflare D1 학습 기록 저장 (따라하기 코스는 영수증 확인 완료 시점에 별도 저장)
    if (window.D1Bridge) {
      if (state.playMode !== "guide") {
        const itemSummary = state.cart.map((c) => `${c.name}(${c.qty}개)`).join(", ");
        window.D1Bridge.saveRecord({
          game: "kiosk",
          stage: `${payInfo.methodLabel} (${state.playMode === "mission" ? "미션" : "자유주문"})`,
          score: state.completedCount,
          summary: `${itemSummary} · ${formatWon(totalPrice)} (${payInfo.methodLabel})`,
          payload: {
            playMode: state.playMode,
            diningType: state.diningType,
            methodCode: payInfo.methodCode,
            totalPrice,
            paidAmount: payInfo.paidAmount,
            changeAmount: payInfo.changeAmount,
            items: state.cart.map((c) => ({ itemId: c.itemId, name: c.name, qty: c.qty, unitPrice: c.unitPrice, optionsLabel: c.optionsLabel, category: c.category }))
          }
        });
      }
      window.D1Bridge.setKV(KIOSK_COUNT_KEY, state.completedCount);
    }
  }

  // ==========================================================================
  // 14. 이벤트 바인딩 & 초기화
  // ==========================================================================
  function bindEvents() {
    // 주문 방식 선택 (자유 vs 미션 vs 따라하기 코스)
    document.querySelectorAll(".play-mode-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const mode = btn.dataset.playmode;
        if (!mode) return;
        setPlayMode(mode);
        SoundFX.optionSelect();
        const pt = VFX.elementCenter(btn);
        VFX.burst(pt.x, pt.y, ["#f59e0b", "#fde047"], 12);
        if (mode === "guide") {
          enterGuideMode();
          speakKorean("따라하기 코스를 시작해요. 화면 위 안내를 한 단계씩 따라 해 보세요.");
        } else {
          exitGuideMode();
        }
      });
    });

    // 매장 / 포장 시작 버튼
    function startOrdering(diningType, btn) {
      state.diningType = diningType;
      state.cart = [];
      SoundFX.flyToCart();
      const pt = VFX.elementCenter(btn);
      VFX.burst(pt.x, pt.y, ["#487555", "#f59e0b", "#fde047"], 24);
      if (state.playMode === "guide") {
        beginGuideOrder();
        renderCategories();
        renderMenuGrid();
        renderCart();
        showScreen("menu");
        updateGuideCoach(true);
        speakGuideCurrent(false);
        return;
      }
      if (state.playMode === "mission") {
        generateMission();
      } else {
        $("missionBanner").classList.add("hidden");
      }
      renderCategories();
      renderMenuGrid();
      renderCart();
      showScreen("menu");
      speakKorean(
        state.playMode === "mission" && state.mission
          ? `${diningType === "dine_in" ? "매장 식사" : "포장 주문"}입니다. ${state.mission.customer.name}의 주문을 담아 보세요.`
          : `${diningType === "dine_in" ? "매장 식사" : "포장 주문"}입니다. 원하시는 메뉴를 골라 주세요.`
      );
    }

    $("btnDineIn").addEventListener("click", (e) => startOrdering("dine_in", e.currentTarget));
    $("btnTakeOut").addEventListener("click", (e) => startOrdering("take_out", e.currentTarget));

    // 미션 버튼
    $("speakMissionBtn").addEventListener("click", () => {
      SoundFX.touchPop();
      if (state.mission) speakKorean(state.mission.text, true);
    });
    $("newMissionBtn").addEventListener("click", () => {
      SoundFX.optionSelect();
      generateMission();
      renderMenuGrid();
      const pt = VFX.elementCenter($("newMissionBtn"));
      VFX.burst(pt.x, pt.y, ["#f59e0b", "#fb7185"], 16);
      if (state.mission) speakKorean(state.mission.text);
    });

    // 장바구니 도구
    $("toggleDiningBtn").addEventListener("click", () => {
      state.diningType = state.diningType === "dine_in" ? "take_out" : "dine_in";
      SoundFX.touchPop();
      renderCart();
    });
    $("clearCartBtn").addEventListener("click", () => {
      if (!state.cart.length) return;
      state.cart = [];
      SoundFX.gentleBoing();
      renderCart();
      renderMenuGrid();
      renderMissionBanner();
      syncGuideCartState();
    });

    // 오늘의 랜덤 추천 담기 버튼
    const surpriseBtn = $("btnSurprisePick");
    if (surpriseBtn) {
      surpriseBtn.addEventListener("click", () => {
        if (state.playMode === "guide" && state.guide.active && state.guide.stepIndex === 1) {
          guideGentleHint(`이번에는 [${state.guide.itemName}]을 직접 찾아 담아요.`);
          return;
        }
        const allItems = getActiveMenuItems();
        const pool = state.category === "all"
          ? allItems
          : allItems.filter((m) => m.category === state.category);
        const pick = pool[Math.floor(Math.random() * pool.length)] || allItems[0];
        SoundFX.surpriseRoll();
        const pt = VFX.elementCenter(surpriseBtn);
        VFX.burst(pt.x, pt.y, ["#fbbf24", "#f97316", "#ec4899", "#38bdf8"], 24);
        VFX.floatText(pt.x, pt.y - 22, `🎲 ${pick.name} 당첨!`, "#ea580c", true);
        const cardEl = document.querySelector(`.menu-card[data-item-id="${pick.id}"]`);
        addItemToCart(pick, 1, [], 0, cardEl || surpriseBtn);
      });
    }

    // 교사 메뉴 · 가격 관리 버튼
    const manageMenuBtn = $("btnManageMenu");
    if (manageMenuBtn) {
      manageMenuBtn.addEventListener("click", () => {
        SoundFX.touchPop();
        if (window.D1Bridge && typeof window.D1Bridge.openTeacherModal === "function") {
          window.D1Bridge.openTeacherModal("kiosk");
        }
      });
    }

    // 옵션 모달
    $("closeOptionModal").addEventListener("click", () => {
      SoundFX.touchPop();
      $("optionModal").classList.add("hidden");
      if (state.playMode === "guide" && state.guide.active) updateGuideCoach(false);
    });
    function adjustOptQty(delta) {
      const next = Math.max(1, Math.min(MAX_ITEM_QTY, state.optQty + delta));
      if (next !== state.optQty) {
        state.optQty = next;
        SoundFX.touchPop();
        updateOptionPrice();
      }
    }
    $("optQtyMinus5").addEventListener("click", () => adjustOptQty(-5));
    $("optQtyMinus").addEventListener("click", () => adjustOptQty(-1));
    $("optQtyPlus").addEventListener("click", () => adjustOptQty(1));
    $("optQtyPlus5").addEventListener("click", () => adjustOptQty(5));
    $("optQtyPlus10").addEventListener("click", () => adjustOptQty(10));
    $("btnAddToCartConfirm").addEventListener("click", (e) => {
      const { delta, labels } = updateOptionPrice();
      const item = state.optionItem;
      $("optionModal").classList.add("hidden");
      addItemToCart(item, state.optQty, labels, delta, e.currentTarget);
    });

    // 결제 버튼
    $("btnPayCard").addEventListener("click", () => {
      if (state.playMode === "guide" && state.guide.active) {
        if (state.guide.stepIndex < 2) return;
        if (state.guide.stepIndex === 2 && getCartTotals().totalQty !== 1) {
          guideGentleHint("이번에는 1개만 주문해요. 장바구니에서 [−] 버튼으로 1개로 맞춰요.");
          return;
        }
        if (state.guide.courseId !== "card") {
          const recCourse = getGuideCourse();
          guideGentleHint(`이번 코스는 ${recCourse.title}예요. [${recCourse.payLabel}]을 눌러요.`);
          return;
        }
      }
      SoundFX.touchPop();
      openCardPayModal();
    });
    $("btnPayCash").addEventListener("click", () => {
      if (state.playMode === "guide" && state.guide.active) {
        if (state.guide.stepIndex < 2) return;
        if (state.guide.stepIndex === 2 && getCartTotals().totalQty !== 1) {
          guideGentleHint("이번에는 1개만 주문해요. 장바구니에서 [−] 버튼으로 1개로 맞춰요.");
          return;
        }
        if (state.guide.courseId !== "cash") {
          const recCourse = getGuideCourse();
          guideGentleHint(`이번 코스는 ${recCourse.title}예요. [${recCourse.payLabel}]을 눌러요.`);
          return;
        }
      }
      SoundFX.touchPop();
      openCashPayModal();
    });

    if ($("btnPayQr")) {
      $("btnPayQr").addEventListener("click", () => {
        if (state.playMode === "guide" && state.guide.active) {
          if (state.guide.stepIndex < 2) return;
          if (state.guide.stepIndex === 2 && getCartTotals().totalQty !== 1) {
            guideGentleHint("이번에는 1개만 주문해요. 장바구니에서 [−] 버튼으로 1개로 맞춰요.");
            return;
          }
          if (state.guide.courseId !== "qr") {
            const recCourse = getGuideCourse();
            guideGentleHint(`이번 코스는 ${recCourse.title}예요. [${recCourse.payLabel}]을 눌러요.`);
            return;
          }
        }
        SoundFX.touchPop();
        openMobilePayModal();
      });
    }

    function openMobilePayModal() {
      const { totalPrice } = getCartTotals();
      state.qr = { scanned: false, paying: false };
      setStepTracker("pay");
      $("qrPayAmount").textContent = formatWon(totalPrice);
      $("qrScannerText").textContent = "📷 바코드 스캔 대기 중...";
      $("qrScannerUnit")?.classList.remove("scanned");
      const btnConfirm = $("btnConfirmQrPay");
      if (btnConfirm) {
        btnConfirm.disabled = true;
        btnConfirm.textContent = "📱 먼저 휴대폰 바코드를 스캔해 주세요";
      }
      $("mobilePayModal").classList.remove("hidden");
      if (state.playMode === "guide" && state.guide.active) {
        state.guide.stepIndex = 3;
        updateGuideCoach(true);
      }
      speakKorean("모바일 간편결제입니다. 휴대폰 바코드 스캔하기 버튼을 눌러 보세요.");
    }

    $("closeMobilePayModal")?.addEventListener("click", () => {
      SoundFX.touchPop();
      $("mobilePayModal").classList.add("hidden");
      setStepTracker("menu");
      if (state.playMode === "guide" && state.guide.active) updateGuideCoach(false);
    });
    $("btnScanMobileQr")?.addEventListener("click", () => {
      if (state.qr.scanned || state.qr.paying) return;
      state.qr.scanned = true;
      SoundFX.comboDing(4);
      $("qrScannerText").textContent = "✅ 바코드 인식 완료! 결제 버튼을 눌러요";
      $("qrScannerUnit")?.classList.add("scanned");
      const btnConfirm = $("btnConfirmQrPay");
      if (btnConfirm) {
        btnConfirm.disabled = false;
        btnConfirm.textContent = `📱 ${formatWon(getCartTotals().totalPrice)} 간편결제 완료하기`;
      }
      const pt = VFX.elementCenter($("qrScannerUnit"));
      VFX.burst(pt.x, pt.y, ["#10b981", "#38bdf8", "#fde047"], 18);
      if (state.playMode === "guide" && state.guide.active) updateGuideCoach(true);
      speakKorean("바코드가 확인되었어요. 간편결제 완료하기를 눌러요.");
    });
    $("btnConfirmQrPay")?.addEventListener("click", () => {
      if (!state.qr.scanned || state.qr.paying) return;
      state.qr.paying = true;
      const btnConfirm = $("btnConfirmQrPay");
      if (btnConfirm) {
        btnConfirm.disabled = true;
        btnConfirm.textContent = "⏳ 간편결제 승인 중...";
      }
      if (state.playMode === "guide" && state.guide.active) updateGuideCoach(false);
      setTimeout(() => {
        state.qr.paying = false;
        $("mobilePayModal").classList.add("hidden");
        const { totalPrice } = getCartTotals();
        completeOrder({
          methodLabel: "모바일 간편결제 (QR·바코드)",
          methodCode: "mobile_qr",
          paidAmount: totalPrice,
          changeAmount: 0
        });
      }, 650);
    });

    document.querySelectorAll(".cash-receipt-bar .crb-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.cashReceipt = btn.dataset.cr === "personal" ? "personal" : "none";
        document.querySelectorAll(".cash-receipt-bar .crb-btn").forEach((b) => {
          b.classList.toggle("active", b.dataset.cr === state.cashReceipt);
        });
        SoundFX.touchPop();
        speakKorean(state.cashReceipt === "personal" ? "현금영수증 소득공제로 발급해요." : "현금영수증은 발급하지 않아요.");
      });
    });

    // 카드 결제 모달 (방향 맞추기 + 단말기 삽입 + 결제하기 버튼)
    $("closeCardModal").addEventListener("click", () => {
      SoundFX.touchPop();
      $("cardPayModal").classList.add("hidden");
      setStepTracker("menu");
      if (state.playMode === "guide" && state.guide.active) updateGuideCoach(false);
    });
    $("btnRotateCard").addEventListener("click", () => {
      if (state.card.inserted || state.card.paying) return;
      state.card.rotation = (state.card.rotation + 90) % 360;
      SoundFX.cardRotate();
      const pt = VFX.elementCenter($("interactiveCardScene"));
      VFX.burst(pt.x, pt.y, ["#38bdf8", "#818cf8"], 10);
      updateCardPayUI();
    });
    $("btnFlipCard").addEventListener("click", () => {
      if (state.card.inserted || state.card.paying) return;
      state.card.face = state.card.face === "front" ? "back" : "front";
      SoundFX.cardFlip();
      const pt = VFX.elementCenter($("interactiveCardScene"));
      VFX.burst(pt.x, pt.y, ["#fbbf24", "#6366f1"], 12);
      updateCardPayUI();
    });
    $("btnInsertCard").addEventListener("click", tryInsertCard);
    $("btnEjectCard").addEventListener("click", () => {
      if (state.card.paying) return;
      state.card.inserted = false;
      SoundFX.touchPop();
      updateCardPayUI();
    });
    $("terminalSlotDrop").addEventListener("click", tryInsertCard);
    $("interactiveCard").addEventListener("dragstart", (e) => {
      e.dataTransfer.setData("text/plain", "kiosk-card");
    });
    $("terminalSlotDrop").addEventListener("dragover", (e) => {
      e.preventDefault();
      $("terminalSlotDrop").classList.add("drag-over");
    });
    $("terminalSlotDrop").addEventListener("dragleave", () => {
      $("terminalSlotDrop").classList.remove("drag-over");
    });
    $("terminalSlotDrop").addEventListener("drop", (e) => {
      e.preventDefault();
      $("terminalSlotDrop").classList.remove("drag-over");
      tryInsertCard();
    });
    $("btnConfirmCardPay").addEventListener("click", triggerCardApproval);

    // 현금 결제 모달
    $("closeCashModal").addEventListener("click", () => {
      SoundFX.touchPop();
      $("cashPayModal").classList.add("hidden");
      setStepTracker("menu");
      if (state.playMode === "guide" && state.guide.active) updateGuideCoach(false);
    });
    document.querySelectorAll(".cash-tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (state.playMode === "guide" && state.guide.active && btn.dataset.cashmode !== "direct") {
          guideGentleHint("이번 코스에서는 동전과 지폐를 직접 넣는 방법을 연습해요.");
          return;
        }
        SoundFX.categorySwipe();
        switchCashTab(btn.dataset.cashmode);
      });
    });

    // 활동 1: 동전·지폐 직접 입력 이벤트
    const directTrayBox = $("directTrayBox");
    if (directTrayBox) {
      directTrayBox.addEventListener("dragover", (e) => {
        e.preventDefault();
        directTrayBox.classList.add("drag-over");
      });
      directTrayBox.addEventListener("dragleave", () => directTrayBox.classList.remove("drag-over"));
      directTrayBox.addEventListener("drop", (e) => {
        e.preventDefault();
        directTrayBox.classList.remove("drag-over");
        const denom = Number(e.dataTransfer.getData("text/plain"));
        if (MONEY_INFO[denom]) addDirectCash(denom, directTrayBox);
      });
    }
    $("btnDirectHint").addEventListener("click", showDirectCashHint);
    $("btnDirectReset").addEventListener("click", () => {
      SoundFX.touchPop();
      initDirectCashActivity();
    });
    $("btnConfirmDirectCash").addEventListener("click", (e) => confirmDirectCashPayment(e.currentTarget));
    $("btnFinishDirectChange").addEventListener("click", (e) => {
      const { totalPrice } = getCartTotals();
      const paid = state.directCashPlaced.reduce((a, b) => a + b, 0);
      const change = Math.max(0, paid - totalPrice);
      const pt = VFX.elementCenter(e.currentTarget);
      VFX.burst(pt.x, pt.y, ["#10b981", "#fde047", "#38bdf8"], 30);
      $("cashPayModal").classList.add("hidden");
      completeOrder({
        methodLabel: state.cashReceipt === "personal" ? "현금 (현금영수증 소득공제)" : "현금 (동전·지폐 직접 입력)",
        methodCode: "cash_direct",
        paidAmount: paid,
        changeAmount: change
      });
    });
    $("btnPracticeChangeWithPaid").addEventListener("click", () => {
      const paid = state.directCashPlaced.reduce((a, b) => a + b, 0);
      const { totalPrice } = getCartTotals();
      if (paid <= totalPrice) return;
      SoundFX.categorySwipe();
      switchCashTab("change");
      insertCashTender(paid);
    });

    // 활동 2: 상품별 화폐 짝짓기 이벤트
    $("btnMatchHint").addEventListener("click", showMatchHint);
    $("btnMatchReset").addEventListener("click", () => {
      SoundFX.touchPop();
      initMatchActivity();
    });
    $("btnConfirmMatchPay").addEventListener("click", (e) => {
      const { totalPrice } = getCartTotals();
      SoundFX.registerChaChing();
      const pt = VFX.elementCenter(e.currentTarget);
      VFX.burst(pt.x, pt.y, ["#10b981", "#fde047", "#38bdf8"], 30);
      $("cashPayModal").classList.add("hidden");
      completeOrder({
        methodLabel: "현금 (화폐 짝짓기)",
        methodCode: "cash_match",
        paidAmount: totalPrice,
        changeAmount: 0
      });
    });

    // 활동 3: 거스름돈 계산 이벤트
    $("btnChangeCustomReset").addEventListener("click", () => {
      state.changeCustomPlaced = [];
      SoundFX.touchPop();
      renderChangeCustomWallet();
    });
    $("btnChangeCustomSubmit").addEventListener("click", () => {
      const { totalPrice } = getCartTotals();
      const sum = state.changeCustomPlaced.reduce((a, b) => a + b, 0);
      if (sum > totalPrice) insertCashTender(sum);
    });
    $("btnChangeHint").addEventListener("click", showChangeHint);
    $("btnChangeReset").addEventListener("click", () => {
      SoundFX.touchPop();
      initChangeActivity();
    });
    $("blindSumToggle").addEventListener("change", (e) => {
      state.blindSum = e.target.checked;
      SoundFX.touchPop();
      renderChangeRegister();
    });
    $("btnConfirmChangePay").addEventListener("click", (e) => {
      const pt = VFX.elementCenter(e.currentTarget);
      VFX.burst(pt.x, pt.y, ["#10b981", "#fde047", "#f59e0b"], 30);
      $("cashPayModal").classList.add("hidden");
      completeOrder({
        methodLabel: "현금 (거스름돈 계산)",
        methodCode: "cash_change",
        paidAmount: state.changeTender,
        changeAmount: state.changeTarget
      });
    });

    // 새 주문
    $("btnNewOrder").addEventListener("click", () => {
      SoundFX.touchPop();
      state.cart = [];
      if (state.playMode === "guide") {
        state.guide.active = false;
        state.guide.stepIndex = 0;
        state.guide.payInfo = null;
        state.diningType = "dine_in";
        ["optionModal", "cardPayModal", "cashPayModal", "guideCompleteModal"].forEach((id) => {
          const el = $(id);
          if (el) el.classList.add("hidden");
        });
        showScreen("welcome");
        updateGuideCoursePicker();
        updateGuideCoach(true);
        return;
      }
      showScreen("welcome");
    });

    // 상단 설정 토글
    $("soundBtn").addEventListener("click", () => {
      state.soundEnabled = !state.soundEnabled;
      $("soundBtn").classList.toggle("active", state.soundEnabled);
      $("soundBtn").textContent = state.soundEnabled ? "🔔 효과음: 켜짐" : "🔕 효과음: 꺼짐";
      if (state.soundEnabled) SoundFX.touchPop();
    });

    $("bgmBtn").addEventListener("click", () => {
      state.bgmEnabled = !state.bgmEnabled;
      $("bgmBtn").classList.toggle("active", state.bgmEnabled);
      $("bgmBtn").textContent = state.bgmEnabled ? "🎵 배경음: 켜짐" : "🎵 배경음: 꺼짐";
      if (state.bgmEnabled) SoundFX.startBgm();
      else SoundFX.stopBgm();
    });

    $("voiceBtn").addEventListener("click", () => {
      state.voiceEnabled = !state.voiceEnabled;
      $("voiceBtn").classList.toggle("active", state.voiceEnabled);
      $("voiceBtn").textContent = state.voiceEnabled ? "🔊 음성: 켜짐" : "🔊 음성: 꺼짐";
      if (window.D1Bridge && window.D1Bridge.setSpedPrefs) {
        window.D1Bridge.setSpedPrefs({ ttsAuto: state.voiceEnabled });
      }
      if (state.voiceEnabled) speakKorean("음성 안내가 켜졌어요.");
    });

    $("easyBtn").addEventListener("click", () => {
      state.easyMode = !state.easyMode;
      $("easyBtn").classList.toggle("active", state.easyMode);
      SoundFX.touchPop();
      if (window.D1Bridge && window.D1Bridge.setSpedPrefs) {
        window.D1Bridge.setSpedPrefs({ easyMode: state.easyMode });
      }
      $("welcomeSubText").innerHTML = state.easyMode
        ? "마시고 싶은 음료를 고르고, <strong>돈을 맞춰 내거나 거스름돈</strong>을 받아 보세요!"
        : "메뉴를 고르고 장바구니에 담은 뒤, <strong>카드 결제</strong>나 <strong>현금(화폐 짝짓기 · 거스름돈 계산)</strong>을 체험해 보세요.";
      if (state.playMode === "guide") updateGuideCoach(false);
    });

    // 따라하기 코스 결제 방법 선택
    document.querySelectorAll(".guide-course-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        const id = chip.dataset.guidecourse;
        if (!GUIDE_COURSES[id]) return;
        state.guide.courseId = id;
        SoundFX.optionSelect();
        updateGuideCoursePicker();
        if (state.playMode === "guide") {
          updateGuideCoach(false);
          speakKorean(`${GUIDE_COURSES[id].title}로 바꿨어요.`);
        }
      });
    });

    // 따라하기 코치 바 버튼
    $("guideSpeakBtn")?.addEventListener("click", () => {
      SoundFX.touchPop();
      speakGuideCurrent(true);
    });
    $("guideHintBtn")?.addEventListener("click", () => {
      if (state.playMode !== "guide") return;
      state.guide.hints = (state.guide.hints || 0) + 1;
      SoundFX.optionSelect();
      const bar = $("guideCoachBar");
      if (bar) {
        bar.classList.remove("guide-nudge");
        void bar.offsetWidth;
        bar.classList.add("guide-nudge");
      }
      updateGuideCoach(true);
      speakGuideCurrent(true);
    });
    $("guideDoneBtn")?.addEventListener("click", () => {
      SoundFX.touchPop();
      completeGuideCourse();
    });
    $("guideExitBtn")?.addEventListener("click", () => {
      SoundFX.touchPop();
      setPlayMode("free");
      exitGuideMode();
      speakKorean("따라하기 코스를 멈추고 자유 주문으로 바꿨어요.");
    });

    // 따라하기 코스 완료 모달 버튼
    $("guideAgainBtn")?.addEventListener("click", () => {
      SoundFX.touchPop();
      restartGuideCourse();
    });
    $("guideOtherCourseBtn")?.addEventListener("click", () => {
      SoundFX.optionSelect();
      const next = state.guide.courseId === "card" ? "cash" : state.guide.courseId === "cash" ? "qr" : "card";
      restartGuideCourse(next);
    });
    $("guideFreeBtn")?.addEventListener("click", () => {
      SoundFX.touchPop();
      const modal = $("guideCompleteModal");
      if (modal) modal.classList.add("hidden");
      setPlayMode("free");
      exitGuideMode();
      state.cart = [];
      showScreen("welcome");
      speakKorean("자유 주문으로 바꿨어요. 원하는 메뉴를 골라 보세요.");
    });

    // 도움 요청 카드
    $("helpBtn")?.addEventListener("click", () => {
      SoundFX.touchPop();
      const modal = $("helpModal");
      if (modal) modal.classList.remove("hidden");
    });
    $("closeHelpModal")?.addEventListener("click", () => {
      SoundFX.touchPop();
      const modal = $("helpModal");
      if (modal) modal.classList.add("hidden");
    });
    $("helpModal")?.addEventListener("click", (e) => {
      if (e.target === $("helpModal")) $("helpModal").classList.add("hidden");
    });
  }

  function applySpedPrefs(prefs) {
    if (!prefs) return;
    state.voiceEnabled = Boolean(prefs.ttsAuto);
    state.easyMode = Boolean(prefs.easyMode);
    $("voiceBtn").classList.toggle("active", state.voiceEnabled);
    $("voiceBtn").textContent = state.voiceEnabled ? "🔊 음성: 켜짐" : "🔊 음성: 꺼짐";
    $("easyBtn").classList.toggle("active", state.easyMode);
    if (state.playMode === "guide") updateGuideCoach(false);
  }

  function syncCafeDrinksFromAllSources() {
    state.madeDrinks = loadMadeDrinks();
    renderCafeSyncStatus();
    if (state.screen === "menu") {
      renderCategories();
      renderMenuGrid();
    }
  }

  function init() {
    updateScoreBadge(false);
    bindEvents();
    renderCafeSyncStatus();
    renderHelpPhrases();
    updateGuideCoursePicker();

    // 다른 탭에서 카페실습이나 교사 메뉴 관리 변경 시 실시간 반영
    window.addEventListener("storage", (e) => {
      if (e.key === CAFE_MADE_DRINKS_KEY) syncCafeDrinksFromAllSources();
      if (e.key === "safe_mover.kiosk.custom_menu.v1") {
        renderCafeSyncStatus();
        if (state.screen === "menu") {
          renderCategories();
          renderMenuGrid();
        }
      }
    });

    if (window.D1Bridge) {
      if (window.D1Bridge.onKioskMenuChange) {
        window.D1Bridge.onKioskMenuChange(() => {
          renderCafeSyncStatus();
          if (state.screen === "menu") {
            renderCategories();
            renderMenuGrid();
          }
        });
      }
      if (window.D1Bridge.bindFullscreenButton) {
        window.D1Bridge.bindFullscreenButton($("fullscreenBtn"), { enterText: "⛶ 전체화면", exitText: "⛶ 창모드" });
      }
      if (window.D1Bridge.getSpedPrefs) {
        applySpedPrefs(window.D1Bridge.getSpedPrefs());
      }
      if (window.D1Bridge.onSpedPrefsChange) {
        window.D1Bridge.onSpedPrefsChange(applySpedPrefs);
      }
      if (window.D1Bridge.getKV) {
        window.D1Bridge.getKV(CAFE_MADE_DRINKS_KEY).then((remote) => {
          if (remote && typeof remote === "object") {
            const local = loadMadeDrinks();
            const merged = { ...local };
            for (const [k, v] of Object.entries(remote)) {
              if (!merged[k] || (v && v.count > (merged[k].count || 0))) {
                merged[k] = v;
              }
            }
            try { localStorage.setItem(CAFE_MADE_DRINKS_KEY, JSON.stringify(merged)); } catch {}
            syncCafeDrinksFromAllSources();
          }
        }).catch(() => {});
      }
    }

    // 카페실습에서 넘어온 경우 (?from=cafe&drink=...)에도 전체 메뉴가 모두 보이도록 설정
    try {
      const params = new URLSearchParams(window.location.search);
      const from = params.get("from");
      const drinkId = params.get("drink");
      const allItems = getActiveMenuItems();
      if (from === "cafe" || (drinkId && allItems.some((m) => m.id === drinkId))) {
        state.category = "all";
        renderCategories();
        renderMenuGrid();
        renderCart();
        showScreen("menu");
        if (drinkId) {
          const item = allItems.find((m) => m.id === drinkId);
          if (item) setTimeout(() => openOptionModal(item), 220);
        }
        return;
      }
    } catch {}

    showScreen("welcome");
  }

  init();
})();
