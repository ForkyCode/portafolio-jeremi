import React from 'react';

const TONES = {
  cyan: 'border-neon-cyan/40 hover:border-neon-cyan before:bg-neon-cyan',
  pink: 'border-neon-pink/40 hover:border-neon-pink before:bg-neon-pink',
  lilac: 'border-neon-lilac/50 hover:border-neon-lilac before:bg-neon-lilac'
};

const SIZES = {
  sm: 'md:col-span-3 lg:col-span-3',
  md: 'md:col-span-6 lg:col-span-6',
  full: 'md:col-span-6 lg:col-span-12'
};

export function Bento({ children }) {
  return <div className="grid grid-cols-1 gap-3 md:grid-cols-6 lg:grid-cols-12 lg:gap-4">{children}</div>;
}

// Columna vertical de bloques (tarjetas anchas, rejillas de filas alineadas).
export function Stack({ children, className = '' }) {
  return <div className={`flex flex-col gap-3 lg:gap-4 ${className}`}>{children}</div>;
}

const cardBase =
  'relative min-w-0 overflow-hidden rounded-[14px] p-4 transition-colors before:absolute before:left-3 before:top-0 before:h-px before:w-16 md:p-5';
const bodyText = 'text-[15px] leading-relaxed text-ink2 md:text-base';
const cardTone = (tone, big) => `${big ? 'border-2 bg-cellHi' : 'border bg-cell'} ${TONES[tone]}`;

const DOTS = ['left-2 top-2', 'right-2 top-2', 'left-2 bottom-2', 'right-2 bottom-2'];

export function Cell({ label, title, size, tone = 'cyan', big = false, glow = '#7A1CAC', children, className = '', bodyClassName = '' }) {
  const span = size ? SIZES[size] : big ? SIZES.md : SIZES.sm;
  return (
    <article
      className={`${cardBase} ${cardTone(tone, big)} ${span} ${className}`}
      style={big ? { boxShadow: `0 0 28px ${glow}55` } : undefined}
    >
      {big &&
        DOTS.map((d) => (
          <span key={d} aria-hidden="true" className={`absolute ${d} h-1.5 w-1.5 rounded-full bg-neon-cyan/70`} />
        ))}
      {(label || title) && <Head label={label} title={title} big={big} className="mb-3" />}
      <div className={`space-y-3 ${bodyText} ${bodyClassName}`}>{children}</div>
    </article>
  );
}

export function Head({ label, title, big = false, className = '' }) {
  return (
    <div className={className}>
      {label && <p className={`font-display text-xs font-semibold uppercase tracking-widest text-link ${title ? 'mb-2' : ''}`}>{label}</p>}
      {title && <h2 className={`font-body font-bold leading-tight text-ink ${big ? 'text-2xl md:text-[28px]' : 'text-xl'}`}>{title}</h2>}
    </div>
  );
}

// Rejilla de tarjetas hermanas cuyas filas internas se alinean (subgrid). Cada hijo directo
// de <RowCard> es una fila; `rows` debe ser igual al numero de hijos (ver win.css, .jc-rowgrid).
export function RowGrid({ children, className = '' }) {
  return <div className={`jc-rowgrid ${className}`}>{children}</div>;
}

export function RowCard({ rows, tone = 'cyan', big = false, glow = '#7A1CAC', children, className = '' }) {
  return (
    <article
      className={`jc-rowcard ${cardBase} ${bodyText} ${cardTone(tone, big)} ${className}`}
      style={{ '--rows': rows, ...(big ? { boxShadow: `0 0 28px ${glow}55` } : null) }}
    >
      {big &&
        DOTS.map((d) => (
          <span key={d} aria-hidden="true" className={`absolute ${d} h-1.5 w-1.5 rounded-full bg-neon-cyan/70`} />
        ))}
      {children}
    </article>
  );
}

export function Chips({ items, tone = 'lilac' }) {
  const border = tone === 'cyan' ? 'border-neon-cyan/60' : tone === 'pink' ? 'border-neon-pink/60' : 'border-neon-lilac/60';
  return (
    <ul className="flex flex-wrap gap-2">
      {items.map((it) => (
        <li key={it} className={`rounded-full border ${border} bg-win px-3 py-1 text-[13px] text-ink`}>
          {it}
        </li>
      ))}
    </ul>
  );
}

export function TextLink({ href, external = false, children, className = '' }) {
  const ext = external ? { target: '_blank', rel: 'noreferrer' } : {};
  return (
    <a
      href={href}
      {...ext}
      className={`inline-flex min-h-[44px] items-center gap-2 font-semibold text-link underline underline-offset-4 hover:text-white ${className}`}
    >
      {children}
    </a>
  );
}
