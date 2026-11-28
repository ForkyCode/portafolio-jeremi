import React, { useEffect, useRef, useState } from 'react';
import StaticBackdrop from './water/StaticBackdrop.jsx';
import useReducedMotion from './useReducedMotion.js';

// Oscurece muy levemente la columna de carpetas (izquierda), el panel (arriba a la derecha) y los
// bordes, igual para la version estatica y la WebGL.
const OVERLAY = [
  'radial-gradient(ellipse 34% 95% at 0% 52%, rgba(3,3,18,.34), rgba(3,3,18,0) 100%)',
  'radial-gradient(ellipse 30% 36% at 100% 6%, rgba(3,3,18,.28), rgba(3,3,18,0) 100%)',
  'radial-gradient(ellipse 120% 105% at 50% 52%, rgba(0,0,0,0) 60%, rgba(2,2,14,.42) 100%)'
].join(',');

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
      import('./water/createWater.js')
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

    // no compite con el primer pintado: arranca cuando el navegador esta libre
    let idleId;
    let timerId;
    if ('requestIdleCallback' in window) idleId = window.requestIdleCallback(boot, { timeout: 1200 });
    else timerId = window.setTimeout(boot, 300);

    return () => {
      cancelled = true;
      if (idleId !== undefined) window.cancelIdleCallback(idleId);
      if (timerId !== undefined) window.clearTimeout(timerId);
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
