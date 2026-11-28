import React from 'react';
import { ExternalLink } from 'lucide-react';
import { Cell, Chips, Head, RowCard, RowGrid, Stack, TextLink } from '../Bento.jsx';
import { projects, upcoming } from '../../../data/portfolio.js';
import { useLang } from '../../LangContext.jsx';

// Filas de cada tarjeta (subgrid): titulo, capturas, etiqueta, descripcion, stack, caracteristicas, enlace.
// Sin subgrid, el enlace queda anclado al fondo con mt-auto (flex).
const ROWS = 7;

export default function ProjectsWindow({ glow }) {
  const { L, ui } = useLang();
  return (
    <Stack>
      <RowGrid>
        {projects.map((p, i) => (
          <RowCard key={p.id} rows={ROWS} big tone={i % 2 === 0 ? 'cyan' : 'pink'} glow={glow}>
            <Head label={ui.projects.project} title={p.title} big />
            <div className="flex items-end gap-3">
              <img
                src={p.desktop}
                alt={L(p.desktopAlt)}
                width="900"
                height="562"
                loading="lazy"
                decoding="async"
                className="aspect-[16/10] w-[68%] rounded-lg border border-neon-cyan/40 object-cover object-top"
              />
              <img
                src={p.mobile}
                alt={L(p.mobileAlt)}
                width="360"
                height="779"
                loading="lazy"
                decoding="async"
                className="aspect-[9/16] w-[26%] rounded-2xl border-2 border-neon-lilac/60 object-cover object-top"
              />
            </div>
            <p>
              <span className="rounded-full border border-neon-lilac/60 bg-win px-3 py-1 text-[13px] text-ink">{ui.projects.builtAt}</span>
            </p>
            <p>{L(p.description)}</p>
            <div>{p.stack && <Chips items={p.stack} tone="cyan" />}</div>
            <div>
              {p.features && (
                <>
                  <h3 className="mb-1 font-display text-xs font-semibold uppercase tracking-widest text-link">{ui.projects.keyFeatures}</h3>
                  <ul className="list-disc space-y-1 pl-5">
                    {p.features.map((f) => (
                      <li key={L(f)}>{L(f)}</li>
                    ))}
                  </ul>
                </>
              )}
            </div>
            <TextLink href={p.url} external className="mt-auto self-start justify-self-start">
              {ui.projects.viewSite}
              <span className="sr-only"> {ui.projects.of} {p.title}</span> <ExternalLink size={16} aria-hidden="true" />
            </TextLink>
          </RowCard>
        ))}
      </RowGrid>
      <Cell size="full" tone="lilac" label={ui.projects.next} title={upcoming.title}>
        <div className="flex items-start gap-4">
          {upcoming.icon && (
            <img
              src={upcoming.icon}
              alt={L(upcoming.iconAlt)}
              width="64"
              height="64"
              loading="lazy"
              decoding="async"
              className="h-16 w-16 shrink-0 rounded-2xl"
            />
          )}
          <div className="min-w-0 space-y-2">
            <p>
              <span className="rounded-full border border-sun/70 bg-win px-3 py-1 text-[13px] font-semibold text-sun">{L(upcoming.tag)}</span>
            </p>
            <p>{L(upcoming.description)}</p>
          </div>
        </div>
      </Cell>
    </Stack>
  );
}
