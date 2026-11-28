import React, { useEffect, useRef, useState } from 'react';
import { hasVizMap, sample, selectVizMap } from './vizMap.js';

/** Nombres propios de las visualizaciones; rotan con la canción. */
export const PRESETS = ['Tide', 'Neon Bloom', 'Aurora Tunnel'];

const BASS_RELEASE = 0.18; // s: caída exponencial de la envolvente de graves
const KICK_DECAY = 9; // 1/s: caída del pulso de golpe
const AVG_TAU = 0.4; // s: media móvil para detectar golpes
const KICK_GAP = 0.1; // s: separación mínima entre golpes

const VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const COMMON = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  const float PI = 3.14159265;
  const float TAU = 6.28318531;

  // azul eléctrico -> violeta -> magenta -> cian, cíclica
  vec3 pal(float x) {
    x = fract(x) * 4.0;
    vec3 c0 = vec3(0.06, 0.22, 1.00);
    vec3 c1 = vec3(0.46, 0.14, 0.96);
    vec3 c2 = vec3(0.98, 0.16, 0.74);
    vec3 c3 = vec3(0.12, 0.88, 1.00);
    float f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    if (x < 1.0) return mix(c0, c1, f);
    if (x < 2.0) return mix(c1, c2, f);
    if (x < 3.0) return mix(c2, c3, f);
    return mix(c3, c0, f);
  }
