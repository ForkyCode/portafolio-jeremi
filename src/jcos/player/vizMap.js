// Mapas de energía precalculados por pista, sincronizados con la posición de reproducción. El audio vive en
// un iframe de otro origen: no hay AnalyserNode, así que el visualizador lee estos mapas en lugar del audio.
//
// Formato v2 (`v: 2`): bass / mid / high / level / kick / snare / drive, un byte (0-255) por fotograma.
//   kick  = fuerza de golpe en graves (picos nítidos), snare = fuerza de golpe en medios/agudos,
//   drive = intensidad de la sección (energía suavizada ~2 s).
// Formato antiguo (sin `v`): solo bass/mid/high/level; kick/snare/drive se derivan al cargar.

/**
 * Compensación (ms) entre la posición estimada y lo que se oye; se muestrea en posición - LATENCY_MS.
 * Razonamiento: la posición que informa SoundCloud llega con ~15-30 ms de retraso del mensaje (la estimación
 * va ATRÁS del audio decodificado) y el audio decodificado va ~50-100 ms por delante de lo que sale por los
 * altavoces; además el fotograma tarda ~16-30 ms en llegar a pantalla. Visto desde el oído, con 0 el destello
 * saldría ~0-20 ms antes del sonido. Se prefiere que el golpe visual llegue 10-30 ms ANTES que después
 * (percepción: un destello que va por delante se siente "sincronizado", uno que va por detrás se siente tardío),
 * así que se resta muy poco: 15 ms deja el destello ~10-30 ms por delante con latencias típicas.
 * Valores positivos retrasan lo visual; negativos lo adelantan.
 */
export const LATENCY_MS = 15;

const cache = new Map(); // url -> mapa | null (fallo)
const inflight = new Map(); // url -> Promise
let active = null; // mapa de la pista actual (o null)
let wanted = '';
let offsetMs = 0;
let version = 0; // sube cada vez que cambia el mapa activo
let lastF = -1; // fotograma (fraccionario) de la última muestra, para la ventana de picos

function decode(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
  return out;
}

/** Media móvil centrada (ventana 2r+1) de un Uint8Array. */
function boxAvg(src, r) {
  const n = src.length;
  const out = new Uint8Array(n);
  const pre = new Float64Array(n + 1);
  for (let i = 0; i < n; i += 1) pre[i + 1] = pre[i] + src[i];
  for (let i = 0; i < n; i += 1) {
    const a = Math.max(0, i - r);
    const b = Math.min(n - 1, i + r);
    out[i] = Math.round((pre[b + 1] - pre[a]) / (b - a + 1));
  }
  return out;
}

/** Golpes derivados de una envolvente: subida respecto a lo previo, solo máximos locales con separación mínima. */
function deriveOnsets(env, fps, gain) {
  const n = env.length;
  const lag = Math.max(2, Math.round(fps * 0.06));
  const win = Math.max(6, Math.round(fps * 0.24));
  const d = new Float32Array(n);
  for (let i = 0; i < n; i += 1) {
    let sum = 0;
    let c = 0;
    for (let j = i - win; j <= i - lag; j += 1) {
      if (j >= 0) {
        sum += env[j];
        c += 1;
      }
    }
    d[i] = c ? Math.max(0, env[i] - sum / c) : 0;
  }
  const out = new Uint8Array(n);
  const half = Math.max(2, Math.round(fps * 0.08));
  for (let i = 0; i < n; i += 1) {
    if (d[i] < 8) continue;
    let isMax = true;
    for (let j = Math.max(0, i - half); j <= Math.min(n - 1, i + half) && isMax; j += 1) {
      if (j !== i && (d[j] > d[i] || (d[j] === d[i] && j < i))) isMax = false;
    }
    if (isMax) out[i] = Math.min(255, Math.round(d[i] * gain));
  }
  return out;
}

