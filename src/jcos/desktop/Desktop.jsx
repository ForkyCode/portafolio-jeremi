import React, { useCallback, useEffect, useRef, useState } from 'react';
import Wallpaper from './Wallpaper.jsx';
import Folder, { CvIcon } from './Folder.jsx';
import Window, { handleId, winSize } from '../windows/Window.jsx';
import StatusPanel from './StatusPanel.jsx';
import useIsDesktop from '../useIsDesktop.js';
import { MODULES } from '../windows/modules.js';
import { profile } from '../../data/portfolio.js';
import { useLang } from '../LangContext.jsx';

const CASCADE_STEP = 28;
const CASCADE_SLOTS = 6;

// openIds: orden de apilado (el último está al frente).
export default function Desktop({ openIds, onOpen, onClose, muted, onToggleMute, onReplay, instant }) {
  const { L, ui } = useLang();
  const isDesktop = useIsDesktop();
  const refs = useRef({});
  const initialPos = useRef({});
  const cascade = useRef(0);
  const [note, setNote] = useState('');

  // Posición inicial en cascada, una vez por ventana abierta.
  const posFor = (id) => {
    if (!initialPos.current[id]) {
      const k = cascade.current++ % CASCADE_SLOTS;
      const { w } = winSize(MODULES.find((m) => m.id === id)?.size);
      const x = Math.max(8, Math.min(150, window.innerWidth - w - 8)) + k * CASCADE_STEP;
      initialPos.current[id] = { x, y: 72 + k * CASCADE_STEP };
    }
    return initialPos.current[id];
  };
  Object.keys(initialPos.current).forEach((id) => {
    if (!openIds.includes(id)) delete initialPos.current[id];
  });

  const handleOpen = useCallback(
    (id) => {
      onOpen(id);
      requestAnimationFrame(() => document.getElementById(handleId(id))?.focus());
    },
    [onOpen]
  );

  // Cerrar devuelve el foco a la carpeta de esa ventana.
  const handleClose = useCallback(
    (id) => {
      onClose(id);
      refs.current[id]?.focus();
    },
    [onClose]
  );

  const announce = useCallback((msg) => setNote(msg), []);
  useEffect(() => {
    if (!note) return undefined;
    const t = setTimeout(() => setNote(''), 1200);
    return () => clearTimeout(t);
  }, [note]);

  const top = openIds[openIds.length - 1];

  return (
    <div className={`fixed inset-0 overflow-hidden ${instant ? 'jc-fade-in' : ''}`}>
      <Wallpaper />
      <div className="absolute inset-0 z-10">
        <StatusPanel muted={muted} onToggleMute={onToggleMute} onReplay={onReplay} />
        <main
          aria-label={ui.desktop.aria}
          className="absolute inset-0 grid auto-rows-min grid-cols-2 content-start gap-2 overflow-y-auto px-3 pb-6 pt-[244px] min-[360px]:grid-cols-3 md:flex md:flex-col md:flex-wrap md:content-start md:gap-3 md:overflow-hidden md:p-4 md:pr-[19rem]"
        >
          <h1 className="sr-only">{ui.desktop.heading(profile.name, L(profile.role))}</h1>
          {MODULES.map((m) => (
            <Folder
              key={m.id}
              id={m.id}
              label={ui.modules[m.id]}
              Icon={m.Icon}
              color={m.color}
              open={openIds.includes(m.id)}
              onOpen={handleOpen}
              ref={(el) => {
                refs.current[m.id] = el;
              }}
            />
          ))}
          <CvIcon href={profile.cv} />
        </main>
      </div>
      {/* Orden del DOM fijo (por módulo); el apilado va por z-index. En móvil solo se ve la de arriba. */}
      {MODULES.filter((m) => openIds.includes(m.id) && (isDesktop || m.id === top)).map((m) => (
        <Window
          key={m.id}
          module={m}
          title={ui.modules[m.id]}
          active={m.id === top}
          z={30 + openIds.indexOf(m.id)}
          initial={posFor(m.id)}
          isDesktop={isDesktop}
          onClose={handleClose}
          onFront={onOpen}
          announce={announce}
        />
      ))}
      <div className="sr-only" role="status" aria-live="polite">
        {note}
      </div>
    </div>
  );
}
