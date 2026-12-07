// Käuferbrille: sieben Ausschlussgründe, an denen ein Verkauf ganz scheitern
// kann. Sie zählen nicht in den Score.
import { h, fuege, neuZeichnen } from '../dom.js';
import { zahl } from '../format.js';
import { kennzeichen } from '../bausteine.js';

const ZAHLWORT = ['Kein', 'Ein', 'Zwei', 'Drei', 'Vier', 'Fünf', 'Sechs', 'Sieben'];
const STAENDE = [['trifft-zu', 'trifft zu', true], ['trifft-nicht-zu', 'trifft nicht zu', false], ['ungeklaert', 'ungeklärt', null]];

function ueberschrift(brille) {
  const t = brille.treffer.length, u = brille.ungeklaert.length;
  const erster = t === 0 ? 'Kein Ausschlussgrund trifft zu.' : `${ZAHLWORT[t]} ${t === 1 ? 'Ausschlussgrund trifft' : 'Ausschlussgründe treffen'} zu.`;
  const zweiter = u === 0 ? 'Alle sieben sind geklärt.' : `${ZAHLWORT[u]} ${u === 1 ? 'ist' : 'sind'} noch ungeklärt.`;
  return `${erster} ${zweiter}`;
}

function zeichne(el, k) {
  const { lage, stamm } = k;
  const { brille } = lage;
  const eigen = lage.modus === 'eigen';
  const darf = k.zustand.sicht === 'inhaber';
  const stand = id => (brille.treffer.some(p => p.id === id) ? 'trifft-zu' : (brille.entwarnt.some(p => p.id === id) ? 'trifft-nicht-zu' : 'ungeklaert'));
  const zeile = id => [...brille.treffer, ...brille.ungeklaert, ...brille.entwarnt].find(p => p.id === id);

  const setze = (id, zutreffend) => k.speicher.aendere(z => {
    if (eigen) { z.eigen.kaeuferbrille[id] = zutreffend; return; }
    z.beispiel.kaeuferbrille[id] = { zutreffend, status: zutreffend === null ? 'unbekannt' : 'eigenangabe', notiz: 'In der Demo geändert.', belege: [] };
  });

  const karten = stamm.kaeuferbrille.map(punkt => {
    const jetzt = stand(punkt.id);
    const daten = zeile(punkt.id);
    // Im Beispiel ergibt sich dieser Punkt aus der Vertretung und ist nicht umschaltbar.
    const abgeleitet = !eigen && punkt.id === 'wissen_bei_einer_person';
    const offen = jetzt !== 'trifft-nicht-zu';
    return h('li', { class: 'punkt', data: { punkt: punkt.id, stand: null, lage: jetzt } },
      h('div', { class: 'punkt-kopf' },
        h('h2', null, punkt.name),
        kennzeichen(jetzt === 'trifft-zu' ? 'treffer' : (jetzt === 'ungeklaert' ? 'ungeklaert' : 'entwarnt'))),
      h('p', { class: 'punkt-frage' }, punkt.frage),
      daten.notiz ? h('p', { class: 'leise' }, daten.notiz) : null,
      abgeleitet ? h('p', null, h('a', { href: '#/schritt/1' }, 'Ergibt sich aus der Vertretung in Schritt 1'), '. Dort lässt er sich beheben.') : null,
      !abgeleitet && darf ? h('div', { class: 'seg punkt-wahl', role: 'radiogroup', 'aria-label': `Stand: ${punkt.name}` },
        STAENDE.map(([wert, name, zutreffend]) => h('label', { class: 'seg-opt', data: { stand: wert } },
          h('input', { type: 'radio', name: `punkt-${punkt.id}`, value: wert, checked: jetzt === wert, data: { fokus: `punkt-${punkt.id}-${wert}` },
            onchange: () => setze(punkt.id, zutreffend) }), name))) : null,
      h('p', { class: 'punkt-warum' }, h('span', { class: 'vorzeile' }, 'Warum das zählt'), ` ${punkt.warum}`),
      offen ? h('p', { class: 'punkt-schritte' }, h('span', { class: 'vorzeile' }, 'Erste Schritte'), ` ${punkt.erste_schritte}`) : null);
  });

  fuege(el, h('div', { class: 'seite' },
    h('header', { class: 'seitenkopf' },
      h('p', { class: 'vorzeile' }, 'Verkaufsreife · Käuferbrille'),
      h('h1', null, ueberschrift(brille)),
      h('p', { class: 'einleitung' }, 'Sieben Gründe, an denen ein Verkauf ganz scheitern kann, egal wie gut der Score ist. Sie zählen nicht in den Score und stehen deshalb für sich.')),
    h('dl', { class: 'kennzahlen kennzahlen-drei', 'aria-label': 'Stand der Käuferbrille', data: { tour: 'brille' } },
      h('div', { class: 'kennzahl' }, h('dt', { class: 'kennzahl-name' }, 'Treffen zu'),
        h('dd', { class: 'kennzahl-wert' }, h('span', { class: 'kennzahl-zahl', data: { wert: 'treffer' } }, zahl(brille.treffer.length)))),
      h('div', { class: 'kennzahl' }, h('dt', { class: 'kennzahl-name' }, 'Ungeklärt'),
        h('dd', { class: 'kennzahl-wert' }, h('span', { class: 'kennzahl-zahl', data: { wert: 'ungeklaert' } }, zahl(brille.ungeklaert.length)))),
      h('div', { class: 'kennzahl' }, h('dt', { class: 'kennzahl-name' }, 'Treffen nicht zu'),
        h('dd', { class: 'kennzahl-wert' }, h('span', { class: 'kennzahl-zahl', data: { wert: 'entwarnt' } }, zahl(brille.entwarnt.length))))),
    h('ul', { class: 'punkte' }, karten),
    h('p', { class: 'fussnote' }, 'Ungeklärt heißt: Ein Käufer fragt danach, und die Antwort fehlt noch. Auch das kostet Vertrauen.'),
    darf ? h('div', { class: 'knopfzeile' },
      h('a', { class: 'btn btn-primary', href: '#/preishebel' }, 'Weiter zum Preishebel'),
      h('a', { class: 'btn btn-secondary', href: '#/aktionsplan' }, 'Aktionsplan')) : null));
}

export const kaeuferbrille = {
  titel: () => 'Käuferbrille',
  zeichne,
  aktualisiere(el, k) { neuZeichnen(el, feld => zeichne(feld, k)); },
};
