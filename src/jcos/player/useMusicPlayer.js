import { useEffect, useSyncExternalStore } from 'react';
import { tracks } from '../../data/tracks.js';

const VOL_KEY = 'jcos_music_volume_v2'; // v2: el valor por defecto pasó a 10 %
const STEP = 10;
const API_SRC = 'https://w.soundcloud.com/player/api.js';
const BLOCK_TOUCH_MS = 2500; // en táctil se ofrece antes el toque directo
const BLOCK_MS = 10000; // sin evento PLAY en este tiempo => autoplay bloqueado
const EMIT_MS = 250; // el estado `time` de React se actualiza como mucho 4 veces por segundo
const OPTS = {
  hide_related: true,
  show_comments: false,
  show_user: false,
  show_reposts: false,
  show_teaser: false,
  visual: false,
  buying: false,
  sharing: false,
  download: false
};

function readVolume() {
  try {
    const raw = window.localStorage.getItem(VOL_KEY);
    if (raw !== null) {
      const n = Number(raw);
      if (Number.isFinite(n)) return Math.min(100, Math.max(0, Math.round(n / STEP) * STEP));
    }
  } catch {
    /* sin almacenamiento */
  }
  return 10;
}

const secs = (ms) => (ms > 0 ? ms / 1000 : 0);

// ---- Estado compartido (singleton, fuera de React: los iframes no se destruyen nunca) ----
let state = {
  idx: 0,
  playing: false,
  started: false,
  loading: false,
  notice: '', // '' | 'error' | 'blocked'
  needsTap: false, // true mientras el reproductor de SoundCloud está visible esperando un toque directo
  volume: readVolume(),
  time: 0,
  duration: tracks[0] ? secs(tracks[0].durationMs) : 0,
  durations: Object.fromEntries(tracks.map((t, i) => [i, Math.round(secs(t.durationMs))]))
};
const listeners = new Set();
function set(patch) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}
const subscribe = (l) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const getState = () => state;

// Si este módulo se recarga en caliente (desarrollo), los reproductores de la instancia anterior quedarían
// sonando sin control: se eliminan al cargar, para que el estado y el audio nunca se desincronicen.
if (typeof document !== 'undefined') {
  document.querySelectorAll('iframe[data-jcos-sc]').forEach((f) => f.remove());
}

// El iframe de SoundCloud vive oculto. En teléfonos el navegador solo deja arrancar el audio con un toque
// DENTRO del propio iframe, así que cuando hace falta se muestra como una tarjeta abajo para ese toque.
const FRAME_HIDDEN =
  'position:fixed;left:0;bottom:0;width:300px;height:120px;border:0;opacity:0;pointer-events:none;z-index:-1';
const FRAME_SHOWN =
  'position:fixed;left:50%;bottom:12px;transform:translateX(-50%);width:min(94vw,380px);height:120px;border:2px solid #FF5FA2;border-radius:6px;box-shadow:5px 5px 0 #3DE6F0;background:#0A0414;opacity:1;pointer-events:auto;z-index:2147483000';
// En táctil se usa un solo reproductor: el toque del usuario solo desbloquea el audio de ese iframe.
const TOUCH = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(pointer: coarse)').matches;

let audible = false; // el audio de la reproducción actual ya avanzó de verdad
let playFrom = -1;

let apiPromise = null;
let initPromise = null;
// Dos reproductores de SoundCloud: el activo y uno de reserva con la pista siguiente ya cargada,
// para que "siguiente" y el fin de pista arranquen sin esperar a que SoundCloud cargue.
let slots = [];
let active = 0;
let wantPlay = false;
let mutedFlag = false;
let errors = 0;
let blockTimer = 0;
let noticeTimer = 0;
let lastEmit = 0;
let pos = { ms: 0, at: 0 };
let posCorr = null; // corrección que converge a la posición real del último PLAY_PROGRESS
let awaitProgress = false; // tras PLAY, hasta el primer PLAY_PROGRESS de esa reproducción
let lastOutMs = -1; // última posición devuelta (garantiza monotonía)

const norm = (i) => ((i % tracks.length) + tracks.length) % tracks.length;
const cur = () => slots[active];

