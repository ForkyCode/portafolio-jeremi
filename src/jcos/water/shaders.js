// Shaders del fondo "mar al atardecer" (three.js, ShaderMaterial / GLSL ES 3.00).
// Mundo del mar: camara en el origen a altura 1 mirando a +z. Un pixel (p, v) por debajo del horizonte
// esta a profundidad d = HORIZON - v (en unidades de alto, ya con el zoom aplicado).
// La simulacion usa coordenadas (p, 2*sqrt(d)): un circulo de la simulacion se ve como una elipse en
// perspectiva (mas pequena y aplastada hacia el horizonte). El dominio cubre TODO el trapecio visible.

export const HORIZON = 0.461; // 54 % de la altura contada desde arriba
export const D_MIN = 0.03; // profundidad minima simulada (casi el horizonte)
export const SIM_TEXEL = 0.0065; // tamano de celda en unidades de alto
export const SIM_MARGIN = 0.5; // margen (factor e^margen en d) fuera de vista, donde vive la esponja

// Zoom-out en pantallas verticales (mismo calculo en JS y en el SVG estatico).
export const viewScale = (aspect) => Math.min(1, Math.max(0.55, aspect / 1.3));

export const VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

// Ecuacion de onda amortiguada: r = altura, g = velocidad.
export const UPDATE_FRAG = /* glsl */ `
uniform sampler2D uTex;
uniform vec2 uDelta;
uniform float uDamping;
varying vec2 vUv;
void main() {
  vec4 info = texture2D(uTex, vUv);
  float avg = (
    texture2D(uTex, vUv - vec2(uDelta.x, 0.0)).r +
    texture2D(uTex, vUv + vec2(uDelta.x, 0.0)).r +
    texture2D(uTex, vUv - vec2(0.0, uDelta.y)).r +
    texture2D(uTex, vUv + vec2(0.0, uDelta.y)).r) * 0.25;
  info.g += (avg - info.r) * 2.0;
  vec2 ed = min(vUv, 1.0 - vUv);
  float sp = smoothstep(0.0, 0.05, min(ed.x, ed.y));
  info.g *= mix(0.80, uDamping, sp);
  info.r += info.g;
  info.r *= mix(0.97, 1.0, sp);
  gl_FragColor = info;
}
`;

// Gota: levanta un monticulo suave (coseno) en el centro.
export const DROP_FRAG = /* glsl */ `
uniform sampler2D uTex;
uniform vec2 uCenter;
uniform vec2 uDomSize;
uniform float uRadius;
uniform float uStrength;
varying vec2 vUv;
void main() {
  vec4 info = texture2D(uTex, vUv);
  float d = max(0.0, 1.0 - length((uCenter - vUv) * uDomSize) / uRadius);
  d = 0.5 - cos(d * 3.14159265) * 0.5;
  info.r += d * uStrength;
  gl_FragColor = info;
}
`;

