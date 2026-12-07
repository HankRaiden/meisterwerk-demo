// Das Leben danach: fünf Fragen an den Inhaber selbst. Die Seite gehört nur
// ihm; sie steht in keiner Mappe und in keinem Blatt.
import { h, fuege, neuZeichnen } from '../dom.js';
import { zahl } from '../format.js';
import { kennzahl, verweis } from '../bausteine.js';
import { erlaubt } from '../sichten.js';
import { danachVon, danachstand } from '../kern/werk.js';

const WAHL = [['ja', 'Ja'], ['teil', 'Zum Teil'], ['nein', 'Noch nicht']];

function ueberschrift(stand) {
  if (stand.beantwortet === 0) return 'Fünf Fragen, die nur Sie beantworten können.';
  if (stand.geklaert === stand.gesamt) return `Alle ${zahl(stand.gesamt)} Fragen sind für Sie geklärt.`;
  return `${zahl(stand.geklaert)} von ${zahl(stand.gesamt)} Fragen sind für Sie geklärt.`;
}

function zeichne(el, k) {
  const stand = danachstand(k.stamm.werk.danach, danachVon(k.zustand, k.stamm, k.lage.modus));
  const setze = (id, antwort) => k.speicher.aendere(z => {
    z.werk.danach[k.lage.modus] = { ...danachVon(z, k.stamm, k.lage.modus), [id]: antwort };
  });

  fuege(el, h('div', { class: 'seite', data: { danach: true } },
    h('header', { class: 'seitenkopf' },
      h('p', { class: 'vorzeile' }, 'Für Sie persönlich · Das Leben danach'),
      h('h1', null, ueberschrift(stand)),
      h('p', { class: 'einleitung' }, 'Ein Verkauf verlangt nicht nur vom Unternehmen etwas, sondern auch von Ihnen. Wer weiß, was danach kommt, verhandelt ruhiger und unterschreibt leichter.'),
      h('p', { class: 'merksatz' }, 'Diese Seite sieht nur der Inhaber. Sie steht in keiner Mappe und in keinem Blatt.')),

    h('dl', { class: 'kennzahlen kennzahlen-drei', 'aria-label': 'Stand der fünf Fragen' },
      kennzahl({ name: 'Geklärt', wert: zahl(stand.geklaert), einheit: `von ${zahl(stand.gesamt)}`, zusatz: 'Antwort: Ja', wertName: 'danach-geklaert' }),
      kennzahl({ name: 'Zum Teil', wert: zahl(stand.teil), einheit: '', zusatz: 'auf dem Weg', wertName: 'danach-teil' }),
      kennzahl({ name: 'Noch offen', wert: zahl(stand.offen), einheit: '', zusatz: 'Ziel: 0', wertName: 'danach-offen' })),

    h('ul', { class: 'punkte' }, stand.fragen.map(f => h('li', { class: 'punkt', data: { 'danach-frage': f.id, lage: f.antwort === 'ja' ? 'trifft-nicht-zu' : null } },
      h('div', { class: 'punkt-kopf' }, h('h2', null, f.satz)),
      h('p', { class: 'punkt-frage' }, f.frage),
      h('div', { class: 'seg punkt-wahl', role: 'radiogroup', 'aria-label': f.satz },
        WAHL.map(([wert, name]) => h('label', { class: 'seg-opt', data: { antwort: wert } },
          h('input', { type: 'radio', name: `danach-${f.id}`, value: wert, checked: f.antwort === wert, data: { fokus: `danach-${f.id}-${wert}` },
            onchange: () => setze(f.id, wert) }), name))),
      f.antwort !== 'ja' ? h('p', { class: 'punkt-schritte', data: { 'schritt-hinweis': true } },
        h('span', { class: 'vorzeile' }, 'Ein erster Schritt'), ` ${f.hinweis} `,
        f.route && erlaubt(k.zustand.sicht, f.route) ? h('a', { href: `#/${f.route}` }, f.ort) : null) : null))),

    h('p', { class: 'fussnote' }, 'Kein Test und keine Beratung. Die Fragen helfen Ihnen, früh über das zu sprechen, was nach dem Verkauf kommt.'),
    h('div', { class: 'knopfzeile' }, verweis('Zum Fahrplan', 'fahrplan'))));
}

export const lebenDanach = {
  titel: () => 'Das Leben danach',
  zeichne,
  aktualisiere(el, k) { neuZeichnen(el, () => zeichne(el, k)); },
};
