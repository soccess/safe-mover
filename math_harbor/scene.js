"use strict";

/* ============================================================
   수빛 항구 — 코스믹 AAA 시네마틱 캔버스 배경 & 파티클 FX 엔진
   - 성운·은하수·별자리 라인·다층 트윙클 별·별똥별·오로라 리본
   - 진행도 연동 등대(0~54별에 따라 빔·빛무리·항구 등불이 점점 강해짐)
   - 생체발광 파도·물거품 하이라이트·수면 반사·흔들리는 돛배·반딧불
   - 폭죽 로켓·모션 트레일 파티클·충격파 링·컨페티·점수 팝업·포인터 패럴랙스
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
  let progress01 = 0.25; // 별 진행도에 따른 등대·하늘 광채 (0..1)
  let pxTarget = 0, pyTarget = 0, px = 0, py = 0;

  let skyGrad = null, seaGrad = null, moonHalo = null, horizonGlow = null;
  let stars = [], crossStars = [], constellations = [], motes = [], islandSeeds = [], plankton = [];
  let shooting = null, nextShooting = 3.5;

  const fx = {
    particles: [], rings: [], popups: [], confetti: [], rockets: [],
    flashAlpha: 0, flashColor: "#ffffff", shake: 0
  };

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
    window.addEventListener("pointermove", (e) => {
      if (calm || reduced || !W || !H) return;
      pxTarget = ((e.clientX / W) - 0.5) * 18;
      pyTarget = ((e.clientY / H) - 0.5) * 10;
    }, { passive: true });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stop();
      else start();
    });
    ready = true;
    start();
  }

  function lighthouseX() { return W * (W < 620 ? 0.82 : 0.855); }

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

    skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY + 14);
    skyGrad.addColorStop(0, "#020515");
    skyGrad.addColorStop(0.24, "#0a1238");
    skyGrad.addColorStop(0.52, "#24195b");
    skyGrad.addColorStop(0.77, "#582f79");
    skyGrad.addColorStop(0.92, "#bc6372");
    skyGrad.addColorStop(1, "#ffae63");

    seaGrad = ctx.createLinearGradient(0, horizonY, 0, H);
    seaGrad.addColorStop(0, "#1d5776");
    seaGrad.addColorStop(0.22, "#10395f");
    seaGrad.addColorStop(0.62, "#082242");
    seaGrad.addColorStop(1, "#030e22");

    const mx = W * 0.23, my = H * 0.165, mr = Math.min(W, H) * 0.074;
    moonHalo = ctx.createRadialGradient(mx, my, mr * 0.3, mx, my, mr * 6.8);
    moonHalo.addColorStop(0, "rgba(255,240,198,0.56)");
    moonHalo.addColorStop(0.24, "rgba(182,210,255,0.2)");
    moonHalo.addColorStop(0.55, "rgba(130,150,255,0.06)");
    moonHalo.addColorStop(1, "rgba(120,150,255,0)");

    const lx = lighthouseX();
    horizonGlow = ctx.createRadialGradient(lx, horizonY, 4, lx, horizonY, W * 0.66);
    horizonGlow.addColorStop(0, "rgba(255,198,120,0.36)");
    horizonGlow.addColorStop(0.42, "rgba(255,150,130,0.13)");
    horizonGlow.addColorStop(1, "rgba(255,150,130,0)");

    // 다층 별 + 색온도
    const starCount = clamp(Math.floor((W * H) / 6400), 80, 260);
    stars = [];
    for (let i = 0; i < starCount; i++) {
      stars.push({
        x: Math.random() * W,
        y: Math.random() * horizonY * 0.88,
        r: rand(0.45, 1.85),
        depth: rand(0.2, 1.0),
        phase: Math.random() * Math.PI * 2,
        speed: rand(0.6, 2.2),
        tint: Math.random() < 0.24 ? "#ffe6b0" : Math.random() < 0.45 ? "#bae6fd" : Math.random() < 0.14 ? "#f5d0fe" : "#ffffff"
      });
    }
    crossStars = [];
    for (let i = 0; i < 9; i++) {
      crossStars.push({
        x: rand(W * 0.04, W * 0.96),
        y: rand(H * 0.03, horizonY * 0.62),
        r: rand(4.5, 9),
        phase: Math.random() * Math.PI * 2,
        speed: rand(0.8, 1.8)
      });
    }

    // 별자리 클러스터 3개
    constellations = [
      [[0.12, 0.11], [0.15, 0.16], [0.19, 0.14], [0.22, 0.09], [0.19, 0.14], [0.24, 0.2]],
      [[0.48, 0.08], [0.52, 0.12], [0.56, 0.1], [0.59, 0.16], [0.54, 0.19], [0.52, 0.12]],
      [[0.68, 0.11], [0.73, 0.08], [0.77, 0.14], [0.72, 0.18], [0.68, 0.11]]
    ].map((pts) => pts.map(([rx, ry]) => [rx * W, ry * horizonY * 1.4]));

    // 반딧불 / 코스믹 더스트
    const moteCount = W < 620 ? 16 : 32;
    motes = [];
    for (let i = 0; i < moteCount; i++) {
      motes.push({
        x: Math.random() * W,
        y: rand(horizonY * 0.45, H),
        r: rand(1.2, 3.4),
        phase: Math.random() * Math.PI * 2,
        speed: rand(0.35, 0.95),
        drift: rand(8, 24),
        hue: Math.random() < 0.34 ? "255,214,140" : Math.random() < 0.65 ? "125,244,255" : "240,171,252"
      });
    }

    // 생체발광 플랑크톤
    plankton = [];
    for (let i = 0; i < 24; i++) {
      plankton.push({
        x: Math.random() * W,
        y: horizonY + rand(22, Math.max(40, (H - horizonY) * 0.85)),
        r: rand(1.5, 4.2),
        phase: Math.random() * Math.PI * 2,
        speed: rand(1.1, 2.4)
      });
    }

    islandSeeds = [0, 1, 2].map((i) => ({
      x: i === 0 ? W * 0.08 : i === 1 ? W * 0.42 : W * 0.68,
      w: W * (i === 0 ? 0.3 : 0.24),
      h: H * (i === 0 ? 0.055 : 0.04),
      seed: 1.3 + i * 2.1
    }));
  }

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
      maxR: opts.maxR || 92,
      life: 0, maxLife: opts.life || 0.55,
      color: opts.color || "#ffe08a",
      width: opts.width || 3.4
    });
  }

  function burst(x, y, opts = {}) {
    if (calm) {
      ring(x, y, { color: opts.colors ? opts.colors[0] : "#ffe08a", maxR: 48, life: 0.42 });
      return;
    }
    const colors = opts.colors || ["#ffe08a", "#5eead4", "#f0abfc", "#93c5fd", "#fda4af", "#ffffff"];
    const count = clamp(Math.floor(opts.count || 22), 6, 84);
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = rand(70, opts.speed || 320);
      const sx = x + rand(-6, 6);
      const sy = y + rand(-6, 6);
      fx.particles.push({
        x: sx, y: sy, px: sx, py: sy,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - rand(35, 125),
        life: 0,
        maxLife: rand(0.55, 1.15),
        size: rand(2.4, opts.size || 7),
        color: pick(colors),
        shape: i % 4 === 0 ? "star" : i % 4 === 1 ? "diamond" : i % 4 === 2 ? "spark" : "dot",
        rot: rand(0, Math.PI * 2),
        vr: rand(-6, 6),
        gravity: opts.gravity != null ? opts.gravity : 230
      });
    }
    ring(x, y, { color: colors[0], maxR: opts.ringR || 86, life: 0.46, width: 3.4 });
    ring(x, y, { color: "#ffffff", maxR: (opts.ringR || 86) * 0.62, life: 0.34, width: 2 });
  }

  function burstAt(el, opts = {}) {
    if (!el || !el.getBoundingClientRect) return;
    const r = el.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top + r.height / 2, opts);
  }

  function burstAtClient(x, y, opts = {}) { burst(x, y, opts); }

  function rocket(tx, ty, color) {
    if (calm) return;
    const sx = clamp(tx + rand(-90, 90), W * 0.1, W * 0.9);
    const sy = H + 12;
    fx.rockets.push({
      x: sx, y: sy, sx, sy, tx, ty,
      life: 0, maxLife: rand(0.45, 0.72),
      color: color || pick(["#fde047", "#5eead4", "#f472b6", "#38bdf8", "#c4b5fd"])
    });
  }

  function confetti(count = 130) {
    if (calm) count = Math.min(count, 18);
    const colors = ["#ffe08a", "#5eead4", "#f0abfc", "#93c5fd", "#fda4af", "#fcd34d", "#86efac"];
    for (let i = 0; i < count; i++) {
      fx.confetti.push({
        x: rand(0, W),
        y: rand(-H * 0.32, -10),
        vx: rand(-55, 55),
        vy: rand(95, 245),
        w: rand(6, 13),
        h: rand(4, 8),
        rot: rand(0, Math.PI * 2),
        vr: rand(-7, 7),
        sway: rand(0, Math.PI * 2),
        color: pick(colors),
        life: 0,
        maxLife: rand(2.2, 3.8)
      });
    }
  }

  function popup(x, y, text, color = "#ffe08a", size = 26) {
    fx.popups.push({ x, y, text: String(text), color, size, life: 0, maxLife: 1.05 });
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
    flash("#ffe9b0", 0.22);
    confetti(calm ? 18 : 165);
    const pts = [
      [W * 0.2, H * 0.28], [W * 0.5, H * 0.2], [W * 0.8, H * 0.3],
      [W * 0.34, H * 0.48], [W * 0.66, H * 0.44]
    ];
    pts.forEach(([x, y], i) => {
      setTimeout(() => {
        if (!ready) return;
        if (calm) burst(x, y, { count: 8, speed: 140, ringR: 60 });
        else rocket(x, y);
      }, i * 130);
    });
  }

  function setCalm(v) { calm = Boolean(v); }
  function setProgress(stars, maxStars = 54) {
    progress01 = clamp((Number(stars) || 0) / Math.max(1, Number(maxStars) || 54), 0.08, 1);
  }

  /* ---------- 그리기 헬퍼 ---------- */
  function drawStar(x, y, r, points, color, alpha = 1, rot = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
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
    ctx.fillRect(0, 0, W, horizonY + 14);

    // 코스믹 은하수 성운 띠
    if (!calm) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const neb = ctx.createLinearGradient(0, horizonY * 0.85, W, 0);
      neb.addColorStop(0, "rgba(56,189,248,0)");
      neb.addColorStop(0.3, `rgba(124,58,237,${0.08 + progress01 * 0.06})`);
      neb.addColorStop(0.55, `rgba(56,189,248,${0.09 + progress01 * 0.07})`);
      neb.addColorStop(0.78, `rgba(244,114,182,${0.06 + progress01 * 0.05})`);
      neb.addColorStop(1, "rgba(255,214,140,0)");
      ctx.fillStyle = neb;
      ctx.beginPath();
      ctx.moveTo(0, horizonY * 0.6);
      ctx.quadraticCurveTo(W * 0.5, horizonY * 0.25, W, 0);
      ctx.lineTo(W, horizonY * 0.42);
      ctx.quadraticCurveTo(W * 0.55, horizonY * 0.65, 0, horizonY * 0.98);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 별자리 희미한 연결선
    ctx.save();
    ctx.strokeStyle = `rgba(186,230,253,${0.1 + progress01 * 0.12})`;
    ctx.lineWidth = 1;
    for (const c of constellations) {
      ctx.beginPath();
      c.forEach(([cx, cy], i) => {
        const x = cx + px * 0.25, y = cy + py * 0.25;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke();
      for (const [cx, cy] of c) {
        ctx.fillStyle = "rgba(224,242,254,0.65)";
        ctx.beginPath();
        ctx.arc(cx + px * 0.25, cy + py * 0.25, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // 별 (패럴랙스 깊이 포함)
    for (const s of stars) {
      const tw = 0.42 + 0.58 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));
      ctx.globalAlpha = tw;
      ctx.fillStyle = s.tint;
      ctx.beginPath();
      ctx.arc(s.x + px * s.depth * 0.45, s.y + py * s.depth * 0.45, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const s of crossStars) {
      const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));
      const r = s.r * (0.7 + 0.38 * tw);
      const sx = s.x + px * 0.55, sy = s.y + py * 0.55;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.strokeStyle = `rgba(255,244,210,${(0.55 + progress01 * 0.25) * tw})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(sx - r, sy); ctx.lineTo(sx + r, sy);
      ctx.moveTo(sx, sy - r); ctx.lineTo(sx, sy + r);
      ctx.stroke();
      ctx.fillStyle = `rgba(255,250,235,${0.95 * tw})`;
      ctx.beginPath();
      ctx.arc(sx, sy, 1.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 별똥별
    if (!calm && !reduced) {
      if (!shooting && t > nextShooting) {
        shooting = {
          x: rand(W * 0.15, W * 0.88), y: rand(H * 0.05, horizonY * 0.38),
          vx: rand(-460, -300), vy: rand(150, 240), life: 0, maxLife: 1.05
        };
      }
      if (shooting) {
        shooting.life += 1 / 60;
        shooting.x += shooting.vx / 60;
        shooting.y += shooting.vy / 60;
        const a = 1 - shooting.life / shooting.maxLife;
        if (a <= 0) { shooting = null; nextShooting = t + rand(5, 11); }
        else {
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          const g = ctx.createLinearGradient(shooting.x, shooting.y, shooting.x - shooting.vx * 0.15, shooting.y - shooting.vy * 0.15);
          g.addColorStop(0, `rgba(255,252,235,${0.95 * a})`);
          g.addColorStop(0.35, `rgba(125,211,252,${0.55 * a})`);
          g.addColorStop(1, "rgba(255,250,230,0)");
          ctx.strokeStyle = g;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(shooting.x, shooting.y);
          ctx.lineTo(shooting.x - shooting.vx * 0.15, shooting.y - shooting.vy * 0.15);
          ctx.stroke();
          ctx.restore();
        }
      }
    }

    // 오로라 리본 (별빛이 모일수록 더 선명해짐)
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const aBase = (calm || reduced ? 0.05 : 0.09) + progress01 * 0.09;
    const ribbons = [
      { y: horizonY * 0.24, amp: 28, len: 0.0042, sp: 0.24, col: "120,225,255", w: H * 0.15 },
      { y: horizonY * 0.36, amp: 35, len: 0.0031, sp: -0.17, col: "198,135,255", w: H * 0.13 },
      { y: horizonY * 0.16, amp: 22, len: 0.005, sp: 0.14, col: "110,255,214", w: H * 0.11 }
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
    const mx = W * 0.23 + px * 0.4, my = H * 0.165 + py * 0.4, mr = Math.min(W, H) * 0.074;
    ctx.fillStyle = moonHalo;
    ctx.beginPath();
    ctx.arc(mx, my, mr * 6.4, 0, Math.PI * 2);
    ctx.fill();
    const mg = ctx.createRadialGradient(mx - mr * 0.3, my - mr * 0.35, mr * 0.1, mx, my, mr);
    mg.addColorStop(0, "#fffef4");
    mg.addColorStop(0.55, "#ffefc4");
    mg.addColorStop(1, "#f4cf90");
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
    const ox = x + px * 0.32;
    ctx.save();
    ctx.fillStyle = "rgba(18,16,52,0.92)";
    ctx.beginPath();
    ctx.moveTo(ox - w / 2, horizonY + 8);
    for (let i = 0; i <= 16; i++) {
      const k = i / 16;
      const ppx = ox - w / 2 + w * k;
      const hill = Math.pow(Math.sin(k * Math.PI), 0.8) * (0.7 + 0.3 * Math.sin(k * 9 + seed));
      const ppy = horizonY + 4 - h * hill;
      ctx.lineTo(ppx, ppy);
    }
    ctx.lineTo(ox + w / 2, horizonY + 10);
    ctx.closePath();
    ctx.fill();
    // 야자수 실루엣
    const treeX = ox + Math.sin(seed) * w * 0.18;
    const treeY = horizonY - h * 0.68;
    ctx.strokeStyle = "rgba(12,10,38,0.95)";
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(treeX, treeY + h * 0.55);
    ctx.quadraticCurveTo(treeX + 5, treeY + h * 0.15, treeX + 2, treeY - h * 0.25);
    ctx.stroke();
    const sway = Math.sin(t * 0.7 + seed) * 1.5;
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI * 0.92 + i * 0.46 + Math.PI * 0.08;
      const fx2 = treeX + 2 + Math.cos(a) * 15;
      const fy2 = treeY - h * 0.25 + Math.sin(a) * 8 + sway;
      ctx.beginPath();
      ctx.moveTo(treeX + 2, treeY - h * 0.25);
      ctx.quadraticCurveTo((treeX + 2 + fx2) / 2, fy2 - 6, fx2, fy2 + 5);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawLighthouse(t) {
    const lx = lighthouseX() + px * 0.5;
    const lh = clamp(H * 0.2, 108, 198);
    const baseY = horizonY - 2;
    const topY = baseY - lh;
    const lampY = topY - 14;
    const power = 0.55 + progress01 * 0.75;

    // 바위 절벽
    ctx.save();
    const rockGrad = ctx.createLinearGradient(lx - 90, 0, lx + 90, 0);
    rockGrad.addColorStop(0, "#0b1230");
    rockGrad.addColorStop(0.55, "#131e46");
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

    // 회전하는 볼류메트릭 불빛 빔
    const sweep = Math.sin(t * 0.55);
    const angle = sweep * 1.15;
    const beamLen = W * (0.65 + progress01 * 0.25);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.translate(lx, lampY);
      ctx.rotate(dir === 1 ? angle * 0.28 : Math.PI + angle * 0.28);
      const bgGrad = ctx.createLinearGradient(0, 0, beamLen, 0);
      const strength = clamp((dir === 1 ? 0.18 + sweep * 0.06 : 0.12 - sweep * 0.04) * power, 0.04, 0.36);
      bgGrad.addColorStop(0, `rgba(255,238,180,${strength})`);
      bgGrad.addColorStop(0.35, `rgba(255,225,150,${strength * 0.34})`);
      bgGrad.addColorStop(1, "rgba(255,220,140,0)");
      ctx.fillStyle = bgGrad;
      ctx.beginPath();
      ctx.moveTo(0, -4);
      ctx.lineTo(beamLen, -beamLen * 0.11);
      ctx.lineTo(beamLen, beamLen * 0.11);
      ctx.lineTo(0, 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // 등대 탑신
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
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(lx - baseW, baseY);
    ctx.lineTo(lx - topW, topY);
    ctx.lineTo(lx + topW, topY);
    ctx.lineTo(lx + baseW, baseY);
    ctx.closePath();
    ctx.clip();
    ctx.fillStyle = "#f47c6e";
    for (const [a, b] of [[0.16, 0.28], [0.52, 0.65]]) {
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
    ctx.fillStyle = "#ffe59c";
    ctx.beginPath();
    ctx.ellipse(lx, baseY - lh * 0.4, 2.8, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 전망대 & 랜턴 룸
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
    ctx.fillStyle = "#e06262";
    ctx.beginPath();
    ctx.moveTo(lx - 13, topY - 22);
    ctx.lineTo(lx, topY - 38);
    ctx.lineTo(lx + 13, topY - 22);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ffd166";
    ctx.beginPath();
    ctx.arc(lx, topY - 39, 2.8, 0, Math.PI * 2);
    ctx.fill();

    // 램프 글로우
    const lampR = (42 + progress01 * 28) + Math.sin(t * 1.7) * 5;
    const lg = ctx.createRadialGradient(lx, topY - 13, 2, lx, topY - 13, lampR);
    lg.addColorStop(0, "rgba(255,248,218,0.98)");
    lg.addColorStop(0.28, `rgba(255,226,150,${0.42 + progress01 * 0.25})`);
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
    ctx.fillStyle = seaGrad;
    ctx.fillRect(0, horizonY, W, H - horizonY + 2);

    const hg = ctx.createLinearGradient(0, horizonY - 2, 0, horizonY + 28);
    hg.addColorStop(0, "rgba(255,186,120,0.36)");
    hg.addColorStop(1, "rgba(255,186,120,0)");
    ctx.fillStyle = hg;
    ctx.fillRect(0, horizonY - 2, W, 30);

    islandSeeds.forEach((isl) => drawIsland(isl, t));

    const layers = [
      { k: 0.02, amp: 2.5, len: 150, sp: 0.55, top: "rgba(42,108,136,0.92)", bot: "rgba(24,74,104,0.92)" },
      { k: 0.3, amp: 4.8, len: 200, sp: -0.42, top: "rgba(26,86,118,0.92)", bot: "rgba(14,50,82,0.94)" },
      { k: 0.58, amp: 7.4, len: 260, sp: 0.36, top: "rgba(18,60,96,0.94)", bot: "rgba(9,34,64,0.96)" },
      { k: 0.84, amp: 10.5, len: 320, sp: -0.28, top: "rgba(11,42,76,0.97)", bot: "rgba(4,18,42,0.99)" }
    ];
    for (let li = 0; li < layers.length; li++) {
      const L = layers[li];
      const baseY = horizonY + (H - horizonY) * (L.k + 0.02) + py * (0.2 + li * 0.15);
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
      ctx.strokeStyle = `rgba(140,235,255,${0.12 + li * 0.03})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      pts.forEach(([x, y], i) => { if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
      ctx.stroke();
    }

    // 등대 & 달빛 수면 반사 + 생체발광 플랑크톤
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const lx = lighthouseX() + px * 0.5;
    const reflCols = ["rgba(255,224,150,", "rgba(255,196,130,", "rgba(255,240,200,"];
    for (let i = 0; i < 22; i++) {
      const p = i / 22;
      const y = horizonY + 8 + p * (H - horizonY) * 0.58;
      const wob = Math.sin(t * 1.4 + i * 0.9) * (4 + p * 16);
      const w = (10 + p * 34) * (0.55 + 0.45 * Math.sin(t * 1.1 + i * 1.7));
      const a = ((1 - p) * 0.28 + 0.05) * (0.7 + progress01 * 0.5);
      ctx.fillStyle = reflCols[i % 3] + clamp(a, 0, 0.55).toFixed(3) + ")";
      ctx.beginPath();
      ctx.ellipse(lx + wob, y, Math.max(3, w), 1.5 + p * 1.8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    const mx = W * 0.23 + px * 0.4;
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
    if (!calm) {
      for (const pl of plankton) {
        const a = 0.14 + 0.4 * Math.pow(0.5 + 0.5 * Math.sin(t * pl.speed + pl.phase), 2);
        const pg = ctx.createRadialGradient(pl.x, pl.y, 0.2, pl.x, pl.y, pl.r * 4.5);
        pg.addColorStop(0, `rgba(94,234,212,${a})`);
        pg.addColorStop(1, "rgba(94,234,212,0)");
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.arc(pl.x, pl.y, pl.r * 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawBoat(t) {
    const s = clamp(Math.min(W, H) / 760, 0.72, 1.15);
    const bx = W * (W < 620 ? 0.24 : 0.27) + px * 0.65;
    const by = horizonY + (H - horizonY) * 0.2 + Math.sin(t * 1.15) * 3.4 * s + py * 0.4;
    const rot = Math.sin(t * 0.85 + 0.6) * 0.04;
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(rot);
    ctx.scale(s, s);

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = `rgba(255,210,140,${0.12 - i * 0.02})`;
      ctx.beginPath();
      ctx.ellipse(Math.sin(t * 1.3 + i) * 5, 20 + i * 7, 22 - i * 3, 2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.strokeStyle = "#3a2a2e";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(2, -2); ctx.lineTo(2, -64);
    ctx.stroke();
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
    ctx.fillStyle = "#5eead4";
    ctx.beginPath();
    ctx.moveTo(2, -65);
    ctx.lineTo(-12 + Math.sin(t * 2.2) * 2, -60);
    ctx.lineTo(2, -55);
    ctx.closePath();
    ctx.fill();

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
    ctx.moveTo(-45, -9); ctx.lineTo(49, -9);
    ctx.stroke();

    const lg = ctx.createRadialGradient(44, -15, 1, 44, -15, 22);
    lg.addColorStop(0, "rgba(255,244,190,0.95)");
    lg.addColorStop(0.4, "rgba(255,214,120,0.45)");
    lg.addColorStop(1, "rgba(255,200,100,0)");
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(44, -15, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff3c4";
    ctx.beginPath();
    ctx.arc(44, -15, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawForeground(t) {
    const g = ctx.createLinearGradient(0, H * 0.78, 0, H);
    g.addColorStop(0, "rgba(3,8,22,0)");
    g.addColorStop(1, "rgba(2,6,18,0.82)");
    ctx.fillStyle = g;
    ctx.fillRect(0, H * 0.78, W, H * 0.22);

    ctx.fillStyle = "#040a1c";
    ctx.beginPath();
    ctx.moveTo(0, H); ctx.lineTo(0, H - 46);
    ctx.quadraticCurveTo(W * 0.06, H - 74, W * 0.12, H - 28);
    ctx.quadraticCurveTo(W * 0.17, H - 40, W * 0.2, H);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(W, H); ctx.lineTo(W, H - 54);
    ctx.quadraticCurveTo(W * 0.94, H - 82, W * 0.88, H - 30);
    ctx.quadraticCurveTo(W * 0.84, H - 44, W * 0.81, H);
    ctx.closePath();
    ctx.fill();

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const pulse = (0.82 + 0.18 * Math.sin(t * 1.6)) * (0.75 + progress01 * 0.45);
    const lanterns = [
      { x: W * 0.075, y: H - 62, r: 95, c: "255,200,110" },
      { x: W * 0.93, y: H - 68, r: 88, c: "255,180,130" }
    ];
    for (const L of lanterns) {
      const lg = ctx.createRadialGradient(L.x, L.y, 1, L.x, L.y, L.r);
      lg.addColorStop(0, `rgba(${L.c},${clamp(0.55 * pulse, 0, 0.9)})`);
      lg.addColorStop(0.3, `rgba(${L.c},${clamp(0.18 * pulse, 0, 0.4)})`);
      lg.addColorStop(1, `rgba(${L.c},0)`);
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(L.x, L.y, L.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(255,240,200,${clamp(0.9 * pulse, 0, 1)})`;
      ctx.beginPath();
      ctx.arc(L.x, L.y, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    const count = calm || reduced ? Math.floor(motes.length * 0.4) : motes.length;
    for (let i = 0; i < count; i++) {
      const m = motes[i];
      const x = m.x + Math.sin(t * m.speed + m.phase) * m.drift + px * 0.8;
      const y = m.y + Math.cos(t * m.speed * 0.7 + m.phase * 1.3) * m.drift * 0.6 + py * 0.5;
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

    const vg = ctx.createRadialGradient(W * 0.5, H * 0.45, Math.min(W, H) * 0.32, W * 0.5, H * 0.5, Math.max(W, H) * 0.78);
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, "rgba(2,4,16,0.5)");
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
  }

  function updateAndDrawFx(dt, t) {
    if (fx.flashAlpha > 0) {
      ctx.fillStyle = fx.flashColor;
      ctx.globalAlpha = fx.flashAlpha;
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
      fx.flashAlpha = Math.max(0, fx.flashAlpha - dt * 1.8);
    }

    // 폭죽 로켓
    for (let i = fx.rockets.length - 1; i >= 0; i--) {
      const rk = fx.rockets[i];
      rk.life += dt;
      const k = clamp(rk.life / rk.maxLife, 0, 1);
      const ease = 1 - Math.pow(1 - k, 2.2);
      const nx = rk.sx + (rk.tx - rk.sx) * ease;
      const ny = rk.sy + (rk.ty - rk.sy) * ease;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.strokeStyle = rk.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(rk.x, rk.y);
      ctx.lineTo(nx, ny);
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(nx, ny, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      rk.x = nx; rk.y = ny;
      if (k >= 1) {
        fx.rockets.splice(i, 1);
        burst(rk.tx, rk.ty, { colors: [rk.color, "#ffffff", "#fde047"], count: 32, speed: 360, ringR: 120 });
      }
    }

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

    for (let i = fx.particles.length - 1; i >= 0; i--) {
      const p = fx.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) { fx.particles.splice(i, 1); continue; }
      p.px = p.x; p.py = p.y;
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
      // 속도 잔상 트레일
      ctx.strokeStyle = p.color;
      ctx.lineWidth = Math.max(1.2, p.size * 0.45);
      ctx.beginPath();
      ctx.moveTo(p.px, p.py);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      if (p.shape === "star") {
        drawStar(p.x, p.y, p.size * (1.1 - k * 0.3), 5, p.color, a, p.rot);
      } else if (p.shape === "diamond") {
        drawStar(p.x, p.y, p.size * (1.1 - k * 0.3), 4, p.color, a, p.rot);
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

    for (let i = fx.popups.length - 1; i >= 0; i--) {
      const p = fx.popups[i];
      p.life += dt;
      if (p.life >= p.maxLife) { fx.popups.splice(i, 1); continue; }
      const k = p.life / p.maxLife;
      const y = p.y - 52 * (1 - Math.pow(1 - k, 2.2));
      const popScale = k < 0.14 ? 0.6 + (k / 0.14) * 0.55 : k < 0.26 ? 1.15 - ((k - 0.14) / 0.12) * 0.15 : 1;
      const a = k < 0.15 ? k / 0.15 : 1 - Math.pow((k - 0.15) / 0.85, 2);
      ctx.save();
      ctx.translate(p.x, y);
      ctx.scale(popScale, popScale);
      ctx.globalAlpha = a;
      ctx.font = `700 ${p.size}px "Jua","Fredoka","Malgun Gothic",sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineWidth = 6;
      ctx.lineJoin = "round";
      ctx.strokeStyle = "rgba(8,14,40,0.92)";
      ctx.strokeText(p.text, 0, 0);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, 0, 0);
      ctx.restore();
    }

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
    px += (pxTarget - px) * Math.min(1, dt * 4);
    py += (pyTarget - py) * Math.min(1, dt * 4);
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
    init, burst, burstAt, burstAtClient, rocket, confetti, popup, flash, shake, celebrate, setCalm, setProgress,
    clearFx() {
      fx.particles.length = 0; fx.rings.length = 0; fx.popups.length = 0;
      fx.confetti.length = 0; fx.rockets.length = 0;
      fx.shake = 0; fx.flashAlpha = 0;
    },
    get calm() { return calm; }
  };
})();
