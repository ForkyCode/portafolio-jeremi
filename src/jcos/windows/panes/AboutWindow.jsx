import React, { useEffect, useState } from 'react';
import { MapPin } from 'lucide-react';
import { Cell, Chips, Head, RowCard, RowGrid, Stack } from '../Bento.jsx';
import { profile, skills } from '../../../data/portfolio.js';
import { useLang } from '../../LangContext.jsx';
import { whenIdle } from '../../idle.js';

const languages = skills.find((s) => s.id === 'languages');

// Variantes de la foto (ancho en px); la de 900 es el archivo original.
const PHOTO_WIDTHS = [360, 540, 720];
const photoSrcSet = (src) =>
  [...PHOTO_WIDTHS.map((w) => `${src.replace('.webp', `-${w}.webp`)} ${w}w`), `${src} 900w`].join(', ');

export default function AboutWindow({ glow }) {
  const { L, ui } = useLang();
  // La separacion silabica automatica obliga al navegador a cargar su diccionario de guiones en el
  // hilo principal (~200 ms): se activa cuando queda libre, no durante el montaje de la ventana.
  const [hyphenate, setHyphenate] = useState(false);
  useEffect(() => whenIdle(() => setHyphenate(true), 2000), []);
  return (
    <Stack>
      <Cell big size="full" tone="pink" glow={glow} label={ui.about.profile}>
        <div className="flex flex-col gap-4 md:flex-row md:gap-6">
          <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-xl border border-neon-pink/50 md:aspect-auto md:w-[40%]">
            <img
              src={profile.photo}
              srcSet={photoSrcSet(profile.photo)}
              sizes="(min-width: 768px) 330px, 92vw"
              alt={ui.about.portraitAlt(profile.name)}
              width="900"
              height="1612"
              fetchPriority="high"
              className="absolute inset-0 h-full w-full object-cover object-[50%_22%]"
            />
          </div>
          <div className="min-w-0 space-y-3">
            <div>
              <h2 className="font-body text-2xl font-bold leading-tight text-ink md:text-[28px]">{profile.name}</h2>
              <p className="mt-1 font-semibold text-ink">{L(profile.role)}</p>
              <p className="mt-1 font-body text-lg font-bold leading-snug text-link">{L(profile.tagline)}</p>
            </div>
            <p className={`text-justify [text-wrap:pretty] ${hyphenate ? 'hyphens-auto' : 'hyphens-manual'}`}>{L(profile.summary)}</p>
          </div>
        </div>
      </Cell>
      <RowGrid>
        <RowCard rows={2} tone="lilac">
          <Head label={ui.about.languages} />
          <Chips items={languages.items.map(L)} />
        </RowCard>
        <RowCard rows={2} tone="cyan">
          <Head label={ui.about.location} />
          <p className="flex min-h-[30px] items-center gap-2 text-ink">
            <MapPin size={18} aria-hidden="true" /> {L(profile.city)}
          </p>
        </RowCard>
      </RowGrid>
    </Stack>
  );
}
