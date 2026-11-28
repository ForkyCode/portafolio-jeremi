// Sonido de encendido sintetizado con Web Audio. Todo va en try/catch:
// sin Web Audio (o con el contexto bloqueado) no pasa nada.

let ctx = null;

export function ensureAudio() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) ctx = new AC();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

export function playPowerOn() {
  try {
    const c = ensureAudio();
    if (!c) return;
    const t0 = c.currentTime;

    const master = c.createGain();
    master.gain.value = 0.5;
    master.connect(c.destination);

    // Zumbido grave 60 -> 120 Hz
    const o1 = c.createOscillator();
    const g1 = c.createGain();
    o1.type = 'sine';
    o1.frequency.setValueAtTime(60, t0);
    o1.frequency.linearRampToValueAtTime(120, t0 + 0.3);
    g1.gain.setValueAtTime(0.0001, t0);
    g1.gain.linearRampToValueAtTime(0.25, t0 + 0.05);
    g1.gain.exponentialRampToValueAtTime(0.001, t0 + 0.35);
    o1.connect(g1).connect(master);
    o1.start(t0);
    o1.stop(t0 + 0.4);

    // Barrido 440 -> 880 Hz de 0.25 s a 0.6 s
    const o2 = c.createOscillator();
    const g2 = c.createGain();
    o2.type = 'triangle';
    o2.frequency.setValueAtTime(440, t0 + 0.25);
    o2.frequency.linearRampToValueAtTime(880, t0 + 0.6);
    g2.gain.setValueAtTime(0.0001, t0 + 0.25);
    g2.gain.linearRampToValueAtTime(0.12, t0 + 0.3);
    g2.gain.exponentialRampToValueAtTime(0.001, t0 + 0.65);
    o2.connect(g2).connect(master);
    o2.start(t0 + 0.25);
    o2.stop(t0 + 0.7);

    // Acorde a 0.55 s, escalonado 40 ms
    [523, 784, 1175].forEach((f, i) => {
      const s = t0 + 0.55 + i * 0.04;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'sine';
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, s);
      g.gain.linearRampToValueAtTime(0.08, s + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, s + 0.4);
      o.connect(g).connect(master);
      o.start(s);
      o.stop(s + 0.45);
    });
  } catch {
    /* sin audio: no pasa nada */
  }
}

// ---- Sonido de clic: wav corto (130 ms, sin silencio inicial) decodificado al cargar y disparado con BufferSource (se puede solapar) ----
const CLICK_URL = '/sfx/click.wav';
const CLICK_GAIN = 0.35;

let sfxMuted = false;
let clickBytes = null;
let clickBuffer = null;
let clickLoading = null;

export function setSfxMuted(m) {
  sfxMuted = Boolean(m);
}

function loadClick(c) {
  if (clickBuffer) return Promise.resolve(clickBuffer);
  if (!clickLoading) {
    if (!clickBytes) clickBytes = fetch(CLICK_URL).then((r) => r.arrayBuffer());
    clickLoading = clickBytes
      .then((bytes) => c.decodeAudioData(bytes.slice(0)))
      .then((buf) => {
        clickBuffer = buf;
        return buf;
      })
      .catch(() => {
        clickLoading = null;
        clickBytes = null;
        return null;
      });
  }
  return clickLoading;
}

function fire(c, buf) {
  try {
    const src = c.createBufferSource();
    const g = c.createGain();
    src.buffer = buf;
    g.gain.value = CLICK_GAIN;
    src.connect(g).connect(c.destination);
    src.start();
  } catch {
    /* sin audio */
  }
}

export function playClick() {
  if (sfxMuted) return;
  try {
    const c = ensureAudio();
    if (!c) return;
    if (clickBuffer) fire(c, clickBuffer);
    else loadClick(c).then((buf) => buf && !sfxMuted && fire(c, buf));
  } catch {
    /* sin audio */
  }
}

// Un clic primario en cualquier parte de la app suena. Devuelve la función para desinstalar.
export function installClickSound() {
  // Se decodifica ya, sin esperar al primer gesto, con un contexto offline:
  // así el primer clic suena al instante en vez de esperar a la descarga y la decodificación.
  try {
    if (!clickBuffer && !clickLoading) {
      const Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      clickLoading = fetch(CLICK_URL)
        .then((r) => r.arrayBuffer())
        .then((bytes) => new Offline(1, 1, 44100).decodeAudioData(bytes))
        .then((buf) => {
          clickBuffer = buf;
          return buf;
        })
        .catch(() => {
          clickLoading = null;
          return null;
        });
    }
  } catch {
    /* sin audio */
  }
  const onDown = (e) => {
    if (e.isPrimary && e.button === 0) playClick();
  };
  window.addEventListener('pointerdown', onDown, true);
  return () => window.removeEventListener('pointerdown', onDown, true);
}
