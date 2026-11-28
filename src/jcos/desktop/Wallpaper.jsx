import React, { useEffect, useRef, useState } from 'react';
import StaticBackdrop from '../water/StaticBackdrop.jsx';
import useReducedMotion from '../useReducedMotion.js';
import { whenIdle } from '../idle.js';

// Oscurece muy levemente la columna de carpetas (izquierda), el panel (arriba a la derecha) y los
// bordes, igual para la version estatica y la WebGL.
const OVERLAY = [
  'radial-gradient(ellipse 34% 95% at 0% 52%, rgba(3,3,18,.34), rgba(3,3,18,0) 100%)',
  'radial-gradient(ellipse 30% 36% at 100% 6%, rgba(3,3,18,.28), rgba(3,3,18,0) 100%)',
  'radial-gradient(ellipse 120% 105% at 50% 52%, rgba(0,0,0,0) 60%, rgba(2,2,14,.42) 100%)'
].join(',');

// Marca si el usuario ya hizo algun gesto antes de montar el fondo (el modulo se evalua al arrancar).
let touched = false;
if (typeof window !== 'undefined') {
  ['pointerdown', 'keydown', 'pointermove'].forEach((e) =>
    window.addEventListener(e, () => (touched = true), { once: true, passive: true, capture: true })
  );
}

function hasWebGL2() {
  return typeof window !== 'undefined' && 'WebGL2RenderingContext' in window;
}

export default function Wallpaper() {
  const reduced = useReducedMotion();
  const hostRef = useRef(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    if (reduced || !hasWebGL2() || !hostRef.current) return undefined;
    let cancelled = false;
    let water = null;
    const host = hostRef.current;

    const boot = () => {
      import('../water/createWater.js')
        .then(({ createWater }) => {
          if (cancelled) return;
          try {
            water = createWater(host, {
              onFirstFrame: () => !cancelled && setLive(true),
              onLost: () => !cancelled && setLive(false),
              onRestored: () => undefined
            });
          } catch (err) {
            window.__bgError = String((err && err.message) || err);
            setLive(false);
          }
        })
        .catch((err) => {
          window.__bgError = String((err && err.message) || err);
        });
    };

    // No compite con el primer pintado ni con la medicion de carga: si el usuario ya interactuo (p. ej. pulso
    // START) arranca al terminar `load` y quedar libre el navegador; si no (visita directa por #hash, sin gesto),
    // espera a la primera interaccion o, como mucho, 20 s despues de `load`. El fallback estatico es identico mientras tanto.
    let cancelIdle;
    let lateId;
    let started = false;
    const gestures = new AbortController();
    const lifetime = new AbortController();
    const afterLoad = (fn) => {
      if (document.readyState === 'complete') fn();
      else window.addEventListener('load', fn, { once: true, signal: lifetime.signal });
    };
    const go = () => {
      if (started) return;
      started = true;
      gestures.abort();
      window.clearTimeout(lateId);
      afterLoad(() => {
        cancelIdle = whenIdle(boot, 1200);
      });
    };
    if (touched) go();
    else {
      ['pointerdown', 'keydown', 'pointermove'].forEach((e) =>
        window.addEventListener(e, go, { once: true, passive: true, signal: gestures.signal })
      );
      afterLoad(() => {
        lateId = window.setTimeout(go, 20000);
      });
    }

    return () => {
      cancelled = true;
      started = true;
      cancelIdle?.();
      window.clearTimeout(lateId);
      gestures.abort();
      lifetime.abort();
      water?.dispose();
      water = null;
      setLive(false);
    };
  }, [reduced]);

  return (
    <div aria-hidden="true" className="absolute inset-0 overflow-hidden" style={{ background: '#05061a' }}>
      <StaticBackdrop />
      <div
        ref={hostRef}
        className="absolute inset-0 pointer-events-none"
        style={{ opacity: live ? 1 : 0, transition: 'opacity 700ms ease-out' }}
      />
      <div className="pointer-events-none absolute inset-0" style={{ background: OVERLAY }} />
    </div>
  );
}