`;

// Paso de realimentación: historial deformado (zoom + giro + desvanecido + deriva de tono) + emisor nuevo.
const FEEDBACK_FRAG = /* glsl */ `
  ${COMMON}
  uniform sampler2D uPrev;
  uniform vec2 uRes;
  uniform float uTime, uKick, uEnergy, uVol, uDt, uFirst, uBass, uMid, uTreble, uLevel;
  uniform vec2 uShake;
  uniform int uPreset;

  vec3 emit(vec2 p) {
    float t = uTime;
    float r = length(p);
    float a = atan(p.y, p.x);
    vec3 col = vec3(0.0);
    float amp = (0.35 + 0.65 * uEnergy) * (0.5 + 0.5 * uLevel + 0.55 * uBass + 0.35 * uKick);
    float sparkle = pow(max(0.0, sin(a * 23.0 + r * 40.0 - t * 5.0)), 18.0) * uTreble * exp(-r * 1.4);

    if (uPreset == 0) {
      // Tide: anillo de pétalos azules, rayos y núcleo blanco; el bajo ensancha y engrosa el anillo
      float R = 0.28 + 0.15 * uKick + 0.17 * uBass + 0.10 * sin(a * 7.0 + t * 0.8 + 1.7 * sin(a * 3.0 - t * 0.5));
      float width = 8.5 - 3.2 * uKick - 2.0 * uBass;
      float ring = exp(-pow(abs(r - R) * width, 1.25)) * (1.0 + 0.9 * uKick);
      float R2 = 0.55 + 0.07 * sin(a * 5.0 - t * 0.9 + sin(r * 6.0 + t)) + 0.05 * uBass;
      float thin = exp(-abs(r - R2) * (30.0 - 10.0 * uKick)) * (1.0 + 0.7 * uKick);
      float rays = pow(max(0.0, sin(a * 15.0 + t * 0.7 + r * 5.0)), 14.0) * exp(-r * 2.2) * (0.4 + 1.2 * uTreble + 0.6 * uMid);
      vec3 c = pal(0.92 + 0.12 * sin(a * 3.0 + t * 0.4) + r * 0.32 + 0.06 * sin(t * 0.2));
      col += c * (ring * 1.15 + thin * 0.8 + rays * 0.9);
    } else if (uPreset == 1) {
      // Neon Bloom: caleidoscopio de seis pétalos magenta/violeta; los pétalos se abren con el golpe
      float seg = TAU / 6.0;
      float af = abs(mod(a + t * 0.12, seg) - seg * 0.5);
      float petal = 0.24 + (0.18 + 0.14 * uMid) * pow(cos(af * 3.0), 2.0) + 0.14 * uKick + 0.15 * uBass;
      float edge = exp(-abs(r - petal) * (22.0 - 8.0 * uKick)) * (1.0 + 0.8 * uKick);
      float fill = smoothstep(petal, petal - 0.2, r) * (0.22 + 0.25 * uKick);
      float vein = exp(-abs(af - 0.18 * sin(r * 14.0 - t * 1.5)) * 18.0) * exp(-r * 2.8) * (1.0 + 0.8 * uMid);
      vec3 c = pal(0.3 + af * 0.3 + r * 0.5 + 0.1 * sin(t * 0.25));
      col += c * (edge * 1.25 + fill + vein * 0.7);
      float ring2 = exp(-abs(r - (0.62 + 0.04 * sin(a * 12.0 + t) + 0.05 * uKick)) * 34.0);
      col += pal(0.15 + t * 0.03) * ring2 * (0.7 + 0.6 * uKick);
    } else {
      // Aurora Tunnel: túnel de anillos y segmentos hacia el fondo; el bajo acelera el avance
      float z = 0.32 / (r + 0.06);
      float rings = pow(0.5 + 0.5 * sin(z * 5.0 - t * 2.4 - uKick * 2.4 - uBass * 3.0), 12.0);
      float segs = pow(0.5 + 0.5 * sin(a * 8.0 + z * 1.6 + t * 0.45), 5.0);
      vec3 c = pal(z * 0.11 + t * 0.03 + a / TAU * 0.25);
      col += c * (rings * (0.3 + 1.4 * segs) * 1.5) * exp(-r * 0.8) * (1.0 + 0.6 * uKick);
      col += pal(0.7 + t * 0.05) * exp(-abs(r - (0.34 + 0.12 * uKick + 0.12 * uBass)) * (14.0 - 5.0 * uKick)) * (0.6 + 0.6 * uKick);
    }

    // destellos finos (agudos)
    col += pal(0.55 + r * 0.4 + t * 0.02) * sparkle * 0.9;

    // núcleo blanco azulado: se expande con el golpe, con brillo limitado para no quemar
    float core = exp(-r * r * (30.0 - 12.0 * uBass - 10.0 * uKick)) * (0.4 + 0.8 * uKick + 0.35 * uBass);
    core = min(core, 0.85);
    col += vec3(0.7, 0.85, 1.0) * core * 0.7;
    col += vec3(0.2, 0.4, 1.0) * exp(-r * 4.5) * (0.3 + 0.25 * uKick);
    return col * amp;
  }

  void main() {
    float aspect = uRes.x / uRes.y;
    vec2 p = (vUv - 0.5) * 2.0;
    p.x *= aspect;

    vec3 prev = vec3(0.0);
    if (uFirst < 0.5) {
      float dir = (uPreset == 2) ? -1.0 : 1.0;
      float rot = dir * (0.30 + 0.22 * sin(uTime * 0.31) + 1.2 * uMid) * uDt;
      float cs = cos(rot);
      float sn = sin(rot);
      vec2 q = mat2(cs, -sn, sn, cs) * p;
      // muestrear más cerca del centro = el contenido fluye hacia fuera
      q *= exp(-uDt * (0.9 + 4.2 * uKick + 2.4 * uBass + 0.4 * uVol));
      q += uShake * (0.010 * uKick + 0.003 * uBass);
      q += 0.004 * vec2(sin(q.y * 6.0 + uTime), cos(q.x * 6.0 - uTime * 1.1)) * (0.4 + uEnergy);
      vec2 uv = vec2(q.x / aspect, q.y) * 0.5 + 0.5;
      uv = 1.0 - abs(1.0 - abs(uv));
      prev = texture2D(uPrev, uv).rgb;
      // desvanecido y deriva de tono (rotación alrededor del eje gris)
      prev *= exp(-uDt * 2.0);
      float ang = uDt * 0.22;
      vec3 k = vec3(0.57735);
      prev = prev * cos(ang) + cross(k, prev) * sin(ang) + k * dot(k, prev) * (1.0 - cos(ang));
      prev = max(prev - 0.0015, 0.0);
    }
    gl_FragColor = vec4(min(prev + emit(p) * uDt * 2.3, vec3(4.5)), 1.0);
  }
