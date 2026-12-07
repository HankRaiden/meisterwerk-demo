// Aushang fürs Team: die nächsten Aufgaben zum Ausdrucken. Wer, was, bis wann.
// Ohne Punkte und ohne ein Wort vom Verkauf.
import { h, fuege, neuZeichnen } from '../dom.js';
import { zahl, monat } from '../format.js';
import { knopf, verweis } from '../bausteine.js';
import { aufgabenstand, aufgabenVon, aushang } from '../kern/alltag.js';

function zeichne(el, k) {
  const lage = k.lage;
  const stand = aufgabenstand(lage.plan, aufgabenVon(k.zustand, lage.modus, lage.heute), lage.erledigt, lage.heute);
  const a = aushang(stand, k.zustand.beispiel.vertretung.personen);
  const n = a.zeilen.length;
  const titel = n === 0 ? 'Noch hängt keine Aufgabe am Brett.' : n === 1 ? '1 Aufgabe hängt am Brett.' : `${zahl(n)} Aufgaben hängen am Brett.`;

  fuege(el, h('div', { class: 'seite blattseite' },
    h('header', { class: 'seitenkopf' },
      h('p', { class: 'vorzeile' }, 'Für den Betrieb · Aushang fürs Team'),
      h('h1', null, titel),
      h('p', { class: 'einleitung' }, 'Was am Brett hängt, wird erledigt. Der Aushang zeigt Ihrem Team die nächsten Aufgaben: wer, was, bis wann. Er nennt keine Punkte und keinen Grund.')),

    n === 0
      ? h('p', { class: 'bitte', data: { 'aushang-leer': true } }, 'Verteilen Sie im Aktionsplan die ersten Aufgaben: wer sie übernimmt und bis wann. Dann steht hier der Aushang.')
      : h('section', { class: 'blatt aushang', data: { aushang: true }, 'aria-labelledby': 'aushang-titel' },
        h('div', { class: 'blatt-kopf' }, h('h2', { id: 'aushang-titel' }, 'Daran arbeiten wir gerade'), h('p', null, `Stand ${monat(lage.heute)}`)),
        h('ul', { class: 'aushang-liste' }, a.zeilen.map(z => h('li', { data: { 'aushang-zeile': z.id } },
          h('span', { class: 'aushang-kasten', 'aria-hidden': 'true' }),
          h('span', { class: 'aushang-was' }, h('strong', null, z.was), h('span', null, z.wer)),
          h('span', { class: 'aushang-bis ziffern' }, z.bis ? `bis ${monat(z.bis)}` : 'ohne Termin')))),
        h('p', { class: 'fussnote' }, 'Fertig? Abhaken und kurz Bescheid sagen. Fragen klären wir gleich, nicht erst am Termin.')),

    h('p', { class: 'aushang-hinweis', data: { 'aushang-hinweis': true } },
      a.ueberfaellig ? `${a.ueberfaellig === 1 ? '1 Aufgabe ist' : `${zahl(a.ueberfaellig)} Aufgaben sind`} überfällig. ` : null,
      a.weitere ? `${a.weitere === 1 ? '1 weitere verteilte Aufgabe steht' : `${zahl(a.weitere)} weitere verteilte Aufgaben stehen`} nicht auf dem Aushang. ` : null,
      a.ohne ? `${a.ohne === 1 ? '1 Aufgabe hat' : `${zahl(a.ohne)} Aufgaben haben`} noch niemanden. ` : null,
      h('a', { href: '#/aktionsplan' }, 'Aufgaben im Aktionsplan verteilen')),

    h('div', { class: 'knopfzeile' },
      n ? knopf('Aushang drucken', { data: { aktion: 'drucken' }, onclick: () => window.print() }, 'primary') : verweis('Zum Aktionsplan', 'aktionsplan', 'primary'),
      verweis('Entscheidungsrahmen', 'rahmen'))));
}

export const aushangAnsicht = {
  titel: () => 'Aushang fürs Team',
  zeichne,
  aktualisiere(el, k) { neuZeichnen(el, feld => zeichne(feld, k)); },
};
