import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ExternalLink, Pause, Play, SkipBack, SkipForward, Volume1, Volume2, X } from 'lucide-react';
import { tracks } from '../../data/tracks.js';
import { useLang } from '../LangContext.jsx';
import useIsDesktop from '../useIsDesktop.js';
import Marquee, { formatTime } from './Marquee.jsx';
import ScNotice from './ScNotice.jsx';
import Visualizer, { PRESETS } from './Visualizer.jsx';

const STEP = 16;
const MIN_VISIBLE_X = 80;
const BAR_H = 36;
const DRAG_THRESHOLD = 4;
let lastPos = null; // posición recordada entre aperturas (escritorio)

/**
 * Ventana del reproductor completo (no modal). Va en un portal sobre las ventanas del escritorio.
 * Recibe un controlador `p` (ver useMusicPlayer) y los textos `t` (ui.player). Cerrarla NO pausa la música.
 */
export default function PlayerWindow({ open, p, t, top, reduced, onClose }) {
  const { ui } = useLang();
  const isDesktop = useIsDesktop();
  const rootRef = useRef(null);
  const pos = useRef(lastPos);
  const dragRef = useRef(null);
  const [held, setHeld] = useState(false);
  const [moved, setMoved] = useState('');

  // Igual que las ventanas del escritorio: translate3d directo al DOM y la barra nunca sale del viewport.
  const place = useCallback((x, y) => {
    const el = rootRef.current;
    if (!el) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const nx = Math.min(Math.max(x, MIN_VISIBLE_X - el.offsetWidth), vw - MIN_VISIBLE_X);
    const ny = Math.min(Math.max(y, 0), Math.max(0, vh - BAR_H));
    pos.current = { x: nx, y: ny };
    lastPos = pos.current;
    el.style.transform = `translate3d(${nx}px, ${ny}px, 0)`;
    el.style.setProperty('--jc-pw-top', `${ny}px`);
    el.style.maxHeight = `${Math.max(280, vh - ny - 8)}px`;
  }, []);

  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    if (!isDesktop) {
      el.style.transform = '';
      el.style.maxHeight = '';
      return;
    }
    const start = pos.current || { x: window.innerWidth - el.offsetWidth - 16, y: top };
    place(start.x, start.y);
  }, [isDesktop, place, top, open]);

  useEffect(() => {
    const onResize = () => {
      if (pos.current && isDesktop) place(pos.current.x, pos.current.y);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [place, isDesktop]);

  const onHandleDown = (e) => {
    if (!isDesktop || e.button !== 0 || !pos.current) return;
    dragRef.current = { pid: e.pointerId, dx: e.clientX - pos.current.x, dy: e.clientY - pos.current.y, sx: e.clientX, sy: e.clientY, on: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onHandleMove = (e) => {
    const d = dragRef.current;
    if (!d || d.pid !== e.pointerId) return;
    if (!d.on) {
      if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < DRAG_THRESHOLD) return;
      d.on = true;
      setHeld(true);
    }
    place(e.clientX - d.dx, e.clientY - d.dy);
  };
  const endDrag = () => {
    dragRef.current = null;
    setHeld(false);
  };
  const onHandleKey = (e) => {
    const k = { ArrowLeft: [-STEP, 0], ArrowRight: [STEP, 0], ArrowUp: [0, -STEP], ArrowDown: [0, STEP] }[e.key];
    if (!k || !isDesktop || !pos.current) return;
    e.preventDefault();
    place(pos.current.x + k[0], pos.current.y + k[1]);
    setMoved(ui.win.moved(t.region));
  };

  const [drag, setDrag] = useState(null); // fracción mientras se arrastra la pista de progreso
  const draggingRef = useRef(false);
  const actual = p.duration > 0 ? Math.min(1, p.time / p.duration) : 0;
  const frac = drag ?? actual;
  const preset = PRESETS[p.index % PRESETS.length];

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape' && !document.querySelector('[popover]:popover-open')) onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const fracAt = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    return r.width > 0 ? Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) : 0;
  };
  const onDown = (e) => {
    if (p.duration <= 0) return;
    draggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDrag(fracAt(e));
  };
  const onMove = (e) => {
    if (draggingRef.current) setDrag(fracAt(e));
  };
  const onUp = (e) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    p.seek(fracAt(e));
    setDrag(null);
  };
  const onKey = (e) => {
    const d = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 0.03 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -0.03 : 0;
    if (!d || p.duration <= 0) return;
    e.preventDefault();
    p.seek(actual + d);
  };

  const node = (
    <section
      ref={rootRef}
      aria-label={t.window}
      hidden={!open}
      style={{ '--jc-pw-top': `${top}px` }}
      className={`jc-pw fixed inset-2 z-[60] flex flex-col overflow-hidden rounded-[10px] md:inset-auto md:left-0 md:top-0 md:w-[min(46rem,calc(100vw-2rem))] xl:w-[min(60rem,calc(100vw-2rem))] ${held ? 'jc-pw-held' : ''}`}
    >
      <header className="jc-pw-bar flex items-center gap-2 px-2.5 py-1.5">
        <button
          type="button"
          aria-label={ui.win.handle(t.region)}
          onPointerDown={onHandleDown}
          onPointerMove={onHandleMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onLostPointerCapture={endDrag}
          onKeyDown={onHandleKey}
          className={`jc-pw-handle ${isDesktop ? 'jc-grab' : ''} ${held ? 'jc-grabbing' : ''}`}
        >
          <span className="jc-pw-led" aria-hidden="true" />
          <span className="min-w-0 flex-1 truncate text-left font-display text-[11px] tracking-widest text-white/90">{t.region}</span>
        </button>
        <ScNotice t={t} />
        <button type="button" onClick={onClose} aria-label={t.collapse} className="jc-orb jc-orb-sm">
          <X size={16} aria-hidden="true" />
        </button>
      </header>

      <div className="jc-scroll min-h-0 flex-1 overflow-y-auto">
        <div className="flex flex-col gap-2 p-2 xl:flex-row">
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <div className="jc-pw-now rounded-[6px] px-3 py-2">
              <Marquee text={p.track.artist} className="text-xs text-ink2" />
              <Marquee text={p.track.title} className="font-display text-base font-bold leading-snug text-white sm:text-lg" />
              <p className="mt-0.5 flex min-w-0 flex-wrap items-center gap-x-3 text-[11px] text-ink2">
                <span className="truncate">{t.scCredit(p.track.artist)} · {t.scVia}</span>
                <a
                  href={p.track.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-bold text-neon-cyan underline underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ffe66b]"
                >
                  {t.scListen}
                  <ExternalLink size={12} aria-hidden="true" />
                </a>
              </p>
              {p.notice ? <p className="truncate text-xs text-neon-pink">{p.noticeKind === 'blocked' ? t.blocked : t.error}</p> : null}
            </div>

            <div className="jc-pw-screen relative aspect-video min-h-[200px] w-full overflow-hidden rounded-[6px] md:aspect-auto md:h-[clamp(200px,calc(100dvh-var(--jc-pw-top)-19rem),24rem)]">
              <Visualizer
                active={open}
                playing={p.playing}
                reduced={reduced}
                volume={p.volume}
                preset={p.index}
                getPositionMs={p.getPositionMs}
                vizUrl={p.track.viz}
                vizOffsetMs={p.track.vizOffsetMs}
                bpm={p.track.bpm}
                label={t.visualizer}
              />
            </div>

            <div className="jc-pw-strip flex items-center justify-between gap-3 rounded-[4px] px-2.5 py-1 text-[12px]">
              <span className="min-w-0 truncate font-bold text-white">
                {t.ambience}: {preset}
              </span>
              <span className="shrink-0 tabular-nums text-ink2" aria-hidden="true">
                {p.index + 1}/{tracks.length}
              </span>
            </div>

            <div className="jc-pw-deck rounded-[8px] px-3 pb-3 pt-2.5">
              <div className="mb-2.5 flex items-center gap-2 text-[11px] tabular-nums text-ink2">
                <span className="w-9 text-right">{formatTime(frac * p.duration)}</span>
                <div
                  role="slider"
                  tabIndex={0}
                  aria-label={t.progress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(frac * 100)}
                  aria-valuetext={`${formatTime(frac * p.duration)} / ${formatTime(p.duration)}`}
                  onKeyDown={onKey}
                  onPointerDown={onDown}
                  onPointerMove={onMove}
                  onPointerUp={onUp}
                  onPointerCancel={() => {
                    draggingRef.current = false;
                    setDrag(null);
                  }}
                  className="jc-seek"
                >
                  <div className="jc-seek-fill" style={{ width: `${frac * 100}%` }} />
                  <div className="jc-seek-knob" style={{ left: `${frac * 100}%` }} />
                </div>
                <span className="w-9">{formatTime(p.duration)}</span>
              </div>
              <div className="flex items-center justify-center gap-2">
                <button type="button" onClick={p.prev} aria-label={t.prev} className="jc-orb jc-orb-lg">
                  <SkipBack size={18} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={p.toggle}
                  aria-label={p.playing ? t.pause : t.play}
                  aria-busy={p.loading}
                  className="jc-orb jc-orb-lg jc-orb-play jc-orb-xl"
                >
                  {p.playing ? <Pause size={24} aria-hidden="true" /> : <Play size={24} aria-hidden="true" />}
                </button>
                <button type="button" onClick={p.next} aria-label={t.next} className="jc-orb jc-orb-lg">
                  <SkipForward size={18} aria-hidden="true" />
                </button>
                <span className="mx-1 h-7 w-px bg-white/20" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => p.changeVolume(-1)}
                  aria-label={t.volDown}
                  disabled={p.volume <= 0}
                  className="jc-orb jc-orb-lg"
                >
                  <Volume1 size={18} aria-hidden="true" />
                </button>
                <div role="img" aria-label={t.volume(p.volume)} className="flex w-16 min-w-0 gap-[3px] sm:w-28">
                  {Array.from({ length: 10 }, (_, i) => (
                    <span
                      key={i}
                      className={`h-2 flex-1 rounded-[1px] ${(i + 1) * 10 <= p.volume ? 'bg-neon-cyan' : 'bg-white/20'}`}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => p.changeVolume(1)}
                  aria-label={t.volUp}
                  disabled={p.volume >= 100}
                  className="jc-orb jc-orb-lg"
                >
                  <Volume2 size={18} aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          <div className="jc-pw-list flex min-h-0 flex-col rounded-[6px] xl:w-64 xl:shrink-0">
            <p className="border-b border-white/10 px-3 py-2 font-display text-[11px] tracking-widest text-ink2">{t.playlist}</p>
            <ul className="p-1" aria-label={t.list}>
              {tracks.map((tr, i) => {
                const current = i === p.index;
                const dur = p.durations[i];
                return (
                  <li key={tr.id} className="flex items-center">
                    <button
                      type="button"
                      onClick={() => p.select(i)}
                      aria-current={current ? 'true' : undefined}
                      className={`jc-pw-row flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-[3px] px-2 py-1 text-left ${
                        current ? 'is-current' : ''
                      }`}
                    >
                      <span className="w-4 shrink-0 text-right text-[11px] tabular-nums opacity-70" aria-hidden="true">
                        {i + 1}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-bold">{tr.title}</span>
                        <span className="block truncate text-[11px] opacity-75">{tr.artist}</span>
                      </span>
                      <span className="shrink-0 text-[11px] tabular-nums opacity-80">{dur ? formatTime(dur) : '–:––'}</span>
                    </button>
                    <a
                      href={tr.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={t.scListenTrack(tr.title)}
                      title={t.scListen}
                      className="jc-pw-row grid h-11 w-8 shrink-0 place-items-center rounded-[3px]"
                    >
                      <ExternalLink size={13} aria-hidden="true" />
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
      <p className="sr-only" role="status" aria-live="polite">
        {moved}
      </p>
    </section>
  );

  return createPortal(node, document.body);
}