export const SCENE_FRAG = /* glsl */ `
uniform sampler2D uSim;
uniform float uTime;
uniform vec2 uRes;
uniform float uSimGain;
uniform vec3 uDom;   // x: semiancho en p, y: minimo de 2*sqrt(d), z: rango
uniform vec2 uSimN;  // celdas (x, y)
uniform float uScale;
uniform float uTopDv;
varying vec2 vUv;

const float HZ = ${HORIZON.toFixed(4)};
const vec2 SUN = vec2(0.0, 0.646);
const float SUN_R = 0.27;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), f.x), f.y);
}

// ---------- cielo: degradado, rejilla en perspectiva, sol con franjas y halo ----------
// q = (x en alturas desde el centro, v desde abajo). px = tamano de pixel en esas unidades.
vec3 skyColor(vec2 q, float px, out float sunM) {
  float dv = max(q.y - HZ, 0.0);
  float t = clamp(dv / uTopDv, 0.0, 1.0);

  vec3 top = vec3(0.012, 0.014, 0.058);
  vec3 mid = vec3(0.060, 0.032, 0.210);
  vec3 hor = vec3(0.270, 0.145, 0.545);
  vec3 c = mix(hor, mid, smoothstep(0.0, 0.34, t));
  c = mix(c, top, smoothstep(0.20, 0.80, t));

  // rejilla en el cielo (techo en perspectiva con punto de fuga en el horizonte, bajo el sol)
  float inv = 1.0 / max(dv, 1e-3);
  float qh = inv / 0.216 - uTime * 0.045;
  float wq = px * inv * inv / 0.216 * 1.2;
  float dh = abs(fract(qh + 0.5) - 0.5);
  float lineH = (1.0 - smoothstep(0.5 * wq, 1.4 * wq + 0.02, dh)) * (1.0 - smoothstep(0.22, 0.60, wq)) * smoothstep(0.125, 0.185, dv);

  float a = (q.x / max(dv, 1e-3)) / 0.22;
  float wa = px * (1.0 / max(dv, 1e-3) + abs(q.x) * inv * inv) / 0.22 * 1.2;
  float dvx = abs(fract(a + 0.5) - 0.5);
  float lineV = (1.0 - smoothstep(0.5 * wa, 1.4 * wa + 0.01, dvx)) * (1.0 - smoothstep(0.30, 0.85, wa));
  lineV *= smoothstep(0.045, 0.20, dv);

  float pinkMix = 1.0 - smoothstep(0.04, 0.24, dv);
  pinkMix *= pinkMix;
  vec3 gBlue = vec3(0.36, 0.38, 1.0);
  vec3 gPink = vec3(1.0, 0.27, 0.66);
  vec3 gCol = mix(gBlue, gPink, pinkMix);
  float gI = mix(0.42, 1.0, pinkMix);
  float fadeTop = 1.0 - 0.42 * t;
  c += gCol * (lineH * gI * fadeTop + lineV * 0.55 * fadeTop);
  // hilera fina cerca del horizonte
  float fine = smoothstep(0.0, 0.1, dv) * (1.0 - smoothstep(0.1, 0.2, dv));
  c += vec3(0.15, 0.06, 0.28) * fine * 0.35 * (0.5 + 0.5 * sin(q.y * 1400.0));

  // sol
  vec2 s = q - SUN;
  float dist = length(s);
  float aa = px * 1.4;
  float disc = 1.0 - smoothstep(SUN_R - aa, SUN_R + aa * 0.5, dist);
  float ts = clamp((SUN.y + SUN_R - q.y) / (2.0 * SUN_R), 0.0, 1.0);
  vec3 sunTop = vec3(1.0, 0.54, 0.80);
  vec3 sunBot = vec3(1.0, 0.27, 0.64);
  vec3 sunC = mix(sunTop, sunBot, smoothstep(0.0, 0.85, ts));
  // franjas horizontales: densas arriba, desaparecen hacia abajo
  float per = 0.0074;
  float f = fract(q.y / per);
  float duty = mix(0.42, 0.0, smoothstep(0.08, 0.72, ts));
  float wl = px / per * 1.3;
  float stripe = (1.0 - smoothstep(duty - wl, duty + wl, f)) * step(0.001, duty);
  float stripeA = stripe * (1.0 - smoothstep(0.55, 0.75, ts)) * (1.0 - smoothstep(0.35, 0.5, wl));
  vec3 behind = sunC * vec3(0.80, 0.42, 0.78);
  vec3 sunShown = mix(sunC, behind, stripeA * 0.75);

  // halo suave
  float edge = max(dist - SUN_R, 0.0);
  float halo = exp(-edge * 8.0) * 0.40 + exp(-dist * 3.0) * 0.07;
  halo *= 1.0 - disc;
  vec3 haloCol = vec3(1.0, 0.24, 0.62);
  c += haloCol * halo;
  // neblina rosa a lo largo del horizonte
  c += vec3(0.95, 0.22, 0.60) * 0.10 * exp(-dv * 12.0) * exp(-q.x * q.x * 1.6);

  c = mix(c, sunShown, disc);
  sunM = disc * (1.0 - stripeA * 0.6) * 1.0 + halo * 0.55;
  return c;
}

// ---------- oleaje ambiental (suma de ondas direccionales con cresta afilada) ----------
const vec4 WV[7] = vec4[7](
  vec4( 0.10, 0.995,  1.1, 0.200),
  vec4( 0.55, 0.835,  1.9, 0.220),
  vec4(-0.60, 0.800,  3.2, 0.160),
  vec4( 0.80, 0.600,  5.5, 0.120),
  vec4(-0.90, 0.440, 10.0, 0.080),
  vec4( 0.30, 0.950, 18.0, 0.050),
  vec4(-0.50, 0.870, 32.0, 0.030)
);

// devuelve (altura, dH/dx, dH/dz); fp = tamano de pixel en mundo (x, z) para atenuar el alias.
vec3 ambient(vec2 w, vec2 fp) {
  float h = 0.0;
  vec2 g = vec2(0.0);
  for (int i = 0; i < 7; i++) {
    vec4 wv = WV[i];
    float k = wv.z;
    float ph = k * (wv.x * w.x + wv.y * w.y) + uTime * (0.55 + 0.42 * sqrt(k)) + float(i) * 1.7;
    float foot = length(vec2(wv.x * fp.x, wv.y * fp.y)) * k * 0.55;
    float att = exp(-foot * foot);
    float a = wv.w / k * att;
    h += a * (sin(ph) - 0.25 * cos(2.0 * ph));
    float dph = a * k * (cos(ph) + 0.5 * sin(2.0 * ph));
    g += vec2(wv.x, wv.y) * dph;
  }
  return vec3(h, g);
}

vec3 seaColor(vec2 pv, float px, float hpx) {
  float d = max(HZ - pv.y, 1e-3);
  float z = 1.0 / d;
  float wx = pv.x * z;

  vec2 fp = vec2(z / hpx, z * z / hpx);
  vec3 amb = ambient(vec2(wx, z), fp);

  // campo de alturas simulado (ondas del cursor)
  vec2 suv = vec2((pv.x + uDom.x) / (2.0 * uDom.x), (2.0 * sqrt(d) - uDom.y) / uDom.z);
  float m = smoothstep(0.0, 0.03, suv.x) * (1.0 - smoothstep(0.97, 1.0, suv.x)) * smoothstep(0.0, 0.03, suv.y) * (1.0 - smoothstep(0.97, 1.0, suv.y));
  vec2 e = 1.0 / uSimN;
  vec2 texel = vec2(2.0 * uDom.x / uSimN.x, uDom.z / uSimN.y);
  float hC = texture2D(uSim, suv).r;
  float hX = texture2D(uSim, suv + vec2(e.x, 0.0)).r - texture2D(uSim, suv - vec2(e.x, 0.0)).r;
  float hZ = texture2D(uSim, suv + vec2(0.0, e.y)).r - texture2D(uSim, suv - vec2(0.0, e.y)).r;
  // pendiente aproximada (se atenua suavemente con la distancia, pero sin apagarse cerca del horizonte)
  vec2 simS = vec2(hX / (2.0 * texel.x), -hZ / (2.0 * texel.y)) * pow(d, 0.3) * uSimGain * m;

  vec2 slope = amb.yz + simS;
  float ring = smoothstep(0.10, 0.60, length(simS));
  vec3 n = normalize(vec3(-slope.x, 1.0, -slope.y));

  vec3 r = normalize(vec3(pv.x, -d, 1.0));
  vec3 V = -r;
  vec3 R = reflect(r, n);
  R.y = max(R.y, 0.0);
  R.z = max(R.z, 0.06);
  vec2 q = vec2(R.x / R.z * 1.9, HZ + R.y / R.z);

  float cosT = max(dot(n, V), 0.0);
  float F = 0.03 + 0.97 * pow(1.0 - cosT, 5.0);

  float sunM;
  vec3 refl = skyColor(q, px * 2.0, sunM);

  // cuerpo del agua: azul noche con subsuperficie en las caras que miran al espectador
  float haze0 = exp(-d * 6.0);
  float facing = clamp(0.5 + slope.y * 2.6, 0.0, 1.0);
  float crestH = clamp(amb.x * 5.5 + 0.5, 0.0, 1.0);
  vec3 deep = vec3(0.016, 0.030, 0.110);
  vec3 blue = vec3(0.090, 0.260, 0.640);
  vec3 body = mix(deep, blue, 0.55 * facing * facing + 0.35 * crestH * crestH);
  body += vec3(0.05, 0.10, 0.18) * smoothstep(0.55, 1.0, crestH) * 0.8;

  vec3 col = mix(body, refl * 0.55, clamp(F * 1.15, 0.0, 1.0));
  // reflejo del sol: columna rosa rota por las olas
  col += vec3(1.0, 0.30, 0.66) * sunM * (0.30 + 0.5 * F) * (0.5 + 0.7 * facing);

  // brillos especulares
  vec3 L = normalize(vec3(0.0, SUN.y - HZ, 1.0));
  vec3 Hh = normalize(L + V);
  float ndh = max(dot(n, Hh), 0.0);
  col += vec3(1.0, 0.36, 0.70) * pow(ndh, 140.0) * 1.0;
  col += vec3(1.0, 0.82, 0.93) * pow(ndh, 900.0) * 2.4;
  vec3 L2 = normalize(vec3(-0.45, 0.30, 1.0));
  float ndh2 = max(dot(n, normalize(L2 + V)), 0.0);
  col += vec3(0.35, 0.80, 1.0) * pow(ndh2, 500.0) * 0.9;

  // realce de las ondas del cursor (crestas claras)
  col += mix(vec3(0.40, 0.70, 1.0), vec3(1.0, 0.55, 0.85), 0.5 * (1.0 - haze0)) * ring * 0.30;

  // espuma sutil en crestas y sobre las ondas del cursor
  float nz = vnoise(vec2(wx * 2.2, z * 5.0 + uTime * 0.5)) * 0.65 + vnoise(vec2(wx * 6.0, z * 13.0 - uTime * 0.7)) * 0.35;
  float foam = smoothstep(0.88, 1.15, amb.x * 5.5 + 0.5) * smoothstep(0.45, 0.75, nz) * 0.8;
  foam += smoothstep(0.012, 0.035, hC) * 0.18 * m;
  col += vec3(0.55, 0.78, 1.0) * foam * (0.6 + 0.4 * facing);

  // bruma del horizonte
  float haze = exp(-d * 13.0);
  col = mix(col, vec3(0.10, 0.13, 0.42) + vec3(0.30, 0.08, 0.20) * exp(-pv.x * pv.x * 2.4), haze * 0.5);
  return col;
}

void main() {
  vec2 res = uRes;
  float aspect = res.x / res.y;
  float px = 1.0 / (res.y * uScale);
  vec2 pv = vec2((vUv.x - 0.5) * aspect / uScale, HZ + (vUv.y - HZ) / uScale);

  vec3 col;
  if (pv.y > HZ) {
    float sm;
    col = skyColor(pv, px, sm);
  } else {
    col = seaColor(pv, px, res.y * uScale);
  }
  // linea de horizonte luminosa junto al sol
  float hl = exp(-abs(pv.y - HZ) / (px * 2.2)) * exp(-pv.x * pv.x * 5.0);
  col += vec3(1.0, 0.42, 0.78) * hl * 0.30;

  // brillo suave de los puntos mas claros (glow barato)
  col += max(col - 0.78, 0.0) * 0.22;

  // grano muy sutil + dither anti-banding
  float g = hash12(gl_FragCoord.xy + fract(uTime) * 91.7) - 0.5;
  float g2 = hash12(gl_FragCoord.yx * 1.37 + 17.0) - 0.5;
  col += g * 0.016 + (g2 / 255.0);

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;
