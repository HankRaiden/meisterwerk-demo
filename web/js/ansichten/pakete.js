// Pakete: drei Strecken eines Wegs. Keine Preise.
import { h, fuege } from '../dom.js';
import { rahmen } from '../bausteine.js';

export const pakete = {
  titel: () => 'Pakete',

  zeichne(el, k) {
    const p = k.stamm.pakete;
    fuege(el, h('div', { class: 'seite' },
      h('header', { class: 'seitenkopf' },
        h('p', { class: 'vorzeile' }, 'Pakete'),
        h('h1', null, 'Drei Pakete für drei Strecken desselben Wegs.'),
        h('p', { class: 'einleitung' }, p.kopf)),

      h('section', { class: 'fundament', 'aria-labelledby': 'fundament-titel' },
        h('h2', { id: 'fundament-titel', class: 'vorzeile' }, 'Das Fundament in jedem Paket'),
        h('ul', null, p.fundament.map(satz => h('li', null, satz)))),

      h('ol', { class: 'pakete', 'aria-label': 'Die drei Pakete' }, p.pakete.map(paket => h('li', { data: { paket: paket.nr } },
        rahmen({ 'aria-labelledby': `paket-${paket.nr}` },
          h('p', { class: 'vorzeile' }, `Paket ${paket.nr} · ${paket.untertitel}`),
          h('h2', { id: `paket-${paket.nr}`, class: 'paket-name' }, paket.name),
          h('p', { class: 'paket-wen' }, h('span', { class: 'sr-only' }, 'Für wen: '), paket.fuer_wen),
          h('div', null,
            h('h3', { class: 'vorzeile' }, 'Sie bekommen'),
            h('ul', { class: 'paket-liste' }, paket.sie_bekommen.map(punkt => h('li', null, punkt)))),
          h('p', { class: 'paket-nutzen' }, paket.nutzensatz))))),

      h('div', { class: 'paket-schluss' }, p.schluss.map(satz => h('p', null, satz))),
      h('div', { class: 'knopfzeile' },
        h('a', { class: 'btn btn-primary', href: '#/kontakt' }, 'Gespräch anfragen'),
        h('a', { class: 'btn btn-secondary', href: '#/einordnung' }, 'Ehrliche Einordnung'))));
  },
};
