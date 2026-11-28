import React, { useCallback, useEffect, useState } from 'react';
import BootScreen from './intro/BootScreen.jsx';
import EntryPopup from './intro/EntryPopup.jsx';
import PowerOn from './intro/PowerOn.jsx';
import Desktop from './desktop/Desktop.jsx';
import useReducedMotion from './useReducedMotion.js';
import { installClickSound, playPowerOn, setSfxMuted } from './audio.js';
import './cursors.css';
import { MODULE_IDS } from './windows/modules.js';

const SEEN_KEY = 'jcos_intro_seen';
const MUTE_KEY = 'jcos_muted';

function savedMuted() {
  try {
    return window.localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    return false;
  }
}

function hashId() {
  const id = window.location.hash.replace('#', '');
  return MODULE_IDS.includes(id) ? id : null;
}

function seen() {
  try {
    return window.sessionStorage.getItem(SEEN_KEY) === '1';
  } catch {
    return false;
  }
}

function setHash(id) {
  try {
    const base = window.location.pathname + window.location.search;
    window.history.replaceState(null, '', id ? `${base}#${id}` : base);
  } catch {
    /* sin history: se ignora */
  }
}

export default function JcOs() {
  const reduced = useReducedMotion();
  const [initial] = useState(() => ({ hash: hashId(), seen: seen() }));
  const [phase, setPhase] = useState(initial.hash || initial.seen ? 'desktop' : 'boot');
  const [openIds, setOpenIds] = useState(() => (initial.hash ? [initial.hash] : []));
  const [muted, setMuted] = useState(savedMuted);
  const [instant, setInstant] = useState(Boolean(initial.hash || initial.seen));

  const goDesktop = useCallback(() => setPhase('desktop'), []);

  // Sonido de clic global + mute persistente.
  useEffect(() => installClickSound(), []);
  useEffect(() => {
    setSfxMuted(muted);
    try {
      window.localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
    } catch {
      /* ignorado */
    }
  }, [muted]);

  // El hash refleja la ventana al frente.
  const topId = openIds[openIds.length - 1] || null;
  useEffect(() => {
    setHash(topId);
  }, [topId]);

  // Marca la intro como vista al llegar al escritorio.
  useEffect(() => {
    if (phase !== 'desktop') return;
    try {
      window.sessionStorage.setItem(SEEN_KEY, '1');
    } catch {
      /* ignorado */
    }
  }, [phase]);

  // Esc salta la intro.
  useEffect(() => {
    if (phase === 'desktop') return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') goDesktop();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, goDesktop]);

  // Eventos de hash externos (enlaces, atrás/adelante).
  useEffect(() => {
    const onHash = () => {
      const id = hashId();
      if (id) {
        setInstant(true);
        setPhase('desktop');
        setOpenIds((p) => [...p.filter((x) => x !== id), id]);
      } else {
        setOpenIds([]);
      }
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // Abrir (o traer al frente) una ventana sin cerrar las demás.
  const open = useCallback((id) => {
    setOpenIds((p) => (p[p.length - 1] === id ? p : [...p.filter((x) => x !== id), id]));
  }, []);

  const close = useCallback((id) => {
    setOpenIds((p) => p.filter((x) => x !== id));
  }, []);

  const start = useCallback(() => {
    if (!muted) playPowerOn();
    setPhase('poweron');
  }, [muted]);

  const skip = useCallback(() => {
    setInstant(false);
    goDesktop();
  }, [goDesktop]);

  const replay = useCallback(() => {
    try {
      window.sessionStorage.removeItem(SEEN_KEY);
    } catch {
      /* ignorado */
    }
    setOpenIds([]);
    setInstant(false);
    setPhase('boot');
  }, []);

  const toggleMute = useCallback(() => setMuted((m) => !m), []);
  const toPopup = useCallback(() => setPhase('popup'), []);

  if (phase === 'boot') return <BootScreen reduced={reduced} onDone={toPopup} onSkip={skip} />;
  if (phase === 'popup') return <EntryPopup onStart={start} onSkip={skip} />;

  return (
    <>
      <Desktop
        openIds={openIds}
        onOpen={open}
        onClose={close}
        muted={muted}
        onToggleMute={toggleMute}
        onReplay={replay}
        instant={instant}
      />
      {phase === 'poweron' && <PowerOn reduced={reduced} onDone={goDesktop} />}
    </>
  );
}
