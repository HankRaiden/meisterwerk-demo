// Werkzeug zu Schritt 2: die Kernabläufe mit Stand, zuständiger Person und
// Prüftermin. Ein Ablauf lässt sich diktieren; freigegeben zählt er als aufgeschrieben.
import { h, neuZeichnen, fuege } from '../../dom.js';
import { zahl, monat } from '../../format.js';
import { kennzeichen, knopf } from '../../bausteine.js';

const STAND = { aufgeschrieben: ['belegt', 'aufgeschrieben'], entwurf: ['eigenangabe', 'Entwurf'], offen: ['ungeklaert', 'offen'] };

// Ob das Diktat gerade offen ist, gehört nicht in den gespeicherten Zustand.
let diktatOffen = false;

function inhaltAblauf(a) {
  return h('div', { class: 'ablauf-inhalt' },
    h('p', null, h('span', { class: 'vorzeile' }, 'Auslöser'), ` ${a.ausloeser}`),
    h('ol', null, a.schritte.map(s => h('li', null, s))),
    h('p', null, h('span', { class: 'vorzeile' }, 'Ergebnis'), ` ${a.ergebnis}`));
}

function zeichne(el, k) {
  const { ablaeufe, diktat } = k.zustand.beispiel.ablaeufe;
  const darf = k.zustand.sicht !== 'kaeufer';
  const fertig = ablaeufe.filter(a => a.stand === 'aufgeschrieben').length;
  const ziel = ablaeufe.find(a => a.id === diktat.ablauf_id);
  const diktierbar = darf && ziel && ziel.stand !== 'aufgeschrieben';
  if (!diktierbar) diktatOffen = false;

  const kopf = a => [
    h('span', { class: 'ablauf-name' }, a.name),
    h('span', { class: 'ablauf-stand' }, kennzeichen(...STAND[a.stand])),
    h('span', { class: 'ablauf-meta leise' }, `${a.zustaendig} · Prüfung ${monat(a.pruefung)}`)];

  const zeilen = ablaeufe.map(a => (a.stand === 'aufgeschrieben'
    ? h('li', null, h('details', { class: 'ablauf', data: { ablauf: a.id, id: a.id } },
      h('summary', { class: 'zeile', data: { fokus: `ablauf-${a.id}` } }, kopf(a)), inhaltAblauf(a)))
    : h('li', null, h('div', { class: 'ablauf zeile', data: { ablauf: a.id } }, kopf(a)))));

  fuege(el, 
    h('div', { class: 'werkzeug-zahlen' },
      h('p', null, h('strong', { class: 'ziffern', data: { wert: 'ablaeufe-aufgeschrieben' } }, `${zahl(fertig)} von ${zahl(ablaeufe.length)}`),
        h('span', null, 'Kernabläufen sind aufgeschrieben'))),

    diktierbar ? h('div', { class: 'diktat-start' },
      diktatOffen ? null : knopf('Ablauf diktieren', { data: { aktion: 'diktieren', fokus: 'diktat' },
        onclick: () => { diktatOffen = true; werkzeug.aktualisiere(el, k); } }, 'primary'),
      h('p', { class: 'leise', data: { 'diktat-hinweis': true } },
        `Nächster offener Ablauf: „${ziel.name}“. Im Produkt macht das eine KI aus Ihrer Sprachaufnahme. In der Demo ist das Beispiel vorbereitet.`)) : null,

    diktierbar && diktatOffen ? h('div', { class: 'diktat', data: { diktat: true } },
      h('div', { class: 'diktat-gesprochen' },
        h('p', { class: 'vorzeile' }, 'Gesprochen'),
        h('blockquote', null, diktat.gesprochen)),
      h('div', { class: 'diktat-checkliste' },
        h('p', { class: 'vorzeile' }, `Daraus wird: ${ziel.name}`),
        inhaltAblauf(diktat.checkliste),
        h('div', { class: 'knopfzeile' },
          knopf('Freigeben', { data: { aktion: 'diktat-freigeben', fokus: 'diktat' }, onclick: () => {
            diktatOffen = false;
            k.speicher.aendere(z => {
              const a = z.beispiel.ablaeufe.ablaeufe.find(x => x.id === diktat.ablauf_id);
              Object.assign(a, { stand: 'aufgeschrieben', ausloeser: diktat.checkliste.ausloeser, schritte: [...diktat.checkliste.schritte], ergebnis: diktat.checkliste.ergebnis });
            });
            k.melde(`„${ziel.name}“ ist aufgeschrieben.`);
          } }, 'primary'),
          knopf('Verwerfen', { data: { aktion: 'diktat-verwerfen' }, onclick: () => { diktatOffen = false; werkzeug.aktualisiere(el, k); } })))) : null,

    h('div', { class: 'tabelle' },
      h('ul', { class: 'zeilenliste ablaufliste', 'aria-label': 'Kernabläufe' }, zeilen)),
    h('p', { class: 'fussnote' }, 'Aufgeschriebene Abläufe lassen sich aufklappen: Auslöser, Schritte, Ergebnis.'));
}

export const werkzeug = {
  zeichne,
  aktualisiere(el, k) { neuZeichnen(el, feld => zeichne(feld, k)); },
};
