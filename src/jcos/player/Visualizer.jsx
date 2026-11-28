import React, { useEffect, useRef, useState } from 'react';
import { createDynamics, hasVizMap, resetSampling, sample, selectVizMap, vizMapVersion } from './vizMap.js';

/** Número de visualizaciones (rayos, figura geométrica, túnel); rotan con la canción. */
const PRESET_COUNT = 3;

const SEEK_JUMP_MS = 600; // salto de posición mayor que esto (o hacia atrás) = seek o cambio de pista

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

// Paso de realimentación: historial deformado (zoom + giro + desvanecido) + emisor nuevo.
// Tres visualizaciones con identidad propia: 0 = Rayos, 1 = Figura geométrica, 2 = Túnel.
const FEEDBACK_FRAG = /* glsl */ `
  ${COMMON}
  uniform sampler2D uPrev;
  uniform vec2 uRes;
  uniform float uTime, uKick, uSnare, uEnergy, uVol, uDt, uFirst, uBass, uMid, uTreble, uLevel, uDrive, uSpeed, uAge, uStr, uHits, uPhase;
  uniform vec2 uShake;
  uniform int uPreset;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

  // ---- A: Rayos. Haz de filamentos que giran desde el centro; azul eléctrico -> cian ----
  vec3 emitRays(vec2 p) {
    float t = uTime;
    float r = length(p);
    float a = atan(p.y, p.x);
    float len = (0.2 + 0.16 * uBass + 0.1 * uMid + 0.75 * uKick) * (0.55 + 0.6 * uDrive); // el bombo los alarga; en intros, rayos cortos
    float r0 = 0.035;
    float win = smoothstep(r0, r0 + 0.04, r) * exp(-max(r - r0, 0.0) / len);
    float a1 = a + t * 0.32;
    float a2 = a - t * 0.5 + 1.0;
    float a3 = a + t * 0.85;
    float ray1 = pow(0.5 + 0.5 * cos(a1 * 7.0), 26.0);
    float ray2 = pow(0.5 + 0.5 * cos(a2 * 13.0), 42.0);
    float ray3 = pow(0.5 + 0.5 * cos(a3 * 29.0), 70.0) * (0.25 + 0.9 * uTreble + 0.5 * uMid);
    float rays = (ray1 * 1.0 + ray2 * 0.75 + ray3 * 0.7) * win;
    // destello estelar: el golpe dispara pulsos hacia fuera siguiendo los rayos
    float bolt = exp(-pow((r - (0.06 + uAge * 2.4)) * 8.0, 2.0)) * exp(-uAge * 4.5) * uStr * step(uAge, 0.6);
    rays += bolt * (ray1 + ray2 * 0.8 + 0.12) * 1.6;
    // la caja los hace centellear
    float tw = step(0.78, hash(vec2(floor(a3 * 6.0), floor(t * 26.0)))) * uSnare * exp(-r * 1.3) * smoothstep(0.08, 0.2, r);
    vec3 cA = vec3(0.04, 0.18, 1.0);
    vec3 cB = vec3(0.08, 0.85, 1.0);
    float x = clamp(r * 1.5 + 0.25 * uDrive + 0.5 * uSnare, 0.0, 1.0);
    vec3 col = mix(cA, cB, x) * (rays * 1.35 + tw * 1.5);
    col += cB * exp(-r * r * 90.0) * (0.12 + 0.55 * uKick) * 0.9;
    return col;
  }

  // ---- B: Figura geométrica. Polígono de neón que rota y se deforma; magenta -> violeta, acentos cian ----
  float poly(vec2 q, float n, float R, float tip, float ph) {
    float a = atan(q.y, q.x) + ph;
    float sector = TAU / n;
    float d = cos(floor(0.5 + a / sector) * sector - a) * length(q);
    float Ra = R * (1.0 + tip * cos(a * n));
    return abs(d - Ra);
  }
  vec3 emitShape(vec2 p) {
    float t = uTime;
    float n = 3.0 + mod(floor(uHits * 0.25), 4.0) + 2.0 * step(0.5, fract(uHits * 0.125)); // cambia de lados con los golpes
    float R0 = 0.3 + 0.3 * uKick + 0.17 * uBass + 0.03 * sin(t * 1.3);
    float tip = 0.06 + 0.4 * uKick + 0.1 * uMid;
    float w = 70.0 - 38.0 * uKick; // el bombo engrosa las líneas
    vec3 col = vec3(0.0);
    for (int k = -1; k <= 1; k++) {
      float fk = float(k);
      float wk = (k == 0) ? 1.0 : 0.65 * smoothstep(0.03, 0.3, uSnare); // eco fragmentado con la caja
      vec2 off = vec2(cos(t * 2.6 + fk), sin(t * 2.1 - fk)) * 0.1 * uSnare * fk;
      vec2 q = p - off;
      float d1 = poly(q, n, R0, tip, t * 0.35);
      float d2 = poly(q, n, R0 * 0.62, tip * 0.7, -t * 0.5);
      float g1 = exp(-d1 * w);
      float g2 = exp(-d2 * w);
      col += wk * (vec3(0.98, 0.15, 0.78) * g1 * 1.25 + vec3(0.48, 0.16, 1.0) * g2 * 1.1);
    }
    float d3 = poly(p, n, R0 * 0.3, tip * 1.4, t * 0.9);
    col += vec3(0.1, 0.85, 1.0) * exp(-d3 * w) * (0.7 + 0.9 * uKick);
    // vértices con acento cian
    float vr = length(p);
    float va = atan(p.y, p.x) + t * 0.35;
    float vert = pow(max(0.0, cos(va * n)), 60.0) * exp(-pow((vr - R0 * (1.0 + tip)) * 20.0, 2.0));
    col += vec3(0.1, 0.85, 1.0) * vert * (0.5 + 1.5 * uKick);
    return col;
  }

  // ---- C: Túnel. Anillos y rejilla en perspectiva (1/r); violeta -> rosa -> ámbar en los drops ----
  vec3 emitTunnel(vec2 p) {
    float t = uTime;
    float r = length(p);
    float a = atan(p.y, p.x) + 0.12 * t + uSnare * 0.45 * sin(r * 7.0 + t * 5.0); // la caja tuerce el túnel
    float z = 0.3 / (r + 0.05);
    float zz = z * 1.3 - uPhase;
    float rings = pow(0.5 + 0.5 * cos(zz * TAU), 16.0);
    float lines = pow(0.5 + 0.5 * cos(a * 14.0), 30.0);
    float grid = (rings * 1.6 + lines * 0.8 * (0.4 + 0.6 * uMid)) * smoothstep(0.04, 0.3, r) * exp(-r * 0.5);
    // anillo del golpe: nace en el fondo y recorre el túnel hacia la cámara
    float rk = 0.02 * exp(uAge * 7.2);
    float kr = exp(-pow((r - rk) * (22.0 / (1.0 + 2.0 * rk)), 2.0)) * exp(-uAge * 2.2) * uStr * step(uAge, 0.6) * smoothstep(0.0, 0.05, r);
    float x = smoothstep(0.08, 0.7, r);
    vec3 deep = vec3(0.3, 0.05, 0.75);
    vec3 pink = vec3(0.98, 0.18, 0.62);
    vec3 amber = vec3(1.0, 0.55, 0.12);
    vec3 c = mix(deep, pink, x);
    c = mix(c, amber, uDrive * uDrive * 0.5 * smoothstep(0.3, 0.9, r));
    vec3 col = c * grid * (0.8 + 0.5 * uBass);
    col += mix(pink, vec3(1.0, 0.7, 0.35), 0.4) * kr * 1.4;
    col += deep * exp(-r * r * 22.0) * 0.18;
    return col;
  }

  vec3 emit(vec2 p) {
    float amp = (0.35 + 0.65 * uEnergy) * (0.6 + 0.4 * uLevel) * (0.8 + 0.3 * uDrive);
    vec3 col = uPreset == 0 ? emitRays(p) : (uPreset == 1 ? emitShape(p) : emitTunnel(p));
    return col * amp * (uPreset == 2 ? 1.1 : 1.0);
  }

  void main() {
    float aspect = uRes.x / uRes.y;
    vec2 p = (vUv - 0.5) * 2.0;
    p.x *= aspect;

    vec3 prev = vec3(0.0);
    float fade = 4.8;
    if (uFirst < 0.5) {
      float rot = 0.0;
      float zoom = 0.0;
      float hue = 0.0;
      if (uPreset == 0) {
        rot = (0.1 + 0.3 * uMid) * uSpeed * uDt;
        zoom = 0.5 * uSpeed + 3.0 * uKick + 1.0 * uBass;
        fade = 4.6 + 0.6 * uDrive;
      } else if (uPreset == 1) {
        rot = -(0.22 + 0.5 * uBass) * uSpeed * uDt;
        zoom = 0.1 + 1.4 * uKick;
        fade = 5.4;
        hue = 0.16;
      } else {
        rot = (0.04 * uSpeed + 0.5 * uSnare) * uDt;
        zoom = (0.8 + 2.0 * uDrive) * uSpeed + 2.2 * uKick;
        fade = 5.2;
      }
      float cs = cos(rot);
      float sn = sin(rot);
      vec2 q = mat2(cs, -sn, sn, cs) * p;
      q *= exp(-uDt * zoom);
      q += uShake * (0.006 * uKick + 0.003 * uBass + 0.004 * uSnare);
      vec2 uv = vec2(q.x / aspect, q.y) * 0.5 + 0.5;
      uv = 1.0 - abs(1.0 - abs(uv));
      prev = texture2D(uPrev, uv).rgb;
      prev *= exp(-uDt * fade);
      float ang = uDt * hue;
      vec3 k = vec3(0.57735);
      prev = prev * cos(ang) + cross(k, prev) * sin(ang) + k * dot(k, prev) * (1.0 - cos(ang));
      prev = max(prev - 0.0015, 0.0);
    }
    gl_FragColor = vec4(min(prev + emit(p) * uDt * 7.0, vec3(4.5)), 1.0);
  }
`;

