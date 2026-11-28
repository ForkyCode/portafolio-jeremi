import React from 'react';
import { MapPin } from 'lucide-react';
import { Cell, Head, RowCard, RowGrid, Stack } from '../Bento.jsx';
import { experience, projects } from '../../../data/portfolio.js';
import { useLang } from '../../LangContext.jsx';

function Dates({ job }) {
  const { L, ui } = useLang();
  return (
    <p className="flex flex-wrap items-center gap-2">
      <span className="rounded-full border border-sun/70 bg-win px-3 py-1 text-[13px] font-semibold text-sun">{L(job.dates)}</span>
      {job.remote && (
        <span className="rounded-full border border-neon-cyan/60 bg-win px-3 py-1 text-[13px] text-ink">{ui.experience.remote}</span>
      )}
    </p>
  );
}

function Place({ job }) {
  const { L } = useLang();
  return (
    <p className="flex items-center gap-1 text-sm">
      <MapPin size={14} aria-hidden="true" /> {L(job.location)}
    </p>
  );
}

function Points({ job, className = '' }) {
  const { L } = useLang();
  return (
    <ul className={`list-disc space-y-2 pl-5 marker:text-neon-pink ${className}`}>
      {job.points.map((p) => (
        <li key={L(p)}>{L(p)}</li>
      ))}
    </ul>
  );
}

export default function ExperienceWindow({ glow }) {
  const { L, ui } = useLang();
  const [first, second, last] = experience;
  return (
    <Stack>
      <RowGrid>
        {[first, second].map((job, i) => (
          <RowCard key={job.id} rows={5} big={i === 0} tone={i === 0 ? 'cyan' : 'pink'} glow={glow}>
            <Head label={i === 0 ? ui.experience.current : ui.experience.previous} title={L(job.role)} />
            <p className="text-lg font-semibold text-ink">{job.company}</p>
            <Dates job={job} />
            <Place job={job} />
            <Points job={job} />
          </RowCard>
        ))}
      </RowGrid>
      <Cell size="full" tone="lilac" label={ui.experience.previous} title={L(last.role)}>
        <p className="text-lg font-semibold text-ink">{last.company}</p>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <Dates job={last} />
          <Place job={last} />
        </div>
        <Points job={last} className="md:columns-2 md:gap-8 [&>li]:break-inside-avoid" />
        <div>
          <h3 className="mb-2 font-display text-xs font-semibold uppercase tracking-widest text-link">{ui.experience.delivered}</h3>
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {projects.map((pr) => (
              <li key={pr.id}>
                <a
                  href={pr.url}
                  target="_blank"
                  rel="noreferrer"
                  className="group block rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                >
                  <img
                    src={pr.desktop}
                    alt={L(pr.desktopAlt)}
                    width="900"
                    height="562"
                    loading="lazy"
                    decoding="async"
                    className="aspect-[16/10] w-full rounded-lg border border-neon-cyan/40 object-cover object-top transition-transform group-hover:scale-[1.02] motion-reduce:transition-none"
                  />
                  <span className="mt-1 block text-sm font-semibold text-link group-hover:underline">{pr.title}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </Cell>
    </Stack>
  );
}
