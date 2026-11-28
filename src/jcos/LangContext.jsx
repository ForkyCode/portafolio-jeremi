import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { LANG_KEY, LANGS, UI, pick } from './i18n.js';

const LangContext = createContext(null);

function initialLang() {
  try {
    const v = window.localStorage.getItem(LANG_KEY);
    return LANGS.includes(v) ? v : 'en';
  } catch {
    return 'en';
  }
}

export function LangProvider({ children }) {
  const [lang, setLang] = useState(initialLang);

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      window.localStorage.setItem(LANG_KEY, lang);
    } catch {
      /* sin almacenamiento: se ignora */
    }
  }, [lang]);

  const toggle = useCallback(() => setLang((l) => (l === 'en' ? 'es' : 'en')), []);

  const value = useMemo(
    () => ({ lang, toggle, ui: UI[lang], L: (v) => pick(v, lang) }),
    [lang, toggle]
  );

  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export function useLang() {
  const ctx = useContext(LangContext);
  if (!ctx) throw new Error('useLang debe usarse dentro de LangProvider');
  return ctx;
}
