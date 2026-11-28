// Mapas de energía precalculados por pista (graves/medios/agudos/nivel por fotograma), sincronizados con la
// posición de reproducción. El audio vive en un iframe de otro origen: no hay AnalyserNode, así que el
// visualizador lee estos mapas en lugar del audio.

/** Compensación (ms) entre la posición que informa SoundCloud y lo que se oye: se muestrea en posición - LATENCY_MS. */
export const LATENCY_MS = 60;

const cache = new Map(); // url -> mapa | null (fallo)
const inflight = new Map(); // url -> Promise
let active = null; // mapa de la pista actual (o null)
let wanted = '';
let offsetMs = 0;

function decode(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
  return out;
}

function fetchMap(url) {
  if (cache.has(url)) return Promise.resolve(cache.get(url));
  if (inflight.has(url)) return inflight.get(url);
  const p = fetch(url)
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
    .then((j) => {
      const map = {
        fps: Number(j.fps) > 0 ? Number(j.fps) : 50,
        bass: decode(j.bass),
        mid: decode(j.mid),
        high: decode(j.high),
        level: decode(j.level)
      };
      map.frames = Math.min(map.bass.length, map.mid.length, map.high.length, map.level.length);
      if (map.frames < 2) throw new Error('empty');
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

/** Selecciona (y carga de forma diferida) el mapa de la pista actual. `url` vacío = sin mapa. */
export function selectVizMap(url, offset = 0) {
  wanted = url || '';
  offsetMs = Number(offset) || 0;
  if (!wanted) {
    active = null;
    return;
  }
  if (cache.has(wanted)) {
    active = cache.get(wanted);
    return;
  }
  active = null;
  const asked = wanted;
  fetchMap(asked).then((m) => {
    if (wanted === asked) active = m;
  });
}

/** ¿Hay un mapa listo para la pista actual? */
export function hasVizMap() {
  return active !== null;
}

const out = { bass: 0, mid: 0, high: 0, level: 0 };

function lerpAt(arr, f) {
  const i = Math.floor(f);
  const a = arr[i];
  const b = arr[i + 1 < arr.length ? i + 1 : i];
  return (a + (b - a) * (f - i)) / 255;
}

/** Valores 0..1 en la posición dada (ms), con interpolación lineal entre fotogramas. Devuelve un objeto reutilizado. */
export function sample(positionMs) {
  const m = active;
  if (!m) {
    out.bass = 0;
    out.mid = 0;
    out.high = 0;
    out.level = 0;
    return out;
  }
  const f = Math.min(m.frames - 1, Math.max(0, ((positionMs + offsetMs - LATENCY_MS) / 1000) * m.fps));
  out.bass = lerpAt(m.bass, f);
  out.mid = lerpAt(m.mid, f);
  out.high = lerpAt(m.high, f);
  out.level = lerpAt(m.level, f);
  return out;
}
