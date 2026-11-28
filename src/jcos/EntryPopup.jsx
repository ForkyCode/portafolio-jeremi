import React, { useRef } from 'react';
import { profile } from '../data/portfolio.js';
import useFocusTrap from './useFocusTrap.js';
import Crt from './Crt.jsx';
import LangToggle from './LangToggle.jsx';
import { useLang } from './LangContext.jsx';

export default function EntryPopup({ onStart, onSkip }) {
  const { L, ui } = useLang();
  const ref = useRef(null);
  useFocusTrap(ref, true);

  return (
    <div className="fixed inset-0 grid place-items-center overflow-hidden bg-boot p-4">
      <Crt />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="jcos-entry-title"
        tabIndex={-1}
        className="jc-fade-in relative z-[2] w-[min(92vw,420px)] overflow-hidden rounded-[6px] bg-win"
        style={{ border: '2px solid #7A1CAC', boxShadow: '6px 6px 0 #2E073F' }}
      >
        <div className="flex h-9 items-center justify-between bg-brand-900 px-3">
          <span className="font-display text-xs font-semibold tracking-wider text-brand-100">JC-OS</span>
          <span aria-hidden="true" className="flex gap-1.5">
            <i className="h-2.5 w-2.5 rounded-full bg-neon-pink" />
            <i className="h-2.5 w-2.5 rounded-full bg-sun" />
            <i className="h-2.5 w-2.5 rounded-full bg-neon-cyan" />
          </span>
        </div>
        <div className="flex flex-col items-center gap-4 p-6 text-center">
          <h1 id="jcos-entry-title" className="font-display text-[22px] font-bold leading-snug text-ink">
            {ui.popup.title}
          </h1>
          <p className="text-ink2">{L(profile.role)} · {L(profile.cityShort)}</p>
          <button
            type="button"
            autoFocus
            onClick={onStart}
            className="h-12 w-full bg-brand-600 font-display text-base font-bold tracking-widest text-white hover:bg-[#8E2BC6]"
          >
            {ui.popup.start}
          </button>
          <button type="button" onClick={onSkip} className="min-h-[44px] px-3 text-sm text-link underline underline-offset-4">
            {ui.popup.skip}
          </button>
          <LangToggle className="rounded-[4px] border-brand-600 bg-[#0A0414]/85" />
        </div>
      </div>
    </div>
  );
}
