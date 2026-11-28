import React from 'react';
import { Github, Linkedin, Mail, MapPin } from 'lucide-react';
import { Cell, Stack } from '../Bento.jsx';
import { profile } from '../../../data/portfolio.js';
import { useLang } from '../../LangContext.jsx';

const rowClass =
  'grid min-h-[44px] grid-cols-[20px_minmax(0,1fr)] items-center gap-x-3 gap-y-0.5 py-2 sm:grid-cols-[20px_104px_minmax(0,1fr)]';
const labelClass = 'col-start-2 font-display text-xs font-semibold uppercase tracking-widest text-link sm:col-start-auto';
const valueClass = 'col-start-2 min-w-0 text-ink [overflow-wrap:anywhere] sm:col-start-3';

function Row({ Icon, label, href, external = false, children }) {
  const inner = (
    <>
      <Icon size={20} aria-hidden="true" className="row-span-2 text-neon-pink sm:row-span-1" />
      <span className={labelClass}>{label}</span>
      <span className={`${valueClass} ${href ? 'font-semibold underline underline-offset-4' : ''}`}>{children}</span>
    </>
  );
  const sep = 'border-b border-neon-lilac/25 last:border-b-0';
  if (!href) return <li className={`${sep} ${rowClass}`}>{inner}</li>;
  const ext = external ? { target: '_blank', rel: 'noreferrer' } : {};
  return (
    <li className={sep}>
      <a
        href={href}
        {...ext}
        className={`${rowClass} hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus`}
      >
        {inner}
      </a>
    </li>
  );
}

export default function ContactWindow({ glow }) {
  const { L, ui } = useLang();
  return (
    <Stack>
      <Cell big size="full" tone="pink" glow={glow} label={L(profile.role)} title={ui.contact.title}>
        <p>{L(profile.availability)}</p>
      </Cell>
      <Cell size="full" tone="cyan">
        <ul>
          <Row Icon={Mail} label={ui.contact.email} href={`mailto:${profile.email}`}>
            {profile.email}
          </Row>
          <Row Icon={Github} label={ui.contact.github} href={profile.github} external>
            github.com{profile.githubHandle}
          </Row>
          <Row Icon={Linkedin} label={ui.contact.linkedin} href={profile.linkedin} external>
            {ui.contact.linkedinLink}
          </Row>
          <Row Icon={MapPin} label={ui.contact.location}>
            {L(profile.cityContact)}
          </Row>
        </ul>
      </Cell>
    </Stack>
  );
}