const DISPLAY_FRAG = /* glsl */ `
  ${COMMON}
  uniform sampler2D uTex;
  uniform float uKick, uDrive, uBass;
  uniform int uPreset;
  void main() {
    vec2 d = vUv - 0.5;
    float off = 0.0016 + 0.004 * uKick;
    vec3 c;
    c.r = texture2D(uTex, vUv + d * off).r;
    c.g = texture2D(uTex, vUv).g;
    c.b = texture2D(uTex, vUv - d * off).b;
    c = 1.0 - exp(-c * 1.2); // compresión suave: conserva la gradación
    c = pow(c, vec3(1.7 + 0.4 * uDrive)) * 1.7; // curva: el fondo cae a azul muy oscuro
    float l = dot(c, vec3(0.299, 0.587, 0.114));
    c = mix(vec3(l), c, 0.95 + 0.35 * uDrive + 0.2 * uBass);
    // temperatura de sección: fría en intros/breaks, más viva en drops (cada visualización con su sesgo)
    vec3 cold = uPreset == 2 ? vec3(0.9, 0.9, 1.05) : vec3(0.84, 0.96, 1.1);
    vec3 warm = uPreset == 2 ? vec3(1.1, 1.0, 0.92) : (uPreset == 1 ? vec3(1.05, 0.96, 1.0) : vec3(0.95, 1.0, 1.06));
    c *= mix(cold, warm, uDrive);
    // sin blancos quemados: rodilla suave que conserva el tono (luminancia máxima ~0.9)
    float m = max(c.r, max(c.g, c.b));
    if (m > 0.78) c *= (0.78 + 0.12 * (1.0 - exp(-(m - 0.78) / 0.12))) / m;
    float v = smoothstep(0.95, 0.25, length(d * vec2(1.0, 1.15)));
    vec3 base = vec3(0.0, 0.012, 0.07) * (0.6 + 0.8 * v);
    gl_FragColor = vec4(base + c * mix(0.55, 1.0, v), 1.0);
  }
`;

