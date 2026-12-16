// ============================================================================
// 바리스타 근무 코스 (출근·위생 → 오픈 → 손님 응대 → 마감 / 하루 근무 코스)
// - 큰 그림 선택지, 짧은 안내, 오류 없는 피드백, 쉬운 말·읽어주기, D1 저장
// ============================================================================
(() => {
  const SHIFT_KEY = 'safe_mover.cafe.shift.v1';

  const COURSES = {
    hygiene: {
      id: 'hygiene',
      emoji: '🧼',
      title: '출근·위생 준비',
      tabLabel: '🧼 출근·위생',
      tagline: '일을 시작하기 전에 복장과 손을 깨끗하게 준비해요.',
      steps: [
        {
          title: '장신구 빼기·복장 점검', emoji: '💍',
          text: '반지·시계 같은 장신구를 빼고 깨끗한 복장인지 확인해요.',
          easyText: '반지와 시계를 빼고 옷을 바르게 입어요.',
          choices: [
            { emoji: '💍', label: '반지·시계 빼고 복장 점검', correct: true },
            { emoji: '☕', label: '먼저 에스프레소 뽑기' },
            { emoji: '🗑️', label: '쓰레기통 비우기' }
          ]
        },
        {
          title: '앞치마 입기', emoji: '🧑‍🍳',
          text: '출근하면 깨끗한 앞치마를 바르게 입어요.',
          easyText: '깨끗한 앞치마를 입어요.',
          choices: [
            { emoji: '☕', label: '컵에 음료 담기' },
            { emoji: '🧑‍🍳', label: '앞치마 입기', correct: true },
            { emoji: '🗑️', label: '쓰레기 버리기' }
          ]
        },
        {
          title: '30초 손 씻기·손 소독', emoji: '🧼',
          text: '흐르는 물에 비누로 30초 동안 손을 씻고 손 소독을 해요.',
          easyText: '비누로 30초 손을 씻고 소독해요.',
          choices: [
            { emoji: '🧼', label: '비누로 30초 손 씻고 소독', correct: true },
            { emoji: '🧹', label: '바닥 쓸기' },
            { emoji: '🥛', label: '우유 붓기' }
          ]
        },
        {
          title: '머리 정리', emoji: '🧢',
          text: '머리카락이 음료에 들어가지 않게 모자나 머리끈으로 정리해요.',
          easyText: '모자를 쓰거나 머리를 묶어요.',
          choices: [
            { emoji: '🧹', label: '카운터 닦기' },
            { emoji: '🫘', label: '원두 붓기' },
            { emoji: '🧢', label: '모자 쓰고 머리 정리', correct: true }
          ]
        },
        {
          title: '작업대 닦기', emoji: '🧽',
          text: '깨끗한 행주로 카운터와 도구를 닦아요.',
          easyText: '행주로 카운터를 닦아요.',
          choices: [
            { emoji: '🧽', label: '행주로 작업대 닦기', correct: true },
            { emoji: '⚙️', label: '머신으로 샷 뽑기' },
            { emoji: '🥤', label: '컵에 얼음 담기' }
          ]
        },
        {
          title: '화상 안전·거울 점검', emoji: '🪞',
          text: '뜨거운 머신과 스팀 노즐을 조심할 것을 기억하고 거울로 단정한지 확인해요.',
          easyText: '거울을 보고 뜨거운 기계를 조심해요.',
          choices: [
            { emoji: '💡', label: '가게 불 끄기' },
            { emoji: '🪞', label: '화상 주의 확인·거울 점검', correct: true },
            { emoji: '🍋', label: '레몬 자르기' }
          ]
        }
      ]
    },
    open: {
      id: 'open',
      emoji: '🔑',
      title: '오픈 준비',
      tabLabel: '🔑 오픈 준비',
      tagline: '가게 문을 열기 전에 머신과 재료를 준비해요.',
      steps: [
        {
          title: '머신 전원 켜고 예열', emoji: '⚙️',
          text: '커피 머신 전원을 켜고 온도와 압력이 올라올 때까지 예열해요.',
          easyText: '머신 전원을 켜고 따뜻해지게 해요.',
          choices: [
            { emoji: '💧', label: '물을 컵에 붓기' },
            { emoji: '⚙️', label: '머신 전원 켜고 예열하기', correct: true },
            { emoji: '🌀', label: '얼음 갈기' }
          ]
        },
        {
          title: '그룹헤드 물 흘리기·테스트', emoji: '💧',
          text: '머신 추출구에서 뜨거운 물을 잠깐 흘려 청소하고 추출 상태를 확인해요.',
          easyText: '머신 물 한 번 흘리고 잘 나오는지 봐요.',
          choices: [
            { emoji: '💧', label: '물 흘려 테스트 추출 확인', correct: true },
            { emoji: '🔒', label: '가게 문 잠그기' },
            { emoji: '🗑️', label: '쓰레기 버리기' }
          ]
        },
        {
          title: '원두 채우기', emoji: '🫘',
          text: '그라인더에 오늘 쓸 원두를 넉넉히 채워요.',
          easyText: '그라인더에 원두를 채워요.',
          choices: [
            { emoji: '🫘', label: '그라인더에 원두 채우기', correct: true },
            { emoji: '🍓', label: '딸기 씻기' },
            { emoji: '🧾', label: '영수증 정리' }
          ]
        },
        {
          title: '냉장고 온도·유통기한 확인', emoji: '🌡️',
          text: '냉장고 온도(0~5℃)가 알맞은지, 우유·시럽·과일 날짜가 지나지 않았는지 확인해요.',
          easyText: '냉장고 온도와 재료 날짜를 확인해요.',
          choices: [
            { emoji: '🥛', label: '우유를 컵에 따르기' },
            { emoji: '🌡️', label: '냉장고 온도·유통기한 확인', correct: true },
            { emoji: '🧽', label: '머신 청소하기' }
          ]
        },
        {
          title: '컵·빨대·뚜껑 준비', emoji: '🥤',
          text: '머그컵, 투명컵, 빨대, 뚜껑, 컵홀더를 손이 닿는 곳에 정리해요.',
          easyText: '컵, 빨대, 뚜껑을 정리해요.',
          choices: [
            { emoji: '💡', label: '가게 불 끄기' },
            { emoji: '🥤', label: '컵·빨대·뚜껑 정리하기', correct: true },
            { emoji: '🧹', label: '바닥 청소하기' }
          ]
        },
        {
          title: '카운터·메뉴판 정리', emoji: '✨',
          text: '메뉴판과 카운터를 반듯하게 정리하고 문을 열 준비를 해요.',
          easyText: '카운터를 반듯하게 정리해요.',
          choices: [
            { emoji: '✨', label: '메뉴판과 카운터 정리', correct: true },
            { emoji: '🚪', label: '가게 문 잠그기' },
            { emoji: '🥃', label: '샷 잔에 커피 붓기' }
          ]
        }
      ]
    },
    service: {
      id: 'service',
      emoji: '😊',
      title: '손님 응대',
      tabLabel: '😊 손님 응대',
      tagline: '손님을 반갑게 맞이하고 음료를 바르게 전해요.',
      steps: [
        {
          title: '인사하기', emoji: '🙇',
          text: '손님이 오면 밝게 웃으며 인사해요. "안녕하세요!"',
          easyText: '손님에게 "안녕하세요!"라고 인사해요.',
          choices: [
            { emoji: '🙇', label: '"안녕하세요!" 인사하기', correct: true },
            { emoji: '📱', label: '휴대폰 보기' },
            { emoji: '🎵', label: '음악 소리 크게 하기' }
          ]
        },
        {
          title: '주문·특이사항 듣기', emoji: '👂',
          text: '원하는 음료와 수량, 얼음량·디카페인 같은 요청을 잘 들어요.',
          easyText: '손님이 원하는 음료와 요청을 잘 들어요.',
          choices: [
            { emoji: '🧾', label: '내 주문 먼저 계산하기' },
            { emoji: '👂', label: '음료와 요청사항 잘 듣기', correct: true },
            { emoji: '🪑', label: '의자에 앉기' }
          ]
        },
        {
          title: '매장/포장·주문 확인', emoji: '🔁',
          text: '"매장에서 드시나요, 포장해 드릴까요? 따뜻한 아메리카노 한 잔 맞으세요?" 하고 다시 확인해요.',
          easyText: '매장인지 포장인지와 주문을 다시 확인해요.',
          choices: [
            { emoji: '🤫', label: '아무 말 없이 만들기' },
            { emoji: '💰', label: '가격만 말하기' },
            { emoji: '🔁', label: '매장/포장·주문 다시 확인', correct: true }
          ]
        },
        {
          title: '실수·변경 시 침착 대처', emoji: '🤝',
          text: '음료가 바뀌었거나 손님이 요청을 바꾸면 당황하지 않고 "확인해 드릴게요" 하고 선임에게 도움을 구하거나 다시 만들어요.',
          easyText: '실수해도 당황하지 않고 사과하고 확인해요.',
          choices: [
            { emoji: '🤝', label: '사과하고 다시 확인·도움 요청', correct: true },
            { emoji: '🙈', label: '모른 척하고 뒤돌아서기' },
            { emoji: '⏰', label: '손님에게 빨리 가라고 하기' }
          ]
        },
        {
          title: '뚜껑·컵홀더 맞춰 전달', emoji: '☕',
          text: '포장 컵에는 뚜껑과 컵홀더를 꼭 끼우고, 받침대에 올려 두 손으로 조심히 전해요.',
          easyText: '뚜껑과 컵홀더를 확인해 조심히 전해요.',
          choices: [
            { emoji: '☕', label: '뚜껑·컵홀더 맞춰 조심히 전하기', correct: true },
            { emoji: '🪟', label: '카운터 끝에 그냥 두기' },
            { emoji: '🧹', label: '바닥 청소 시작하기' }
          ]
        },
        {
          title: '감사 인사', emoji: '💛',
          text: '"맛있게 드세요. 감사합니다!"라고 밝게 인사해요.',
          easyText: '"감사합니다!"라고 인사해요.',
          choices: [
            { emoji: '🙈', label: '아무 말 없이 돌아서기' },
            { emoji: '💛', label: '"감사합니다!" 인사하기', correct: true },
            { emoji: '⏰', label: '다음 손님 재촉하기' }
          ]
        }
      ]
    },
    close: {
      id: 'close',
      emoji: '🧹',
      title: '마감 정리',
      tabLabel: '🧹 마감 정리',
      tagline: '영업이 끝나면 청소하고 정산과 안전 점검까지 마쳐요.',
      steps: [
        {
          title: '컵·도구 설거지', emoji: '🧼',
          text: '사용한 컵, 스푼, 쟁반, 우유 피처를 깨끗이 씻어 물기를 빼요.',
          easyText: '사용한 컵과 도구를 씻어요.',
          choices: [
            { emoji: '🧼', label: '컵과 도구 설거지하기', correct: true },
            { emoji: '⚙️', label: '머신 전원 켜기' },
            { emoji: '🪑', label: '의자 펴기' }
          ]
        },
        {
          title: '카운터·테이블 닦기', emoji: '🧽',
          text: '카운터와 손님 테이블을 행주로 깨끗이 닦고 의자를 정리해요.',
          easyText: '행주로 카운터와 테이블을 닦아요.',
          choices: [
            { emoji: '🫘', label: '원두 채우기' },
            { emoji: '🧽', label: '카운터·테이블 닦고 정리', correct: true },
            { emoji: '🥛', label: '우유 데우기' }
          ]
        },
        {
          title: '머신·스팀노즐 청소', emoji: '⚙️',
          text: '커피 머신의 추출구와 우유 거품기(스팀노즐)를 전용 행주로 깨끗이 닦아요.',
          easyText: '머신과 스팀노즐을 청소해요.',
          choices: [
            { emoji: '☕', label: '샷 추출하기' },
            { emoji: '💧', label: '물 붓기' },
            { emoji: '⚙️', label: '머신·스팀노즐 청소하기', correct: true }
          ]
        },
        {
          title: '재료 밀봉·냉장고 정리', emoji: '🧊',
          text: '남은 우유·시럽·원두를 밀봉해 냉장고나 보관함에 넣고 날짜를 확인해요.',
          easyText: '남은 재료를 밀봉해 냉장고에 넣어요.',
          choices: [
            { emoji: '🧊', label: '재료를 밀봉해 냉장고에 넣기', correct: true },
            { emoji: '🥤', label: '우유를 바깥에 두기' },
            { emoji: '🍓', label: '딸기 라떼 만들기' }
          ]
        },
        {
          title: '포스 정산·쓰레기 분리', emoji: '🧾',
          text: '포스(POS) 매출·시재 정산을 확인하고, 쓰레기를 분리배출해요.',
          easyText: '포스 정산을 확인하고 쓰레기를 버려요.',
          choices: [
            { emoji: '🧾', label: '포스 정산 확인·쓰레기 분리', correct: true },
            { emoji: '🎵', label: '노래 크게 틀어두기' },
            { emoji: '📋', label: '메뉴판 바닥에 두기' }
          ]
        },
        {
          title: '냉장고 문·전기·소등 점검', emoji: '🔒',
          text: '냉장고 문이 꼭 닫혔는지, 머신 전원과 전기·보안 장치가 안전한지 보고 불을 꺼요.',
          easyText: '냉장고 문과 전기를 확인하고 불을 꺼요.',
          choices: [
            { emoji: '💡', label: '가게 불 모두 켜두기' },
            { emoji: '🔒', label: '냉장고·전기 안전 확인 후 소등', correct: true },
            { emoji: '🚪', label: '현관문 열어두기' }
          ]
        }
      ]
    }
  };

  const DAY_COURSE = {
    id: 'day',
    emoji: '🧑‍🍳',
    title: '하루 근무 코스',
    tabLabel: '🧑‍🍳 하루 근무 코스',
    tagline: '위생 준비부터 마감 정리까지 하루 근무를 이어서 해요.'
  };
  const COURSE_ORDER = ['hygiene', 'open', 'service', 'close'];
  const DAY_STAGE_ROUTINE = { 0: 'hygiene', 1: 'open', 3: 'service', 4: 'close' };
  const DAY_STAGE_LABELS = ['위생', '오픈', '음료', '응대', '마감'];

  function emptyProgress() {
    const base = {};
    [...COURSE_ORDER, 'day'].forEach((id) => {
      base[id] = { count: 0, bestStars: 0, lastAt: '' };
    });
    return base;
  }

  function loadProgress() {
    try {
      const raw = localStorage.getItem(SHIFT_KEY);
      if (!raw) return emptyProgress();
      const parsed = JSON.parse(raw) || {};
      const base = emptyProgress();
      Object.keys(base).forEach((id) => {
        const item = parsed[id];
        if (item && typeof item === 'object') {
          base[id] = {
            count: Math.max(0, Number(item.count) || 0),
            bestStars: Math.max(0, Math.min(3, Number(item.bestStars) || 0)),
            lastAt: item.lastAt || ''
          };
        }
      });
      return base;
    } catch {
      return emptyProgress();
    }
  }

  let progress = loadProgress();

  const scState = {
    open: false,
    routineId: null,       // 선택한 탭 id ('hygiene' | 'open' | 'service' | 'close' | 'day')
    dayMode: false,
    dayStage: 0,           // 0 위생, 1 오픈, 2 음료, 3 손님 응대, 4 마감
    currentRoutineId: 'hygiene',
    stepIndex: 0,
    attempts: 0,
    hintClicks: 0,
    startedAt: 0,
    chunkStartedAt: 0,
    view: 'routine',       // 'routine' | 'complete' | 'dayTransition' | 'dayDrink' | 'dayComplete'
    hintHighlight: true,
    voice: false,
    easy: false,
    awaitingDrink: false,
    drinkDone: false,
    dayTotals: { attempts: 0, steps: 0, startedAt: 0 },
    lastResult: null
  };

  function $(id) {
    return document.getElementById(id);
  }

  function syncPrefsFromBridge() {
    if (window.D1Bridge && typeof window.D1Bridge.getSpedPrefs === 'function') {
      try {
        const prefs = window.D1Bridge.getSpedPrefs() || {};
        scState.voice = Boolean(prefs.ttsAuto);
        scState.easy = Boolean(prefs.easyMode);
      } catch {}
    }
    updatePrefsUI();
  }

  function updatePrefsUI() {
    const voiceBtn = $('scVoiceBtn');
    if (voiceBtn) {
      voiceBtn.classList.toggle('active', scState.voice);
      voiceBtn.textContent = `🔊 읽어주기: ${scState.voice ? '켜짐' : '꺼짐'}`;
    }
    const easyBtn = $('scEasyBtn');
    if (easyBtn) {
      easyBtn.classList.toggle('active', scState.easy);
      easyBtn.textContent = `📖 쉬운 말: ${scState.easy ? '켜짐' : '꺼짐'}`;
    }
    const hintBtn = $('scHintBtn');
    if (hintBtn) {
      hintBtn.classList.toggle('active', scState.hintHighlight);
      hintBtn.textContent = `💡 힌트 강조: ${scState.hintHighlight ? '켜짐' : '꺼짐'}`;
    }
  }

  function speakSc(text, force = false) {
    if (!text) return;
    if (!force && !scState.voice) return;
    if (window.D1Bridge && typeof window.D1Bridge.speakText === 'function') {
      window.D1Bridge.speakText(text, 0.9, 1.04);
      return;
    }
    if ('speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = 'ko-KR';
        u.rate = 0.9;
        window.speechSynthesis.speak(u);
      } catch {}
    }
  }

  let scAudioCtx = null;
  function playScTone(kind) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!scAudioCtx) scAudioCtx = new AC();
      if (scAudioCtx.state === 'suspended') scAudioCtx.resume().catch(() => {});
      const now = scAudioCtx.currentTime;
      const notes = kind === 'correct'
        ? [[660, 0], [880, 0.09]]
        : kind === 'complete'
          ? [[523.25, 0], [659.25, 0.12], [783.99, 0.24]]
          : [[300, 0]];
      notes.forEach(([freq, delay]) => {
        const osc = scAudioCtx.createOscillator();
        const gain = scAudioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        const t0 = now + delay;
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.linearRampToValueAtTime(kind === 'gentle' ? 0.035 : 0.055, t0 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + (kind === 'complete' ? 0.26 : 0.18));
        osc.connect(gain);
        gain.connect(scAudioCtx.destination);
        osc.start(t0);
        osc.stop(t0 + 0.32);
      });
    } catch {}
  }

  function saveProgressEntry(id, stars) {
    if (!progress[id]) progress[id] = { count: 0, bestStars: 0, lastAt: '' };
    progress[id].count += 1;
    progress[id].bestStars = Math.max(progress[id].bestStars, stars);
    progress[id].lastAt = new Date().toISOString();
    try { localStorage.setItem(SHIFT_KEY, JSON.stringify(progress)); } catch {}
    if (window.D1Bridge && typeof window.D1Bridge.setKV === 'function') {
      window.D1Bridge.setKV(SHIFT_KEY, progress);
    }
  }

  function saveD1Record({ stage, stars, summary, payload }) {
    if (!window.D1Bridge || typeof window.D1Bridge.saveRecord !== 'function') return;
    try {
      window.D1Bridge.saveRecord({
        game: 'cafe',
        stage,
        score: stars,
        summary,
        payload
      });
    } catch {}
  }

  function getCourse(id) {
    return COURSES[id] || null;
  }

  function getCurrentCourse() {
    return getCourse(scState.currentRoutineId) || COURSES.hygiene;
  }

  function getCurrentStep() {
    const course = getCurrentCourse();
    return course.steps[scState.stepIndex] || course.steps[0];
  }

  function renderTabs() {
    const tabsEl = $('scTabs');
    if (!tabsEl) return;
    const activeId = scState.routineId || 'hygiene';
    const tabs = [...COURSE_ORDER.map((id) => ({ ...COURSES[id], id })), { ...DAY_COURSE, id: 'day' }];
    tabsEl.innerHTML = tabs.map((tab) => {
      const entry = progress[tab.id] || { count: 0 };
      const countBadge = entry.count > 0 ? `<span class="sc-tab-count">${entry.count}회</span>` : '';
      return `<button type="button" class="sc-tab ${activeId === tab.id ? 'active' : ''}" data-sc-tab="${tab.id}">
        <span>${tab.tabLabel}</span>${countBadge}
      </button>`;
    }).join('');
  }

  function renderSummary() {
    const el = $('scSummaryBadge');
    if (!el) return;
    const total = Object.keys(progress).reduce((sum, id) => sum + (Number(progress[id] && progress[id].count) || 0), 0);
    const dayCount = Number(progress.day && progress.day.count) || 0;
    if (total > 0) {
      el.textContent = `✅ 지금까지 근무 코스 ${total}회 완료${dayCount > 0 ? ` · 하루 근무 ${dayCount}회` : ''}`;
    } else {
      el.textContent = '🌱 첫 근무 코스를 시작해요! 천천히 하나씩 해 보세요.';
    }
  }

  function renderSheet() {
    const titleEl = $('scTitle');
    if (titleEl) {
      if (scState.routineId === 'day') {
        if (scState.view === 'dayComplete') titleEl.textContent = '하루 근무 코스 완료!';
        else if (scState.view === 'routine' || scState.view === 'dayTransition') {
          const c = getCourse(scState.currentRoutineId);
          titleEl.textContent = `하루 근무 코스 · ${c ? c.title : ''}`;
        } else {
          titleEl.textContent = '하루 근무 코스';
        }
      } else {
        const c = getCourse(scState.routineId) || COURSES.hygiene;
        titleEl.textContent = c.title;
      }
    }
    renderTabs();
    renderSummary();
    renderBody();
  }

  function renderDayStageBar() {
    return `<div class="sc-day-stages" aria-label="하루 근무 순서">
      ${DAY_STAGE_LABELS.map((label, idx) => {
        const stateClass = idx < scState.dayStage ? 'done' : idx === scState.dayStage ? 'current' : '';
        return `<span class="sc-day-stage ${stateClass}"><b>${idx + 1}</b>${label}</span>`;
      }).join('<span class="sc-day-arrow">→</span>')}
    </div>`;
  }

  function renderRoutineView() {
    const course = getCurrentCourse();
    const step = getCurrentStep();
    const total = course.steps.length;
    const nextStep = course.steps[scState.stepIndex + 1];
    const pct = Math.round(((scState.stepIndex + 1) / total) * 100);
    const displayText = scState.easy ? step.easyText : step.text;
    const kicker = scState.dayMode ? `하루 근무 코스 · ${course.title}` : '지금 할 일';
    const choicesHtml = step.choices.map((choice, idx) => `
      <button type="button" class="sc-choice ${scState.hintHighlight && choice.correct ? 'sc-choice-hint' : ''}" data-choice-idx="${idx}">
        <span class="sc-choice-emoji" aria-hidden="true">${choice.emoji}</span>
        <span class="sc-choice-label">${choice.label}</span>
      </button>
    `).join('');
    const initialMsg = scState.hintHighlight
      ? '천천히 알맞은 것을 골라 보세요. 반짝이는 카드를 눌러도 좋아요.'
      : '천천히 알맞은 것을 골라 보세요.';
    return `
      ${scState.dayMode ? renderDayStageBar() : ''}
      <div class="sc-progress-row">
        <span class="sc-progress-text">${course.emoji} ${scState.stepIndex + 1} / ${total} 단계</span>
        <div class="sc-progress-track"><div class="sc-progress-fill" style="width:${pct}%"></div></div>
        <button type="button" class="sc-text-btn" data-sc-action="restart-routine">↻ 처음부터</button>
      </div>
      <div class="sc-step-card">
        <div class="sc-step-emoji" aria-hidden="true">${step.emoji}</div>
        <div class="sc-step-copy">
          <span class="sc-step-kicker">${kicker}</span>
          <h3>${step.title}</h3>
          <p>${displayText}</p>
        </div>
        <button type="button" class="sc-speak-btn" data-sc-action="speak-step" title="이 단계 다시 듣기">🔊 다시 듣기</button>
      </div>
      <div class="sc-first-then">
        <span class="sc-ft now">지금: ${step.emoji} ${step.title}</span>
        <span class="sc-ft-arrow">→</span>
        <span class="sc-ft next">다음: ${nextStep ? `${nextStep.emoji} ${nextStep.title}` : '🎉 코스 완료!'}</span>
      </div>
      <div class="sc-choices" role="group" aria-label="알맞은 행동 고르기">${choicesHtml}</div>
      <p id="scGentleMsg" class="sc-gentle-msg" aria-live="polite">${initialMsg}</p>
      <div class="sc-step-footer">
        <span class="sc-attempt-note">${scState.attempts > 0 ? `다시 확인한 횟수 ${scState.attempts}번` : '차분히 하나씩 해 봐요'}</span>
      </div>
    `;
  }

  function renderCompleteView() {
    const course = getCourse(scState.currentRoutineId) || COURSES.hygiene;
    const res = scState.lastResult || { stars: 3, attempts: 0, durationSec: 1, steps: course.steps.length };
    const starsHtml = '⭐'.repeat(res.stars) + '☆'.repeat(3 - res.stars);
    const desc = res.attempts === 0
      ? '순서대로 차분하게 잘 해냈어요!'
      : '천천히 다시 확인하며 끝까지 해냈어요. 정말 잘했어요!';
    return `
      <div class="sc-complete">
        <div class="sc-complete-emoji" aria-hidden="true">${course.emoji}</div>
        <h3>${course.title} 완료!</h3>
        <div class="sc-stars" aria-hidden="true">${starsHtml}</div>
        <p class="sc-complete-desc">${desc}</p>
        <div class="sc-result-grid">
          <div><span>단계</span><strong>${res.steps}개</strong></div>
          <div><span>다시 확인</span><strong>${res.attempts}번</strong></div>
          <div><span>걸린 시간</span><strong>${res.durationSec}초</strong></div>
        </div>
        <div class="sc-complete-actions">
          <button type="button" class="sc-primary-btn" data-sc-action="again-routine">🔁 다시 연습하기</button>
          <button type="button" class="sc-secondary-btn" data-sc-action="close-shift">✕ 카페로 돌아가기</button>
        </div>
      </div>
    `;
  }

  function renderDayTransitionView() {
    const lastCourse = getCourse(scState.currentRoutineId) || COURSES.hygiene;
    const res = scState.lastResult || { stars: 3, attempts: 0 };
    let next;
    if (scState.dayStage === 0) {
      next = {
        emoji: '🔑', title: '오픈 준비',
        desc: '이어서 가게 문을 열 준비를 해요. 머신을 켜고 원두와 재료를 준비해요.',
        btn: '▶ 오픈 준비 시작', action: 'day-next'
      };
    } else if (scState.dayStage === 1) {
      next = {
        emoji: '☕', title: '3D 카페에서 음료 만들기',
        desc: '이제 3D 카페에서 손님 음료를 한 잔 만들어요. 다 만들면 완료 창에 [🧑‍🍳 근무 코스 계속하기] 버튼이 나타나요.',
        btn: '☕ 3D 카페에서 음료 만들기', action: 'day-drink'
      };
    } else {
      next = {
        emoji: '🧹', title: '마감 정리',
        desc: '마지막으로 사용한 도구를 씻고 가게를 깨끗이 정리해요.',
        btn: '▶ 마감 정리 시작', action: 'day-next'
      };
    }
    const starsHtml = '⭐'.repeat(res.stars) + '☆'.repeat(3 - res.stars);
    return `
      <div class="sc-complete sc-transition">
        <div class="sc-transition-top">
          <div class="sc-complete-emoji" aria-hidden="true">${lastCourse.emoji}</div>
          <div>
            <h3>${lastCourse.title} 완료!</h3>
            <div class="sc-stars" aria-hidden="true">${starsHtml}</div>
          </div>
        </div>
        <div class="sc-next-preview">
          <span class="sc-next-label">다음 단계</span>
          <div class="sc-next-title"><span aria-hidden="true">${next.emoji}</span> ${next.title}</div>
          <p>${next.desc}</p>
        </div>
        <div class="sc-complete-actions">
          <button type="button" class="sc-primary-btn" data-sc-action="${next.action}">${next.btn}</button>
          <button type="button" class="sc-secondary-btn" data-sc-action="close-shift">🌿 잠깐 쉬기 (창 닫기)</button>
        </div>
      </div>
    `;
  }

  function renderDayDrinkView() {
    return `
      <div class="sc-complete sc-transition">
        <div class="sc-complete-emoji" aria-hidden="true">☕</div>
        <h3>지금은 음료를 만드는 단계예요</h3>
        <p class="sc-complete-desc">3D 카페에서 <strong>따뜻한 아메리카노</strong>를 완성해 보세요.<br>완성하면 완료 창에 <strong>[🧑‍🍳 근무 코스 계속하기]</strong> 버튼이 나타나요.</p>
        <div class="sc-next-preview">
          <span class="sc-next-label">이어서 할 일</span>
          <div class="sc-next-title"><span aria-hidden="true">😊</span> 손님 응대 → <span aria-hidden="true">🧹</span> 마감 정리</div>
          <p>음료를 다 만들면 버튼을 눌러 하루 근무 코스를 이어서 마무리해요.</p>
        </div>
        <div class="sc-complete-actions">
          <button type="button" class="sc-primary-btn" data-sc-action="resume-drink">☕ 3D 음료 제조 화면으로 가기</button>
          <button type="button" class="sc-secondary-btn" data-sc-action="close-shift">🌿 잠깐 쉬기 (창 닫기)</button>
        </div>
      </div>
    `;
  }

  function renderDayCompleteView() {
    const res = scState.lastResult || { stars: 3, attempts: 0, durationSec: 1 };
    const starsHtml = '⭐'.repeat(res.stars) + '☆'.repeat(3 - res.stars);
    const desc = res.attempts === 0
      ? '출근 준비부터 마감 정리까지 하루 근무를 차분하게 모두 해냈어요!'
      : '천천히 다시 확인하며 하루 근무를 끝까지 해냈어요. 정말 잘했어요!';
    return `
      <div class="sc-complete">
        <div class="sc-complete-emoji" aria-hidden="true">🧑‍🍳</div>
        <h3>하루 근무 코스 완료!</h3>
        <div class="sc-stars" aria-hidden="true">${starsHtml}</div>
        <p class="sc-complete-desc">${desc}</p>
        <div class="sc-day-recap">
          <span>🧼 위생</span><span>→</span><span>🔑 오픈</span><span>→</span><span>☕ 음료</span><span>→</span><span>😊 응대</span><span>→</span><span>🧹 마감</span>
        </div>
        <div class="sc-result-grid">
          <div><span>다시 확인</span><strong>${res.attempts}번</strong></div>
          <div><span>걸린 시간</span><strong>${res.durationSec}초</strong></div>
          <div><span>완료 코스</span><strong>${(Number(progress.day && progress.day.count) || 0)}회</strong></div>
        </div>
        <div class="sc-complete-actions">
          <button type="button" class="sc-primary-btn" data-sc-action="again-routine">🔁 하루 근무 코스 다시 하기</button>
          <button type="button" class="sc-secondary-btn" data-sc-action="close-shift">✕ 카페로 돌아가기</button>
        </div>
      </div>
    `;
  }

  function renderBody() {
    const body = $('scBody');
    if (!body) return;
    if (scState.view === 'complete') body.innerHTML = renderCompleteView();
    else if (scState.view === 'dayTransition') body.innerHTML = renderDayTransitionView();
    else if (scState.view === 'dayDrink') body.innerHTML = renderDayDrinkView();
    else if (scState.view === 'dayComplete') body.innerHTML = renderDayCompleteView();
    else body.innerHTML = renderRoutineView();
  }

  function speakCurrentStep(force = false) {
    const course = getCurrentCourse();
    const step = getCurrentStep();
    const text = scState.easy ? step.easyText : step.text;
    const prefix = scState.dayMode ? `${course.title} ${scState.stepIndex + 1}단계. ` : `${scState.stepIndex + 1}단계. `;
    speakSc(`${prefix}${step.title}. ${text}`, force);
  }

  function beginRoutineChunk(routineId) {
    const course = getCourse(routineId) || COURSES.hygiene;
    scState.currentRoutineId = course.id;
    scState.stepIndex = 0;
    scState.attempts = 0;
    scState.hintClicks = 0;
    scState.chunkStartedAt = Date.now();
    scState.view = 'routine';
    if (!scState.dayMode) {
      scState.routineId = course.id;
      scState.startedAt = Date.now();
    }
    renderSheet();
    speakCurrentStep(false);
  }

  function startRoutine(routineId) {
    const btn = $('continueShiftDayBtn');
    if (btn) btn.classList.add('hidden');
    if (routineId === 'day') {
      scState.dayMode = true;
      scState.routineId = 'day';
      scState.dayStage = 0;
      scState.awaitingDrink = false;
      scState.drinkDone = false;
      scState.dayTotals = { attempts: 0, steps: 0, startedAt: Date.now() };
      beginRoutineChunk('hygiene');
      return;
    }
    const course = getCourse(routineId) || COURSES.hygiene;
    scState.dayMode = false;
    scState.routineId = course.id;
    scState.awaitingDrink = false;
    scState.drinkDone = false;
    beginRoutineChunk(course.id);
  }

  function finishRoutineChunk() {
    const course = getCurrentCourse();
    const attempts = scState.attempts;
    const chunkStars = attempts === 0 ? 3 : attempts <= 2 ? 2 : 1;

    if (scState.dayMode) {
      scState.dayTotals.attempts += attempts;
      scState.dayTotals.steps += course.steps.length;
      scState.lastResult = { stars: chunkStars, attempts, durationSec: Math.max(1, Math.round((Date.now() - scState.chunkStartedAt) / 1000)), steps: course.steps.length };

      if (scState.dayStage < 4) {
        scState.view = 'dayTransition';
        renderSheet();
        const nextTitle = scState.dayStage === 1 ? '3D 카페에서 음료 만들기' : (scState.dayStage === 0 ? '오픈 준비' : '마감 정리');
        speakSc(`${course.title} 완료! 다음은 ${nextTitle}예요.`, false);
        return;
      }

      // 하루 근무 코스 최종 완료
      const totalAttempts = scState.dayTotals.attempts;
      const stars = totalAttempts === 0 ? 3 : totalAttempts <= 3 ? 2 : 1;
      const durationSec = Math.max(1, Math.round((Date.now() - (scState.dayTotals.startedAt || scState.chunkStartedAt)) / 1000));
      saveProgressEntry('day', stars);
      saveD1Record({
        stage: '근무 코스 · 하루 근무',
        stars,
        summary: `하루 근무 코스 완료 · 별 ${stars}개 (다시 확인 ${totalAttempts}회, ${durationSec}초) · 위생→오픈→음료→손님 응대→마감`,
        payload: {
          type: 'shift_course',
          routineId: 'day',
          routineTitle: '하루 근무 코스',
          dayStages: ['hygiene', 'open', 'drink', 'service', 'close'],
          stars,
          attempts: totalAttempts,
          steps: 25,
          durationSec,
          hintHighlight: scState.hintHighlight,
          easyMode: scState.easy
        }
      });
      scState.lastResult = { stars, attempts: totalAttempts, durationSec, steps: 25 };
      scState.view = 'dayComplete';
      renderSheet();
      playScTone('complete');
      speakSc(`하루 근무 코스를 완료했어요! 정말 잘했어요.`, true);
      return;
    }

    const durationSec = Math.max(1, Math.round((Date.now() - scState.startedAt) / 1000));
    saveProgressEntry(course.id, chunkStars);
    saveD1Record({
      stage: `근무 코스 · ${course.title}`,
      stars: chunkStars,
      summary: `${course.title} 완료 · 별 ${chunkStars}개 (다시 확인 ${attempts}회, ${durationSec}초)`,
      payload: {
        type: 'shift_course',
        routineId: course.id,
        routineTitle: course.title,
        stars: chunkStars,
        attempts,
        steps: course.steps.length,
        durationSec,
        hintHighlight: scState.hintHighlight,
        easyMode: scState.easy
      }
    });
    scState.lastResult = { stars: chunkStars, attempts, durationSec, steps: course.steps.length };
    scState.view = 'complete';
    renderSheet();
    playScTone('complete');
    speakSc(`${course.title} 코스를 완료했어요! 정말 잘했어요.`, true);
  }

  function advanceStep() {
    const course = getCurrentCourse();
    if (scState.stepIndex + 1 < course.steps.length) {
      scState.stepIndex += 1;
      scState.hintClicks = 0;
      renderBody();
      speakCurrentStep(false);
      return;
    }
    finishRoutineChunk();
  }

  function handleChoiceClick(btn, idx) {
    const course = getCurrentCourse();
    const step = course.steps[scState.stepIndex];
    const choice = step.choices[idx];
    if (!choice) return;
    const body = $('scBody');
    const msgEl = $('scGentleMsg');

    if (choice.correct) {
      scState.hintClicks = 0;
      btn.classList.add('correct');
      body.querySelectorAll('.sc-choice').forEach((b) => { b.disabled = true; });
      playScTone('correct');
      if (msgEl) {
        msgEl.textContent = `${choice.emoji} ${choice.label} — 잘했어요!`;
        msgEl.className = 'sc-gentle-msg ok';
      }
      speakSc('잘했어요!', false);
      setTimeout(() => {
        if (scState.open) advanceStep();
      }, 480);
      return;
    }

    scState.attempts += 1;
    scState.hintClicks += 1;
    playScTone('gentle');
    btn.classList.add('wrong-gentle');
    setTimeout(() => btn.classList.remove('wrong-gentle'), 520);
    const correctChoice = step.choices.find((c) => c.correct);
    const msgText = `괜찮아요, 다시 해볼까요? 지금은 [${correctChoice.label}]을(를) 해요.`;
    if (msgEl) {
      msgEl.textContent = msgText;
      msgEl.className = 'sc-gentle-msg warn';
    }
    if (scState.hintHighlight) {
      const correctIdx = step.choices.findIndex((c) => c.correct);
      const correctBtn = body.querySelector(`[data-choice-idx="${correctIdx}"]`);
      if (correctBtn) correctBtn.classList.add('sc-choice-hint');
    }
    speakSc(msgText, false);
  }

  function handleBodyClick(e) {
    const choiceBtn = e.target.closest('[data-choice-idx]');
    if (choiceBtn) {
      handleChoiceClick(choiceBtn, Number(choiceBtn.dataset.choiceIdx));
      return;
    }
    const actionEl = e.target.closest('[data-sc-action]');
    if (!actionEl) return;
    const action = actionEl.dataset.scAction;
    if (action === 'speak-step') {
      speakCurrentStep(true);
      return;
    }
    if (action === 'restart-routine') {
      if (scState.dayMode) {
        const rid = DAY_STAGE_ROUTINE[scState.dayStage] || 'hygiene';
        beginRoutineChunk(rid);
      } else {
        startRoutine(scState.routineId || scState.currentRoutineId);
      }
      return;
    }
    if (action === 'again-routine') {
      startRoutine(scState.dayMode || scState.routineId === 'day' ? 'day' : (scState.routineId || scState.currentRoutineId));
      return;
    }
    if (action === 'day-next') {
      if (scState.dayStage === 0) {
        scState.dayStage = 1;
        beginRoutineChunk('open');
      } else if (scState.dayStage === 3) {
        scState.dayStage = 4;
        beginRoutineChunk('close');
      }
      return;
    }
    if (action === 'day-drink' || action === 'resume-drink') {
      requestDayDrink();
      return;
    }
    if (action === 'close-shift') {
      closeShiftModal();
    }
  }

  function requestDayDrink() {
    scState.dayStage = 2;
    scState.view = 'dayDrink';
    scState.awaitingDrink = true;
    scState.drinkDone = false;
    closeShiftModal({ silent: true });
    try {
      window.dispatchEvent(new CustomEvent('cafe:shift-request-drink', {
        detail: { recipeKey: 'hot_americano' }
      }));
    } catch {}
  }

  function onDrinkMade() {
    if (!scState.awaitingDrink) return;
    scState.drinkDone = true;
    const btn = $('continueShiftDayBtn');
    if (btn) {
      btn.classList.remove('hidden');
      btn.textContent = '🧑‍🍳 근무 코스 계속하기 (손님 응대 → 마감 정리)';
    }
  }

  function resumeDayAfterDrink() {
    const btn = $('continueShiftDayBtn');
    if (btn) btn.classList.add('hidden');
    const completeModal = $('completeModal');
    if (completeModal) completeModal.classList.add('hidden');
    scState.awaitingDrink = false;
    scState.drinkDone = false;
    scState.dayMode = true;
    scState.routineId = 'day';
    scState.dayStage = 3;
    const modal = $('shiftCourseModal');
    if (modal) {
      modal.classList.remove('hidden');
      scState.open = true;
      syncPrefsFromBridge();
    }
    beginRoutineChunk('service');
  }

  function openShiftModal() {
    const modal = $('shiftCourseModal');
    if (!modal) return;
    syncPrefsFromBridge();
    modal.classList.remove('hidden');
    scState.open = true;
    if (!scState.routineId) {
      startRoutine('hygiene');
      return;
    }
    if (scState.routineId === 'day') {
      scState.dayMode = true;
      if (scState.dayStage === 2 && scState.awaitingDrink) {
        scState.view = 'dayDrink';
      } else if (scState.dayStage !== 2) {
        scState.currentRoutineId = DAY_STAGE_ROUTINE[scState.dayStage] || 'hygiene';
      }
    } else {
      scState.dayMode = false;
      scState.currentRoutineId = scState.routineId;
    }
    renderSheet();
    if (scState.view === 'routine') speakCurrentStep(false);
  }

  function closeShiftModal(opts = {}) {
    const modal = $('shiftCourseModal');
    if (modal) modal.classList.add('hidden');
    scState.open = false;
    if (!opts.silent) {
      if (window.D1Bridge && typeof window.D1Bridge.stopSpeak === 'function') {
        try { window.D1Bridge.stopSpeak(); } catch {}
      } else if ('speechSynthesis' in window) {
        try { window.speechSynthesis.cancel(); } catch {}
      }
    }
  }

  function togglePref(key) {
    if (key === 'voice') scState.voice = !scState.voice;
    else if (key === 'easy') scState.easy = !scState.easy;
    else if (key === 'hint') scState.hintHighlight = !scState.hintHighlight;
    updatePrefsUI();
    if (window.D1Bridge && typeof window.D1Bridge.setSpedPrefs === 'function') {
      if (key === 'voice') window.D1Bridge.setSpedPrefs({ ttsAuto: scState.voice });
      else if (key === 'easy') window.D1Bridge.setSpedPrefs({ easyMode: scState.easy });
    }
    if (scState.open) {
      if (scState.view === 'routine') {
        renderBody();
        if (key === 'voice' && scState.voice) speakCurrentStep(true);
      } else {
        renderBody();
      }
    }
  }

  function initShiftCourse() {
    const openBtn = $('shiftCourseBtn');
    if (!openBtn) return;
    openBtn.addEventListener('click', () => {
      playScTone('gentle');
      openShiftModal();
    });
    const closeBtn = $('scCloseBtn');
    if (closeBtn) closeBtn.addEventListener('click', () => closeShiftModal());
    const voiceBtn = $('scVoiceBtn');
    if (voiceBtn) voiceBtn.addEventListener('click', () => togglePref('voice'));
    const easyBtn = $('scEasyBtn');
    if (easyBtn) easyBtn.addEventListener('click', () => togglePref('easy'));
    const hintBtn = $('scHintBtn');
    if (hintBtn) hintBtn.addEventListener('click', () => togglePref('hint'));

    const tabsEl = $('scTabs');
    if (tabsEl) {
      tabsEl.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-sc-tab]');
        if (!btn) return;
        const id = btn.dataset.scTab;
        if (id === 'day') {
          if (scState.routineId === 'day' && scState.view !== 'dayComplete') return;
          startRoutine('day');
        } else {
          if (!scState.dayMode && scState.routineId === id && scState.view !== 'complete') return;
          startRoutine(id);
        }
      });
    }
    const bodyEl = $('scBody');
    if (bodyEl) bodyEl.addEventListener('click', handleBodyClick);

    const continueBtn = $('continueShiftDayBtn');
    if (continueBtn) continueBtn.addEventListener('click', resumeDayAfterDrink);

    window.addEventListener('cafe:drink-made', onDrinkMade);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && scState.open) closeShiftModal();
    });

    if (window.D1Bridge && typeof window.D1Bridge.onSpedPrefsChange === 'function') {
      window.D1Bridge.onSpedPrefsChange((prefs) => {
        const prevEasy = scState.easy;
        scState.voice = Boolean(prefs && prefs.ttsAuto);
        scState.easy = Boolean(prefs && prefs.easyMode);
        updatePrefsUI();
        if (scState.open && prevEasy !== scState.easy) {
          renderSheet();
        }
      });
    }
    if (window.D1Bridge && typeof window.D1Bridge.getKV === 'function') {
      window.D1Bridge.getKV(SHIFT_KEY).then((remote) => {
        if (!remote || typeof remote !== 'object') return;
        let changed = false;
        Object.keys(progress).forEach((id) => {
          const r = remote[id];
          if (r && Number(r.count) > progress[id].count) {
            progress[id] = {
              count: Number(r.count) || 0,
              bestStars: Math.max(progress[id].bestStars, Math.min(3, Number(r.bestStars) || 0)),
              lastAt: r.lastAt || progress[id].lastAt
            };
            changed = true;
          }
        });
        if (changed) {
          try { localStorage.setItem(SHIFT_KEY, JSON.stringify(progress)); } catch {}
          if (scState.open) renderSheet();
        }
      }).catch(() => {});
    }
    updatePrefsUI();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initShiftCourse);
  } else {
    initShiftCourse();
  }
})();
