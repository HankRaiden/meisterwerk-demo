// Entscheidungsrahmen: Wer entscheidet was, bis zu welchem Betrag? Links
// festlegen, rechts steht der Aushang für das Team. Kein Wort vom Verkauf.
import { h, fuege, leere } from '../dom.js';
import { zahl, euro, monat } from '../format.js';
import { knopf, verweis } from '../bausteine.js';
import { leseZahl } from '../eingabe.js';
import { rahmenVon, rahmenstand, RAHMEN_BETRAG_MAX } from '../kern/werk.js';

const betragAus = text => { const n = leseZahl(text); return n !== null && Math.floor(n) >= 1 && n <= RAHMEN_BETRAG_MAX ? Math.floor(n) : null; };

function zeigeHinweise(el, stand) {
  for (const z of stand.zeilen) {
    const gruppe = el.querySelector(`[data-entscheidung="${z.id}"]`);
    const feld = gruppe.querySelector('[data-eingabe^="rahmen-betrag-"]');
    // Eine falsche Zahl wird erst gemeldet, wenn das Feld verlassen ist.
    const falsch = !!feld && feld !== el.ownerDocument.activeElement && feld.value.trim() !== '' && betragAus(feld.value) === null;
    if (feld) feld.setAttribute('aria-invalid', falsch ? 'true' : 'false');
    const text = falsch ? `Bitte einen Betrag von 1 bis ${zahl(RAHMEN_BETRAG_MAX)} eintragen, zum Beispiel 2.000.`
      : z.fehlt === 'betrag' ? 'Noch der Betrag, dann gilt die Regel.' : z.fehlt === 'wer' ? 'Noch eintragen, wer entscheidet.' : '';
    const hinweis = gruppe.querySelector('[data-rahmen-hinweis]');
    if (hinweis.textContent !== text) hinweis.textContent = text;
    hinweis.classList.toggle('feldfehler', falsch);
  }
}

function fuelle(el, k) {
  const daten = k.stamm.werk.rahmen;
  const stand = rahmenstand(daten, rahmenVon(k.zustand, k.stamm, k.lage.modus));
  const titel = stand.geregelt === 0 ? 'Heute läuft jede Entscheidung über Ihren Tisch.'
    : stand.geregelt === stand.gesamt ? `Alle ${stand.gesamt} Entscheidungen trifft Ihr Team ohne Sie.`
      : `${stand.geregelt} von ${stand.gesamt} Entscheidungen trifft Ihr Team ohne Sie.`;
  const kopf = el.querySelector('h1');
  if (kopf.textContent !== titel) kopf.textContent = titel;
  for (const z of stand.zeilen) {
    const feld = el.querySelector(`[data-eingabe="rahmen-wer-${z.id}"]`);
    if (feld !== el.ownerDocument.activeElement && feld.value !== z.wer) feld.value = z.wer;
  }
  zeigeHinweise(el, stand);
  fuege(leere(el.querySelector('[data-rahmen]')),
    h('div', { class: 'blatt-kopf' }, h('h2', { id: 'rahmen-titel' }, 'Wer entscheidet was'), h('p', null, `Stand ${monat(k.lage.heute)}`)),
    h('ul', { class: 'blatt-tabelle' }, stand.zeilen.map(z => h('li', { data: { 'rahmen-zeile': z.id, leer: z.geregelt ? null : 'ja' } },
      h('span', null, z.name),
      h('span', { class: 'blatt-wert' }, z.geregelt ? (z.betrag !== null ? `${z.wer}, bis ${euro(z.betrag)}` : z.wer) : 'bleibt Chefsache')))),
    h('p', { class: 'fussnote' }, 'Gilt ab sofort. Wer hier steht, entscheidet selbst und sagt danach kurz Bescheid. Alles andere bleibt Chefsache.'));
}

function zeichne(el, k) {
  const daten = k.stamm.werk.rahmen;
  const wert = rahmenVon(k.zustand, k.stamm, k.lage.modus);
  const setze = (id, teil) => k.speicher.aendere(z => {
    const jetzt = rahmenVon(z, k.stamm, k.lage.modus);
    z.werk.rahmen[k.lage.modus] = { ...jetzt, [id]: { ...jetzt[id], ...teil } };
  });
  const pruefe = () => zeigeHinweise(el, rahmenstand(daten, rahmenVon(k.zustand, k.stamm, k.lage.modus)));
  const gruppe = e => h('fieldset', { class: 'rahmen-gruppe', data: { entscheidung: e.id } },
    h('legend', null, e.name),
    h('div', { class: e.betrag ? 'rahmen-paar' : 'rahmen-paar rahmen-einzeln' },
      h('div', { class: 'field' },
        h('label', { for: `rahmen-wer-${e.id}` }, 'Wer entscheidet'),
        h('input', { class: 'input', id: `rahmen-wer-${e.id}`, type: 'text', maxlength: 40, autocomplete: 'off', placeholder: `zum Beispiel: ${e.vorschlag}`, value: wert[e.id].wer,
          data: { eingabe: `rahmen-wer-${e.id}` }, oninput: ereignis => setze(e.id, { wer: ereignis.target.value.trim().slice(0, 40) }) })),
      e.betrag ? h('div', { class: 'field' },
        h('label', { for: `rahmen-betrag-${e.id}` }, 'bis Betrag'),
        h('div', { class: 'feld-mit-einheit' },
          h('input', { class: 'input', id: `rahmen-betrag-${e.id}`, type: 'text', inputmode: 'decimal', autocomplete: 'off', value: wert[e.id].betrag === null ? '' : zahl(wert[e.id].betrag),
            'aria-describedby': `rahmen-hinweis-${e.id}`, data: { eingabe: `rahmen-betrag-${e.id}` },
            oninput: ereignis => setze(e.id, { betrag: betragAus(ereignis.target.value) }), onblur: pruefe }),
          h('span', { 'aria-hidden': 'true' }, '€'))) : null),
    h('p', { class: 'feldhilfe rahmen-hinweis', id: `rahmen-hinweis-${e.id}`, data: { 'rahmen-hinweis': true }, 'aria-live': 'polite' }));

  fuege(el, h('div', { class: 'seite blattseite' },
    h('header', { class: 'seitenkopf' },
      h('p', { class: 'vorzeile' }, 'Für den Betrieb · Entscheidungsrahmen'),
      h('h1', { 'aria-live': 'polite' }),
      h('p', { class: 'einleitung' }, 'Solange jede Entscheidung bei Ihnen landet, steht der Betrieb, wenn Sie fehlen. Legen Sie fest, wer was allein entscheiden darf und bis zu welchem Betrag. Dann hängen Sie den Rahmen aus.')),

    h('div', { class: 'profil blatt-huelle' },
      h('div', { class: 'profil-eingabe' },
        h('div', { class: 'rahmen-felder', data: { 'rahmen-felder': true } }, daten.entscheidungen.map(gruppe))),
      h('section', { class: 'blatt', data: { rahmen: true }, 'aria-labelledby': 'rahmen-titel' })),

    h('div', { class: 'knopfzeile' },
      knopf('Rahmen drucken oder als PDF sichern', { data: { aktion: 'drucken' }, onclick: () => window.print() }, 'primary'),
      verweis('Fragebogen fürs Team', 'teamfragen'))));
  fuelle(el, k);
}

export const rahmenAnsicht = {
  titel: () => 'Entscheidungsrahmen',
  zeichne,
  aktualisiere(el, k) { fuelle(el, k); },
};
