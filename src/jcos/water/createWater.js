import {
  Vector3,
  WebGLRenderer,
  Scene,
  OrthographicCamera,
  PlaneGeometry,
  Mesh,
  ShaderMaterial,
  WebGLRenderTarget,
  Vector2,
  HalfFloatType,
  RGBAFormat,
  LinearFilter,
  ClampToEdgeWrapping
} from 'three';
import {
  VERT,
  UPDATE_FRAG,
  DROP_FRAG,
  SCENE_FRAG,
  HORIZON,
  D_MIN,
  SIM_TEXEL,
  SIM_MARGIN,
  viewScale
} from './shaders.js';

const MAX_DPR = 1.5;
const MAX_PIXELS = 2.4e6;
const STEP = 1 / 120; // paso fijo de la simulacion (s)

/**
 * Crea el fondo de mar interactivo dentro de `container` (crea su propio <canvas>).
 * Lanza si no hay WebGL2 o no se puede renderizar a texturas de coma flotante.
 * Devuelve { dispose }.
 */
export function createWater(container, { onFirstFrame, onLost, onRestored, simGain = 0.9 } = {}) {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none';

  const renderer = new WebGLRenderer({
    canvas,
    antialias: false,
    alpha: false,
    depth: false,
    stencil: false,
    powerPreference: 'high-performance'
  });
  if (!renderer.extensions.has('EXT_color_buffer_float') && !renderer.extensions.has('EXT_color_buffer_half_float')) {
    renderer.dispose();
    throw new Error('sin render a texturas de coma flotante');
  }
  container.appendChild(canvas);

  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const geometry = new PlaneGeometry(2, 2);

  const drops = [];
  let simW = 2;
  let simH = 2;
  const dom = new Vector3(1, 0, 1); // semiancho p, ln d minimo, rango ln d
  const simN = new Vector2(2, 2);
  const makeTarget = () =>
    new WebGLRenderTarget(simW, simH, {
      type: HalfFloatType,
      format: RGBAFormat,
      minFilter: LinearFilter,
      magFilter: LinearFilter,
      wrapS: ClampToEdgeWrapping,
      wrapT: ClampToEdgeWrapping,
      depthBuffer: false,
      stencilBuffer: false
    });
  let read = null;
  let write = null;

  const delta = new Vector2(0.01, 0.01);
  const updateMat = new ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: UPDATE_FRAG,
    uniforms: { uTex: { value: null }, uDelta: { value: delta }, uDamping: { value: 0.9965 } },
    depthTest: false,
    depthWrite: false
  });
  const dropMat = new ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: DROP_FRAG,
    uniforms: {
      uTex: { value: null },
      uCenter: { value: new Vector2() },
      uRadius: { value: 0.03 },
      uStrength: { value: 0.02 },
      uDomSize: { value: new Vector2(1, 1) }
    },
    depthTest: false,
    depthWrite: false
  });
  const sceneMat = new ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: SCENE_FRAG,
    uniforms: {
      uSim: { value: null },
      uDom: { value: dom },
      uSimN: { value: simN },
      uTime: { value: 0 },
      uRes: { value: new Vector2(1, 1) },
      uSimGain: { value: simGain },
      uScale: { value: 1 },
      uTopDv: { value: 1 - HORIZON }
    },
    depthTest: false,
    depthWrite: false
  });

  const simScene = new Scene();
  const simQuad = new Mesh(geometry, updateMat);
  simQuad.frustumCulled = false;
  simScene.add(simQuad);

  const scene = new Scene();
  const sceneQuad = new Mesh(geometry, sceneMat);
  sceneQuad.frustumCulled = false;
  scene.add(sceneQuad);

  renderer.setClearColor(0x000000, 0);
  // (Re)crea la simulacion para cubrir todo el trapecio visible del mar con el aspecto actual.
  const buildSim = (aspect, scale) => {
    const dMax = HORIZON / scale;
    const halfP = (aspect / (2 * scale)) * 1.1 + 0.05;
    const lnMin = 2 * Math.sqrt(D_MIN * Math.exp(-SIM_MARGIN));
    const lnMax = 2 * Math.sqrt(dMax * Math.exp(SIM_MARGIN));
    const w = Math.min(1024, Math.max(64, Math.round((2 * halfP) / SIM_TEXEL)));
    const h = Math.min(1024, Math.max(64, Math.round((lnMax - lnMin) / SIM_TEXEL)));
    if (read && w === simW && h === simH && Math.abs(dom.x - halfP) < 1e-4) return;
    read?.dispose();
    write?.dispose();
    simW = w;
    simH = h;
    read = makeTarget();
    write = makeTarget();
    dom.set(halfP, lnMin, lnMax - lnMin);
    simN.set(w, h);
    delta.set(1 / w, 1 / h);
    dropMat.uniforms.uDomSize.value.set(2 * halfP, lnMax - lnMin);
    sceneMat.uniforms.uSim.value = read.texture;
    [read, write].forEach((t) => {
      renderer.setRenderTarget(t);
      renderer.clear();
    });
    renderer.setRenderTarget(null);
    drops.length = 0;
  };

  const swap = () => {
    const t = read;
    read = write;
    write = t;
  };
  const simPass = (mat) => {
    simQuad.material = mat;
    mat.uniforms.uTex.value = read.texture;
    renderer.setRenderTarget(write);
    renderer.render(simScene, camera);
    swap();
  };

  let view = 1;
  let destroyed = false;
  let raf = 0;
  let running = false;
  let last = 0;
  let time = 0;
  let acc = 0;
  let first = false;
  let quality = 1;
  let ema = 0.016;
  let slow = 0;

  const resize = () => {
    const w = Math.max(1, container.clientWidth || window.innerWidth);
    const h = Math.max(1, container.clientHeight || window.innerHeight);
    let pr = Math.min(window.devicePixelRatio || 1, MAX_DPR, Math.sqrt(MAX_PIXELS / (w * h)));
    pr = Math.max(0.5, pr * quality);
    renderer.setPixelRatio(pr);
    renderer.setSize(w, h, false);
    const s = renderer.getDrawingBufferSize(sceneMat.uniforms.uRes.value);
    sceneMat.uniforms.uRes.value.copy(s);
    view = viewScale(w / h);
    sceneMat.uniforms.uScale.value = view;
    sceneMat.uniforms.uTopDv.value = (1 - HORIZON) / view;
    buildSim(w / h, view);
  };
  resize();
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
  ro?.observe(container);
  window.addEventListener('resize', resize);

  // ---- cursor -> coordenadas de la simulacion (con perspectiva) ----
  let lastSim = null;
  let lastT = 0;
  const toSim = (cx, cy) => {
    const W = window.innerWidth;
    const H = window.innerHeight;
    const v = 1 - cy / H;
    const d = (HORIZON - v) / view;
    if (d < D_MIN) return null;
    const p = ((cx / W - 0.5) * (W / H)) / view;
    const su = (p + dom.x) / (2 * dom.x);
    const sv = (2 * Math.sqrt(d) - dom.y) / dom.z;
    if (su < 0.03 || su > 0.97 || sv < 0.03 || sv > 0.97) return null;
    return [su, sv];
  };
  const enqueue = (u, v, radius, strength) => {
    if (drops.length < 64) drops.push({ u, v, radius, strength });
  };
  const onMove = (e) => {
    const s = toSim(e.clientX, e.clientY);
    const now = performance.now();
    if (!s) {
      lastSim = null;
      return;
    }
    if (lastSim && now - lastT < 120) {
      const dx = s[0] - lastSim[0];
      const dy = s[1] - lastSim[1];
      const dist = Math.hypot(dx, dy);
      const n = Math.min(8, Math.max(1, Math.round(dist / 0.02)));
      for (let i = 1; i <= n; i++) enqueue(lastSim[0] + (dx * i) / n, lastSim[1] + (dy * i) / n, 0.045, 0.04);
    } else {
      enqueue(s[0], s[1], 0.045, 0.04);
    }
    lastSim = s;
    lastT = now;
  };
  const onDown = (e) => {
    const s = toSim(e.clientX, e.clientY);
    if (s) enqueue(s[0], s[1], 0.09, 0.24);
  };
  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('pointerdown', onDown, { passive: true });

  // ---- bucle ----
  const frame = (now) => {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    const raw = (now - last) / 1000;
    last = now;
    const dt = Math.min(raw, 0.1);
    time += dt;

    for (const d of drops) {
      dropMat.uniforms.uCenter.value.set(d.u, d.v);
      dropMat.uniforms.uRadius.value = d.radius;
      dropMat.uniforms.uStrength.value = d.strength;
      simPass(dropMat);
    }
    drops.length = 0;

    acc += dt;
    let n = 0;
    while (acc >= STEP && n < 12) {
      simPass(updateMat);
      acc -= STEP;
      n++;
    }
    if (acc > STEP) acc = 0;

    sceneMat.uniforms.uTime.value = time;
    sceneMat.uniforms.uSim.value = read.texture;
    renderer.setRenderTarget(null);
    renderer.render(scene, camera);

    if (!first) {
      first = true;
      requestAnimationFrame(() => !destroyed && onFirstFrame?.());
    }

    // calidad adaptativa: ignora tirones (>100 ms) y solo reduce si el ritmo sostenido es lento
    if (raw > 0 && raw < 0.1) {
      ema += (raw - ema) * 0.05;
      slow = ema > 0.034 ? slow + 1 : 0;
      if (slow > 90 && quality > 0.6) {
        quality *= 0.82;
        slow = 0;
        resize();
      }
    }
  };
  const start = () => {
    if (running || destroyed || document.hidden) return;
    running = true;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };
  const stop = () => {
    running = false;
    cancelAnimationFrame(raf);
  };
  const onVis = () => (document.hidden ? stop() : start());
  document.addEventListener('visibilitychange', onVis);

  const onCtxLost = (e) => {
    e.preventDefault();
    stop();
    onLost?.();
  };
  const onCtxRestored = () => {
    first = false;
    start();
    onRestored?.();
  };
  canvas.addEventListener('webglcontextlost', onCtxLost);
  canvas.addEventListener('webglcontextrestored', onCtxRestored);

  // Compila los programas antes del primer fotograma, uno por tarea (con KHR_parallel_shader_compile, ademas en
  // paralelo): el primer render compilando todo de golpe bloqueaba el hilo principal ~250 ms.
  const yieldToMain = () =>
    globalThis.scheduler?.yield ? globalThis.scheduler.yield() : new Promise((resolve) => setTimeout(resolve, 0));
  const warmUp = async () => {
    const parallel = renderer.extensions.has('KHR_parallel_shader_compile');
    try {
      for (const [target, mat] of [
        [simScene, updateMat],
        [simScene, dropMat],
        [scene, sceneMat]
      ]) {
        if (destroyed) return;
        const quad = target.children[0];
        quad.material = mat;
        // La simulacion se renderiza a una textura: el programa depende del destino, asi que se compila con el.
        renderer.setRenderTarget(target === simScene ? write : null);
        if (parallel) await renderer.compileAsync(target, camera);
        else {
          renderer.compile(target, camera);
          await yieldToMain();
        }
      }
    } catch {
      /* se compila en el primer render */
    }
    if (destroyed) return;
    renderer.setRenderTarget(null);
    start();
  };
  warmUp();

  return {
    dispose() {
      if (destroyed) return;
      destroyed = true;
      stop();
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('webglcontextlost', onCtxLost);
      canvas.removeEventListener('webglcontextrestored', onCtxRestored);
      ro?.disconnect();
      read.dispose();
      write.dispose();
      geometry.dispose();
      updateMat.dispose();
      dropMat.dispose();
      sceneMat.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    }
  };
}