function loadApi() {
  if (apiPromise) return apiPromise;
  apiPromise = new Promise((resolve, reject) => {
    if (window.SC && window.SC.Widget) {
      resolve(window.SC);
      return;
    }
    const s = document.createElement('script');
    s.src = API_SRC;
    s.async = true;
    s.onload = () => (window.SC && window.SC.Widget ? resolve(window.SC) : reject(new Error('sc')));
    s.onerror = () => reject(new Error('sc'));
    document.head.appendChild(s);
  });
  apiPromise.catch(() => {
    apiPromise = null;
  });
  return apiPromise;
}

function widgetSrc(url) {
  const q = Object.entries(OPTS)
    .map(([k, v]) => `${k}=${v}`)
    .join('&');
  return `https://w.soundcloud.com/player/?url=${encodeURIComponent(url)}&auto_play=false&${q}`;
}

function showNotice(kind) {
  window.clearTimeout(noticeTimer);
  set({ notice: kind });
  // El aviso de "toca el reproductor" se queda hasta que arranque; los demás se van solos.
  if (kind !== 'blocked') noticeTimer = window.setTimeout(() => set({ notice: '' }), 4000);
}

/** Muestra el reproductor de SoundCloud activo para que el usuario lo toque directamente. */
function revealFrame() {
  if (!slots.length || state.needsTap) return;
  cur().frame.style.cssText = FRAME_SHOWN;
  set({ needsTap: true, loading: false });
  showNotice('blocked');
}
function hideFrames() {
  slots.forEach((sl) => {
    sl.frame.style.cssText = FRAME_HIDDEN;
  });
  if (state.needsTap) set({ needsTap: false, notice: '' });
}

function armBlockTimer() {
  window.clearTimeout(blockTimer);
  blockTimer = window.setTimeout(() => {
    if (audible) return;
    // El navegador no dejó arrancar el audio por código: se ofrece el toque directo.
    revealFrame();
  }, TOUCH ? BLOCK_TOUCH_MS : BLOCK_MS);
}

/** El volumen y el silencio se aplican siempre a los dos reproductores (SoundCloud usa 0–100). */
function applyVolume() {
  const v = mutedFlag ? 0 : state.volume;
  slots.forEach((s) => {
    try {
      s.widget.setVolume(v);
    } catch {
      /* reproductor aún sin cargar */
    }
  });
}

function setDuration(ms) {
  if (!(ms > 0)) return;
  const sec = Math.round(ms / 1000);
  set({
    duration: ms / 1000,
    durations: state.durations[state.idx] === sec ? state.durations : { ...state.durations, [state.idx]: sec }
  });
}

function startPlayback(slot) {
  armBlockTimer();
  try {
    slot.widget.setVolume(mutedFlag ? 0 : state.volume);
    slot.widget.play();
  } catch {
    /* se reintenta cuando el reproductor avise de que está listo */
  }
}

/** Un reproductor terminó de cargar su pista (evento READY o callback de load). */
function slotReady(slot) {
  slot.ready = true;
  applyVolume();
  if (slot !== cur()) return;
  slot.widget.getDuration(setDuration);
  if (wantPlay && !state.playing) startPlayback(slot);
}

function fail() {
  errors += 1;
  window.clearTimeout(blockTimer);
  set({ playing: false, loading: false });
  showNotice('error');
  if (errors < tracks.length) go(state.idx + 1, true);
  else {
    errors = 0;
    wantPlay = false;
  }
}

function onPlay() {
  errors = 0;
  pos = { ms: pos.ms, at: performance.now() };
  awaitProgress = true; // no se extrapola hasta el primer PLAY_PROGRESS (SoundCloud emite PLAY antes de que el audio avance)
  applyVolume();
  // PLAY no garantiza sonido: si el navegador bloquea el audio, SoundCloud emite PLAY igualmente y el tiempo no
  // avanza. Hasta ver avanzar el audio (onProgress) se mantiene el temporizador que ofrece el toque directo.
  audible = false;
  playFrom = -1;
  armBlockTimer();
  set({ playing: true, started: true, loading: false });
}
function onPause() {
  pos = { ms: getPositionMs(), at: performance.now() };
  set({ playing: false });
  // Pausa sin que el audio llegara a avanzar y sin que el usuario la pidiera: fue un bloqueo del navegador.
  if (wantPlay && !audible) {
    window.clearTimeout(blockTimer);
    revealFrame();
  }
}
function onProgress(e) {
  const now = performance.now();
  // Posición suave: la salida actual se conserva y la diferencia con el valor real se absorbe linealmente
  // (>= 100 ms, nunca más rápido que 2x ni hacia atrás); un salto grande (seek) no se suaviza.
  const c0 = state.playing ? getPositionMs() - e.currentPosition : 0;
  awaitProgress = false;
  // El audio suena de verdad cuando la posición avanza respecto a la primera lectura tras PLAY.
  if (!audible) {
    if (playFrom < 0) playFrom = e.currentPosition;
    else if (e.currentPosition > playFrom + 120) {
      audible = true;
      window.clearTimeout(blockTimer);
      hideFrames();
      ensureSpare();
    }
  }
  pos = { ms: e.currentPosition, at: now };
  posCorr = Math.abs(c0) < 500 ? { c0, T: Math.max(100, 2 * Math.abs(c0)), posAt: now } : null;
  if (now - lastEmit >= EMIT_MS) {
    lastEmit = now;
    set({ time: e.currentPosition / 1000 });
  }
}