function parseMap(j) {
  const fps = Number(j.fps) > 0 ? Number(j.fps) : 50;
  const map = {
    fps,
    bass: decode(j.bass),
    mid: decode(j.mid),
    high: decode(j.high),
    level: decode(j.level)
  };
  let frames = Math.min(map.bass.length, map.mid.length, map.high.length, map.level.length);
  const v2 = Number(j.v) >= 2 && j.kick && j.snare && j.drive;
  if (v2) {
    map.kick = decode(j.kick);
    map.snare = decode(j.snare);
    map.drive = decode(j.drive);
    frames = Math.min(frames, map.kick.length, map.snare.length, map.drive.length);
  } else {
    // Mapa antiguo: se derivan en el momento.
    const hm = new Uint8Array(frames);
    for (let i = 0; i < frames; i += 1) hm[i] = Math.min(255, (map.mid[i] + map.high[i] * 1.5) / 2);
    map.kick = deriveOnsets(map.bass.subarray(0, frames), fps, 2.2);
    map.snare = deriveOnsets(hm, fps, 2.2);
    map.drive = boxAvg(map.level.subarray(0, frames), Math.round(fps * 1.0));
  }
  // Rango de la intensidad de sección en TODA la pista (percentiles 5-95): intro/break ~0, drop ~1 desde el primer segundo.
  const sorted = Uint8Array.from(map.drive.subarray(0, frames)).sort();
  map.driveLo = sorted[Math.floor(frames * 0.05)] / 255;
  map.driveSpan = Math.max(0.1, sorted[Math.floor(frames * 0.95)] / 255 - map.driveLo);
  map.frames = frames;
  if (map.frames < 2) throw new Error('empty');
  return map;
}

function fetchMap(url) {
  if (cache.has(url)) return Promise.resolve(cache.get(url));
  if (inflight.has(url)) return inflight.get(url);
  const p = fetch(url)
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
    .then((j) => {
      const map = parseMap(j);
      cache.set(url, map);
      return map;
    })
    .catch(() => {
      cache.set(url, null);
      return null;
    })
    .finally(() => inflight.delete(url));
  inflight.set(url, p);
  return p;
}

function setActive(m) {
  active = m;
  lastF = -1;
  version += 1;
}

/** Selecciona (y carga de forma diferida) el mapa de la pista actual. `url` vacío = sin mapa. */
export function selectVizMap(url, offset = 0) {
  wanted = url || '';
  offsetMs = Number(offset) || 0;
  if (!wanted) {
    if (active !== null) setActive(null);
    return;
  }
  if (cache.has(wanted)) {
    if (active !== cache.get(wanted)) setActive(cache.get(wanted));
    return;
  }
  if (active !== null) setActive(null);
  const asked = wanted;
  fetchMap(asked).then((m) => {
    if (wanted === asked) setActive(m);
  });
}

/** ¿Hay un mapa listo para la pista actual? */
export function hasVizMap() {
  return active !== null;
}

/** Cambia cada vez que cambia el mapa activo (el visualizador reinicia su normalización). */
export function vizMapVersion() {
  return version;
}

/** Olvida la ventana de picos (tras un seek, una pausa o un cambio de pista). */
export function resetSampling() {
  lastF = -1;
}

const out = { bass: 0, mid: 0, high: 0, level: 0, kick: 0, snare: 0, drive: 0 };

function lerpAt(arr, f) {
  const i = Math.floor(f);
  const a = arr[i];
  const b = arr[i + 1 < arr.length ? i + 1 : i];
  return (a + (b - a) * (f - i)) / 255;
}

/**
 * Valores 0..1 en la posición dada (ms). bass/mid/high/level/drive: interpolación lineal entre fotogramas.
 * kick/snare: MÁXIMO de los fotogramas entre la muestra anterior y esta (no se pierde ningún golpe aunque el
 * render vaya a menos fps que el mapa). Devuelve un objeto reutilizado.
 */
export function sample(positionMs) {
  const m = active;
  if (!m) {
    out.bass = 0;
    out.mid = 0;
    out.high = 0;
    out.level = 0;
    out.kick = 0;
    out.snare = 0;
    out.drive = 0;
    return out;
  }
  const f = Math.min(m.frames - 1, Math.max(0, ((positionMs + offsetMs - LATENCY_MS) / 1000) * m.fps));
  out.bass = lerpAt(m.bass, f);
  out.mid = lerpAt(m.mid, f);
  out.high = lerpAt(m.high, f);
  out.level = lerpAt(m.level, f);
  out.drive = clamp01((lerpAt(m.drive, f) - m.driveLo) / m.driveSpan);
  const hi = Math.floor(f);
  // Ventana (lastF, f]; si hay un salto (seek) o retroceso, solo el fotograma actual.
  let lo = lastF < 0 || f < lastF || f - lastF > m.fps * 0.5 ? hi : Math.floor(lastF) + 1;
  if (lo > hi) lo = hi;
  let k = 0;
  let s = 0;
  for (let i = lo; i <= hi; i += 1) {
    if (m.kick[i] > k) k = m.kick[i];
    if (m.snare[i] > s) s = m.snare[i];
  }
  out.kick = k / 255;
  out.snare = s / 255;
  lastF = f;
  return out;
}

