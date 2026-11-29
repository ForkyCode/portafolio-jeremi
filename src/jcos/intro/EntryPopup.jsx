import React, { useRef } from 'react';
import { profile } from '../../data/portfolio.js';
import useFocusTrap from './useFocusTrap.js';
import Crt from './Crt.jsx';
import LangToggle from '../LangToggle.jsx';
import { useLang } from '../LangContext.jsx';

export default function EntryPopup({ onStart, onSkip }) {
  const { L, ui, lang } = useLang();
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
        className="jc-fade-in relative z-[2] w-[min(92vw,480px)] overflow-hidden rounded-[6px] bg-win"
        style={{ border: '2px solid #7A1CAC', boxShadow: '6px 6px 0 #2E073F' }}
      >
        <div className="flex h-9 items-center justify-between bg-brand-900 px-3">
          <span className="font-display text-xs font-semibold tracking-wider text-brand-100">ForkyCode</span>
          <span aria-hidden="true" className="flex gap-1.5">
            <i className="h-2.5 w-2.5 rounded-full bg-neon-pink" />
            <i className="h-2.5 w-2.5 rounded-full bg-sun" />
            <i className="h-2.5 w-2.5 rounded-full bg-neon-cyan" />
          </span>
        </div>
        <div className="flex flex-col items-center gap-4 p-6 text-center">
          <h1 id="jcos-entry-title" className="font-display text-[19px] font-bold leading-snug text-ink [text-wrap:balance] sm:whitespace-nowrap sm:text-[20px]">
            {ui.popup.title}
          </h1>
          {/* En español el texto es más largo y partía dejando una palabra suelta: va en dos líneas (rol / ciudad). */}
          {lang === 'es' ? (
            <p className="text-ink2">
              <span className="block">{L(profile.role)}</span>
              <span className="block">{L(profile.cityShort)}</span>
            </p>
          ) : (
            <p className="text-ink2">{L(profile.role)} · {L(profile.cityShort)}</p>
          )}
          {/* Botón de arcade ochentero: caja plana, borde rosa y sombra dura cian desplazada; se hunde al pulsar. */}
          <button
            type="button"
            autoFocus
            onClick={onStart}
            className="group mt-1 inline-flex h-12 items-center gap-3 border-2 border-neon-pink bg-[#0A0414] px-8 font-term text-[28px] uppercase leading-none tracking-[0.18em] text-[#FFE9F4] shadow-[5px_5px_0_#3DE6F0] transition-[transform,box-shadow,background-color,color] duration-100 hover:-translate-x-[2px] hover:-translate-y-[2px] hover:bg-neon-pink hover:text-[#140A26] hover:shadow-[7px_7px_0_#3DE6F0] active:translate-x-[5px] active:translate-y-[5px] active:shadow-[0_0_0_#3DE6F0] motion-reduce:transition-none"
          >
            <span aria-hidden="true" className="animate-blink text-[20px] text-neon-cyan group-hover:text-[#140A26] motion-reduce:animate-none">▶</span>
            <span>{ui.popup.start}</span>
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