function makeSlot(SC, idx) {
  const f = document.createElement('iframe');
  f.title = 'SoundCloud';
  f.dataset.jcosSc = '1';
  // encrypted-media y unload: el reproductor de SoundCloud los usa; sin permiso llena la consola de avisos.
  f.allow = 'autoplay; encrypted-media; unload';
  f.setAttribute('aria-hidden', 'true');
  f.tabIndex = -1;
  f.width = '300';
  f.height = '120';
  f.style.cssText = FRAME_HIDDEN;
  f.src = widgetSrc(tracks[idx].url);
  document.body.appendChild(f);
  const slot = { widget: SC.Widget(f), frame: f, idx, ready: false };
  const E = SC.Widget.Events;
  const mine = (fn) => (e) => {
    if (slot === cur()) fn(e);
  };
  slot.widget.bind(E.READY, () => slotReady(slot));
  slot.widget.bind(E.PLAY, () => {
    // El de reserva nunca debe sonar: si arranca solo, se detiene.
    if (slot === cur()) onPlay();
    else slot.widget.pause();
  });
  slot.widget.bind(E.PAUSE, mine(onPause));
  slot.widget.bind(E.PLAY_PROGRESS, mine(onProgress));
  slot.widget.bind(E.FINISH, mine(() => go(state.idx + 1, true)));
  slot.widget.bind(E.ERROR, mine(fail));
  return slot;
}

/** Crea los dos reproductores (una sola vez): al quedar libre el navegador o en el primer play. */
function ensureWidget() {
  if (initPromise) return initPromise;
  initPromise = loadApi()
    .then((SC) => {
      // Al principio solo el reproductor activo: cargar dos a la vez retrasa el arranque, sobre todo en móvil.
      // El de reserva (pista siguiente) se crea cuando el primero ya está sonando (ver ensureSpare).
      slots = [makeSlot(SC, state.idx)];
      active = 0;
    })
    .catch(() => {
      initPromise = null;
      slots = [];
      wantPlay = false;
      set({ loading: false });
      showNotice('error');
    });
  return initPromise;
}

/** Crea el reproductor de reserva con la pista siguiente, una vez que el activo ya suena. */
function ensureSpare() {
  if (TOUCH || slots.length !== 1 || tracks.length < 2 || !window.SC || !window.SC.Widget) return;
  slots.push(makeSlot(window.SC, norm(state.idx + 1)));
}

/** Carga una pista en un reproductor. READY no vuelve a dispararse tras load(): se usa su callback. */
function loadInto(slot, idx) {
  slot.ready = false;
  slot.idx = idx;
  slot.widget.load(tracks[idx].url, { ...OPTS, auto_play: false, callback: () => slotReady(slot) });
}

/** Cambia a la pista `i`. Si el de reserva ya la tiene cargada, arranca al instante. */
function go(i, play) {
  const t = norm(i);
  wantPlay = play;
  pos = { ms: 0, at: performance.now() };
  lastEmit = 0;
  window.clearTimeout(blockTimer);
  set({ idx: t, time: 0, duration: secs(tracks[t].durationMs), playing: false, loading: play });
  if (!slots.length) {
    if (play) ensureWidget();
    return;
  }
  hideFrames();
  const old = cur();
  try {
    old.widget.pause();
  } catch {
    /* sin cargar */
  }
  const spare = slots.length > 1 ? slots[1 - active] : null;
  if (spare && spare.idx === t) {
    active = 1 - active;
    if (spare.ready) {
      spare.widget.seekTo(0);
      spare.widget.getDuration(setDuration);
      if (play) startPlayback(spare);
    }
    loadInto(old, norm(t + 1)); // el anterior pasa a ser la reserva, con la siguiente
    return;
  }
  loadInto(old, t);
  if (spare && spare.idx !== norm(t + 1)) loadInto(spare, norm(t + 1));
}

