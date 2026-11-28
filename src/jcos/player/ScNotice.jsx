import React, { useId } from 'react';

/** Botón "!" + popover nativo con el aviso de transmisión de SoundCloud (cierre con Esc y clic fuera). */
export default function ScNotice({ t, className = '' }) {
  const id = useId();
  return (
    <>
      <button type="button" popoverTarget={id} aria-label={t.noticeBtn} aria-haspopup="dialog" className={`jc-orb jc-orb-xs ${className}`}>
        <span aria-hidden="true" className="relative text-[11px] font-bold leading-none">
          !
        </span>
      </button>
      <div id={id} popover="auto" role="dialog" aria-label={t.noticeTitle} className="jc-note rounded-[6px] border border-brand-600 bg-[#0A0414] p-3 text-xs leading-relaxed text-ink shadow-glow">
        <p>{t.noticeText}</p>
        <a
          href="https://soundcloud.com/terms-of-use"
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 inline-block font-bold text-neon-cyan underline underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ffe66b]"
        >
          {t.noticeLink}
        </a>
      </div>
    </>
  );
}
