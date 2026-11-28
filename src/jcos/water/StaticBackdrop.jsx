import React, { useLayoutEffect, useRef } from 'react';
import { viewScale } from './shaders.js';

// Version estatica del fondo: misma composicion que el shader. Se ve mientras carga WebGL,
// con prefers-reduced-motion o si no hay WebGL. Geometria en unidades de 900 de alto.
// Se dibuja una vez en un <canvas> 2D (y de nuevo al cambiar de tamano). Como SVG, las mascaras,
// degradados y trazos obligaban al compositor a compilar y rasterizar muchos programas de GPU
// distintos y bloqueaban el hilo principal unos 600 ms al montar el escritorio.
const VW = 2400;
const VH = 900;
const CX = VW / 2;
const HZ = Math.round(VH * (1 - 0.461) * 10) / 10; // 485.1 -> horizonte
const SUN_R = 0.27 * VH;
const SUN_Y = VH * (1 - 0.646);
const MAX_PIXELS = 4.5e6;

function rng(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// Geometria dependiente del recorte vertical visible (TOP..BOT).
function buildGeo(TOP, BOT) {
  const hLines = [];
  for (let m = 6; m < 46; m++) {
    const y = HZ - (1 / (0.216 * m)) * VH;
    if (y > TOP - 2 && y < HZ - 0.14 * VH) hLines.push(y);
  }
  const vLines = [];
  const y1 = HZ - 0.16 * VH;
  for (let k = -24; k <= 24; k++) {
    vLines.push([CX + k * 0.22 * (HZ - TOP), TOP, CX + k * 0.22 * 0.16 * VH, y1]);
  }
  // Franjas del sol.
  const stripes = [];
  const top = SUN_Y - SUN_R;
  const per = 0.0074 * VH;
  for (let y = top; y < SUN_Y + SUN_R; y += per) {
    const ts = (y - top) / (2 * SUN_R);
    const duty = 0.52 * (1 - smooth(0.08, 0.72, ts)) * (1 - smooth(0.55, 0.75, ts));
    if (duty > 0.02) stripes.push([y, duty * per]);
  }
  // Sol: una ruta con las franjas ya recortadas. Cada tramo es el disco entre dos franjas, cortado en el horizonte.
  const sunBottom = Math.min(HZ, SUN_Y + SUN_R);
  const halfAt = (y) => Math.sqrt(Math.max(0, SUN_R * SUN_R - (y - SUN_Y) ** 2));
  const f = (n) => n.toFixed(2);
  const slab = (ya, yb) => {
    const a = Math.min(ya, sunBottom);
    const b = Math.min(yb, sunBottom);
    if (b - a < 0.05) return '';
    const wa = halfAt(a);
    const wb = halfAt(b);
    return `M${f(CX - wa)} ${f(a)}L${f(CX + wa)} ${f(a)}A${SUN_R} ${SUN_R} 0 0 1 ${f(CX + wb)} ${f(b)}L${f(CX - wb)} ${f(b)}A${SUN_R} ${SUN_R} 0 0 1 ${f(CX - wa)} ${f(a)}Z`;
  };
  let sun = '';
  let cur = top;
  for (const [y, h] of stripes) {
    sun += slab(cur, y);
    cur = y + h;
  }
  sun += slab(cur, SUN_Y + SUN_R);
  // Destellos del reflejo.
  const r = rng(7);
  const glints = [];
  for (let i = 0; i < 70; i++) {
    const t = Math.pow(r(), 0.8); // 0 horizonte -> 1 borde inferior
    const y = HZ + 6 + t * (BOT - HZ - 8);
    const spread = 40 + t * 210;
    const x = CX + (r() - 0.5) * 2 * spread * (0.4 + r() * 0.6);
    const w = 8 + r() * (24 + t * 70);
    const o = 0.25 + r() * 0.55;
    glints.push([x - w / 2, y, w, 1.4 + t * 2.6, o]);
  }
  // Crestas.
  const crests = [];
  const r2 = rng(31);
  for (let i = 0; i < 46; i++) {
    const t = Math.pow(r2(), 1.4);
    const y = HZ + 14 + t * (BOT - HZ - 20);
    const len = 90 + t * 520 + r2() * 160;
    const x = r2() * VW - len / 2;
    const amp = 2 + t * 12;
    crests.push({
      path: new Path2D(
        `M${x.toFixed(0)} ${y.toFixed(0)} q ${(len * 0.25).toFixed(0)} ${(-amp).toFixed(0)} ${(len * 0.5).toFixed(0)} 0 t ${(len * 0.5).toFixed(0)} 0`
      ),
      o: 0.12 + t * 0.28,
      w: 1 + t * 2.2,
      c: r2() > 0.82 ? '#7fd6ff' : '#3a62c8'
    });
  }
  return { hLines, vLines, glints, crests, sunPath: new Path2D(sun) };
}

function gradient(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  stops.forEach(([o, c]) => g.addColorStop(o, c));
  return g;
}

function draw(canvas, cw, ch) {
  if (!cw || !ch) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(MAX_PIXELS / (cw * ch)));
  const pw = Math.round(cw * dpr);
  const ph = Math.round(ch * dpr);
  if (canvas.width !== pw || canvas.height !== ph) {
    canvas.width = pw;
    canvas.height = ph;
  }
  // Dibujo unico: raster por CPU (willReadFrequently) en vez de programas de GPU para degradados y trazados.
  // Dibujo unico: raster por CPU (willReadFrequently) en vez de programas de GPU para degradados y trazados;
  // con el lienzo acelerado el compositor bloqueaba el hilo principal 400-600 ms en el primer fotograma.
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return;

  const sc = viewScale(cw / Math.max(1, ch));
  const TOP = HZ - (0.539 * VH) / sc; // borde superior visible (zoom-out en pantallas verticales)
  const BOT = HZ + (0.461 * VH) / sc; // borde inferior visible
  const geo = buildGeo(TOP, BOT);
  // Equivale a viewBox="0 TOP VW (BOT-TOP)" con preserveAspectRatio="xMidYMid slice".
  const k = Math.max(cw / VW, ch / (BOT - TOP));
  const base = [dpr * k, 0, 0, dpr * k, dpr * ((cw - VW * k) / 2), dpr * ((ch - (BOT - TOP) * k) / 2 - TOP * k)];
  ctx.setTransform(...base);
  ctx.clearRect(-1e4, -1e4, 2e4, 2e4);

  // Cielo.
  ctx.fillStyle = gradient(ctx, 0, TOP, 0, HZ, [
    [0, '#04051a'],
    [0.45, '#0f0833'],
    [0.78, '#25125f'],
    [1, '#4a2790']
  ]);
  ctx.fillRect(0, TOP, VW, HZ - TOP);

  // Rejilla.
  ctx.strokeStyle = gradient(ctx, 0, TOP, 0, HZ, [
    [0, 'rgba(96,104,255,.75)'],
    [0.5, 'rgba(122,91,255,.6)'],
    [0.8, 'rgba(216,79,210,.85)'],
    [1, 'rgba(255,79,163,.95)']
  ]);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (const [x0, y0, x1, y1b] of geo.vLines) {
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1b);
  }
  for (const y of geo.hLines) {
    ctx.moveTo(0, y);
    ctx.lineTo(VW, y);
  }
  ctx.stroke();

  // Halo (el degradado acaba transparente: el rectangulo equivale al circulo recortado en el horizonte) y sol.
  const halo = ctx.createRadialGradient(CX, SUN_Y, 0, CX, SUN_Y, SUN_R * 2.6);
  halo.addColorStop(0.37, 'rgba(255,61,158,.55)');
  halo.addColorStop(0.5, 'rgba(255,61,158,.22)');
  halo.addColorStop(1, 'rgba(255,61,158,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(CX - SUN_R * 2.6, TOP, SUN_R * 5.2, HZ - TOP);
  ctx.fillStyle = gradient(ctx, 0, SUN_Y - SUN_R, 0, SUN_Y + SUN_R, [
    [0, '#ff8ccf'],
    [0.85, '#ff4aa0'],
    [1, '#ff3f95']
  ]);
  ctx.fill(geo.sunPath);

  // Mar y crestas.
  ctx.fillStyle = gradient(ctx, 0, HZ, 0, BOT, [
    [0, '#3a2a85'],
    [0.12, '#1c1d62'],
    [0.5, '#0e1546'],
    [1, '#060a24']
  ]);
  ctx.fillRect(0, HZ, VW, BOT - HZ);
  ctx.lineCap = 'round';
  for (const c of geo.crests) {
    ctx.globalAlpha = c.o;
    ctx.strokeStyle = c.c;
    ctx.lineWidth = c.w;
    ctx.stroke(c.path);
  }
  ctx.globalAlpha = 1;

  // Columna de reflejo: poligono y destellos desvanecidos hacia los lados (capa aparte + mascara horizontal).
  const layer = document.createElement('canvas');
  layer.width = pw;
  layer.height = ph;
  const lc = layer.getContext('2d', { willReadFrequently: true });
  if (lc) {
    lc.setTransform(...base);
    lc.globalAlpha = 0.22;
    lc.fillStyle = gradient(lc, 0, HZ, 0, BOT, [
      [0, 'rgba(255,95,176,.8)'],
      [1, 'rgba(255,61,143,.28)']
    ]);
    lc.beginPath();
    lc.moveTo(CX - 30, HZ);
    lc.lineTo(CX + 30, HZ);
    lc.lineTo(CX + 200, BOT);
    lc.lineTo(CX - 200, BOT);
    lc.closePath();
    lc.fill();
    lc.fillStyle = '#ff7cc4';
    for (const [x, y, w, h, o] of geo.glints) {
      lc.globalAlpha = o;
      lc.beginPath();
      lc.roundRect(x, y, w, h, h / 2);
      lc.fill();
    }
    lc.globalAlpha = 1;
    lc.globalCompositeOperation = 'destination-in';
    lc.fillStyle = gradient(lc, CX - 260, 0, CX + 260, 0, [
      [0, 'rgba(0,0,0,0)'],
      [0.3, '#000'],
      [0.7, '#000'],
      [1, 'rgba(0,0,0,0)']
    ]);
    lc.fillRect(CX - 260, HZ, 520, BOT - HZ);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(layer, 0, 0);
    ctx.restore();
  }

  // Linea y brillo del horizonte.
  ctx.fillStyle = '#ff6fb6';
  ctx.globalAlpha = 0.18;
  ctx.fillRect(0, HZ - 1, VW, 3);
  ctx.fillStyle = '#ff5fb0';
  ctx.globalAlpha = 0.4;
  ctx.beginPath();
  ctx.ellipse(CX, HZ, 190, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

export default function StaticBackdrop() {
  const ref = useRef(null);

  useLayoutEffect(() => {
    const canvas = ref.current;
    if (!canvas) return undefined;
    // El lienzo ocupa todo el viewport: se usa window.* para no forzar un layout al montar.
    let w = window.innerWidth;
    let h = window.innerHeight;
    draw(canvas, w, h);
    let raf = 0;
    // Redibuja (una vez por fotograma) solo si el tamano cambia de verdad.
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (Math.abs(width - w) < 0.5 && Math.abs(height - h) < 0.5) return;
      w = width;
      h = height;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => draw(canvas, w, h));
    });
    ro.observe(canvas);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className="absolute inset-0 h-full w-full" />;
}