function toggle() {
  if (state.loading && !state.playing) {
    // Toques repetidos mientras carga: antes cada toque extra cancelaba el arranque. Ahora se mantiene la
    // intención de reproducir y, si el reproductor ya está listo, se reintenta dentro de este mismo gesto.
    wantPlay = true;
    if (slots.length && cur().ready) startPlayback(cur());
    return;
  }
  if (state.playing) {
    wantPlay = false;
    window.clearTimeout(blockTimer);
    // Se pausan los dos sin condiciones: antes dependía de una marca de "listo" que se perdía al cambiar de pista.
    slots.forEach((s) => {
      try {
        s.widget.pause();
      } catch {
        /* sin cargar */
      }
    });
    pos = { ms: getPositionMs(), at: performance.now() };
    set({ playing: false, loading: false });
    return;
  }
  wantPlay = true;
  set({ loading: true, notice: '' });
  if (!slots.length) ensureWidget();
  else if (cur().ready) startPlayback(cur());
}

function getPositionMs() {
  if (!state.playing) {
    lastOutMs = -1;
    return pos.ms;
  }
  const now = performance.now();
  let ms = awaitProgress ? pos.ms : pos.ms + (now - pos.at);
  if (posCorr && posCorr.posAt === pos.at) ms += posCorr.c0 * Math.max(0, 1 - (now - pos.at) / posCorr.T);
  // Monotónica mientras suena: solo se acepta retroceder si es un seek real (> 150 ms).
  if (ms < lastOutMs && lastOutMs - ms < 150) ms = lastOutMs;
  lastOutMs = ms;
  const dur = state.duration * 1000;
  return dur > 0 ? Math.min(ms, dur) : ms;
}

function prev() {
  if (getPositionMs() > 3000) seek(0);
  else go(state.idx - 1, true);
}

function seek(f) {
  if (!slots.length || state.duration <= 0) return;
  const ms = Math.min(1, Math.max(0, f)) * state.duration * 1000;
  try {
    cur().widget.seekTo(ms);
  } catch {
    return;
  }
  pos = { ms, at: performance.now() };
  set({ time: ms / 1000 });
}

function changeVolume(d) {
  const v = Math.min(100, Math.max(0, state.volume + d * STEP));
  try {
    window.localStorage.setItem(VOL_KEY, String(v));
  } catch {
    /* sin almacenamiento */
  }
  set({ volume: v });
  applyVolume();
}

const next = () => go(state.idx + 1, true);
const select = (i) => go(i, true);
const probeDurations = () => {}; // las duraciones vienen de tracks.js y se corrigen con getDuration

/**
 * Precarga los reproductores con la PRIMERA interaccion real del usuario (no en idle): asi la carga
 * inicial no arrastra el JS, las cookies ni los iframes de SoundCloud, y el primer play sigue siendo rapido.
 */
let preloadScheduled = false;
function schedulePreload() {
  if (preloadScheduled || typeof window === 'undefined') return;
  preloadScheduled = true;
  const events = ['pointerdown', 'keydown', 'pointermove'];
  const run = () => {
    events.forEach((e) => window.removeEventListener(e, run));
    ensureWidget();
  };
  events.forEach((e) => window.addEventListener(e, run, { once: true, passive: true }));
}

/**
 * Control del reproductor de música (SoundCloud Widget API). Mismo contrato que la versión con <audio>.
 * Sin autoplay: la música solo suena al pulsar play. Los reproductores se precargan con la primera interaccion del usuario.
 */
export default function useMusicPlayer({ muted }) {
  const s = useSyncExternalStore(subscribe, getState);

  useEffect(schedulePreload, []);

  useEffect(() => {
    mutedFlag = Boolean(muted);
    applyVolume();
  }, [muted]);

  return {
    track: tracks[s.idx],
    index: s.idx,
    playing: s.playing,
    loading: s.loading,
    started: s.started,
    notice: s.notice !== '',
    noticeKind: s.notice,
    needsTap: s.needsTap,
    volume: s.volume,
    time: s.time,
    duration: s.duration,
    durations: s.durations,
    toggle,
    next,
    prev,
    select,
    seek,
    changeVolume,
    probeDurations,
    getPositionMs
  };
}
