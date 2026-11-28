import React from 'react';
import { Cell, Chips } from '../Bento.jsx';
import { skills, softSkills } from '../../../data/portfolio.js';
import { useLang } from '../../LangContext.jsx';

const TONES = { ai: 'pink', programming: 'lilac', cloud: 'cyan', database: 'lilac', api: 'cyan', tools: 'pink', languages: 'cyan', soft: 'pink' };

// Rejilla de 2 columnas, fila a fila; las tarjetas de una fila se estiran a la misma altura.
// El orden empareja tarjetas de alto parecido: [principal, IA], [nube, blandas], [API, BD], [herramientas, idiomas].
// Rejilla de 6 columnas, fila a fila; las tarjetas de una fila se estiran a la misma altura.
// Filas: [principal | IA], [nube | API], [BD | herramientas | idiomas], [blandas a todo el ancho].
const SPAN = {
  half: 'md:!col-span-3 lg:!col-span-3',
  third: 'md:!col-span-2 lg:!col-span-2',
  full: 'md:!col-span-6 lg:!col-span-6'
};
const ORDER = [
  ['programming', 'half'],
  ['ai', 'half'],
  ['cloud', 'half'],
  ['api', 'half'],
  ['database', 'third'],
  ['tools', 'third'],
  ['languages', 'third'],
  ['soft', 'full']
];

export default function SkillsWindow({ glow }) {
  const { L, ui } = useLang();
  const byId = Object.fromEntries(skills.map((s) => [s.id, s]));
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-6">
      {ORDER.map(([id, span]) => {
        if (id === 'soft') {
          return (
            <Cell key={id} tone={TONES[id]} label={ui.skills.soft} title={ui.skills.coreTitle} className={SPAN[span]}>
              <Chips items={softSkills.map(L)} tone="pink" />
            </Cell>
          );
        }
        const s = byId[id];
        const main = id === 'programming';
        return (
          <Cell
            key={id}
            big={main}
            tone={TONES[id]}
            glow={glow}
            label={main ? ui.skills.primary : id === 'ai' ? ui.skills.specialization : undefined}
            title={L(s.title)}
            className={SPAN[span]}
          >
            <Chips items={s.items.map(L)} tone={TONES[id]} />
          </Cell>
        );
      })}
    </div>
  );
}
