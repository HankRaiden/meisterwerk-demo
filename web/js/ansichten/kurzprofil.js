// Kurzprofil ohne Namen: eine Seite für die erste Ansprache von Interessenten
// oder Beratern. Die Seite prüft, ob der Text den Namen verrät.
import { h, fuege, leere } from '../dom.js';
import { monat } from '../format.js';
import { knopf, verweis } from '../bausteine.js';
import { kurzprofilVon, kurzprofil } from '../kern/werk.js';

const FELDER = [
  ['branche', 'Branche', 'zum Beispiel: Heizung und Sanitär', 80],
  ['region', 'Region, grob', 'zum Beispiel: Süddeutschland', 80],
  ['groesse', 'Größe', 'zum Beispiel: 20 bis 30 Mitarbeitende', 80],
  ['satz', 'Wofür das Unternehmen steht', '', 200],
  ['kontakt', 'Kontakt über', 'zum Beispiel: Ihr Steuerberater', 80],
];

function fuelle(el, k) {
  const wert = kurzprofilVon(k.zustand, k.stamm, k.lage.modus);
  const p = kurzprofil(k.stamm, k.zustand, k.lage, wert);
  for (const [id] of FELDER) {
    const feld = el.querySelector(`[data-eingabe="profil-${id}"]`);
    if (feld !== el.ownerDocument.activeElement && feld.value !== wert[id]) feld.value = wert[id];
  }
  fuege(leere(el.querySelector('[data-profil-pruefungen]')), p.pruefungen.map(x => h('li', { data: { 'profil-pruefung': x.id, ok: x.ok ? 'ja' : 'nein' } },
    h('span', { class: 'pruef-marke', 'aria-hidden': 'true' }, x.ok ? '✓' : '!'), h('span', null, x.text))));
  fuege(leere(el.querySelector('[data-kurzprofil]')),
    h('div', { class: 'blatt-kopf' }, h('h2', { id: 'kurzprofil-titel' }, 'Kurzprofil'), h('p', null, `ohne Namen · ${monat(p.monat)}`)),
    h('ul', { class: 'blatt-tabelle' }, p.zeilen.map(z => h('li', { data: { 'profil-zeile': z.id, leer: z.wert === '' ? 'ja' : null } },
      h('span', null, z.name), h('span', { class: 'blatt-wert' }, z.wert === '' ? 'noch offen' : z.wert)))),
    h('p', { class: 'fussnote' }, 'Eigene Angaben des Unternehmens, erstellt mit Meisterwerk. Belegt heißt: Es gibt einen Nachweis. Keine Bewertung und keine Aussage über einen Preis.'));
}

function zeichne(el, k) {
  const beispiel = k.lage.modus === 'beispiel';
  const setze = (id, text) => k.speicher.aendere(z => {
    z.werk.kurzprofil[k.lage.modus] = { ...kurzprofilVon(z, k.stamm, k.lage.modus), [id]: text.trim() };
  });
  const feld = ([id, etikett, vorschlag, laenge]) => h('div', { class: 'field', data: { feld: id } },
    h('label', { for: `profil-${id}` }, etikett),
    h(id === 'satz' ? 'textarea' : 'input', { class: 'input', id: `profil-${id}`, ...(id === 'satz' ? { rows: 3 } : { type: 'text' }), maxlength: laenge, autocomplete: 'off',
      placeholder: id === 'satz' ? (beispiel ? 'Leer lassen: Dann steht hier der Satz aus Schritt 5.' : 'zum Beispiel: Wir warten Heizungen für Hausverwaltungen, mit festem Vertrag.') : vorschlag,
      data: { eingabe: `profil-${id}` }, onchange: ereignis => setze(id, ereignis.target.value) }));

  fuege(el, h('div', { class: 'seite blattseite' },
    h('header', { class: 'seitenkopf' },
      h('p', { class: 'vorzeile' }, 'Übergabe · Kurzprofil'),
      h('h1', null, 'Eine Seite, die neugierig macht und nichts verrät.'),
      h('p', { class: 'einleitung' }, 'Bevor ein Interessent Ihren Namen erfährt, liest er ein Kurzprofil: Branche, Größe, Stand. Ihr Berater gibt es weiter. Erst wer Vertraulichkeit zusagt, erfährt mehr.')),

    h('div', { class: 'profil blatt-huelle' },
      h('div', { class: 'profil-eingabe' },
        h('div', { class: 'feldstapel', data: { 'profil-felder': true } }, FELDER.map(feld)),
        h('h2', { class: 'profil-titel' }, 'Bereit zum Weitergeben?'),
        h('ul', { class: 'pruefliste', data: { 'profil-pruefungen': true }, 'aria-live': 'polite' })),
      h('section', { class: 'blatt', data: { kurzprofil: true }, 'aria-labelledby': 'kurzprofil-titel' })),

    h('div', { class: 'knopfzeile' },
      knopf('Kurzprofil drucken oder als PDF sichern', { data: { aktion: 'drucken' }, onclick: () => window.print() }, 'primary'),
      verweis('Blatt für die Bank', 'bankblatt'))));
  fuelle(el, k);
}

export const kurzprofilAnsicht = {
  titel: () => 'Kurzprofil',
  zeichne,
  aktualisiere(el, k) { fuelle(el, k); },
};