/**
 * Visualización ambiental con three.js: un quad a pantalla completa (cámara ortográfica) con un shader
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
            uSnare: { value: 0 },
            uDrive: { value: 0.45 },
            uSpeed: { value: 1 },
            uHits: { value: 0 },
            uPhase: { value: 0 },
            uAge: { value: 9 },
            uStr: { value: 0 },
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
          uniforms: { uTex: { value: null }, uKick: { value: 0 }, uDrive: { value: 0.45 }, uBass: { value: 0 }, uPreset: { value: 0 } }
        });
        const mesh = new THREE.Mesh(geometry, feedMat);
        mesh.frustumCulled = false;
        const scene = new THREE.Scene();
        scene.add(mesh);

        const dyn = createDynamics();
        const st = { t: 0, energy: 0.6, first: true, preset: -1, raf: 0, last: 0, bass: 0, mid: 0, treble: 0, level: 0, kick: 0, snare: 0, drive: 0.45, age: 9, str: 0, hits: 0, phase: 0, speed: 1, mapVer: -1, lastPos: -1, wasMap: false };

        const step = (dt, playing) => {
          const pr = propsRef.current;
          const pos = pr.getPositionMs ? pr.getPositionMs() : 0;
          const useMap = playing && !pr.reduced && hasVizMap();
          const useBpm = playing && !pr.reduced && !useMap && pr.bpm > 0;
          // seek / cambio de pista / mapa nuevo / vuelta de la pausa: se reinicia la dinámica (sin golpes fantasma)
          const ver = vizMapVersion();
          const jumped = st.lastPos >= 0 && (pos < st.lastPos - 50 || pos - st.lastPos > SEEK_JUMP_MS + dt * 1000);
          if (ver !== st.mapVer || jumped || (useMap && !st.wasMap)) {
            st.mapVer = ver;
            dyn.reset();
            st.age = 9;
            resetSampling();
          }
          st.lastPos = playing ? pos : -1;
          st.wasMap = useMap;
          if (useMap) {
            const lv = dyn.update(dt, sample(pos));
            st.bass = lv.bass;
            st.mid = lv.mid;
            st.treble = lv.high;
            st.level = lv.level;
            st.kick = lv.kick;
            st.snare = lv.snare;
            st.drive = lv.drive;
            st.age = lv.age;
            st.hits = lv.hits;
            st.str = lv.str;
          } else if (useBpm) {
            // pulso sintético: un golpe por negra, sincronizado con la posición
            const beats = (pos / 60000) * pr.bpm;
            const ph = beats - Math.floor(beats);
            const syn = Math.pow(1 - ph, 3);
            st.age = ph * (60 / pr.bpm);
            st.str = 1;
            st.kick = Math.max(st.kick * Math.exp(-dt / 0.14), syn);
            st.snare *= Math.exp(-dt / 0.1);
            st.bass += (0.7 * syn - st.bass) * Math.min(1, dt * 12);
            st.mid += (0.3 - st.mid) * Math.min(1, dt * 3);
            st.treble += (0.2 - st.treble) * Math.min(1, dt * 3);
            st.level += (0.4 - st.level) * Math.min(1, dt * 3);
            st.drive += (0.55 - st.drive) * Math.min(1, dt * 1.5);
          } else {
            // ambiental (sin mapa ni bpm) o en pausa: movimiento lento residual
            const live = playing ? 1 : 0.65;
            st.age += dt;
            const slow = 0.5 + 0.5 * Math.sin(st.t * 0.9);
            st.kick *= Math.exp(-dt / 0.14);
            st.snare *= Math.exp(-dt / 0.1);
            st.bass += (0.15 * live * slow - st.bass) * Math.min(1, dt * 3);
            st.mid += (0.3 * live - st.mid) * Math.min(1, dt * 3);
            st.treble += (0.2 * live - st.treble) * Math.min(1, dt * 3);
            st.level += (0.35 * live - st.level) * Math.min(1, dt * 3);
            st.drive += ((playing ? 0.5 : 0.42) - st.drive) * Math.min(1, dt * 1.5);
          }
          // la intensidad de sección gobierna también la velocidad de la escena (lento en intros, rápido en drops)
          st.speed += (0.6 + 0.9 * st.drive - st.speed) * Math.min(1, dt * 3);
          st.t += dt * st.speed;
          // avance del túnel: sigue a `drive` y cada bombo da un empujón
          st.phase += dt * (0.25 + 1.6 * st.drive + 4.0 * st.kick);
          st.energy += ((playing ? 1 : 0.4) - st.energy) * Math.min(1, dt * 4);
          const u = feedMat.uniforms;
          u.uTime.value = st.t;
          u.uKick.value = st.kick;
          u.uSnare.value = st.snare;
          u.uDrive.value = st.drive;
          u.uSpeed.value = st.speed;
          u.uAge.value = st.age;
          u.uStr.value = st.str;
          u.uHits.value = st.hits;
          u.uPhase.value = st.phase;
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
          dispMat.uniforms.uKick.value = st.kick;
          dispMat.uniforms.uDrive.value = st.drive;
          dispMat.uniforms.uBass.value = st.bass;
          dispMat.uniforms.uPreset.value = st.preset;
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
          const idx = propsRef.current.preset % PRESET_COUNT;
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
