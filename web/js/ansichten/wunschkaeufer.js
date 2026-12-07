// Wunschkäufer: drei Fragen, ein Steckbrief und was daraus folgt. Nur für den Inhaber.
import { h, fuege, leere } from '../dom.js';
import { monat } from '../format.js';
import { knopf, verweis } from '../bausteine.js';
import { erlaubt } from '../sichten.js';
import { wunschVon, wunschstand } from '../kern/werk.js';

function fuelle(el, k) {
  const wert = wunschVon(k.zustand, k.stamm, k.lage.modus);
  const stand = wunschstand(k.stamm.werk.wunschkaeufer, wert);
  const titel = stand.beantwortet === 0 ? 'Wem geben Sie Ihr Lebenswerk?'
    : stand.vollstaendig ? 'Ihr Steckbrief ist vollständig.'
      : `${stand.beantwortet} von ${stand.gesamt} Fragen ${stand.beantwortet === 1 ? 'ist' : 'sind'} beantwortet.`;
  const kopf = el.querySelector('h1');
  if (kopf.textContent !== titel) kopf.textContent = titel;
  for (const f of stand.fragen) {
    for (const feld of el.querySelectorAll(`[data-wunsch-frage="${f.id}"] input`)) {
      const an = !!f.antwort && f.antwort.id === feld.value;
      if (feld.checked !== an) feld.checked = an;
    }
  }
  const frei = el.querySelector('[data-eingabe="wunsch-nicht"]');
  if (frei !== el.ownerDocument.activeElement && frei.value !== wert.nicht) frei.value = wert.nicht;

  fuege(leere(el.querySelector('[data-steckbrief]')),
    h('div', { class: 'blatt-kopf' }, h('h2', { id: 'steckbrief-titel' }, 'Mein Wunschkäufer'), h('p', null, monat(k.lage.heute))),
    h('ul', { class: 'blatt-tabelle' },
      stand.fragen.map(f => h('li', { data: { 'steckbrief-zeile': f.id, leer: f.antwort ? null : 'ja' } },
        h('span', null, f.kurz), h('span', { class: 'blatt-wert' }, f.antwort ? f.antwort.name : 'noch offen'))),
      stand.nicht ? h('li', { data: { 'steckbrief-zeile': 'nicht' } }, h('span', null, 'Auf keinen Fall'), h('span', { class: 'blatt-wert' }, stand.nicht)) : null),
    stand.folgen.length ? [
      h('h3', { class: 'blatt-titel' }, 'Daraus folgt'),
      h('ol', { class: 'folgen' }, stand.folgen.map(f => h('li', { data: { folge: f.frage } },
        h('span', null, `${f.text} `), erlaubt(k.zustand.sicht, f.route) ? h('a', { href: `#/${f.route}` }, f.ort) : null))),
    ] : h('p', { class: 'leise' }, 'Beantworten Sie die erste Frage. Dann steht hier, was daraus folgt.'),
    h('p', { class: 'fussnote' }, 'Eigene Angaben. Kein Vertrag und keine Zusage.'));
}

function zeichne(el, k) {
  const daten = k.stamm.werk.wunschkaeufer;
  const setze = teil => k.speicher.aendere(z => { z.werk.wunschkaeufer[k.lage.modus] = { ...wunschVon(z, k.stamm, k.lage.modus), ...teil }; });
  const frage = f => h('fieldset', { class: 'wahl-gruppe', data: { 'wunsch-frage': f.id } },
    h('legend', null, f.frage),
    h('div', { class: 'wahlliste' }, f.antworten.map(a => h('label', { class: 'wahlzeile' },
      h('input', { type: 'radio', name: `wunsch-${f.id}`, value: a.id, onchange: () => setze({ [f.id]: a.id }) }),
      h('span', { class: 'wahlpunkt', 'aria-hidden': 'true' }), h('span', null, a.name)))));

  fuege(el, h('div', { class: 'seite blattseite' },
    h('header', { class: 'seitenkopf' },
      h('p', { class: 'vorzeile' }, 'Für Sie persönlich · Wunschkäufer'),
      h('h1', { 'aria-live': 'polite' }),
      h('p', { class: 'einleitung' }, 'Nicht jeder Käufer passt zu Ihrem Betrieb. Wer früh weiß, wem er sein Lebenswerk geben will, bereitet anders vor und sagt im Gespräch leichter Nein.')),

    h('div', { class: 'profil blatt-huelle' },
      h('div', { class: 'profil-eingabe' },
        h('div', { class: 'wunsch-felder', data: { 'wunsch-felder': true } },
          daten.fragen.map(frage),
          h('div', { class: 'feldstapel' }, h('div', { class: 'field' },
            h('label', { for: 'wunsch-nicht' }, 'An wen würden Sie auf keinen Fall verkaufen?'),
            h('textarea', { class: 'input', id: 'wunsch-nicht', rows: 2, maxlength: 200, data: { eingabe: 'wunsch-nicht' },
              placeholder: 'zum Beispiel: an niemanden, der den Standort schließt', oninput: ereignis => setze({ nicht: ereignis.target.value.trim().slice(0, 200) }) }))))),
      h('section', { class: 'blatt', data: { steckbrief: true }, 'aria-labelledby': 'steckbrief-titel' })),

    h('p', { class: 'merksatz' }, 'Diese Seite sieht nur der Inhaber. Sie steht in keiner Mappe und in keinem Blatt.'),
    h('div', { class: 'knopfzeile' },
      knopf('Steckbrief drucken oder als PDF sichern', { data: { aktion: 'drucken' }, onclick: () => window.print() }, 'primary'),
      verweis('Kurzprofil', 'kurzprofil'))));
  fuelle(el, k);
}

export const wunschkaeuferAnsicht = {
  titel: () => 'Wunschkäufer',
  zeichne,
  aktualisiere(el, k) { fuelle(el, k); },
};
