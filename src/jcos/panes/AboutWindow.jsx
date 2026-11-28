import React from 'react';
import { MapPin } from 'lucide-react';
import { Cell, Chips, Head, RowCard, RowGrid, Stack } from '../Bento.jsx';
import { profile, skills } from '../../data/portfolio.js';
import { useLang } from '../LangContext.jsx';

const languages = skills.find((s) => s.id === 'languages');

export default function AboutWindow({ glow }) {
  const { L, ui } = useLang();
  return (
    <Stack>
      <Cell big size="full" tone="pink" glow={glow} label={ui.about.profile}>
        <div className="flex flex-col gap-4 md:flex-row md:gap-6">
          <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-xl border border-neon-pink/50 md:aspect-auto md:w-[40%]">
            <img
              src={profile.photo}
              alt={ui.about.portraitAlt(profile.name)}
              className="absolute inset-0 h-full w-full object-cover object-[50%_22%]"
            />
          </div>
          <div className="min-w-0 space-y-3">
            <div>
              <h3 className="font-body text-2xl font-bold leading-tight text-ink md:text-[28px]">{profile.name}</h3>
              <p className="mt-1 font-semibold text-ink">{L(profile.role)}</p>
              <p className="mt-1 font-body text-lg font-bold leading-snug text-link">{L(profile.tagline)}</p>
            </div>
            <p className="text-justify hyphens-auto [text-wrap:pretty]">{L(profile.summary)}</p>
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
