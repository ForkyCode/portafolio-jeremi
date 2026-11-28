import React from 'react';
import { Languages } from 'lucide-react';
import { useLang } from './LangContext.jsx';

// Conmutador único EN <-> ES. El aria-label empieza por el texto visible (WCAG 2.5.3) y añade la acción.
export default function LangToggle({ className = '' }) {
  const { lang, toggle, ui } = useLang();
  const on = 'text-white font-bold underline underline-offset-4';
  const off = 'text-ink2';
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        toggle();
      }}
      aria-label={`EN/ES: ${ui.toggleAria}`}
      className={`inline-flex h-11 min-w-[44px] items-center justify-center gap-2 border px-3 font-display text-xs tracking-widest hover:bg-white/10 ${className}`}
    >
      <Languages size={16} aria-hidden="true" />
      <span aria-hidden="true" lang="en" className={lang === 'en' ? on : off}>EN</span>
      <span aria-hidden="true" className="text-ink2">/</span>
      <span aria-hidden="true" lang="es" className={lang === 'es' ? on : off}>ES</span>
    </button>
  );
}
