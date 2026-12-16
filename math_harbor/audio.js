"use strict";

/* ============================================================
   수빛 항구 — AAA 시네마틱 프로시저럴 오디오 엔진
   - WebAudio 마스터 버스 + 컴프레서 + 리버브(임펄스 합성)
   - 파도 앰비언스 + 4코드 하프시/뮤직박스 BGM 스케줄러
   - 레이어드 SFX(팝·정답 아르페지오·별빛·승리 팡파레)
   - TTS 음성 안내 + 음악 더킹(말하는 동안 BGM 자동 감소)
   ============================================================ */
window.HarborAudio = (() => {
  let ctx = null;
  let master = null;
  let musicBus = null;
  let sfxBus = null;
  let ambBus = null;
  let reverb = null;
  let noiseBuf = null;

  const state = { music: true, sfx: true, voice: true, calm: false, slow: false };
  let unlocked = false;
  let userUnlocked = false;
  let schedulerId = null;
  let nextStepTime = 0;
  let step = 0;
  let bar = 0;
  let lastSpokenAt = 0;
  let duckTimer = null;
  let ambientNodes = [];

  const BPM = 84;
  const STEP_DUR = 60 / BPM / 2; // 8분음표
  const CHORDS = [
    { root: 130.81, notes: [261.63, 329.63, 391.99, 493.88] }, // Cmaj7
    { root: 110.00, notes: [220.00, 261.63, 329.63, 391.99] }, // Am7
    { root: 87.31, notes: [174.61, 220.00, 261.63, 329.63] },  // Fmaj7
    { root: 98.00, notes: [196.00, 246.94, 293.66, 329.63] }   // G6
  ];
  const SCALE = [523.25, 587.33, 659.25, 783.99, 880.00, 1046.50];
  // 8분음표 8칸 × 4마디(코드별) 멜로디 패턴 (음계 인덱스, -1은 쉼표)
  const MELODY = [
    [0, -1, 2, 4, -1, 3, 2, -1],
    [3, -1, 2, 1, 0, -1, 2, -1],
    [4, 3, 2, -1, 1, 2, 0, -1],
    [2, -1, 4, 5, 4, -1, 2, 0],
    [-1, 2, 4, -1, 5, 4, 3, -1],
    [2, 3, 4, -1, 3, 2, 1, -1],
    [0, 2, 3, -1, 4, -1, 2, 1],
    [2, -1, 1, 0, -1, 3, 2, -1]
  ];
  const PENTA = [130.81, 146.83, 174.61, 196.00, 220.00, 261.63, 293.66, 329.63, 392.00, 440.00, 523.25];

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function makeImpulse(seconds = 2.6, decay = 3.0) {
    const len = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const k = 1 - i / len;
        data[i] = (Math.random() * 2 - 1) * Math.pow(k, decay);
      }
    }
    return buf;
  }

  function makeNoise(seconds = 3.5) {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = last * 0.72 + white * 0.28; // 살짝 부드러운 파도 소리
      d[i] = last;
    }
    return buf;
  }

  function init() {
    if (ctx) {
      if (userUnlocked && ctx.state === "suspended") { try { ctx.resume(); } catch (_) {} }
      return ctx;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.9;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 18;
      comp.ratio.value = 4;
      comp.attack.value = 0.008;
      comp.release.value = 0.22;
      master.connect(comp);
      comp.connect(ctx.destination);

      reverb = ctx.createConvolver();
      reverb.buffer = makeImpulse();
      const wet = ctx.createGain();
      wet.gain.value = 0.32;
      reverb.connect(wet);
      wet.connect(master);

      musicBus = ctx.createGain();
      musicBus.gain.value = 0.62;
      musicBus.connect(master);
      const musicWet = ctx.createGain();
      musicWet.gain.value = 0.42;
      musicBus.connect(musicWet);
      musicWet.connect(reverb);

      sfxBus = ctx.createGain();
      sfxBus.gain.value = 0.82;
      sfxBus.connect(master);
      const sfxWet = ctx.createGain();
      sfxWet.gain.value = 0.26;
      sfxBus.connect(sfxWet);
      sfxWet.connect(reverb);

      ambBus = ctx.createGain();
      ambBus.gain.value = state.calm ? 0.16 : 0.3;
      ambBus.connect(master);

      noiseBuf = makeNoise();
      startAmbience();
      unlocked = true;
      if (state.music) startMusic();
      if (ctx.state === "suspended") { try { ctx.resume(); } catch (_) {} }
    } catch (err) {
      console.warn("HarborAudio init skipped:", err);
      ctx = null;
    }
    return ctx;
  }

  function startAmbience() {
    if (!ctx || ambientNodes.length) return;
    try {
      // 파도: 저역 통과 노이즈 + 느린 LFO 스웰
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      src.loop = true;
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 420;
      lp.Q.value = 0.5;
      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 90;
      const swell = ctx.createGain();
      swell.gain.value = 0.55;
      const lfo = ctx.createOscillator();
      lfo.type = "sine";
      lfo.frequency.value = 0.11;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 0.28;
      lfo.connect(lfoGain);
      lfoGain.connect(swell.gain);
      src.connect(hp);
      hp.connect(lp);
      lp.connect(swell);
      swell.connect(ambBus);
      src.start();
      lfo.start();

      // 먼 바람/하늘 공기 레이어
      const air = ctx.createBufferSource();
      air.buffer = noiseBuf;
      air.loop = true;
      air.playbackRate.value = 1.43;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 1400;
      bp.Q.value = 0.4;
      const airGain = ctx.createGain();
      airGain.gain.value = 0.085;
      air.connect(bp);
      bp.connect(airGain);
      airGain.connect(ambBus);
      air.start();

      ambientNodes = [src, lfo, air];
    } catch (_) {}
  }

  function tone(opts) {
    if (!ctx) return;
    const {
      freq = 440, type = "sine", dur = 0.2, vol = 0.1, attack = 0.008,
      delay = 0, slideTo = null, dest = sfxBus, pan = 0, filter = null
    } = opts;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    if (pan && ctx.createStereoPanner) {
      const p = ctx.createStereoPanner();
      p.pan.value = clamp(pan, -1, 1);
      g.connect(p);
      p.connect(dest);
    } else {
      g.connect(dest);
    }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + Math.min(attack, dur * 0.5));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    let node = osc;
    if (filter) {
      const f = ctx.createBiquadFilter();
      f.type = filter.type || "lowpass";
      f.frequency.setValueAtTime(filter.freq || 1200, t0);
      if (filter.to) f.frequency.exponentialRampToValueAtTime(Math.max(60, filter.to), t0 + dur);
      f.Q.value = filter.q || 0.7;
      node.connect(f);
      node = f;
    }
    node.connect(g);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(opts) {
    if (!ctx || !noiseBuf) return;
    const { dur = 0.12, vol = 0.08, delay = 0, type = "bandpass", freq = 1200, to = null, q = 1.1, dest = sfxBus } = opts || {};
    const t0 = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(freq, t0);
    if (to) f.frequency.exponentialRampToValueAtTime(Math.max(60, to), t0 + dur);
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f);
    f.connect(g);
    g.connect(dest);
    src.start(t0);
    src.stop(t0 + dur + 0.03);
  }

  function bell(freq, delay = 0, vol = 0.06, dur = 1.1, pan = 0, dest = musicBus) {
    tone({ freq, type: "sine", dur, vol, attack: 0.01, delay, dest, pan });
    tone({ freq: freq * 2, type: "triangle", dur: dur * 0.55, vol: vol * 0.22, attack: 0.006, delay, dest, pan });
    tone({ freq: freq * 3.01, type: "sine", dur: dur * 0.3, vol: vol * 0.09, attack: 0.004, delay, dest, pan });
  }

  /* ---------- BGM 스케줄러 ---------- */
  function scheduleStep(s, time) {
    const chordIdx = Math.floor(s / 8) % 4;
    const chord = CHORDS[chordIdx];
    const pos = s % 8;
    const melodyBar = Math.floor(s / 8) % MELODY.length;
    const delay = Math.max(0, time - ctx.currentTime);

    if (pos === 0) {
      // 패드 코드 (다음 마디까지 길게)
      chord.notes.forEach((f, i) => {
        tone({
          freq: f, type: i % 2 ? "triangle" : "sine",
          dur: STEP_DUR * 8 * 0.98, vol: state.calm ? 0.032 : 0.045,
          attack: 0.85, delay: delay + i * 0.015, dest: musicBus, pan: (i - 1.5) * 0.28,
          filter: { type: "lowpass", freq: 1500, q: 0.5 }
        });
      });
      // 베이스
      tone({ freq: chord.root, type: "triangle", dur: STEP_DUR * 3.2, vol: 0.075, attack: 0.04, delay, dest: musicBus });
      tone({ freq: chord.root * 2, type: "sine", dur: STEP_DUR * 2.0, vol: 0.032, attack: 0.05, delay: delay + STEP_DUR * 4, dest: musicBus });
    }
    if (pos === 4) {
      tone({ freq: chord.root * 1.5, type: "triangle", dur: STEP_DUR * 1.8, vol: 0.042, attack: 0.05, delay, dest: musicBus });
    }

    // 뮤직박스 멜로디
    const deg = MELODY[melodyBar][pos];
    if (deg >= 0) {
      const skip = (state.calm && pos % 2 === 1) || (!state.calm && Math.random() < 0.08);
      if (!skip) {
        const scaled = Math.round(deg / 5 * (SCALE.length - 1));
        const freq = SCALE[clamp(scaled, 0, SCALE.length - 1)];
        bell(freq, delay, state.calm ? 0.036 : 0.048, 0.95, ((pos % 4) - 1.5) * 0.22);
      }
    }

    // 가벼운 셰이커 / 우드블록 (저자극 모드에서는 끔)
    if (!state.calm) {
      if (pos % 2 === 1) {
        noise({ dur: 0.045, vol: 0.016, delay, type: "highpass", freq: 5200, q: 0.6, dest: musicBus });
      }
      if (pos === 2 || pos === 6) {
        tone({ freq: 880 + (pos === 6 ? 80 : 0), type: "sine", dur: 0.05, vol: 0.018, delay, dest: musicBus });
      }
    }

    // 가끔 반짝이는 아르페지오 장식
    if ((s === 29 || s === 61) && !state.calm) {
      [0, 2, 4, 5].forEach((d, i) => {
        tone({ freq: SCALE[d] * 2, type: "sine", dur: 0.6, vol: 0.018, delay: delay + i * 0.09, dest: musicBus, pan: 0.3 });
      });
    }
  }

  function schedulerTick() {
    if (!ctx || !state.music || ctx.state !== "running") return;
    const now = ctx.currentTime;
    if (nextStepTime < now - 0.5) nextStepTime = now + 0.08;
    while (nextStepTime < now + 0.22) {
      scheduleStep(step, nextStepTime);
      step++;
      nextStepTime += STEP_DUR;
    }
  }

  function startMusic() {
    if (!ctx || schedulerId || !state.music) return;
    if (nextStepTime < ctx.currentTime) nextStepTime = ctx.currentTime + 0.1;
    schedulerTick();
    schedulerId = setInterval(schedulerTick, 55);
  }

  function stopMusic() {
    if (schedulerId) {
      clearInterval(schedulerId);
      schedulerId = null;
    }
  }

  /* ---------- SFX ---------- */
  function play(name, opts = {}) {
    if (!state.sfx) return;
    if (!ctx) return;
    const combo = clamp(Number(opts.combo) || 1, 1, 6);
    const pitch = 1 + (combo - 1) * 0.045;
    switch (name) {
      case "click":
        tone({ freq: 620, slideTo: 780, type: "triangle", dur: 0.055, vol: 0.06 });
        break;
      case "hover":
        tone({ freq: 880, type: "sine", dur: 0.035, vol: 0.025 });
        break;
      case "pop":
      case "place":
        tone({ freq: 380 * pitch, slideTo: 760 * pitch, type: "sine", dur: 0.1, vol: 0.13 });
        tone({ freq: 950 * pitch, type: "triangle", dur: 0.07, vol: 0.05, delay: 0.025 });
        break;
      case "remove":
        tone({ freq: 620, slideTo: 300, type: "sine", dur: 0.1, vol: 0.09 });
        break;
      case "drop":
        tone({ freq: 300, slideTo: 170, type: "sine", dur: 0.12, vol: 0.11 });
        noise({ dur: 0.06, vol: 0.04, freq: 900 });
        break;
      case "peek":
        noise({ dur: 0.22, vol: 0.05, freq: 700, to: 2400, q: 0.9 });
        tone({ freq: 520, slideTo: 900, type: "sine", dur: 0.16, vol: 0.05 });
        break;
      case "flip":
        tone({ freq: 700, slideTo: 1100, type: "triangle", dur: 0.07, vol: 0.06 });
        break;
      case "tick":
        tone({ freq: 1200, type: "sine", dur: 0.03, vol: 0.035 });
        break;
      case "correct":
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
          const ff = f * pitch;
          bell(ff, i * 0.065, 0.085, 0.5, 0, sfxBus);
        });
        noise({ dur: 0.28, vol: 0.03, freq: 4200, to: 7500, q: 0.8, delay: 0.06 });
        break;
      case "wrong":
        tone({ freq: 330, type: "triangle", dur: 0.16, vol: 0.075, slideTo: 294 });
        tone({ freq: 262, type: "sine", dur: 0.22, vol: 0.065, delay: 0.13, slideTo: 220 });
        break;
      case "star":
        bell(1046.5, 0, 0.07, 0.7, 0, sfxBus);
        bell(1318.5, 0.08, 0.055, 0.8, 0, sfxBus);
        break;
      case "levelUp":
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
          bell(f, i * 0.075, 0.075, 0.7, (i - 2) * 0.15, sfxBus);
        });
        noise({ dur: 0.4, vol: 0.035, freq: 3000, to: 8000, q: 0.6, delay: 0.1 });
        break;
      case "win":
        [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((f, i) => {
          bell(f, i * 0.11, 0.085, 0.85, (i - 2.5) * 0.13, sfxBus);
        });
        [261.63, 329.63, 391.99, 523.25].forEach((f, i) => {
          tone({ freq: f, type: "triangle", dur: 1.5, vol: 0.045, attack: 0.05, delay: 0.66, dest: sfxBus, pan: (i - 1.5) * 0.25 });
        });
        noise({ dur: 0.7, vol: 0.05, freq: 2500, to: 9000, q: 0.6, delay: 0.55 });
        bell(2093, 0.72, 0.05, 1.3, 0, sfxBus);
        break;
      case "whoosh":
        noise({ dur: 0.32, vol: 0.055, freq: 400, to: 1800, q: 0.7 });
        break;
      default:
        break;
    }
  }

  /* ---------- TTS ---------- */
  function stripForSpeech(text) {
    return String(text || "")
      .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function duckMusic(ms) {
    if (!ctx || !musicBus) return;
    const base = 0.62;
    const now = ctx.currentTime;
    musicBus.gain.cancelScheduledValues(now);
    musicBus.gain.setTargetAtTime(base * 0.42, now, 0.08);
    if (duckTimer) clearTimeout(duckTimer);
    duckTimer = setTimeout(() => {
      if (!ctx || !musicBus) return;
      const t = ctx.currentTime;
      musicBus.gain.setTargetAtTime(base, t, 0.25);
    }, Math.max(900, ms));
  }

  function speak(text, force = false) {
    if (!state.voice || !text) return;
    const clean = stripForSpeech(text);
    if (!clean) return;
    const now = Date.now();
    if (!force && now - lastSpokenAt < 700) return;
    lastSpokenAt = now;
    duckMusic(Math.min(9000, 1200 + clean.length * 95));
    try {
      if (window.D1Bridge && typeof window.D1Bridge.speakText === "function") {
        window.D1Bridge.speakText(clean, state.slow ? 0.84 : 0.97, 1.06);
      } else if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(clean);
        u.lang = "ko-KR";
        u.rate = state.slow ? 0.84 : 0.97;
        u.pitch = 1.06;
        window.speechSynthesis.speak(u);
      }
    } catch (_) {}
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

  function unlock() {
    userUnlocked = true;
    init();
    if (ctx && ctx.state === "suspended") { try { ctx.resume(); } catch (_) {} }
    if (ctx && state.music) startMusic();
  }

  function setMusic(v) {
    state.music = Boolean(v);
    if (state.music) {
      if (userUnlocked) {
        init();
        if (ctx && ctx.state === "suspended") { try { ctx.resume(); } catch (_) {} }
        startMusic();
      }
    } else {
      stopMusic();
    }
  }
  function setSfx(v) { state.sfx = Boolean(v); }
  function setVoice(v) {
    state.voice = Boolean(v);
    if (!state.voice) stopSpeak();
  }
  function setCalm(v) {
    state.calm = Boolean(v);
    if (ctx && ambBus) ambBus.gain.setTargetAtTime(state.calm ? 0.15 : 0.3, ctx.currentTime, 0.4);
  }
  function setSlow(v) { state.slow = Boolean(v); }
  function getState() { return { ...state, unlocked }; }

  document.addEventListener("visibilitychange", () => {
    if (!ctx) return;
    try {
      if (document.hidden) stopMusic();
      else if (state.music && unlocked) { if (ctx.state === "suspended") ctx.resume(); startMusic(); }
    } catch (_) {}
  });

  return {
    unlock, init, play, speak, stopSpeak,
    setMusic, setSfx, setVoice, setCalm, setSlow, getState
  };
})();
