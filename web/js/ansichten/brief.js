// Brief an den Nachfolger: fünf geführte Absätze. Links schreiben, rechts
// steht der Brief. Gedruckt wird nur der Brief.
import { h, fuege, leere } from '../dom.js';
import { monat } from '../format.js';
import { knopf, verweis } from '../bausteine.js';
import { briefVon, briefstand } from '../kern/werk.js';

const LAENGE = 600;

function fuelle(el, k) {
  const daten = k.stamm.werk.brief;
  const wert = briefVon(k.zustand, k.stamm, k.lage.modus);
  const stand = briefstand(daten, wert);
  const titel = stand.geschrieben === 0 ? 'Was Ihr Nachfolger nur von Ihnen erfährt.'
    : stand.fertig ? 'Alle 5 Absätze sind geschrieben.' : `${stand.geschrieben} von ${stand.gesamt} Absätzen sind geschrieben.`;
  const kopf = el.querySelector('h1');
  if (kopf.textContent !== titel) kopf.textContent = titel;
  for (const a of stand.absaetze) {
    const feld = el.querySelector(`[data-eingabe="brief-${a.id}"]`);
    if (feld !== el.ownerDocument.activeElement && feld.value !== a.text) feld.value = a.text;
    el.querySelector(`[data-feld="${a.id}"] [data-zeichen]`).textContent = `${feld.value.length} von ${LAENGE} Zeichen`;
  }
  const geschrieben = stand.absaetze.filter(a => a.text !== '');
  fuege(leere(el.querySelector('[data-brief]')),
    h('div', { class: 'blatt-kopf' }, h('h2', { id: 'brief-titel' }, 'Brief an meinen Nachfolger'), h('p', null, monat(k.lage.heute))),
    h('div', { class: 'brief-text' },
      h('p', null, 'Liebe Nachfolgerin, lieber Nachfolger,'),
      geschrieben.length
        ? geschrieben.map(a => h('p', { data: { 'brief-absatz': a.id } }, a.text))
        : h('p', { class: 'leise', data: { 'brief-leer': true } }, 'Hier steht Ihr Brief, sobald Sie den ersten Absatz geschrieben haben.'),
      h('p', null, 'Ich wünsche Ihnen eine gute Hand.'),
      h('p', { class: 'brief-unterschrift' }, h('span', { class: 'blatt-linie', 'aria-hidden': 'true' }), h('span', { class: 'leise' }, 'Unterschrift'))));
}

function zeichne(el, k) {
  const daten = k.stamm.werk.brief;
  const setze = (id, text) => k.speicher.aendere(z => { z.werk.brief[k.lage.modus] = { ...briefVon(z, k.stamm, k.lage.modus), [id]: text.trim().slice(0, LAENGE) }; });
  const feld = a => h('div', { class: 'field', data: { feld: a.id } },
    h('label', { for: `brief-${a.id}` }, a.titel),
    h('p', { class: 'brief-frage', id: `brief-${a.id}-hilfe` }, a.frage),
    h('textarea', { class: 'input', id: `brief-${a.id}`, rows: 4, maxlength: LAENGE, 'aria-describedby': `brief-${a.id}-hilfe`,
      data: { eingabe: `brief-${a.id}` }, oninput: ereignis => setze(a.id, ereignis.target.value) }),
    h('p', { class: 'feldhilfe brief-zeichen ziffern', data: { zeichen: true } }));

  fuege(el, h('div', { class: 'seite blattseite' },
    h('header', { class: 'seitenkopf' },
      h('p', { class: 'vorzeile' }, 'Übergabe · Brief an den Nachfolger'),
      h('h1', { 'aria-live': 'polite' }),
      h('p', { class: 'einleitung' }, 'Zahlen und Abläufe stehen in der Mappe. Was Sie über Kunden, Menschen und Fehler gelernt haben, steht nirgends. Schreiben Sie es auf, in Ihren Worten. Zwei, drei Sätze je Absatz reichen.')),

    h('div', { class: 'profil blatt-huelle' },
      h('div', { class: 'profil-eingabe' },
        h('div', { class: 'feldstapel', data: { 'brief-felder': true } }, daten.absaetze.map(feld))),
      h('section', { class: 'blatt brief', data: { brief: true }, 'aria-labelledby': 'brief-titel' })),

    h('p', { class: 'merksatz' }, 'Den Brief sieht nur der Inhaber. Er steht in keiner Mappe. Sie drucken ihn, wenn es so weit ist.'),
    h('div', { class: 'knopfzeile' },
      knopf('Brief drucken oder als PDF sichern', { data: { aktion: 'drucken' }, onclick: () => window.print() }, 'primary'),
      verweis('Übergabemappe', 'uebergabemappe'))));
  fuelle(el, k);
}

export const briefAnsicht = {
  titel: () => 'Brief an den Nachfolger',
  zeichne,
  aktualisiere(el, k) { fuelle(el, k); },
};
