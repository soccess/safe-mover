// ============================================================================
// AAA 3D Studio Rendering & Procedural PBR Material Engine (Shared Module)
// - PMREMGenerator + RoomEnvironment IBL reflections
// - EffectComposer + UnrealBloomPass + OutputPass (graceful fallback + low-stim toggle)
// - Procedural PBR CanvasTextures (wood, architectural tile, brushed metal, precision mat)
// - Volumetric dust/steam ambient motes & AAA WebAudio Master Bus
// ============================================================================

export async function setupAAARenderer(THREE, renderer, scene, camera, options = {}) {
  const {
    envIntensity = 0.62,
    toneMappingExposure = 1.06,
    bloomStrength = 0.20,
    bloomRadius = 0.32,
    bloomThreshold = 0.88
  } = options;

  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = toneMappingExposure;

  // Studio IBL reflections via RoomEnvironment
  try {
    const { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js');
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    if ('environmentIntensity' in scene) {
      scene.environmentIntensity = envIntensity;
    }
    pmrem.dispose();
  } catch (err) {
    console.warn('Studio IBL skipped (fallback lighting active):', err);
  }

  let composer = null;
  let bloomPass = null;
  let bloomEnabled = true;

  let isSoftwareRenderer = false;
  try {
    const gl = renderer.getContext();
    const dbg = gl && gl.getExtension('WEBGL_debug_renderer_info');
    const rStr = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : String(gl ? gl.getParameter(gl.RENDERER) : '');
    if (/SwiftShader|llvmpipe|Software Rasterizer/i.test(rStr)) {
      isSoftwareRenderer = true;
    }
  } catch {}

  if (isSoftwareRenderer) {
    renderer.setPixelRatio(1);
    const sz = new THREE.Vector2();
    renderer.getSize(sz);
    renderer.setSize(Math.max(1, sz.x), Math.max(1, sz.y), false);
  } else {
    try {
      const [
        { EffectComposer },
        { RenderPass },
        { UnrealBloomPass },
        { OutputPass }
      ] = await Promise.all([
        import('three/addons/postprocessing/EffectComposer.js'),
        import('three/addons/postprocessing/RenderPass.js'),
        import('three/addons/postprocessing/UnrealBloomPass.js'),
        import('three/addons/postprocessing/OutputPass.js')
      ]);

      const size = new THREE.Vector2();
      renderer.getSize(size);
      composer = new EffectComposer(renderer);
      composer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      composer.setSize(Math.max(1, size.x), Math.max(1, size.y));

      const renderPass = new RenderPass(scene, camera);
      bloomPass = new UnrealBloomPass(
        new THREE.Vector2(Math.max(1, size.x), Math.max(1, size.y)),
        bloomStrength,
        bloomRadius,
        bloomThreshold
      );
      const outputPass = new OutputPass();

      composer.addPass(renderPass);
      composer.addPass(bloomPass);
      composer.addPass(outputPass);
    } catch (err) {
      console.warn('Postprocessing bloom skipped (direct render active):', err);
      composer = null;
    }
  }

  let lastSoftwareRenderMs = 0;

  return {
    setSize(w, h) {
      const safeW = Math.max(1, w);
      const safeH = Math.max(1, h);
      renderer.setSize(safeW, safeH);
      if (composer) {
        composer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        composer.setSize(safeW, safeH);
      }
      if (bloomPass && bloomPass.resolution) {
        bloomPass.resolution.set(safeW, safeH);
      }
    },
    setLowStimulation(isLow) {
      bloomEnabled = !isLow;
      if (bloomPass) bloomPass.enabled = !isLow;
    },
    render() {
      if (isSoftwareRenderer) {
        const now = performance.now();
        if (now - lastSoftwareRenderMs < 85) return;
        lastSoftwareRenderMs = now;
      }
      if (composer && bloomEnabled) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }
    }
  };
}

export function makeWoodTextures(THREE, opts = {}) {
  const {
    baseHex = '#cfa274',
    grainHex = '#a67649',
    darkHex = '#855830',
    repeatX = 2,
    repeatY = 2
  } = opts;

  const w = 512, h = 512;
  const colCv = document.createElement('canvas');
  colCv.width = w; colCv.height = h;
  const ctx = colCv.getContext('2d');

  const bumpCv = document.createElement('canvas');
  bumpCv.width = w; bumpCv.height = h;
  const bctx = bumpCv.getContext('2d');

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, w, h);
  bctx.fillStyle = '#909090';
  bctx.fillRect(0, 0, w, h);

  // Subtle plank bands + organic wood grain
  const planks = 4;
  const plankH = h / planks;
  for (let p = 0; p < planks; p++) {
    const y0 = p * plankH;
    ctx.fillStyle = p % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)';
    ctx.fillRect(0, y0, w, plankH);

    for (let i = 0; i < 42; i++) {
      const gy = y0 + (i / 42) * plankH;
      ctx.strokeStyle = i % 5 === 0 ? darkHex : grainHex;
      ctx.globalAlpha = i % 5 === 0 ? 0.22 : 0.14;
      ctx.lineWidth = 1 + (i % 3);
      ctx.beginPath();
      ctx.moveTo(0, gy);
      for (let x = 0; x <= w; x += 32) {
        ctx.lineTo(x, gy + Math.sin(x * 0.02 + p * 2.1 + i) * 3.5);
      }
      ctx.stroke();

      bctx.strokeStyle = i % 5 === 0 ? '#656565' : '#7b7b7b';
      bctx.globalAlpha = 0.25;
      bctx.lineWidth = 1.5;
      bctx.beginPath();
      bctx.moveTo(0, gy);
      for (let x = 0; x <= w; x += 32) {
        bctx.lineTo(x, gy + Math.sin(x * 0.02 + p * 2.1 + i) * 3.5);
      }
      bctx.stroke();
    }
    ctx.globalAlpha = 1;
    bctx.globalAlpha = 1;

    // Plank seam
    ctx.fillStyle = 'rgba(40,22,8,0.22)';
    ctx.fillRect(0, y0, w, 2);
    bctx.fillStyle = '#383838';
    bctx.fillRect(0, y0, w, 2);
  }

  const map = new THREE.CanvasTexture(colCv);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeatX, repeatY);

  const bumpMap = new THREE.CanvasTexture(bumpCv);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(repeatX, repeatY);

  return { map, bumpMap };
}

