import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useLang } from '../LangContext.jsx';
import ScrollArea from '../ScrollArea.jsx';
import './win.css';

const STEP = 16;
const MIN_VISIBLE_X = 80;
const BAR_H = 28;
const DRAG_THRESHOLD = 4;

const MAX_W = { sm: 500, md: 880 };

export function winSize(size = 'md') {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  return { w: Math.min(vw * 0.8, MAX_W[size] || MAX_W.md), h: Math.min(vh * 0.72, 640) };
}

export const handleId = (id) => `jcos-win-handle-${id}`;

// La barra de título nunca sale del viewport (queda al menos MIN_VISIBLE_X px visibles).
function clampPos(x, y, w) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  return {
    x: Math.min(Math.max(x, MIN_VISIBLE_X - w), vw - MIN_VISIBLE_X),
    y: Math.min(Math.max(y, 0), Math.max(0, vh - BAR_H))
  };
}

export default function Window({ module: mod, title, active, z, initial, isDesktop, onClose, onFront, announce }) {
  const { ui } = useLang();
  const rootRef = useRef(null);
  const pos = useRef({ x: initial.x, y: initial.y });
  const drag = useRef(null);
  const [held, setHeld] = useState(false);
  const { Icon, Component, color, id } = mod;
  const titleId = `jcos-win-title-${id}`;

  // Ancho de la ventana calculado (igual que el CSS), sin leer el layout: evita un reflujo forzado al montar.
  const cfg = useRef({ isDesktop, size: mod.size });
  cfg.current = { isDesktop, size: mod.size };

  const place = useCallback((x, y) => {
    const el = rootRef.current;
    if (!el) return;
    const { isDesktop: desk, size: sz } = cfg.current;
    const next = clampPos(x, y, desk ? Math.min(window.innerWidth * 0.8, sz === 'sm' ? MAX_W.sm : MAX_W.md) : window.innerWidth);
    pos.current = next;
    el.style.transform = `translate3d(${next.x}px, ${next.y}px, 0)`;
  }, []);

  useLayoutEffect(() => {
    place(pos.current.x, pos.current.y);
  }, [place, isDesktop]);

  useEffect(() => {
    const onResize = () => place(pos.current.x, pos.current.y);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [place]);

  useEffect(() => {
    document.getElementById(handleId(id))?.focus();
  }, [id]);

  const onPointerDown = (e) => {
    if (!isDesktop || e.button !== 0) return;
    drag.current = { pid: e.pointerId, dx: e.clientX - pos.current.x, dy: e.clientY - pos.current.y, sx: e.clientX, sy: e.clientY, on: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e) => {
    const d = drag.current;
    if (!d || d.pid !== e.pointerId) return;
    if (!d.on) {
      if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < DRAG_THRESHOLD) return;
      d.on = true;
      setHeld(true);
    }
    place(e.clientX - d.dx, e.clientY - d.dy);
  };

  const endDrag = () => {
    drag.current = null;
    setHeld(false);
  };

  const onHandleKey = (e) => {
    const k = { ArrowLeft: [-STEP, 0], ArrowRight: [STEP, 0], ArrowUp: [0, -STEP], ArrowDown: [0, STEP] }[e.key];
    if (!k || !isDesktop) return;
    e.preventDefault();
    place(pos.current.x + k[0], pos.current.y + k[1]);
    announce?.(ui.win.moved(title));
  };

  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      onClose(id);
    }
  };

  // modules.js: size 'sm' = ventana estrecha; fit (o size 'sm') = alto ajustado al contenido hasta el maximo.
  const compact = mod.size === 'sm' || Boolean(mod.fit);
  const width = `min(80vw, ${mod.size === 'sm' ? MAX_W.sm : MAX_W.md}px)`;
  const size = isDesktop
    ? compact
      ? { width, maxHeight: 'min(72vh, 640px)' }
      : { width, height: 'min(72vh, 640px)' }
    : undefined;

  return (
    <div
      ref={rootRef}
      role="dialog"
      aria-labelledby={titleId}
      tabIndex={-1}
      onKeyDown={onKeyDown}
      onPointerDownCapture={() => !active && onFront(id)}
      onFocus={() => !active && onFront(id)}
      className={`jc-win ${isDesktop && compact ? 'jc-win-fit' : ''} ${active ? 'jc-win-active' : ''} ${held ? 'jc-win-held' : ''}`}
      style={{ zIndex: z, ...size }}
    >
      <div className="jc-win-frame jc-win-in">
        <div className="jc-win-bar">
          <button
            type="button"
            id={handleId(id)}
            aria-label={ui.win.handle(title)}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onLostPointerCapture={endDrag}
            onKeyDown={onHandleKey}
            className={`jc-win-handle ${isDesktop ? 'jc-grab' : ''} ${held ? 'jc-grabbing' : ''}`}
          >
            <Icon size={15} strokeWidth={2.4} aria-hidden="true" />
            <span id={titleId} className="jc-win-title">
              {title}
            </span>
          </button>
          <button type="button" onClick={() => onClose(id)} aria-label={ui.closeWindow} className="jc-win-close">
            <X size={12} strokeWidth={3.5} aria-hidden="true" />
          </button>
        </div>
        <ScrollArea className="jc-win-body" viewClassName="p-4 md:p-6">
          <Component glow={color} />
        </ScrollArea>
      </div>
    </div>
  );
}
