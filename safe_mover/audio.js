"use strict";

/* ============================================================
   AAA 마스터 오디오 엔진 (WebAudio 컴프레서 · 공간 리버브 · 스테레오 패닝)
   + 동적 스테이지별 신스 BGM 시퀀서 + 한국어 TTS 덕킹(Ducking)
   ============================================================ */
window.SafeMoverAudio = (() => {
  let sfxOn = true;
  let voiceOn = true;
  let bgmOn = false;
  let slowMode = false;
  let stageIdx = 0;

  let AC = null;
  let masterComp = null;
  let masterGain = null;
  let bgmBus = null;
  let reverbSend = null;
  let bgmTimer = null;
  let bgmStep = 0;
  let duckTimeout = null;

  const STAGE_SCALES = [
    [261.63, 293.66, 329.63, 392.00, 440.00, 523.25], // 1. 새싹 꽃길 (C Major Pentatonic)
    [293.66, 329.63, 349.23, 440.00, 523.25, 587.33], // 2. 빗방울 (D Dorian)
    [261.63, 329.63, 392.00, 440.00, 493.88, 587.33], // 3. 낙엽 공원 (C Maj9)
    [329.63, 392.00, 440.00, 493.88, 587.33, 659.25], // 4. 설원 남극 (E Minor Pentatonic)
    [293.66, 311.13, 392.00, 440.00, 466.16, 587.33], // 5. 사막 협곡 (D Phrygian)
    [246.94, 293.66, 369.99, 440.00, 493.88, 587.33], // 6. 네온 사이버 (B Minor)
    [261.63, 329.63, 392.00, 493.88, 523.25, 659.25], // 7. 해변 파도 (C Maj7)
    [349.23, 440.00, 523.25, 587.33, 659.25, 783.99], // 8. 무지개 축제 (F Lydian)
    [293.66, 349.23, 440.00, 523.25, 587.33, 659.25], // 9. 반딧불 숲 (D Minor9)
    [392.00, 493.88, 587.33, 659.25, 739.99, 783.99], // 10. 구름 다리 (G Maj7)
    [220.00, 261.63, 329.63, 392.00, 440.00, 493.88], // 11. 산호 터널 (A Minor9)
    [261.63, 311.13, 392.00, 466.16, 523.25, 622.25]  // 12. 우주 보스 (C Minor Heroic)
  ];

  function getAC() {
    if (!AC) {
      try {
        AC = new (window.AudioContext || window.webkitAudioContext)();
        masterComp = AC.createDynamicsCompressor();
        masterComp.threshold.value = -16;
        masterComp.knee.value = 18;
        masterComp.ratio.value = 4.5;
        masterComp.attack.value = 0.004;
        masterComp.release.value = 0.16;

        masterGain = AC.createGain();
        masterGain.gain.value = 0.92;

        bgmBus = AC.createGain();
        bgmBus.gain.value = 0.24;

        // 따뜻한 스테레오 공간 리버브 버스 (Feedback Delay Network)
        const delayL = AC.createDelay(0.5);
        const delayR = AC.createDelay(0.5);
        delayL.delayTime.value = 0.085;
        delayR.delayTime.value = 0.125;

        const rvFilter = AC.createBiquadFilter();
        rvFilter.type = "lowpass";
        rvFilter.frequency.value = 2100;

        const rvGain = AC.createGain();
        rvGain.gain.value = 0.26;

        const fb = AC.createGain();
        fb.gain.value = 0.22;

        reverbSend = AC.createGain();
        reverbSend.gain.value = 0.35;

        reverbSend.connect(delayL);
        reverbSend.connect(delayR);
        delayL.connect(rvFilter);
        delayR.connect(rvFilter);
        rvFilter.connect(fb);
        fb.connect(delayL);
        rvFilter.connect(rvGain);
        rvGain.connect(masterComp);

        bgmBus.connect(masterComp);
        masterComp.connect(masterGain);
        masterGain.connect(AC.destination);
      } catch (_) {}
    }
    if (AC && AC.state === "suspended") {
      AC.resume().catch(() => {});
    }
    return AC;
  }

  function routeNode(c, node, pan = 0, useReverb = true, targetBus = null) {
    const dest = targetBus || masterComp || c.destination;
    if (typeof c.createStereoPanner === "function" && Math.abs(pan) > 0.02) {
      const panner = c.createStereoPanner();
      panner.pan.value = Math.max(-0.8, Math.min(0.8, pan));
      node.connect(panner);
      panner.connect(dest);
      if (useReverb && reverbSend) panner.connect(reverbSend);
    } else {
      node.connect(dest);
      if (useReverb && reverbSend) node.connect(reverbSend);
    }
  }

  function volScale(v) {
    return (v || 0.18) * (slowMode ? 0.72 : 1.0);
  }

  function safeType(type) {
    if (slowMode && (type === "sawtooth" || type === "square")) return "triangle";
    return type || "sine";
  }

  function tone(f0, f1, dur, type, vol, delay = 0, pan = 0, useReverb = true) {
    if (!sfxOn) return;
    try {
      const c = getAC();
      if (!c) return;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = safeType(type);
      const t = c.currentTime + delay;
      o.frequency.setValueAtTime(Math.max(30, f0), t);
      if (f1 && f1 !== f0) {
        o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
      }
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(volScale(vol), t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g);
      routeNode(c, g, pan, useReverb);
      o.start(t);
      o.stop(t + dur + 0.03);
    } catch (_) {}
  }

  function filteredTone(f0, f1, dur, type, vol, cutoff, delay = 0, pan = 0) {
    if (!sfxOn) return;
    try {
      const c = getAC();
      if (!c) return;
      const o = c.createOscillator();
      const flt = c.createBiquadFilter();
      const g = c.createGain();
      o.type = safeType(type);
      flt.type = "lowpass";
      flt.Q.value = 1.6;
      const t = c.currentTime + delay;
      flt.frequency.setValueAtTime(slowMode ? Math.min(cutoff || 700, 650) : (cutoff || 800), t);
      flt.frequency.exponentialRampToValueAtTime(160, t + dur);
      o.frequency.setValueAtTime(Math.max(40, f0), t);
      o.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(volScale(vol || 0.14), t + 0.014);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(flt);
      flt.connect(g);
      routeNode(c, g, pan, true);
      o.start(t);
      o.stop(t + dur + 0.03);
    } catch (_) {}
  }

  function noiseBurst(dur, vol, cutoff, delay = 0, pan = 0) {
    if (!sfxOn) return;
    try {
      const c = getAC();
      if (!c) return;
      const len = Math.max(1, Math.floor(c.sampleRate * dur));
      const buf = c.createBuffer(1, len, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.4);
      const src = c.createBufferSource();
      src.buffer = buf;
      const flt = c.createBiquadFilter();
      flt.type = "bandpass";
      flt.frequency.value = cutoff || 1200;
      flt.Q.value = 1.1;
      const g = c.createGain();
      const t = c.currentTime + delay;
      g.gain.setValueAtTime(volScale(vol || 0.07), t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(flt);
      flt.connect(g);
      routeNode(c, g, pan, false);
      src.start(t);
    } catch (_) {}
  }

  function duckBgm(ms = 1400) {
    if (!bgmBus || !AC) return;
    try {
      const t = AC.currentTime;
      bgmBus.gain.cancelScheduledValues(t);
      bgmBus.gain.setTargetAtTime(0.07, t, 0.06);
      clearTimeout(duckTimeout);
      duckTimeout = setTimeout(() => {
        if (bgmBus && AC) {
          bgmBus.gain.setTargetAtTime(0.24, AC.currentTime, 0.25);
        }
      }, ms);
    } catch (_) {}
  }

  function playBgmTick() {
    if (!bgmOn) return;
    const c = getAC();
    if (!c || c.state !== "running") return;
    const scale = STAGE_SCALES[stageIdx % STAGE_SCALES.length];
    const t = c.currentTime;

    // 1) 부드러운 베이스 노트 (4박마다)
    if (bgmStep % 4 === 0) {
      const root = scale[(Math.floor(bgmStep / 8)) % 3] * 0.5;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(root, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.14, t + 0.06);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.72);
      o.connect(g);
      g.connect(bgmBus);
      o.start(t);
      o.stop(t + 0.76);
    }

    // 2) 경쾌한 멜로디 플럭 / 마림바 아르페지오
    const pattern = [0, 2, 4, 2, 3, 5, 4, 1];
    const note = scale[pattern[bgmStep % pattern.length]];
    const o2 = c.createOscillator();
    const g2 = c.createGain();
    o2.type = slowMode ? "sine" : "triangle";
    o2.frequency.setValueAtTime(note, t);
    g2.gain.setValueAtTime(0.0001, t);
    g2.gain.linearRampToValueAtTime(0.085, t + 0.015);
    g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
    o2.connect(g2);
    routeNode(c, g2, ((bgmStep % 4) - 1.5) * 0.18, true, bgmBus);
    o2.start(t);
    o2.stop(t + 0.32);

    // 3) 보스전(12단계) 또는 빠른 코스용 가벼운 셰이커 펄스
    if (!slowMode && bgmStep % 2 === 1) {
      const len = Math.floor(c.sampleRate * 0.035);
      const buf = c.createBuffer(1, len, c.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = c.createBufferSource();
      src.buffer = buf;
      const flt = c.createBiquadFilter();
      flt.type = "highpass";
      flt.frequency.value = 4200;
      const g3 = c.createGain();
      g3.gain.setValueAtTime(0.025, t);
      g3.gain.exponentialRampToValueAtTime(0.0001, t + 0.035);
      src.connect(flt);
      flt.connect(g3);
      g3.connect(bgmBus);
      src.start(t);
    }

    bgmStep++;
  }

  function startBgm() {
    bgmOn = true;
    getAC();
    clearInterval(bgmTimer);
    const interval = slowMode ? 360 : 250;
    bgmTimer = setInterval(playBgmTick, interval);
  }

  function stopBgm() {
    bgmOn = false;
    clearInterval(bgmTimer);
    bgmTimer = null;
  }

  function speak(text) {
    try {
      if (!voiceOn || !text) return;
      if (bgmOn) duckBgm(Math.min(2600, Math.max(900, text.length * 110)));
      const rate = slowMode ? 0.88 : 0.98;
      if (window.D1Bridge && typeof window.D1Bridge.speakText === "function") {
        window.D1Bridge.speakText(text, rate, 1.06);
        return;
      }
      if (!("speechSynthesis" in window)) return;
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "ko-KR";
      u.rate = rate;
      u.pitch = 1.06;
      speechSynthesis.speak(u);
    } catch (_) {}
  }

  return {
    isOn() { return sfxOn; },
    isVoiceOn() { return voiceOn; },
    isBgmOn() { return bgmOn; },
    setSlow(v) {
      slowMode = Boolean(v);
      if (bgmOn) startBgm();
    },
    setBgmStage(idx) {
      stageIdx = Math.max(0, Number(idx) || 0);
    },
    setVoice(v) {
      voiceOn = Boolean(v);
      if (!voiceOn) { try { speechSynthesis.cancel(); } catch (_) {} }
      return voiceOn;
    },
    setSfx(v) {
      sfxOn = Boolean(v);
      return sfxOn;
    },
    toggle() {
      sfxOn = !sfxOn;
      if (sfxOn) this.tap();
      return sfxOn;
    },
    toggleSfx() {
      return this.toggle();
    },
    toggleVoice() {
      voiceOn = !voiceOn;
      if (voiceOn) this.tap();
      else { try { speechSynthesis.cancel(); } catch (_) {} }
      return voiceOn;
    },
    toggleBgm() {
      if (bgmOn) stopBgm();
      else startBgm();
      return bgmOn;
    },
    speak,
    tone,
    step(n, pan = 0) {
      tone(n % 2 ? 290 : 230, n % 2 ? 410 : 320, 0.055, "triangle", 0.055, 0, pan, false);
      noiseBurst(0.028, 0.018, 950, 0, pan);
    },
    lane(pan = 0) {
      tone(340, 740, 0.11, "sine", 0.13, 0, pan);
      tone(510, 1080, 0.09, "triangle", 0.065, 0.018, pan);
      noiseBurst(0.065, 0.035, 1900, 0, pan);
    },
    spawnCorrect(pan = 0) {
      tone(784, 1046.5, 0.10, "sine", 0.045, 0, pan);
      tone(1174.66, 1396.91, 0.12, "triangle", 0.038, 0.045, pan);
    },
    collect(word, comboN, pan = 0) {
      const pitchShift = 1 + Math.min(8, Math.max(0, (comboN || 1) - 1)) * 0.045;
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
        const freq = f * pitchShift;
        tone(freq, freq * 1.025, 0.18, i >= 3 ? "sine" : "triangle", 0.14 - i * 0.012, i * 0.035, pan);
      });
      if (word) {
        setTimeout(() => speak(word), 150);
      }
    },
    powerup(pan = 0) {
      [587.33, 739.99, 880, 1174.66, 1479.98].forEach((f, i) => {
        tone(f, f * 1.06, 0.15, "sine", 0.13, i * 0.04, pan);
      });
    },
    jump(pan = 0) {
      tone(280, 920, 0.22, "sine", 0.15, 0, pan);
      tone(440, 1180, 0.18, "triangle", 0.09, 0.03, pan);
      noiseBurst(0.09, 0.04, 2200, 0.02, pan);
    },
    splash(pan = 0) {
      noiseBurst(0.18, 0.11, 1650, 0, pan);
      tone(520, 260, 0.16, "sine", 0.11, 0, pan);
    },
    shieldBlock(pan = 0) {
      tone(660, 990, 0.16, "triangle", 0.15, 0, pan);
      tone(990, 1480, 0.20, "sine", 0.13, 0.05, pan);
    },
    dodge(pan = 0) {
      tone(784, 1046.5, 0.10, "sine", 0.09, 0, pan);
    },
    wrongTap(pan = 0) {
      tone(392, 311, 0.18, "sine", 0.09, 0, pan);
      tone(330, 262, 0.18, "triangle", 0.075, 0.07, pan);
    },
    hit(pan = 0) {
      filteredTone(380, 115, 0.28, "triangle", 0.16, 540, 0, pan);
      tone(185, 110, 0.24, "sine", 0.14, 0, pan);
      noiseBurst(0.12, 0.06, 650, 0, pan);
    },
    clear() {
      [523.25, 659.25, 783.99, 987.77, 1046.5].forEach((f, i) => {
        tone(f, f * 1.01, 0.24, "triangle", 0.15, i * 0.085, (i - 2) * 0.15);
      });
    },
    warp(pan = 0) {
      tone(320, 1340, 0.25, "sine", 0.15, 0, pan);
      tone(640, 240, 0.22, "triangle", 0.11, 0.05, -pan);
      noiseBurst(0.15, 0.07, 2400, 0, pan);
    },
    flip() {
      tone(440, 220, 0.16, "sawtooth", 0.10);
      tone(220, 660, 0.22, "triangle", 0.13, 0.1);
    },
    fever() {
      [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((f, i) => {
        tone(f, f * 1.05, 0.18, "triangle", 0.14, i * 0.042, (i - 2.5) * 0.14);
      });
    },
    rail(pan = 0) {
      tone(740, 1020, 0.12, "triangle", 0.11, 0, pan);
      noiseBurst(0.08, 0.045, 2900, 0.02, pan);
    },
    conveyor(pan = 0) {
      tone(280, 420, 0.12, "sine", 0.10, 0, pan);
      tone(420, 560, 0.1, "triangle", 0.08, 0.04, pan);
    },
    laserWarn() {
      tone(880, 660, 0.12, "square", 0.075);
    },
    laserBlast() {
      filteredTone(540, 110, 0.3, "sawtooth", 0.14, 1200);
      noiseBurst(0.22, 0.09, 1400);
    },
    bossHit() {
      tone(130, 55, 0.32, "sine", 0.18);
      [440, 660, 880, 1174.66].forEach((f, i) => {
        tone(f, f * 1.08, 0.16, "triangle", 0.14, i * 0.032);
      });
    },
    fanfare() {
      [392.0, 523.25, 659.25, 783.99, 987.77, 1046.5, 1318.5, 1567.98].forEach((f, i) => {
        tone(f, f, 0.30, i % 2 ? "sine" : "triangle", 0.14, i * 0.08, (i - 3.5) * 0.12);
      });
    },
    tap() { tone(520, 780, 0.07, "sine", 0.11); }
  };
})();
