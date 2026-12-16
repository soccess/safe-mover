"use strict";

/* ============================================================
   수빛 항구 — 시네마틱 캔버스 배경 & 파티클 FX 엔진
   - 황혼 하늘·오로라·달·별똥별·섬 실루엣·회전 등대 불빛
   - 다층 파도·수면 반사·흔들리는 돛배·반딧불·랜턴
   - 별가루 버스트·링·컨페티·점수 팝업·화면 플래시/셰이크
   - 저자극(calm) 모드 & prefers-reduced-motion 지원
   ============================================================ */
window.HarborScene = (() => {
  let cv = null;
  let ctx = null;
  let W = 0, H = 0, dpr = 1, horizonY = 0;
  let lastTs = 0, elapsed = 0, rafId = 0;
  let calm = false;
  let reduced = false;
  let ready = false;

  let skyGrad = null, seaGrad = null, moonHalo = null, horizonGlow = null;
  let stars = [], crossStars = [], motes = [], islandSeeds = [];
  let shooting = null, nextShooting = 4;

  const fx = {
    particles: [], rings: [], popups: [], confetti: [],
    flashAlpha: 0, flashColor: "#ffffff", shake: 0
  };

  const BEAM_COLORS = ["#ffe9a8", "#ffd166", "#fff6d8"];

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  function init(canvasEl) {
    cv = canvasEl;
    if (!cv) return;
    ctx = cv.getContext("2d");
    try {
      reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch (_) { reduced = false; }
    resize();
    window.addEventListener("resize", resize, { passive: true });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stop();
      else start();
    });
    ready = true;
    start();
  }

  function resize() {
    if (!cv) return;
    W = Math.max(320, window.innerWidth || 1024);
    H = Math.max(320, window.innerHeight || 768);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.floor(W * dpr);
    cv.height = Math.floor(H * dpr);
    cv.style.width = W + "px";
    cv.style.height = H + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    horizonY = H * (H > W * 1.15 ? 0.58 : 0.61);

    skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY + 10);
    skyGrad.addColorStop(0, "#040920");
    skyGrad.addColorStop(0.28, "#0d1742");
    skyGrad.addColorStop(0.55, "#291c5f");
    skyGrad.addColorStop(0.78, "#5e3479");
    skyGrad.addColorStop(0.92, "#c26b73");
    skyGrad.addColorStop(1, "#ffb067");

    seaGrad = ctx.createLinearGradient(0, horizonY, 0, H);
    seaGrad.addColorStop(0, "#1c506d");
    seaGrad.addColorStop(0.22, "#10365a");
    seaGrad.addColorStop(0.62, "#092343");
    seaGrad.addColorStop(1, "#041126");

    const mx = W * 0.24, my = H * 0.17, mr = Math.min(W, H) * 0.075;
    moonHalo = ctx.createRadialGradient(mx, my, mr * 0.35, mx, my, mr * 6.2);
    moonHalo.addColorStop(0, "rgba(255,236,192,0.5)");
    moonHalo.addColorStop(0.25, "rgba(190,210,255,0.16)");
    moonHalo.addColorStop(1, "rgba(120,150,255,0)");

    const lx = lighthouseX();
    horizonGlow = ctx.createRadialGradient(lx, horizonY, 4, lx, horizonY, W * 0.62);
    horizonGlow.addColorStop(0, "rgba(255,196,120,0.34)");
    horizonGlow.addColorStop(0.4, "rgba(255,150,130,0.12)");
    horizonGlow.addColorStop(1, "rgba(255,150,130,0)");

    // 별
    const starCount = clamp(Math.floor((W * H) / 8200), 60, 220);
    stars = [];
    for (let i = 0; i < starCount; i++) {
      stars.push({
        x: Math.random() * W,
        y: Math.random() * horizonY * 0.86,
        r: rand(0.45, 1.7),
        phase: Math.random() * Math.PI * 2,
        speed: rand(0.6, 2.0),
        tint: Math.random() < 0.22 ? "#ffe6b0" : Math.random() < 0.4 ? "#bfe3ff" : "#ffffff"
      });
    }
    crossStars = [];
    for (let i = 0; i < 7; i++) {
      crossStars.push({
        x: rand(W * 0.04, W * 0.96),
        y: rand(H * 0.03, horizonY * 0.62),
        r: rand(4, 8),
        phase: Math.random() * Math.PI * 2,
        speed: rand(0.8, 1.7)
      });
    }

    // 반딧불 / 별가루
    const moteCount = W < 620 ? 14 : 28;
    motes = [];
    for (let i = 0; i < moteCount; i++) {
      motes.push({
        x: Math.random() * W,
        y: rand(horizonY * 0.6, H),
        r: rand(1.2, 3.2),
        phase: Math.random() * Math.PI * 2,
        speed: rand(0.35, 0.9),
        drift: rand(6, 22),
        hue: Math.random() < 0.3 ? "255,214,140" : "150,236,255"
      });
    }

    islandSeeds = [0, 1, 2].map((i) => ({
      x: i === 0 ? W * 0.08 : i === 1 ? W * 0.42 : W * 0.68,
      w: W * (i === 0 ? 0.3 : 0.24),
      h: H * (i === 0 ? 0.055 : 0.04),
      seed: 1.3 + i * 2.1
    }));
  }

  function lighthouseX() { return W * (W < 620 ? 0.82 : 0.855); }

  function start() {
    if (!ready || rafId) return;
    lastTs = 0;
    rafId = requestAnimationFrame(frame);
  }
  function stop() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
  }

  /* ---------- FX API ---------- */
  function ring(x, y, opts = {}) {
    fx.rings.push({
      x, y, r: opts.r || 8,
      maxR: opts.maxR || 82,
      life: 0, maxLife: opts.life || 0.5,
      color: opts.color || "#ffe08a",
      width: opts.width || 3
    });
  }

  function burst(x, y, opts = {}) {
    if (calm) {
      ring(x, y, { color: opts.colors ? opts.colors[0] : "#ffe08a", maxR: 46, life: 0.4 });
      return;
    }
    const colors = opts.colors || ["#ffe08a", "#5eead4", "#f0abfc", "#93c5fd", "#fda4af"];
    const count = clamp(Math.floor((opts.count || 18) * (calm ? 0.4 : 1)), 4, 70);
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = rand(60, (opts.speed || 280));
      fx.particles.push({
        x: x + rand(-6, 6),
        y: y + rand(-6, 6),
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - rand(30, 110),
        life: 0,
        maxLife: rand(0.55, 1.05),
        size: rand(2.4, (opts.size || 6.5)),
        color: pick(colors),
        shape: i % 4 === 0 ? "star" : i % 4 === 1 ? "spark" : "dot",
        rot: rand(0, Math.PI * 2),
        vr: rand(-5, 5),
        gravity: opts.gravity != null ? opts.gravity : 220
      });
    }
    ring(x, y, { color: colors[0], maxR: opts.ringR || 74, life: 0.42, width: 3 });
  }

  function burstAt(el, opts = {}) {
    if (!el || !el.getBoundingClientRect) return;
    const r = el.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top + r.height / 2, opts);
  }

  function burstAtClient(x, y, opts = {}) { burst(x, y, opts); }

  function confetti(count = 120) {
    if (calm) count = Math.min(count, 18);
    const colors = ["#ffe08a", "#5eead4", "#f0abfc", "#93c5fd", "#fda4af", "#fcd34d", "#86efac"];
    for (let i = 0; i < count; i++) {
      fx.confetti.push({
        x: rand(0, W),
        y: rand(-H * 0.3, -10),
        vx: rand(-50, 50),
        vy: rand(90, 230),
        w: rand(6, 12),
        h: rand(4, 8),
        rot: rand(0, Math.PI * 2),
        vr: rand(-6, 6),
        sway: rand(0, Math.PI * 2),
        color: pick(colors),
        life: 0,
        maxLife: rand(2.2, 3.6)
      });
    }
  }

  function popup(x, y, text, color = "#ffe08a", size = 26) {
    fx.popups.push({ x, y, text: String(text), color, size, life: 0, maxLife: 1.0 });
  }

  function flash(color = "#fff8e1", alpha = 0.22) {
    if (calm) return;
    fx.flashColor = color;
    fx.flashAlpha = Math.max(fx.flashAlpha, alpha);
  }

  function shake(amount = 7) {
    if (calm) return;
    fx.shake = Math.max(fx.shake, Math.min(amount, 14));
  }

  function celebrate() {
    flash("#ffe9b0", 0.2);
    confetti(calm ? 18 : 150);
    const pts = [[W * 0.2, H * 0.32], [W * 0.5, H * 0.24], [W * 0.8, H * 0.34], [W * 0.35, H * 0.55], [W * 0.68, H * 0.5]];
    pts.forEach(([x, y], i) => {
      setTimeout(() => { if (ready) burst(x, y, { count: calm ? 8 : 26, speed: calm ? 140 : 360, ringR: 110 }); }, i * 110);
    });
  }

  function setCalm(v) { calm = Boolean(v); }

  /* ---------- 그리기 헬퍼 ---------- */
  function drawStar(x, y, r, points, color, alpha = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    const stepA = Math.PI / points;
    for (let i = 0; i < points * 2; i++) {
      const rr = i % 2 === 0 ? r : r * 0.44;
      const a = i * stepA - Math.PI / 2;
      if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawSky(t) {
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, W, horizonY + 12);

    // 별
    for (const s of stars) {
      const tw = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));
      ctx.globalAlpha = tw;
      ctx.fillStyle = s.tint;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const s of crossStars) {
      const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));
      const r = s.r * (0.7 + 0.35 * tw);
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.strokeStyle = `rgba(255,244,210,${0.55 * tw})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(s.x - r, s.y); ctx.lineTo(s.x + r, s.y);
      ctx.moveTo(s.x, s.y - r); ctx.lineTo(s.x, s.y + r);
      ctx.stroke();
      ctx.fillStyle = `rgba(255,250,235,${0.9 * tw})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 1.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 별똥별
    if (!calm && !reduced) {
      if (!shooting && t > nextShooting) {
        shooting = {
          x: rand(W * 0.15, W * 0.85), y: rand(H * 0.06, horizonY * 0.4),
          vx: rand(-420, -280), vy: rand(150, 230), life: 0, maxLife: 1.1
        };
      }
      if (shooting) {
        shooting.life += 1 / 60;
        shooting.x += shooting.vx / 60;
        shooting.y += shooting.vy / 60;
        const a = 1 - shooting.life / shooting.maxLife;
        if (a <= 0) { shooting = null; nextShooting = t + rand(7, 15); }
        else {
          const g = ctx.createLinearGradient(shooting.x, shooting.y, shooting.x - shooting.vx * 0.12, shooting.y - shooting.vy * 0.12);
          g.addColorStop(0, `rgba(255,250,230,${0.9 * a})`);
          g.addColorStop(1, "rgba(255,250,230,0)");
          ctx.strokeStyle = g;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(shooting.x, shooting.y);
          ctx.lineTo(shooting.x - shooting.vx * 0.12, shooting.y - shooting.vy * 0.12);
          ctx.stroke();
        }
      }
    }

    // 오로라 리본
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const aBase = calm || reduced ? 0.05 : 0.11;
    const ribbons = [
      { y: horizonY * 0.24, amp: 26, len: 0.0042, sp: 0.22, col: "120,220,255", w: H * 0.14 },
      { y: horizonY * 0.36, amp: 34, len: 0.0031, sp: -0.16, col: "190,130,255", w: H * 0.12 },
      { y: horizonY * 0.16, amp: 20, len: 0.005, sp: 0.13, col: "110,255,214", w: H * 0.1 }
    ];
    for (const rb of ribbons) {
      const g = ctx.createLinearGradient(0, rb.y - rb.w, 0, rb.y + rb.w * 0.5);
      g.addColorStop(0, `rgba(${rb.col},0)`);
      g.addColorStop(0.45, `rgba(${rb.col},${aBase})`);
      g.addColorStop(1, `rgba(${rb.col},0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      for (let x = -20; x <= W + 20; x += 24) {
        const y = rb.y + Math.sin(x * rb.len + t * rb.sp) * rb.amp + Math.sin(x * rb.len * 2.3 + t * 0.4) * rb.amp * 0.35;
        if (x === -20) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      for (let x = W + 20; x >= -20; x -= 24) {
        const y = rb.y + rb.w * 0.55 + Math.sin(x * rb.len * 0.8 - t * rb.sp) * rb.amp * 0.7;
        ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 달
    const mx = W * 0.24, my = H * 0.17, mr = Math.min(W, H) * 0.075;
    ctx.fillStyle = moonHalo;
    ctx.beginPath();
    ctx.arc(mx, my, mr * 6.2, 0, Math.PI * 2);
    ctx.fill();
    const mg = ctx.createRadialGradient(mx - mr * 0.3, my - mr * 0.35, mr * 0.1, mx, my, mr);
    mg.addColorStop(0, "#fffdf2");
    mg.addColorStop(0.55, "#ffeec2");
    mg.addColorStop(1, "#f3cf92");
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(190,150,100,0.22)";
    [[-0.28, -0.15, 0.2], [0.22, 0.12, 0.16], [-0.05, 0.34, 0.12], [0.3, -0.32, 0.1]].forEach(([ox, oy, rr]) => {
      ctx.beginPath();
      ctx.arc(mx + ox * mr, my + oy * mr, rr * mr, 0, Math.PI * 2);
      ctx.fill();
    });

    // 지평선 온기
    ctx.fillStyle = horizonGlow;
    ctx.fillRect(0, horizonY - W * 0.4, W, W * 0.4 + 30);
  }

  function drawIsland(isl, t) {
    const { x, w, h, seed } = isl;
    ctx.save();
    ctx.fillStyle = "rgba(18,16,52,0.92)";
    ctx.beginPath();
    ctx.moveTo(x - w / 2, horizonY + 8);
    for (let i = 0; i <= 16; i++) {
      const k = i / 16;
      const px = x - w / 2 + w * k;
      const hill = Math.pow(Math.sin(k * Math.PI), 0.8) * (0.7 + 0.3 * Math.sin(k * 9 + seed));
      const py = horizonY + 4 - h * hill;
      ctx.lineTo(px, py);
    }
    ctx.lineTo(x + w / 2, horizonY + 10);
    ctx.closePath();
    ctx.fill();
    // 야자수 실루엣 1~2그루
    const px = x + Math.sin(seed) * w * 0.18;
    const py = horizonY - h * 0.68;
    ctx.strokeStyle = "rgba(12,10,38,0.95)";
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(px, py + h * 0.55);
    ctx.quadraticCurveTo(px + 5, py + h * 0.15, px + 2, py - h * 0.25);
    ctx.stroke();
    const sway = Math.sin(t * 0.7 + seed) * 1.5;
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI * 0.92 + i * 0.46 + Math.PI * 0.08;
      const fx2 = px + 2 + Math.cos(a) * 15;
      const fy2 = py - h * 0.25 + Math.sin(a) * 8 + sway;
      ctx.beginPath();
      ctx.moveTo(px + 2, py - h * 0.25);
      ctx.quadraticCurveTo((px + 2 + fx2) / 2, fy2 - 6, fx2, fy2 + 5);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawLighthouse(t) {
    const lx = lighthouseX();
    const lh = clamp(H * 0.2, 106, 196);
    const baseY = horizonY - 2;
    const topY = baseY - lh;
    const lampY = topY - 14;

    // 등대가 선 바위 절벽
    ctx.save();
    const rockGrad = ctx.createLinearGradient(lx - 90, 0, lx + 90, 0);
    rockGrad.addColorStop(0, "#0b1230");
    rockGrad.addColorStop(0.55, "#111a3c");
    rockGrad.addColorStop(1, "#080d24");
    ctx.fillStyle = rockGrad;
    ctx.beginPath();
    ctx.moveTo(lx - 132, horizonY + 18);
    ctx.quadraticCurveTo(lx - 78, horizonY + 4, lx - 62, horizonY - 18);
    ctx.quadraticCurveTo(lx - 46, horizonY - 34, lx - 30, horizonY - 6);
    ctx.lineTo(lx + 36, horizonY - 6);
    ctx.quadraticCurveTo(lx + 58, horizonY - 22, lx + 82, horizonY - 2);
    ctx.quadraticCurveTo(lx + 112, horizonY + 2, lx + 136, horizonY + 18);
    ctx.closePath();
    ctx.fill();

    // 회전하는 불빛 빔 (뒤쪽)
    const sweep = Math.sin(t * 0.55);
    const angle = sweep * 1.15;
    const beamLen = W * 0.7;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.translate(lx, lampY);
      ctx.rotate(dir === 1 ? angle * 0.28 : Math.PI + angle * 0.28);
      const bgGrad = ctx.createLinearGradient(0, 0, beamLen, 0);
      const strength = dir === 1 ? 0.2 + sweep * 0.07 : 0.14 - sweep * 0.04;
      bgGrad.addColorStop(0, `rgba(255,235,175,${Math.max(0.04, strength)})`);
      bgGrad.addColorStop(0.35, `rgba(255,225,150,${Math.max(0.015, strength * 0.3)})`);
      bgGrad.addColorStop(1, "rgba(255,220,140,0)");
      ctx.fillStyle = bgGrad;
      ctx.beginPath();
      ctx.moveTo(0, -4);
      ctx.lineTo(beamLen, -beamLen * 0.1);
      ctx.lineTo(beamLen, beamLen * 0.1);
      ctx.lineTo(0, 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // 등대 탑신 (아래 넓고 위 좁은 원뿔대)
    const baseW = 19, topW = 12;
    ctx.beginPath();
    ctx.moveTo(lx - baseW, baseY);
    ctx.lineTo(lx - topW, topY);
    ctx.lineTo(lx + topW, topY);
    ctx.lineTo(lx + baseW, baseY);
    ctx.closePath();
    const towerGrad = ctx.createLinearGradient(lx - baseW, 0, lx + baseW, 0);
    towerGrad.addColorStop(0, "#d9c4b0");
    towerGrad.addColorStop(0.3, "#fff7ec");
    towerGrad.addColorStop(0.75, "#ffe9d2");
    towerGrad.addColorStop(1, "#b8947c");
    ctx.fillStyle = towerGrad;
    ctx.fill();
    // 붉은 띠 3줄
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(lx - baseW, baseY);
    ctx.lineTo(lx - topW, topY);
    ctx.lineTo(lx + topW, topY);
    ctx.lineTo(lx + baseW, baseY);
    ctx.closePath();
    ctx.clip();
    ctx.fillStyle = "#f47c6e";
    const bands = [[0.16, 0.28], [0.52, 0.65]];
    for (const [a, b] of bands) {
      const ya = baseY - lh * a, yb = baseY - lh * b;
      const wa = baseW - (baseW - topW) * a, wb = baseW - (baseW - topW) * b;
      ctx.beginPath();
      ctx.moveTo(lx - wa, ya);
      ctx.lineTo(lx - wb, yb);
      ctx.lineTo(lx + wb, yb);
      ctx.lineTo(lx + wa, ya);
      ctx.closePath();
      ctx.fill();
    }
    // 창문
    ctx.fillStyle = "#2a2144";
    ctx.beginPath();
    ctx.ellipse(lx, baseY - lh * 0.4, 2.6, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 전망대 난간 & 랜턴 룸
    ctx.fillStyle = "#1c2547";
    ctx.fillRect(lx - topW - 5, topY - 5, (topW + 5) * 2, 6);
    ctx.fillStyle = "#ffe9a8";
    ctx.fillRect(lx - 9, topY - 22, 18, 18);
    ctx.strokeStyle = "#2b2440";
    ctx.lineWidth = 2;
    ctx.strokeRect(lx - 9, topY - 22, 18, 18);
    ctx.beginPath();
    ctx.moveTo(lx - 3, topY - 22); ctx.lineTo(lx - 3, topY - 4);
    ctx.moveTo(lx + 3, topY - 22); ctx.lineTo(lx + 3, topY - 4);
    ctx.stroke();
    // 지붕
    ctx.fillStyle = "#e06262";
    ctx.beginPath();
    ctx.moveTo(lx - 13, topY - 22);
    ctx.lineTo(lx, topY - 38);
    ctx.lineTo(lx + 13, topY - 22);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ffd166";
    ctx.beginPath();
    ctx.arc(lx, topY - 39, 2.6, 0, Math.PI * 2);
    ctx.fill();

    // 램프 글로우
    const lampR = 46 + Math.sin(t * 1.7) * 5;
    const lg = ctx.createRadialGradient(lx, topY - 13, 2, lx, topY - 13, lampR);
    lg.addColorStop(0, "rgba(255,247,214,0.95)");
    lg.addColorStop(0.25, "rgba(255,226,150,0.5)");
    lg.addColorStop(1, "rgba(255,210,120,0)");
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(lx, topY - 13, lampR, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = "source-over";
    ctx.restore();
  }

  function drawSea(t) {
    // 바다 기본
    ctx.fillStyle = seaGrad;
    ctx.fillRect(0, horizonY, W, H - horizonY + 2);

    // 수평선 빛 번짐
    const hg = ctx.createLinearGradient(0, horizonY - 2, 0, horizonY + 26);
    hg.addColorStop(0, "rgba(255,186,120,0.34)");
    hg.addColorStop(1, "rgba(255,186,120,0)");
    ctx.fillStyle = hg;
    ctx.fillRect(0, horizonY - 2, W, 28);

    // 섬 실루엣 (바다 바로 위)
    islandSeeds.forEach((isl) => drawIsland(isl, t));

    // 다층 파도
    const layers = [
      { k: 0.02, amp: 2.4, len: 150, sp: 0.55, top: "rgba(42,104,130,0.92)", bot: "rgba(24,74,104,0.92)" },
      { k: 0.3, amp: 4.5, len: 200, sp: -0.42, top: "rgba(26,82,114,0.92)", bot: "rgba(14,50,82,0.94)" },
      { k: 0.58, amp: 7, len: 260, sp: 0.36, top: "rgba(18,58,92,0.94)", bot: "rgba(9,34,64,0.96)" },
      { k: 0.84, amp: 10, len: 320, sp: -0.28, top: "rgba(11,40,72,0.97)", bot: "rgba(4,18,42,0.99)" }
    ];
    for (let li = 0; li < layers.length; li++) {
      const L = layers[li];
      const baseY = horizonY + (H - horizonY) * (L.k + 0.02);
      const pts = [];
      for (let x = -30; x <= W + 30; x += 18) {
        const y = baseY
          + Math.sin((x / L.len) * Math.PI * 2 + t * L.sp + li * 1.9) * L.amp
          + Math.sin((x / (L.len * 0.47)) * Math.PI * 2 - t * L.sp * 0.7 + li) * L.amp * 0.42;
        pts.push([x, y]);
      }
      const g = ctx.createLinearGradient(0, baseY - L.amp * 2, 0, H);
      g.addColorStop(0, L.top);
      g.addColorStop(1, L.bot);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(-30, H + 5);
      for (const [x, y] of pts) ctx.lineTo(x, y);
      ctx.lineTo(W + 30, H + 5);
      ctx.closePath();
      ctx.fill();
      // 물결 하이라이트
      ctx.strokeStyle = `rgba(170,230,255,${0.1 + li * 0.025})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      pts.forEach(([x, y], i) => { if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
      ctx.stroke();
    }

    // 등대 & 달빛 수면 반사
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const lx = lighthouseX();
    const reflCols = ["rgba(255,224,150,", "rgba(255,196,130,", "rgba(255,240,200,"];
    for (let i = 0; i < 22; i++) {
      const p = i / 22;
      const y = horizonY + 8 + p * (H - horizonY) * 0.58;
      const wob = Math.sin(t * 1.4 + i * 0.9) * (4 + p * 16);
      const w = (10 + p * 34) * (0.55 + 0.45 * Math.sin(t * 1.1 + i * 1.7));
      const a = (1 - p) * 0.3 + 0.05;
      ctx.fillStyle = reflCols[i % 3] + a.toFixed(3) + ")";
      ctx.beginPath();
      ctx.ellipse(lx + wob, y, Math.max(3, w), 1.5 + p * 1.8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    const mx = W * 0.24;
    for (let i = 0; i < 14; i++) {
      const p = i / 14;
      const y = horizonY + 6 + p * (H - horizonY) * 0.34;
      const wob = Math.sin(t * 1.1 + i * 1.3) * (3 + p * 12);
      const w = (7 + p * 20) * (0.6 + 0.4 * Math.sin(t * 0.9 + i * 2));
      ctx.fillStyle = `rgba(220,235,255,${((1 - p) * 0.22 + 0.03).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(mx + wob, y, Math.max(2, w), 1.2 + p, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // 반짝이는 물결
    for (let i = 0; i < 16; i++) {
      const sx = ((i * 173.3 + t * 14) % (W + 80)) - 40;
      const sy = horizonY + 18 + ((i * 97.7) % Math.max(60, (H - horizonY) * 0.7));
      const a = 0.25 + 0.55 * Math.abs(Math.sin(t * 1.8 + i * 1.7));
      ctx.fillStyle = `rgba(200,240,255,${(a * 0.35).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(sx, sy, 5 + (i % 3) * 2, 1.1, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawBoat(t) {
    const s = clamp(Math.min(W, H) / 760, 0.72, 1.15);
    const bx = W * (W < 620 ? 0.24 : 0.27);
    const by = horizonY + (H - horizonY) * 0.2 + Math.sin(t * 1.15) * 3.2 * s;
    const rot = Math.sin(t * 0.85 + 0.6) * 0.04;
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(rot);
    ctx.scale(s, s);

    // 반짝 반사
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = `rgba(255,210,140,${0.12 - i * 0.02})`;
      ctx.beginPath();
      ctx.ellipse(Math.sin(t * 1.3 + i) * 5, 20 + i * 7, 22 - i * 3, 2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 돛대
    ctx.strokeStyle = "#3a2a2e";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(2, -2);
    ctx.lineTo(2, -64);
    ctx.stroke();
    // 돛
    const sailGrad = ctx.createLinearGradient(0, -62, 46, -12);
    sailGrad.addColorStop(0, "#fff7e6");
    sailGrad.addColorStop(0.55, "#ffe3c2");
    sailGrad.addColorStop(1, "#ffb99a");
    ctx.fillStyle = sailGrad;
    ctx.beginPath();
    ctx.moveTo(5, -62);
    ctx.quadraticCurveTo(48, -42, 42, -12);
    ctx.lineTo(5, -12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(244,124,110,0.85)";
    ctx.beginPath();
    ctx.moveTo(5, -34);
    ctx.quadraticCurveTo(27, -36, 45, -26);
    ctx.lineTo(44, -12);
    ctx.lineTo(5, -12);
    ctx.closePath();
    ctx.fill();
    // 작은 깃발
    ctx.fillStyle = "#5eead4";
    ctx.beginPath();
    ctx.moveTo(2, -65);
    ctx.lineTo(-12 + Math.sin(t * 2.2) * 2, -60);
    ctx.lineTo(2, -55);
    ctx.closePath();
    ctx.fill();

    // 선체
    const hullGrad = ctx.createLinearGradient(0, -12, 0, 16);
    hullGrad.addColorStop(0, "#6b3f3a");
    hullGrad.addColorStop(1, "#391e24");
    ctx.fillStyle = hullGrad;
    ctx.beginPath();
    ctx.moveTo(-46, -10);
    ctx.quadraticCurveTo(-38, 14, 0, 15);
    ctx.quadraticCurveTo(42, 14, 50, -10);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(255,214,150,0.55)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-45, -9);
    ctx.lineTo(49, -9);
    ctx.stroke();

    // 뱃머리 랜턴
    const lg = ctx.createRadialGradient(44, -15, 1, 44, -15, 20);
    lg.addColorStop(0, "rgba(255,244,190,0.95)");
    lg.addColorStop(0.4, "rgba(255,214,120,0.45)");
    lg.addColorStop(1, "rgba(255,200,100,0)");
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(44, -15, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff3c4";
    ctx.beginPath();
    ctx.arc(44, -15, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawForeground(t) {
    // 하단 시네마틱 비네트 + 앞쪽 바위/부두 실루엣
    const g = ctx.createLinearGradient(0, H * 0.78, 0, H);
    g.addColorStop(0, "rgba(3,8,22,0)");
    g.addColorStop(1, "rgba(2,6,18,0.82)");
    ctx.fillStyle = g;
    ctx.fillRect(0, H * 0.78, W, H * 0.22);

    // 왼쪽 아래 바위
    ctx.fillStyle = "#040a1c";
    ctx.beginPath();
    ctx.moveTo(0, H);
    ctx.lineTo(0, H - 46);
    ctx.quadraticCurveTo(W * 0.06, H - 74, W * 0.12, H - 28);
    ctx.quadraticCurveTo(W * 0.17, H - 40, W * 0.2, H);
    ctx.closePath();
    ctx.fill();
    // 오른쪽 아래 바위
    ctx.beginPath();
    ctx.moveTo(W, H);
    ctx.lineTo(W, H - 54);
    ctx.quadraticCurveTo(W * 0.94, H - 82, W * 0.88, H - 30);
    ctx.quadraticCurveTo(W * 0.84, H - 44, W * 0.81, H);
    ctx.closePath();
    ctx.fill();

    // 가장자리 랜턴 글로우
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const pulse = 0.82 + 0.18 * Math.sin(t * 1.6);
    const lanterns = [
      { x: W * 0.075, y: H - 62, r: 90, c: "255,200,110" },
      { x: W * 0.93, y: H - 68, r: 82, c: "255,180,130" }
    ];
    for (const L of lanterns) {
      const lg = ctx.createRadialGradient(L.x, L.y, 1, L.x, L.y, L.r);
      lg.addColorStop(0, `rgba(${L.c},${0.55 * pulse})`);
      lg.addColorStop(0.3, `rgba(${L.c},${0.18 * pulse})`);
      lg.addColorStop(1, `rgba(${L.c},0)`);
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(L.x, L.y, L.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(255,240,200,${0.9 * pulse})`;
      ctx.beginPath();
      ctx.arc(L.x, L.y, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 반딧불
    const count = calm || reduced ? Math.floor(motes.length * 0.4) : motes.length;
    for (let i = 0; i < count; i++) {
      const m = motes[i];
      const x = m.x + Math.sin(t * m.speed + m.phase) * m.drift;
      const y = m.y + Math.cos(t * m.speed * 0.7 + m.phase * 1.3) * m.drift * 0.6;
      const a = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * m.speed * 2.1 + m.phase));
      const mg = ctx.createRadialGradient(x, y, 0.2, x, y, m.r * 5);
      mg.addColorStop(0, `rgba(${m.hue},${a})`);
      mg.addColorStop(0.35, `rgba(${m.hue},${a * 0.35})`);
      mg.addColorStop(1, `rgba(${m.hue},0)`);
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.arc(x, y, m.r * 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // 시네마틱 비네트
    const vg = ctx.createRadialGradient(W * 0.5, H * 0.45, Math.min(W, H) * 0.32, W * 0.5, H * 0.5, Math.max(W, H) * 0.78);
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, "rgba(2,4,16,0.5)");
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
  }

  function updateAndDrawFx(dt, t) {
    // flash
    if (fx.flashAlpha > 0) {
      ctx.fillStyle = fx.flashColor;
      ctx.globalAlpha = fx.flashAlpha;
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
      fx.flashAlpha = Math.max(0, fx.flashAlpha - dt * 1.8);
    }
    // rings
    for (let i = fx.rings.length - 1; i >= 0; i--) {
      const r = fx.rings[i];
      r.life += dt;
      const k = r.life / r.maxLife;
      if (k >= 1) { fx.rings.splice(i, 1); continue; }
      const rad = r.r + (r.maxR - r.r) * (1 - Math.pow(1 - k, 2.2));
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = (1 - k) * 0.9;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = r.width * (1 - k * 0.5);
      ctx.beginPath();
      ctx.arc(r.x, r.y, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    // particles
    for (let i = fx.particles.length - 1; i >= 0; i--) {
      const p = fx.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) { fx.particles.splice(i, 1); continue; }
      p.vy += p.gravity * dt;
      p.vx *= (1 - dt * 1.1);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      const k = p.life / p.maxLife;
      const a = 1 - k * k;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = a;
      if (p.shape === "star") {
        drawStar(p.x, p.y, p.size * (1.1 - k * 0.3), 5, p.color, a);
      } else if (p.shape === "spark") {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2;
        const rr = p.size * 1.6;
        ctx.beginPath();
        ctx.moveTo(p.x - rr, p.y); ctx.lineTo(p.x + rr, p.y);
        ctx.moveTo(p.x, p.y - rr); ctx.lineTo(p.x, p.y + rr);
        ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.7 + (1 - k) * 0.5), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    // popups
    for (let i = fx.popups.length - 1; i >= 0; i--) {
      const p = fx.popups[i];
      p.life += dt;
      if (p.life >= p.maxLife) { fx.popups.splice(i, 1); continue; }
      const k = p.life / p.maxLife;
      const y = p.y - 46 * (1 - Math.pow(1 - k, 2));
      const a = k < 0.15 ? k / 0.15 : 1 - Math.pow((k - 0.15) / 0.85, 2);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = `700 ${p.size}px "Jua","Fredoka","Malgun Gothic",sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineWidth = 5;
      ctx.lineJoin = "round";
      ctx.strokeStyle = "rgba(8,14,40,0.85)";
      ctx.strokeText(p.text, p.x, y);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, y);
      ctx.restore();
    }
    // confetti
    for (let i = fx.confetti.length - 1; i >= 0; i--) {
      const c = fx.confetti[i];
      c.life += dt;
      if (c.life >= c.maxLife || c.y > H + 30) { fx.confetti.splice(i, 1); continue; }
      c.vy += 95 * dt;
      c.x += (c.vx + Math.sin(t * 2.4 + c.sway) * 38) * dt;
      c.y += c.vy * dt;
      c.rot += c.vr * dt;
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.globalAlpha = Math.min(1, (c.maxLife - c.life) * 1.5);
      ctx.fillStyle = c.color;
      ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h * (0.55 + 0.45 * Math.abs(Math.sin(c.rot * 1.4))));
      ctx.restore();
    }
  }

  function render(ts, dt) {
    if (!ctx) return;
    const t = elapsed;
    ctx.save();
    let sx = 0, sy = 0;
    if (fx.shake > 0.1) {
      sx = rand(-fx.shake, fx.shake);
      sy = rand(-fx.shake, fx.shake);
      fx.shake = Math.max(0, fx.shake - dt * 34);
    }
    ctx.translate(sx, sy);
    drawSky(t);
    drawLighthouse(t);
    drawSea(t);
    drawBoat(t);
    drawForeground(t);
    updateAndDrawFx(dt, t);
    ctx.restore();
  }

  function frame(ts) {
    rafId = requestAnimationFrame(frame);
    if (!lastTs) lastTs = ts;
    let dt = (ts - lastTs) / 1000;
    lastTs = ts;
    dt = clamp(dt, 0.001, 0.05);
    if (!document.hidden) {
      elapsed += dt * (calm || reduced ? 0.55 : 1);
      render(ts, dt);
    }
  }

  return {
    init, burst, burstAt, burstAtClient, confetti, popup, flash, shake, celebrate, setCalm,
    clearFx() {
      fx.particles.length = 0; fx.rings.length = 0; fx.popups.length = 0; fx.confetti.length = 0;
      fx.shake = 0; fx.flashAlpha = 0;
    },
    get calm() { return calm; }
  };
})();