// ---------------------------------------------------------------------------------------------------------
// Dinámica en el cliente: normalización adaptativa suave + envolventes con ataque de un fotograma.

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smoothstep = (a, b, x) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

export const KICK_TAU = 0.14; // s: caída exponencial del impulso de golpe de bombo
export const SNARE_TAU = 0.1; // s: caída del impulso de caja

/** Normaliza una banda continua con su rango reciente (pico con caída lenta, suelo = media lenta). */
function bandNorm() {
  let hi = 0;
  let lo = 0;
  let init = false;
  return {
    reset() {
      init = false;
    },
    run(dt, x, floor) {
      if (!init) {
        init = true;
        hi = Math.max(x, floor);
        lo = x * 0.5;
      }
      // al principio se adapta más rápido para no arrancar mal
      hi = Math.max(x, hi * Math.exp(-dt / 12), floor);
      lo += (x * 0.55 - lo) * (1 - Math.exp(-dt / 8));
      const span = Math.max(hi - lo, floor * 0.6);
      return clamp01((x - lo) / span);
    }
  };
}

/** Normaliza un detector de golpes: contra el pico reciente, con puerta suave para ruido de fondo. */
function hitNorm(lo = 0.18, up = 0.72) {
  let hi = 0;
  return {
    reset() {
      hi = 0;
    },
    run(dt, x, floor) {
      hi = Math.max(x, hi * Math.exp(-dt / 10), floor);
      return smoothstep(lo, up, x / hi);
    }
  };
}

/**
 * Convierte las muestras crudas del mapa en valores de visualización 0..1 (suavizados / con envolvente).
 * `update(dt, sample)` devuelve un objeto reutilizado { bass, mid, high, level, kick, snare, drive }.
 * `hits` cuenta los golpes de bombo disparados (para verificación).
 */
export function createDynamics() {
  const bBass = bandNorm();
  const bMid = bandNorm();
  const bHigh = bandNorm();
  const bLevel = bandNorm();
  const hKick = hitNorm(0.3, 0.82); // los golpes fuertes mandan; los débiles (notas de bajo) apenas empujan
  const hSnare = hitNorm();
  const v = { bass: 0, mid: 0, high: 0, level: 0, kick: 0, snare: 0, drive: 0.45, hits: 0, snares: 0, age: 9, str: 0 };
  const follow = (cur, x, dt, up, down) => cur + (x - cur) * (1 - Math.exp(-dt / (x > cur ? up : down)));

  return {
    values: v,
    reset() {
      bBass.reset();
      bMid.reset();
      bHigh.reset();
      bLevel.reset();
      hKick.reset();
      hSnare.reset();
      v.kick = 0;
      v.snare = 0;
      v.age = 9;
    },
    update(dt, s) {
      v.bass = follow(v.bass, bBass.run(dt, s.bass, 0.3), dt, 0.04, 0.24);
      v.mid = follow(v.mid, bMid.run(dt, s.mid, 0.2), dt, 0.05, 0.2);
      v.high = follow(v.high, bHigh.run(dt, s.high, 0.2), dt, 0.03, 0.12);
      v.level = follow(v.level, bLevel.run(dt, s.level, 0.3), dt, 0.1, 0.3);
      const k = hKick.run(dt, s.kick, 0.3);
      const prevK = v.kick;
      v.kick = Math.max(prevK * Math.exp(-dt / KICK_TAU), k);
      v.age += dt;
      if (k > 0.55 && k > prevK + 0.3) {
        v.hits += 1;
        v.age = 0; // tiempo desde el último golpe fuerte (para el anillo de choque)
        v.str = k;
      }
      const sn = hSnare.run(dt, s.snare, 0.3);
      const prevS = v.snare;
      v.snare = Math.max(prevS * Math.exp(-dt / SNARE_TAU), sn);
      if (sn > 0.4 && prevS < 0.3) v.snares += 1;
      // intensidad de sección: ya normalizada por el rango de toda la pista en sample(); aquí solo se suaviza
      v.drive = follow(v.drive, s.drive, dt, 0.7, 0.9);
      return v;
    },
    /** Sin mapa (pausa / pulso sintético): los impulsos decaen solos y la intensidad vuelve a un valor medio. */
    relax(dt, driveTarget = 0.45) {
      v.kick *= Math.exp(-dt / KICK_TAU);
      v.snare *= Math.exp(-dt / SNARE_TAU);
      v.age += dt;
      v.drive = follow(v.drive, driveTarget, dt, 1.2, 1.2);
    }
  };
}