export function makeTileTextures(THREE, opts = {}) {
  const {
    bgHex = '#e6d8c5',
    groutHex = '#c5b49e',
    tiles = 4,
    repeatX = 6,
    repeatY = 5
  } = opts;

  const w = 512, h = 512;
  const colCv = document.createElement('canvas');
  colCv.width = w; colCv.height = h;
  const ctx = colCv.getContext('2d');

  const bumpCv = document.createElement('canvas');
  bumpCv.width = w; bumpCv.height = h;
  const bctx = bumpCv.getContext('2d');

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, w, h);
  bctx.fillStyle = '#b8b8b8';
  bctx.fillRect(0, 0, w, h);

  const cell = w / tiles;
  for (let r = 0; r < tiles; r++) {
    for (let c = 0; c < tiles; c++) {
      const shade = ((r + c) % 2 === 0) ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.03)';
      ctx.fillStyle = shade;
      ctx.fillRect(c * cell + 3, r * cell + 3, cell - 6, cell - 6);
    }
  }

  ctx.strokeStyle = groutHex;
  ctx.lineWidth = 5;
  bctx.strokeStyle = '#505050';
  bctx.lineWidth = 6;
  for (let i = 0; i <= tiles; i++) {
    const pos = i * cell;
    ctx.beginPath(); ctx.moveTo(pos, 0); ctx.lineTo(pos, h); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, pos); ctx.lineTo(w, pos); ctx.stroke();
    bctx.beginPath(); bctx.moveTo(pos, 0); bctx.lineTo(pos, h); bctx.stroke();
    bctx.beginPath(); bctx.moveTo(0, pos); bctx.lineTo(w, pos); bctx.stroke();
  }

  const map = new THREE.CanvasTexture(colCv);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeatX, repeatY);

  const bumpMap = new THREE.CanvasTexture(bumpCv);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(repeatX, repeatY);

  return { map, bumpMap };
}

export function makePrecisionMatTexture(THREE, opts = {}) {
  const { bgHex = '#0f766e', lineHex = 'rgba(255,255,255,0.22)' } = opts;
  const w = 512, h = 320;
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d');

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = lineHex;
  ctx.lineWidth = 1.5;
  for (let x = 24; x < w; x += 24) {
    ctx.beginPath(); ctx.moveTo(x, 12); ctx.lineTo(x, h - 12); ctx.stroke();
  }
  for (let y = 24; y < h; y += 24) {
    ctx.beginPath(); ctx.moveTo(12, y); ctx.lineTo(w - 12, y); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.48)';
  ctx.lineWidth = 3;
  ctx.strokeRect(12, 12, w - 24, h - 24);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createAmbientMotes(THREE, scene, opts = {}) {
  const {
    count = 36,
    color = 0xfff8dc,
    minX = -1.9, maxX = 1.9,
    minY = 1.0, maxY = 2.4,
    minZ = -1.1, maxZ = 0.9,
    size = 0.022
  } = opts;

  const positions = new Float32Array(count * 3);
  const phases = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = minX + Math.random() * (maxX - minX);
    positions[i * 3 + 1] = minY + Math.random() * (maxY - minY);
    positions[i * 3 + 2] = minZ + Math.random() * (maxZ - minZ);
    phases[i] = Math.random() * Math.PI * 2;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  // Soft circular glow sprite
  const spriteCv = document.createElement('canvas');
  spriteCv.width = 64; spriteCv.height = 64;
  const sctx = spriteCv.getContext('2d');
  const g = sctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.45, 'rgba(255,255,255,0.45)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  sctx.fillStyle = g;
  sctx.fillRect(0, 0, 64, 64);
  const spriteTex = new THREE.CanvasTexture(spriteCv);

  const mat = new THREE.PointsMaterial({
    color,
    size,
    map: spriteTex,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });

  const points = new THREE.Points(geo, mat);
  scene.add(points);

  return {
    points,
    setVisible(v) {
      points.visible = Boolean(v);
    },
    update(t) {
      if (!points.visible) return;
      const arr = geo.attributes.position.array;
      for (let i = 0; i < count; i++) {
        const ph = phases[i];
        arr[i * 3 + 1] += Math.sin(t * 0.7 + ph) * 0.00035;
        arr[i * 3] += Math.cos(t * 0.45 + ph) * 0.00025;
        if (arr[i * 3 + 1] > maxY) arr[i * 3 + 1] = minY;
      }
      geo.attributes.position.needsUpdate = true;
    }
  };
}
