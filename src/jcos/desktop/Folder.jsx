import React from 'react';
import { useLang } from '../LangContext.jsx';

const LABEL_CLASS =
  'max-w-[104px] rounded px-1.5 py-0.5 text-center font-display text-[13px] font-semibold leading-tight text-ink bg-win/70';

const BTN_CLASS =
  'group flex min-h-[110px] w-full flex-col items-center gap-2 rounded-lg px-1 py-2 md:w-[104px]';

const ART_CLASS =
  'relative block h-[60px] w-[60px] transition-transform duration-150 group-hover:-translate-y-[3px] motion-reduce:transition-none md:h-20 md:w-20';
const PIXEL = { imageRendering: 'pixelated' };
const ART_SHADOW = { filter: 'drop-shadow(2px 4px 2px rgba(5, 2, 15, 0.55))' };

// Carpeta amarilla de época: icono PNG de 40 px ampliado sin suavizado, con el icono del módulo sobre el frente.
export default function Folder({ id, label, Icon, open, onOpen, ref }) {
  return (
    <button ref={ref} type="button" onClick={() => onOpen(id)} aria-haspopup="dialog" className={BTN_CLASS}>
      <span className={ART_CLASS} style={ART_SHADOW}>
        <img
          src="/icons/folder.png"
          alt=""
          width="40"
          height="40"
          draggable="false"
          className={`h-full w-full select-none transition-[filter] duration-150 motion-reduce:transition-none ${open ? 'brightness-110 saturate-125' : ''}`}
          style={PIXEL}
        />
        <span
          className="absolute left-[46%] top-[60%] -translate-x-1/2 -translate-y-1/2"
          style={{ color: '#5B2A86', filter: 'drop-shadow(0 1px 0 rgba(255,255,255,.75))' }}
          aria-hidden="true"
        >
          <Icon size={22} strokeWidth={2.5} />
        </span>
      </span>
      <span className={LABEL_CLASS}>{label}</span>
    </button>
  );
}

// Icono de documento PDF de época (PNG de 40 px ampliado sin suavizado).
export function CvIcon({ href }) {
  const { ui } = useLang();
  return (
    <a href={href} download aria-label={`CV.pdf: ${ui.cvIconAria}`} className={BTN_CLASS}>
      <span className={ART_CLASS} style={ART_SHADOW}>
        <img src="/icons/pdf.png" alt="" width="40" height="40" draggable="false" className="h-full w-full select-none" style={PIXEL} />
      </span>
      <span className={`${LABEL_CLASS} border border-neon-pink`}>CV.pdf</span>
    </a>
  );
}
