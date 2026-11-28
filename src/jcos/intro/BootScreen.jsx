import React, { useCallback, useEffect, useState } from 'react';
import { bootLines, profile } from '../../data/portfolio.js';
import Crt from './Crt.jsx';
import LangToggle from '../LangToggle.jsx';
import { useLang } from '../LangContext.jsx';

const TOTAL = bootLines.length + 1;

function Bar({ pct }) {
  const filled = Math.round(pct / 10);
  return (
    <span className="text-term2">
      [{'█'.repeat(filled)}
      {'░'.repeat(10 - filled)}] {pct}%
    </span>
  );
}

export default function BootScreen({ reduced, onDone, onSkip }) {
  const { L, ui } = useLang();
  const [visible, setVisible] = useState(reduced ? TOTAL : 0);

  useEffect(() => {
    if (visible >= TOTAL) return undefined;
    const t = setTimeout(() => setVisible((v) => v + 1), 300);
    return () => clearTimeout(t);
  }, [visible]);

  useEffect(() => {
    if (visible < TOTAL) return undefined;
    const t = setTimeout(onDone, reduced ? 1500 : 700);
    return () => clearTimeout(t);
  }, [visible, reduced, onDone]);

  const accelerate = useCallback(() => setVisible(TOTAL), []);

  useEffect(() => {
    const onKey = (e) => {
      if (['Tab', 'Escape', 'Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) return;
      if (e.target instanceof HTMLElement && e.target.closest('button')) return;
      accelerate();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [accelerate]);

  return (
    <div className="fixed inset-0 overflow-hidden bg-boot" onClick={accelerate}>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onSkip();
        }}
        className="absolute bottom-6 right-6 z-10 h-11 border border-white/80 bg-black/40 px-4 font-term text-xl text-white hover:bg-white hover:text-boot sm:bottom-8 sm:right-8"
      >
        {ui.boot.skip}
      </button>
      <LangToggle className="absolute bottom-6 left-6 z-10 border-white/80 bg-black/40 sm:bottom-8 sm:left-8" />
      <Crt />
      <p role="status" className="sr-only">{ui.boot.status}</p>
      <div
        aria-hidden="true"
        className="absolute inset-2 z-[2] overflow-hidden p-4 font-term text-[20px] leading-tight text-term sm:inset-4 sm:p-8 sm:text-[24px]"
        style={{ border: '4px solid #B07CE0', boxShadow: '0 0 24px #7A1CAC, inset 0 0 24px rgba(122,28,172,.35)' }}
      >
        <div className="mb-4 text-term2">{ui.boot.core} · {L(profile.cityShort)}</div>
        {bootLines.slice(0, visible).map((l, i) => (
          <div key={i} className="break-words">
            {L(l.text)} ...{' '}
            {l.status ? <span className="text-term">{l.status}</span> : <Bar pct={l.pct} />}
          </div>
        ))}
        {visible >= TOTAL && (
          <div className="mt-2 break-words">
            {ui.boot.final}
            <span className="jc-anim animate-blink">_</span>
          </div>
        )}
        {visible < TOTAL && <span className="jc-anim animate-blink">█</span>}
      </div>
    </div>
  );
}
