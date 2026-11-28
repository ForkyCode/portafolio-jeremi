import React from 'react';
import { Bento, Cell, Head, RowCard, RowGrid, Stack } from '../Bento.jsx';
import { education, certifications, achievements } from '../../../data/portfolio.js';
import { useLang } from '../../LangContext.jsx';

export default function EducationWindow() {
  const { L, ui } = useLang();
  const odd = certifications.length % 2 === 1;
  return (
    <Stack>
      <RowGrid>
        {education.map((e) => (
          <RowCard key={e.school} rows={3} tone="lilac">
            <Head label={ui.education.education} title={L(e.title)} />
            <p className="font-semibold text-ink">{e.school}</p>
            <p>{L(e.years)}</p>
          </RowCard>
        ))}
      </RowGrid>
      <Cell size="full" tone="pink" label={ui.education.credentials} title={ui.education.certifications}>
        <ul className="grid gap-2 sm:grid-cols-2">
          {certifications.map((c, i) => (
            <li
              key={typeof c.name === 'string' ? c.name : c.name.en}
              className={`flex flex-col justify-center rounded-lg border border-neon-pink/50 bg-win px-3 py-2 ${
                odd && i === certifications.length - 1 ? 'sm:col-span-2' : ''
              }`}
            >
              <span className="block text-[15px] font-semibold text-ink">{L(c.name)}</span>
              {c.issuer && (
                <span className="block text-sm">
                  <span className="sr-only">{ui.education.by} </span>
                  {c.issuer}
                </span>
              )}
            </li>
          ))}
        </ul>
      </Cell>
      <Bento>
        {achievements.map((a) => (
          <Cell key={a.title} size="md" tone="cyan" label={ui.education.achievements} title={a.title} className="flex flex-col" bodyClassName="flex flex-1 flex-col">
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="rounded-full border border-neon-lilac/60 bg-win px-3 py-1 text-[13px] font-semibold text-ink">{L(a.tag)}</span>
              {a.subtitle && <span className="font-semibold text-ink">{L(a.subtitle)}</span>}
            </p>
            <p>{L(a.description)}</p>
            <p className="!mt-auto pt-3 text-ink">{L(a.result)}</p>
          </Cell>
        ))}
      </Bento>
    </Stack>
  );
}
