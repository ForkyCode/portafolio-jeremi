import React, { Suspense, lazy, useCallback, useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronsDown, ChevronsUp, ListMusic, Pause, Play, SkipBack, SkipForward, Volume1, Volume2 } from 'lucide-react';
import { tracks } from '../../data/tracks.js';
import { useLang } from '../LangContext.jsx';
import useReducedMotion from '../useReducedMotion.js';
import Marquee, { formatTime } from './Marquee.jsx';
import ScNotice from './ScNotice.jsx';
import useMusicPlayer from './useMusicPlayer.js';
import './player.css';

// La ventana completa (y three.js con ella) se descarga solo al abrirla.
const PlayerWindow = lazy(() => import('./PlayerWindow.jsx'));

/** Reproductor compacto del panel de estado + ventana expandida. */
export default function MusicPlayer({ muted = false }) {
  const { ui } = useLang();
  const t = ui.player;
  const reduced = useReducedMotion();
  const p = useMusicPlayer({ muted });
  const [open, setOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [top, setTop] = useState(0);
  const rootRef = useRef(null);
  const expandRef = useRef(null);
  const menuRef = useRef(null);
  const menuId = useId();

  const pct = p.duration > 0 ? Math.min(100, (p.time / p.duration) * 100) : 0;
  const label = `${p.track.title} — ${p.track.artist}`;

  // La ventana se ancla justo bajo el panel de estado (escritorio).
  useEffect(() => {
    if (!open) return undefined;
    const panel = rootRef.current && rootRef.current.closest('section');
    if (!panel) return undefined;
    const measure = () => setTop(Math.round(panel.getBoundingClientRect().bottom + 8));
    measure();
    window.addEventListener('resize', measure);
    let ro = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(measure);
      ro.observe(panel);
    }
    return () => {
      window.removeEventListener('resize', measure);
      if (ro) ro.disconnect();
    };
  }, [open]);

  useEffect(() => {
    if (open) p.probeDurations();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const close = useCallback(() => {
    setOpen(false);
    if (expandRef.current) expandRef.current.focus({ preventScroll: true });
  }, []);

  const onMenuToggle = useCallback((e) => {
    const isOpen = e.newState === 'open';
    setMenuOpen(isOpen);
    if (isOpen && menuRef.current) {
      const cur = menuRef.current.querySelector('[aria-current="true"]') || menuRef.current.querySelector('button');
      if (cur) cur.focus({ preventScroll: true });
    }
  }, []);

  const onMenuKey = useCallback((e) => {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
    const items = [...menuRef.current.querySelectorAll('button')];
    const i = items.indexOf(document.activeElement);
    if (i < 0) return;
    e.preventDefault();
    let n = i;
    if (e.key === 'ArrowDown') n = (i + 1) % items.length;
    else if (e.key === 'ArrowUp') n = (i - 1 + items.length) % items.length;
    else if (e.key === 'Home') n = 0;
    else n = items.length - 1;
    items[n].focus();
  }, []);

  const pick = (i) => {
    p.select(i);
    try {
      menuRef.current.hidePopover();
    } catch {
      /* ya cerrado */
    }
  };

  return (
    <div ref={rootRef} role="group" aria-label={t.region} className="jc-player order-3 min-w-0 basis-full md:order-none rounded-[4px] border border-brand-600 bg-[#0A0414]/85 p-2 md:basis-auto">
      <div className="flex h-9 items-center gap-2">
        <div className="min-w-0 flex-1" aria-hidden="true">
          <Marquee text={p.track.title} className="h-5 text-sm font-bold leading-5 text-ink" />
          <div className="flex h-4 min-w-0 items-center gap-2 text-xs leading-4 text-ink2">
            <Marquee text={p.notice ? (p.noticeKind === 'blocked' ? t.blocked : t.error) : p.track.artist} className={`h-4 shrink ${p.notice ? 'text-neon-pink' : ''}`} />
            <div
              role="progressbar"
              aria-label={t.progress}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(pct)}
              aria-valuetext={label}
              className="h-[3px] min-w-[60px] flex-1 overflow-hidden rounded-full bg-white/15"
            >
              <div
                className="h-full w-full origin-left rounded-full bg-gradient-to-r from-[#3a5bff] via-[#d02bd6] to-neon-cyan"
                style={{ transform: `scaleX(${pct / 100})` }}
              />
            </div>
            <span className="w-9 shrink-0 text-right tabular-nums">{formatTime(p.time)}</span>
          </div>
        </div>
        <ScNotice t={t} />
        <button
          ref={expandRef}
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-label={open ? t.collapse : t.expand}
          className="jc-orb jc-orb-sm"
        >
          {open ? <ChevronsUp size={16} aria-hidden="true" /> : <ChevronsDown size={16} aria-hidden="true" />}
        </button>
      </div>

      <div className="mt-2 flex items-center justify-between gap-1">
        <button type="button" onClick={p.prev} aria-label={t.prev} className="jc-orb">
          <SkipBack size={18} aria-hidden="true" />
        </button>
        <button type="button" onClick={p.toggle} aria-label={p.playing ? t.pause : t.play} aria-busy={p.loading} className="jc-orb jc-orb-play">
          {p.playing ? <Pause size={20} aria-hidden="true" /> : <Play size={20} aria-hidden="true" />}
        </button>
        <button type="button" onClick={p.next} aria-label={t.next} className="jc-orb">
          <SkipForward size={18} aria-hidden="true" />
        </button>
        <button type="button" onClick={() => p.changeVolume(-1)} aria-label={t.volDown} disabled={p.volume <= 0} className="jc-orb">
          <Volume1 size={18} aria-hidden="true" />
        </button>
        <button type="button" onClick={() => p.changeVolume(1)} aria-label={t.volUp} disabled={p.volume >= 100} className="jc-orb">
          <Volume2 size={18} aria-hidden="true" />
        </button>
        <button
          type="button"
          popoverTarget={menuId}
          aria-label={t.listOpen}
          aria-haspopup="true"
          aria-expanded={menuOpen}
          className="jc-orb"
        >
          <ListMusic size={18} aria-hidden="true" />
        </button>
        <div
          id={menuId}
          ref={menuRef}
          popover="auto"
          onToggle={onMenuToggle}
          onKeyDown={onMenuKey}
          role="group"
          aria-label={t.list}
          className="jc-menu rounded-[6px] border border-brand-600 bg-[#0A0414] p-1 text-ink shadow-glow"
        >
          {tracks.map((tr, i) => {
            const current = i === p.index;
            return (
              <button
                key={tr.id}
                type="button"
                onClick={() => pick(i)}
                aria-current={current ? 'true' : undefined}
                className={`flex min-h-11 w-full items-center gap-2 rounded-[4px] px-2 py-1 text-left hover:bg-brand-900 ${
                  current ? 'bg-brand-900/70 text-neon-cyan' : ''
                }`}
              >
                <span className="grid h-5 w-5 shrink-0 place-items-center" aria-hidden="true">
                  {current ? <Check size={16} /> : null}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-bold">{tr.title}</span>
                  <span className="block truncate text-xs text-ink2">{tr.artist}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-2 flex h-4 items-center gap-2">
        <div role="img" aria-label={t.volume(p.volume)} className="flex min-w-0 flex-1 gap-[3px]">
          {Array.from({ length: 10 }, (_, i) => (
            <span key={i} className={`h-1.5 flex-1 rounded-[1px] ${(i + 1) * 10 <= p.volume ? 'bg-neon-cyan' : 'bg-white/15'}`} />
          ))}
        </div>
        <span aria-hidden="true" className={`w-10 shrink-0 text-right text-[11px] tabular-nums text-ink2 ${muted ? 'line-through opacity-60' : ''}`}>
          {`${p.volume}%`}
        </span>
      </div>

      <p className="sr-only" role="status">
        {p.started ? `${t.current}: ${label}` : ''}
        {muted ? ` ${t.mutedNote}` : ''}
      </p>

      {open ? (
        <Suspense fallback={null}>
          <PlayerWindow open={open} p={p} t={t} top={top} reduced={reduced} onClose={close} />
        </Suspense>
      ) : null}
    </div>
  );
}
