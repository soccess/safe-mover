"use strict";

/* ============================================================
   수빛 항구 — 코스믹 AAA 프로시저럴 오디오 엔진
   - WebAudio 마스터 버스 + 컴프레서 + 합성 컨볼루션 리버브(2.8초)
   - 디튠 슈퍼패드 + 크리스탈 하프 + 마림바 리듬 + 적응형 다이나믹 레이어
   - 스튜디오 폴리 SFX (count 음계 카운팅 · pour · scaleTilt · balance · weld · clam · firework)
   - TTS 음성 안내 + 자동 BGM 더킹
   ============================================================ */
window.HarborAudio = (() => {
  let ctx = null;
  let master = null;
  let musicBus = null;
  let sfxBus = null;
  let ambBus = null;
  let reverb = null;
  let noiseBuf = null;

  const state = { music: true, sfx: true, voice: true, calm: false, slow: false, intensity: 0.4 };
  let unlocked = false;
  let userUnlocked = false;
  let schedulerId = null;
  let nextStepTime = 0;
  let step = 0;
  let lastSpokenAt = 0;
  let duckTimer = null;
  let ambientNodes = [];

  const BPM = 86;
  const STEP_DUR = 60 / BPM / 2; // 8분음표
  const CHORDS = [
    { root: 130.81, notes: [261.63, 329.63, 391.99, 493.88] }, // Cmaj7
    { root: 110.00, notes: [220.00, 261.63, 329.63, 391.99] }, // Am7
    { root: 87.31, notes: [174.61, 220.00, 261.63, 329.63] },  // Fmaj7
    { root: 98.00, notes: [196.00, 246.94, 293.66, 329.63] }   // G6
  ];
  const SCALE = [523.25, 587.33, 659.25, 783.99, 880.00, 1046.50];
  const COUNT_NOTES = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25, 783.99, 880.00, 987.77, 1046.50];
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

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function makeImpulse(seconds = 2.8, decay = 2.9) {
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
      last = last * 0.72 + white * 0.28;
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
      master.gain.value = 0.92;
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
      wet.gain.value = 0.34;
      reverb.connect(wet);
      wet.connect(master);

      musicBus = ctx.createGain();
      musicBus.gain.value = 0.6;
      musicBus.connect(master);
      const musicWet = ctx.createGain();
      musicWet.gain.value = 0.44;
      musicBus.connect(musicWet);
      musicWet.connect(reverb);

      sfxBus = ctx.createGain();
      sfxBus.gain.value = 0.84;
      sfxBus.connect(master);
      const sfxWet = ctx.createGain();
      sfxWet.gain.value = 0.28;
      sfxBus.connect(sfxWet);
      sfxWet.connect(reverb);

      ambBus = ctx.createGain();
      ambBus.gain.value = state.calm ? 0.15 : 0.28;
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
      swell.gain.value = 0.52;
      const lfo = ctx.createOscillator();
      lfo.type = "sine";
      lfo.frequency.value = 0.11;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 0.26;
      lfo.connect(lfoGain);
      lfoGain.connect(swell.gain);
      src.connect(hp);
      hp.connect(lp);
      lp.connect(swell);
      swell.connect(ambBus);
      src.start();
      lfo.start();

      const air = ctx.createBufferSource();
      air.buffer = noiseBuf;
      air.loop = true;
      air.playbackRate.value = 1.43;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 1400;
      bp.Q.value = 0.4;
      const airGain = ctx.createGain();
      airGain.gain.value = 0.08;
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
      delay = 0, slideTo = null, dest = sfxBus, pan = 0, filter = null, detune = 0
    } = opts;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (detune) osc.detune.setValueAtTime(detune, t0);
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
    tone({ freq, type: "sine", dur, vol, attack: 0.009, delay, dest, pan });
    tone({ freq: freq * 2, type: "triangle", dur: dur * 0.55, vol: vol * 0.22, attack: 0.005, delay, dest, pan });
    tone({ freq: freq * 3.01, type: "sine", dur: dur * 0.3, vol: vol * 0.09, attack: 0.004, delay, dest, pan });
  }

  /* ---------- BGM 스케줄러 ---------- */
  function scheduleStep(s, time) {
    const chordIdx = Math.floor(s / 8) % 4;
    const chord = CHORDS[chordIdx];
    const pos = s % 8;
    const melodyBar = Math.floor(s / 8) % MELODY.length;
    const delay = Math.max(0, time - ctx.currentTime);
    const activeBoost = state.calm ? 0.65 : 0.8 + state.intensity * 0.45;

    if (pos === 0) {
      // 아날로그 디튠 슈퍼패드
      chord.notes.forEach((f, i) => {
        const pan = (i - 1.5) * 0.28;
        const vol = (state.calm ? 0.028 : 0.04) * activeBoost;
        tone({
          freq: f, type: i % 2 ? "triangle" : "sine",
          dur: STEP_DUR * 8 * 0.98, vol, attack: 0.85, delay: delay + i * 0.014, dest: musicBus, pan,
          detune: i % 2 ? 6 : -6, filter: { type: "lowpass", freq: 1450 + state.intensity * 450, q: 0.5 }
        });
      });
      tone({ freq: chord.root, type: "triangle", dur: STEP_DUR * 3.2, vol: 0.072, attack: 0.04, delay, dest: musicBus });
      tone({ freq: chord.root * 2, type: "sine", dur: STEP_DUR * 2.0, vol: 0.03, attack: 0.05, delay: delay + STEP_DUR * 4, dest: musicBus });
    }
    if (pos === 4) {
      tone({ freq: chord.root * 1.5, type: "triangle", dur: STEP_DUR * 1.8, vol: 0.04, attack: 0.05, delay, dest: musicBus });
    }

    // 크리스탈 하프 멜로디
    const deg = MELODY[melodyBar][pos];
    if (deg >= 0) {
      const skip = (state.calm && pos % 2 === 1) || (!state.calm && Math.random() < 0.07);
      if (!skip) {
        const scaled = Math.round(deg / 5 * (SCALE.length - 1));
        const freq = SCALE[clamp(scaled, 0, SCALE.length - 1)];
        bell(freq, delay, (state.calm ? 0.034 : 0.046) * activeBoost, 0.95, ((pos % 4) - 1.5) * 0.24);
      }
    }

    // 퍼커션 & 아르페지오 레이어 (플레이 중 강도 연동)
    if (!state.calm) {
      if (pos % 2 === 1) {
        noise({ dur: 0.042, vol: 0.014 * activeBoost, delay, type: "highpass", freq: 5200, q: 0.6, dest: musicBus });
      }
      if (pos === 2 || pos === 6) {
        tone({ freq: 860 + (pos === 6 ? 80 : 0), type: "sine", dur: 0.05, vol: 0.016 * activeBoost, delay, dest: musicBus });
      }
      if (state.intensity > 0.6 && (pos === 1 || pos === 5)) {
        const harpNote = chord.notes[(pos + chordIdx) % chord.notes.length] * 2;
        bell(harpNote, delay, 0.018, 0.5, pos === 1 ? -0.35 : 0.35);
      }
    }

    if ((s % 64 === 29 || s % 64 === 61) && !state.calm) {
      [0, 2, 4, 5].forEach((d, i) => {
        tone({ freq: SCALE[d] * 2, type: "sine", dur: 0.6, vol: 0.018, delay: delay + i * 0.085, dest: musicBus, pan: 0.3 });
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
    if (!state.sfx || !ctx) return;
    const combo = clamp(Number(opts.combo) || 1, 1, 8);
    const pitch = 1 + (combo - 1) * 0.045;
    switch (name) {
      case "click":
        tone({ freq: 640, slideTo: 820, type: "triangle", dur: 0.055, vol: 0.06 });
        break;
      case "hover":
        tone({ freq: 880, type: "sine", dur: 0.035, vol: 0.025 });
        break;
      case "grab":
        tone({ freq: 420, slideTo: 660, type: "sine", dur: 0.075, vol: 0.08 });
        break;
      case "pop":
      case "place":
        tone({ freq: 390 * pitch, slideTo: 780 * pitch, type: "sine", dur: 0.1, vol: 0.13 });
        tone({ freq: 960 * pitch, type: "triangle", dur: 0.07, vol: 0.05, delay: 0.025 });
        break;
      case "count": {
        const idx = clamp((Number(opts.step) || 1) - 1, 0, COUNT_NOTES.length - 1);
        const f = COUNT_NOTES[idx];
        bell(f, 0, 0.085, 0.42, 0, sfxBus);
        break;
      }
      case "note": {
        const idx = clamp(Number(opts.idx) || 0, 0, SCALE.length - 1);
        bell(SCALE[idx], 0, 0.09, 0.52, (idx - 2.5) * 0.14, sfxBus);
        break;
      }
      case "remove":
        tone({ freq: 620, slideTo: 300, type: "sine", dur: 0.1, vol: 0.09 });
        break;
      case "drop":
        tone({ freq: 300, slideTo: 170, type: "sine", dur: 0.12, vol: 0.11 });
        noise({ dur: 0.06, vol: 0.04, freq: 900 });
        break;
      case "clamOpen":
        [523.25, 659.25, 783.99].forEach((f, i) => bell(f, i * 0.045, 0.055, 0.45, (i - 1) * 0.2, sfxBus));
        break;
      case "clamClose":
      case "peek":
        noise({ dur: 0.22, vol: 0.05, freq: 720, to: 2400, q: 0.9 });
        tone({ freq: 520, slideTo: 920, type: "sine", dur: 0.16, vol: 0.05 });
        break;
      case "pour":
        noise({ dur: 0.45, vol: 0.065, freq: 650, to: 1950, q: 1.6 });
        tone({ freq: 320, slideTo: 640, type: "sine", dur: 0.42, vol: 0.06 });
        break;
      case "scaleTilt":
        tone({ freq: 240, slideTo: 180, type: "triangle", dur: 0.16, vol: 0.09 });
        tone({ freq: 360, slideTo: 310, type: "sine", dur: 0.14, vol: 0.05, delay: 0.04 });
        break;
      case "balance":
        bell(659.25, 0, 0.08, 0.55, -0.2, sfxBus);
        bell(987.77, 0.06, 0.085, 0.7, 0.2, sfxBus);
        break;
      case "weld":
        tone({ freq: 440, slideTo: 1180, type: "triangle", dur: 0.14, vol: 0.085 });
        bell(1046.5, 0.06, 0.07, 0.5, 0, sfxBus);
        noise({ dur: 0.14, vol: 0.04, freq: 3200, to: 6500 });
        break;
      case "flip":
        tone({ freq: 700, slideTo: 1100, type: "triangle", dur: 0.07, vol: 0.06 });
        break;
      case "tick":
        tone({ freq: 1200, type: "sine", dur: 0.03, vol: 0.035 });
        break;
      case "combo":
        [523.25, 659.25, 783.99].forEach((f, i) => bell(f * pitch, i * 0.04, 0.07, 0.45, 0, sfxBus));
        break;
      case "correct":
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
          bell(f * pitch, i * 0.06, 0.09, 0.55, (i - 1.5) * 0.12, sfxBus);
        });
        noise({ dur: 0.3, vol: 0.035, freq: 4200, to: 7800, q: 0.8, delay: 0.06 });
        break;
      case "wrong":
        tone({ freq: 320, type: "triangle", dur: 0.16, vol: 0.072, slideTo: 280 });
        tone({ freq: 248, type: "sine", dur: 0.22, vol: 0.06, delay: 0.12, slideTo: 215 });
        break;
      case "star":
        bell(1046.5, 0, 0.07, 0.7, 0, sfxBus);
        bell(1318.5, 0.08, 0.055, 0.8, 0, sfxBus);
        break;
      case "firework":
        tone({ freq: 380, slideTo: 1280, type: "sine", dur: 0.28, vol: 0.045 });
        noise({ dur: 0.36, vol: 0.05, freq: 2400, to: 7600, q: 0.7, delay: 0.25 });
        bell(1318.5, 0.26, 0.06, 0.6, 0, sfxBus);
        break;
      case "levelUp":
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
          bell(f, i * 0.075, 0.075, 0.7, (i - 2) * 0.15, sfxBus);
        });
        noise({ dur: 0.4, vol: 0.035, freq: 3000, to: 8000, q: 0.6, delay: 0.1 });
        break;
      case "win":
        [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((f, i) => {
          bell(f, i * 0.1, 0.09, 0.9, (i - 2.5) * 0.14, sfxBus);
        });
        [261.63, 329.63, 391.99, 523.25].forEach((f, i) => {
          tone({ freq: f, type: "triangle", dur: 1.6, vol: 0.048, attack: 0.05, delay: 0.64, dest: sfxBus, pan: (i - 1.5) * 0.25 });
        });
        noise({ dur: 0.75, vol: 0.055, freq: 2500, to: 9200, q: 0.6, delay: 0.55 });
        bell(2093, 0.7, 0.055, 1.35, 0, sfxBus);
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
    const base = 0.6;
    const now = ctx.currentTime;
    musicBus.gain.cancelScheduledValues(now);
    musicBus.gain.setTargetAtTime(base * 0.4, now, 0.08);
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
    if (ctx && ambBus) ambBus.gain.setTargetAtTime(state.calm ? 0.14 : 0.28, ctx.currentTime, 0.4);
  }
  function setSlow(v) { state.slow = Boolean(v); }
  function setIntensity(v) { state.intensity = clamp(Number(v) || 0.4, 0.2, 1); }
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
    setMusic, setSfx, setVoice, setCalm, setSlow, setIntensity, getState
  };
})();