`;

const DISPLAY_FRAG = /* glsl */ `
  ${COMMON}
  uniform sampler2D uTex;
  uniform float uKick;
  void main() {
    vec2 d = vUv - 0.5;
    float off = 0.0016 + 0.004 * uKick;
    vec3 c;
    c.r = texture2D(uTex, vUv + d * off).r;
    c.g = texture2D(uTex, vUv).g;
    c.b = texture2D(uTex, vUv - d * off).b;
    c = 1.0 - exp(-c * 1.7);
    c = pow(c, vec3(1.9));
    c *= 1.35;
    float v = smoothstep(0.95, 0.25, length(d * vec2(1.0, 1.15)));
    vec3 base = vec3(0.0, 0.012, 0.07) * (0.6 + 0.8 * v);
    gl_FragColor = vec4(base + c * mix(0.55, 1.0, v), 1.0);
  }
`;

/**
 * Visualización "ambience" con three.js: un quad a pantalla completa (cámara ortográfica) con un shader
 * de realimentación en render targets ping-pong. No analiza el audio (la fuente de audio puede ser de otro
 * origen): lee mapas de energía precalculados sincronizados con la posición de reproducción (o un pulso
 * sintético por BPM si la pista no tiene mapa).
 * El bucle corre mientras `active` (ventana abierta y pestaña visible): reactivo al audio si `playing`, movimiento lento en pausa. Con reduced-motion: un fotograma fijo.
 */
export default function Visualizer({ active, playing, reduced, volume, preset, getPositionMs, vizUrl, vizOffsetMs, bpm, label }) {
  const canvasRef = useRef(null);
  const apiRef = useRef(null);
  const propsRef = useRef({ active, playing, reduced, volume, preset, getPositionMs, bpm });
  const [failed, setFailed] = useState(false);
  propsRef.current = { active, playing, reduced, volume, preset, getPositionMs, bpm };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    let cancelled = false;
    let cleanup = () => {};

    import('three')
      .then((THREE) => {
        if (cancelled) return;
        let renderer;
        try {
          renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'low-power' });
        } catch {
          setFailed(true);
          return;
        }
        const ext = renderer.extensions;
        const half = ext.has('EXT_color_buffer_float') || ext.has('EXT_color_buffer_half_float');
        const rtOpts = {
          type: half ? THREE.HalfFloatType : THREE.UnsignedByteType,
          minFilter: THREE.LinearFilter,
          magFilter: THREE.LinearFilter,
          depthBuffer: false,
          stencilBuffer: false
        };
        let rtA = new THREE.WebGLRenderTarget(2, 2, rtOpts);
        let rtB = new THREE.WebGLRenderTarget(2, 2, rtOpts);

        const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
        const geometry = new THREE.PlaneGeometry(2, 2);
        const feedMat = new THREE.ShaderMaterial({
          vertexShader: VERT,
          fragmentShader: FEEDBACK_FRAG,
          depthTest: false,
          depthWrite: false,
          uniforms: {
            uPrev: { value: null },
            uRes: { value: new THREE.Vector2(2, 2) },
            uTime: { value: 0 },
            uKick: { value: 0 },
            uShake: { value: new THREE.Vector2(0, 0) },
            uBass: { value: 0 },
            uMid: { value: 0 },
            uTreble: { value: 0 },
            uLevel: { value: 0 },
            uEnergy: { value: 1 },
            uVol: { value: 0.5 },
            uDt: { value: 1 / 30 },
            uFirst: { value: 1 },
            uPreset: { value: 0 }
          }
        });
        const dispMat = new THREE.ShaderMaterial({
          vertexShader: VERT,
          fragmentShader: DISPLAY_FRAG,
          depthTest: false,
          depthWrite: false,
          uniforms: { uTex: { value: null }, uKick: { value: 0 } }
        });
        const mesh = new THREE.Mesh(geometry, feedMat);
        mesh.frustumCulled = false;
        const scene = new THREE.Scene();
        scene.add(mesh);

        const st = { t: 0, phase: 0, energy: 0.6, first: true, preset: -1, raf: 0, last: 0, bass: 0, mid: 0, treble: 0, level: 0, avg: 0, kick: 0, gap: 0, lastBeat: -1 };

        const step = (dt, playing) => {
          const pr = propsRef.current;
          st.t += dt;
          const pos = pr.getPositionMs ? pr.getPositionMs() : 0;
          const useMap = playing && !pr.reduced && hasVizMap();
          const useBpm = playing && !pr.reduced && !useMap && pr.bpm > 0;
          st.kick *= Math.exp(-dt * KICK_DECAY);
          st.gap -= dt;
          if (useMap) {
            const lv = sample(pos);
            // envolvente de graves: ataque instantáneo, caída exponencial
            const raw = Math.min(1, lv.bass * 1.1);
            st.bass = Math.max(raw, st.bass * Math.exp(-dt / BASS_RELEASE));
            const sm = (cur, x) => cur + (x - cur) * Math.min(1, dt * (x > cur ? 20 : 6));
            st.mid = sm(st.mid, Math.min(1, lv.mid * 1.5));
            st.treble = sm(st.treble, Math.min(1, lv.high * 2));
            st.level = sm(st.level, Math.min(1, lv.level * 1.3));
            // golpe: el bajo supera su media móvil (~0,4 s) por un margen
            if (raw > st.avg * 1.25 + 0.08 && st.gap <= 0) {
              st.kick = 1;
              st.gap = KICK_GAP;
            }
            st.avg += (raw - st.avg) * (1 - Math.exp(-dt / AVG_TAU));
          } else if (useBpm) {
            // pulso sintético: un golpe por negra, sincronizado con la posición
            const beats = (pos / 60000) * pr.bpm;
            const ph = beats - Math.floor(beats);
            const syn = Math.pow(1 - ph, 3);
            st.kick = Math.max(st.kick * 0.5, syn);
            st.bass += (0.7 * syn - st.bass) * Math.min(1, dt * 12);
            st.mid += (0.3 - st.mid) * Math.min(1, dt * 3);
            st.treble += (0.2 - st.treble) * Math.min(1, dt * 3);
            st.level += (0.4 - st.level) * Math.min(1, dt * 3);
          } else {
            // ambiental (sin mapa ni bpm) o en pausa: movimiento lento residual
            const live = playing ? 1 : 0.3;
            const slow = 0.5 + 0.5 * Math.sin(st.t * 0.9);
            st.bass += (0.15 * live * slow - st.bass) * Math.min(1, dt * 3);
            st.mid += (0.3 * live - st.mid) * Math.min(1, dt * 3);
            st.treble += (0.2 * live - st.treble) * Math.min(1, dt * 3);
            st.level += (0.35 * live - st.level) * Math.min(1, dt * 3);
          }
          const beat = st.kick;
          st.energy += ((playing ? 1 : 0.4) - st.energy) * Math.min(1, dt * 4);
          const u = feedMat.uniforms;
          u.uTime.value = st.t;
          u.uKick.value = beat;
          u.uShake.value.set(Math.sin(st.t * 61.0), Math.cos(st.t * 47.0));
          u.uBass.value = st.bass;
          u.uMid.value = st.mid;
          u.uTreble.value = st.treble;
          u.uLevel.value = st.level;
          u.uEnergy.value = st.energy;
          u.uVol.value = 0.2 + 0.8 * (pr.volume / 100);
          u.uDt.value = dt;
          u.uFirst.value = st.first ? 1 : 0;
          u.uPreset.value = st.preset;
          u.uPrev.value = rtA.texture;
          mesh.material = feedMat;
          renderer.setRenderTarget(rtB);
          renderer.render(scene, camera);
          st.first = false;
          dispMat.uniforms.uTex.value = rtB.texture;
          dispMat.uniforms.uKick.value = beat;
          mesh.material = dispMat;
          renderer.setRenderTarget(null);
          renderer.render(scene, camera);
          const tmp = rtA;
          rtA = rtB;
          rtB = tmp;
        };

        // Fotograma "calentado": varios pasos de realimentación para que las estelas ya estén formadas.
        const warm = (n) => {
          st.first = true;
                    for (let i = 0; i < n; i += 1) step(1 / 30, true);
        };

        const resize = () => {
          const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
          const w = Math.max(2, Math.round(canvas.clientWidth));
          const h = Math.max(2, Math.round(canvas.clientHeight));
          renderer.setPixelRatio(dpr);
          renderer.setSize(w, h, false);
          const pw = Math.round(w * dpr);
          const ph = Math.round(h * dpr);
          rtA.setSize(pw, ph);
          rtB.setSize(pw, ph);
          feedMat.uniforms.uRes.value.set(pw, ph);
          warm(propsRef.current.reduced ? 70 : 60);
        };

        const frame = (now) => {
          st.raf = 0;
          const pr = propsRef.current;
          if (!pr.active || pr.reduced || document.visibilityState === 'hidden') return;
          const dt = Math.min(0.05, (now - (st.last || now)) / 1000) || 1 / 60;
          st.last = now;
          step(pr.playing ? dt : dt * 0.35, Boolean(pr.playing));
          st.raf = requestAnimationFrame(frame);
        };
        const start = () => {
          const pr = propsRef.current;
          if (st.raf || !pr.active || pr.reduced || document.visibilityState === 'hidden') return;
          st.last = 0;
          st.raf = requestAnimationFrame(frame);
        };
        const stop = () => {
          if (st.raf) cancelAnimationFrame(st.raf);
          st.raf = 0;
        };

        const syncPreset = () => {
          const idx = propsRef.current.preset % PRESETS.length;
          if (idx !== st.preset) {
            st.preset = idx;
            st.t = idx * 17.3;
            warm(propsRef.current.reduced ? 70 : 60);
          }
        };

        apiRef.current = {
          sync: () => {
            syncPreset();
            if (propsRef.current.active) start();
            else stop();
          },
          rewarm: () => {
            stop();
            warm(70);
            start();
          }
        };

        const onVis = () => (document.visibilityState === 'hidden' ? stop() : start());
        document.addEventListener('visibilitychange', onVis);
        let timer = 0;
        let ro = null;
        if (typeof ResizeObserver !== 'undefined') {
          ro = new ResizeObserver(() => {
            window.clearTimeout(timer);
            timer = window.setTimeout(() => {
              if (!cancelled) {
                resize();
                start();
              }
            }, 80);
          });
          ro.observe(canvas);
        }
        syncPreset();
        resize();
        start();

        cleanup = () => {
          stop();
          window.clearTimeout(timer);
          document.removeEventListener('visibilitychange', onVis);
          if (ro) ro.disconnect();
          apiRef.current = null;
          geometry.dispose();
          feedMat.dispose();
          dispMat.dispose();
          rtA.dispose();
          rtB.dispose();
          renderer.dispose();
          renderer.forceContextLoss();
        };
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
      cleanup();
    };
  }, []);

  // Mapa de energía de la pista actual (carga diferida).
  useEffect(() => {
    selectVizMap(vizUrl, vizOffsetMs);
  }, [vizUrl, vizOffsetMs]);

  // Cambios de props: preset (canción), play/pausa y reduced-motion.
  useEffect(() => {
    if (apiRef.current) apiRef.current.sync();
  }, [active, preset]);
  useEffect(() => {
    if (apiRef.current) apiRef.current.rewarm();
  }, [reduced]);

  return (
    <div className="jc-viz absolute inset-0">
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={label}
        className={`block h-full w-full ${failed ? 'hidden' : ''}`}
      />
    </div>
  );
}
