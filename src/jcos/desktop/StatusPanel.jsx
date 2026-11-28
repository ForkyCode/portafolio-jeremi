import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Volume2, VolumeX, RotateCcw } from 'lucide-react';
import { profile } from '../../data/portfolio.js';
import MusicPlayer from '../player/MusicPlayer.jsx';
import LangToggle from '../LangToggle.jsx';
import { useLang } from '../LangContext.jsx';
import { LOCALES } from '../i18n.js';

function makeFmt(lang) {
  try {
    return new Intl.DateTimeFormat(LOCALES[lang], {
      timeZone: 'America/Panama',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });
  } catch {
    return null;
  }
}

function useClock(lang) {
  const fmt = useMemo(() => makeFmt(lang), [lang]);
  const read = useCallback(() => (fmt ? fmt.format(new Date()) : '--:--'), [fmt]);
  const [time, setTime] = useState(read);
  useEffect(() => {
    setTime(read());
    const id = setInterval(() => setTime(read()), 1000);
    return () => clearInterval(id);
  }, [read]);
  return time;
}

const CHIP = 'min-w-0 rounded-[4px] border border-brand-600 bg-[#0A0414]/85 px-3 py-1.5 text-sm text-ink';

export default function StatusPanel({ muted, onToggleMute, onReplay }) {
  const { lang, L, ui } = useLang();
  const time = useClock(lang);
  return (
    <section
      aria-label={ui.panel.aria}
      className="absolute inset-x-0 top-0 z-20 flex flex-wrap items-center gap-1.5 border-b border-brand-600 bg-[#0A0414]/85 p-1.5 md:inset-x-auto md:right-4 md:top-4 md:w-[19rem] md:max-w-[calc(100vw-2rem)] md:flex-col md:flex-nowrap md:items-stretch md:border-0 md:bg-transparent md:p-0 md:gap-2"
    >
      <div className={`${CHIP} order-1 flex min-w-0 flex-1 items-baseline gap-2 sm:block md:order-none md:flex-none`}>
        <p className="shrink-0 truncate text-[13px] font-bold sm:shrink sm:text-sm">{profile.name}</p>
        {/* En móvil, el rol corto al lado del nombre; desde sm, el rol completo debajo. */}
        <p className="min-w-0 truncate text-[10px] leading-none tracking-tight text-ink2 sm:hidden">{L(profile.roleShort)}</p>
        <p className="hidden truncate text-ink2 sm:block md:block">{L(profile.role)}</p>
      </div>
      <MusicPlayer muted={muted} />
      <div className={`${CHIP} order-2 flex items-center justify-between gap-2 md:order-none`}>
        <span className="min-w-0 truncate text-ink2">{ui.panel.place}</span>
        <time aria-live="off" className="font-display tabular-nums" style={{ fontVariantNumeric: 'tabular-nums' }}>
          {time}
        </time>
      </div>
      <div className="order-4 flex min-w-0 basis-full gap-1.5 md:order-none md:basis-auto md:gap-2">
        <button
          type="button"
          onClick={onToggleMute}
          aria-pressed={muted}
          aria-label={muted ? ui.panel.soundOff : ui.panel.soundOn}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-[4px] border border-brand-600 bg-[#0A0414]/85 text-ink hover:bg-brand-900"
        >
          {muted ? <VolumeX size={20} aria-hidden="true" /> : <Volume2 size={20} aria-hidden="true" />}
        </button>
        <button
          type="button"
          onClick={onReplay}
          className="flex h-11 min-w-0 flex-1 items-center justify-center gap-2 rounded-[4px] border border-brand-600 bg-[#0A0414]/85 px-2.5 text-sm text-ink hover:bg-brand-900"
        >
          <RotateCcw size={16} className="shrink-0" aria-hidden="true" /> <span className="truncate">{ui.panel.replay}</span>
        </button>
        <LangToggle className="shrink-0 !gap-1.5 !px-2 rounded-[4px] border-brand-600 bg-[#0A0414]/85" />
      </div>
    </section>
  );
}
