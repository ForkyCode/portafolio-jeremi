import React, { useEffect, useMemo, useState } from 'react';
import { viewScale } from './shaders.js';

// Version estatica (SVG) del fondo: misma composicion que el shader. Se ve mientras carga WebGL,
// con prefers-reduced-motion o si no hay WebGL. Geometria en unidades de 900 de alto.
const VW = 2400;
const VH = 900;
const CX = VW / 2;
const HZ = Math.round(VH * (1 - 0.461) * 10) / 10; // 485.1 -> horizonte
const SUN_R = 0.27 * VH;
const SUN_Y = VH * (1 - 0.646);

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

function useScale() {
  const [s, setS] = useState(() =>
    typeof window === 'undefined' ? 1 : viewScale(window.innerWidth / Math.max(1, window.innerHeight))
  );
  useEffect(() => {
    const on = () => setS(viewScale(window.innerWidth / Math.max(1, window.innerHeight)));
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return s;
}

export default function StaticBackdrop() {
  const sc = useScale();
  const TOP = HZ - (0.539 * VH) / sc; // borde superior visible (zoom-out en pantallas verticales)
  const BOT = HZ + (0.461 * VH) / sc; // borde inferior visible
  const geo = useMemo(() => {
    const hLines = [];
    for (let m = 6; m < 46; m++) {
      const y = HZ - (1 / (0.216 * m)) * VH;
      if (y > TOP - 2 && y < HZ - 0.14 * VH) hLines.push(y);
    }
    const vLines = [];
    for (let k = -24; k <= 24; k++) {
            const y1 = HZ - 0.16 * VH;
      const x1 = CX + k * 0.22 * 0.16 * VH;
      vLines.push([CX + k * 0.22 * (HZ - TOP) / VH * VH, TOP, x1, y1]);
    }
    // franjas del sol
    const stripes = [];
    const top = SUN_Y - SUN_R;
    const per = 0.0074 * VH;
    for (let y = top; y < SUN_Y + SUN_R; y += per) {
      const ts = (y - top) / (2 * SUN_R);
      const duty = 0.52 * (1 - smooth(0.08, 0.72, ts)) * (1 - smooth(0.55, 0.75, ts));
      if (duty > 0.02) stripes.push([y, duty * per]);
    }
    // destellos del reflejo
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
    // crestas
    const crests = [];
    const r2 = rng(31);
    for (let i = 0; i < 46; i++) {
      const t = Math.pow(r2(), 1.4);
      const y = HZ + 14 + t * (BOT - HZ - 20);
      const len = 90 + t * 520 + r2() * 160;
      const x = r2() * VW - len / 2;
      const amp = 2 + t * 12;
      crests.push({
        d: `M${x.toFixed(0)} ${y.toFixed(0)} q ${(len * 0.25).toFixed(0)} ${(-amp).toFixed(0)} ${(len * 0.5).toFixed(0)} 0 t ${(len * 0.5).toFixed(0)} 0`,
        o: 0.12 + t * 0.28,
        w: 1 + t * 2.2,
        c: r2() > 0.82 ? '#7fd6ff' : '#3a62c8'
      });
    }
    return { hLines, vLines, stripes, glints, crests };
  }, [TOP, BOT]);

  return (
    <svg
      viewBox={`0 ${TOP} ${VW} ${BOT - TOP}`}
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 h-full w-full"
      focusable="false"
    >
      <defs>
        <linearGradient id="bg-sky" x1="0" y1={TOP} x2="0" y2={HZ} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#04051a" />
          <stop offset="0.45" stopColor="#0f0833" />
          <stop offset="0.78" stopColor="#25125f" />
          <stop offset="1" stopColor="#4a2790" />
        </linearGradient>
        <linearGradient id="bg-grid" x1="0" y1={TOP} x2="0" y2={HZ} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#6068ff" stopOpacity="0.75" />
          <stop offset="0.5" stopColor="#7a5bff" stopOpacity="0.6" />
          <stop offset="0.8" stopColor="#d84fd2" stopOpacity="0.85" />
          <stop offset="1" stopColor="#ff4fa3" stopOpacity="0.95" />
        </linearGradient>
        <linearGradient id="bg-sun" x1="0" y1={SUN_Y - SUN_R} x2="0" y2={SUN_Y + SUN_R} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#ff8ccf" />
          <stop offset="0.85" stopColor="#ff4aa0" />
          <stop offset="1" stopColor="#ff3f95" />
        </linearGradient>
        <radialGradient id="bg-halo" cx={CX} cy={SUN_Y} r={SUN_R * 2.6} gradientUnits="userSpaceOnUse">
          <stop offset="0.37" stopColor="#ff3d9e" stopOpacity="0.55" />
          <stop offset="0.5" stopColor="#ff3d9e" stopOpacity="0.22" />
          <stop offset="1" stopColor="#ff3d9e" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="bg-sea" x1="0" y1={HZ} x2="0" y2={BOT} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#3a2a85" />
          <stop offset="0.12" stopColor="#1c1d62" />
          <stop offset="0.5" stopColor="#0e1546" />
          <stop offset="1" stopColor="#060a24" />
        </linearGradient>
        <linearGradient id="bg-col" x1="0" y1={HZ} x2="0" y2={BOT} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#ff5fb0" stopOpacity="0.8" />
          <stop offset="1" stopColor="#ff3d8f" stopOpacity="0.28" />
        </linearGradient>
        <linearGradient id="bg-colmask-g" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#000" />
          <stop offset="0.3" stopColor="#fff" />
          <stop offset="0.7" stopColor="#fff" />
          <stop offset="1" stopColor="#000" />
        </linearGradient>
        <mask id="bg-colmask" maskUnits="userSpaceOnUse" x={CX - 260} y={HZ} width="520" height={BOT - HZ}>
          <rect x={CX - 260} y={HZ} width="520" height={BOT - HZ} fill="url(#bg-colmask-g)" />
        </mask>
        <mask id="bg-sunmask" maskUnits="userSpaceOnUse" x="0" y={TOP} width={VW} height={BOT - TOP}>
          <rect y={TOP} width={VW} height={BOT - TOP} fill="#fff" />
          {geo.stripes.map(([y, h]) => (
            <rect key={y} x={CX - SUN_R} y={y} width={SUN_R * 2} height={h} fill="#000" />
          ))}
        </mask>
        <clipPath id="bg-above">
          <rect y={TOP} width={VW} height={HZ - TOP} />
        </clipPath>
      </defs>

      <rect y={TOP} width={VW} height={HZ - TOP} fill="url(#bg-sky)" />

      <g stroke="url(#bg-grid)" strokeWidth="1.5" fill="none">
        {geo.vLines.map(([x0, y0, x1, y1]) => (
          <line key={x0} x1={x0} y1={y0} x2={x1} y2={y1} />
        ))}
        {geo.hLines.map((y) => (
          <line key={y} x1="0" y1={y} x2={VW} y2={y} />
        ))}
      </g>

      <g clipPath="url(#bg-above)">
        <circle cx={CX} cy={SUN_Y} r={SUN_R * 2.6} fill="url(#bg-halo)" />
        <g mask="url(#bg-sunmask)">
          <circle cx={CX} cy={SUN_Y} r={SUN_R} fill="url(#bg-sun)" />
        </g>
      </g>

      <rect x="0" y={HZ} width={VW} height={BOT - HZ} fill="url(#bg-sea)" />
      {geo.crests.map((c) => (
        <path key={c.d} d={c.d} fill="none" stroke={c.c} strokeOpacity={c.o} strokeWidth={c.w} strokeLinecap="round" />
      ))}
      <g mask="url(#bg-colmask)">
        <polygon
          points={`${CX - 30},${HZ} ${CX + 30},${HZ} ${CX + 200},${BOT} ${CX - 200},${BOT}`}
          fill="url(#bg-col)"
          opacity="0.22"
        />
        {geo.glints.map(([x, y, w, h, o], i) => (
          <rect key={i} x={x} y={y} width={w} height={h} rx={h / 2} fill="#ff7cc4" opacity={o} />
        ))}
      </g>
      <rect x="0" y={HZ - 1} width={VW} height="3" fill="#ff6fb6" opacity="0.18" />
      <ellipse cx={CX} cy={HZ} rx="190" ry="6" fill="#ff5fb0" opacity="0.4" />
    </svg>
  );
}
