// Vertrags-Rechner: Wie viele laufende Verträge fehlen bis zum Ziel der Formel?
import { h, fuege, leere } from '../dom.js';
import { zahl, euro, prozent, monat } from '../format.js';
import { verweis } from '../bausteine.js';
import { zahlfeld } from '../felder.js';
import { erlaubt } from '../sichten.js';
import { vertragVon, vertragsluecke } from '../kern/werk.js';

const FELDER = [
  { id: 'umsatz', eingabe: 'vertrag-umsatz', name: 'Ihr Umsatz im Jahr', einheit: '€', hilfe: 'Der Umsatz des letzten vollen Jahres.', gueltig: n => n !== null && n >= 1 && n <= 999999999, fehlertext: 'Bitte einen Betrag über 0 eintragen, zum Beispiel 2.000.000.' },
  { id: 'anteil', eingabe: 'vertrag-anteil', name: 'Davon heute aus laufenden Verträgen', einheit: '%', hilfe: 'Wartung, Service, Rahmenverträge. Grob geschätzt reicht.', gueltig: n => n !== null && n <= 100, fehlertext: 'Bitte eine Zahl von 0 bis 100 eintragen.' },
  { id: 'ziel', eingabe: 'vertrag-ziel', name: 'Ihr Ziel', einheit: '%', hilfe: null, gueltig: n => n !== null && n >= 1 && n <= 100, fehlertext: 'Bitte eine Zahl von 1 bis 100 eintragen.' },
  { id: 'vertragswert', eingabe: 'vertrag-wert', name: 'Ein Vertrag bringt im Jahr', einheit: '€', hilfe: 'Ihr Durchschnitt. Im Zweifel: ein typischer Wartungsvertrag.', gueltig: n => n !== null && n >= 1 && n <= 999999999, fehlertext: 'Bitte einen Betrag über 0 eintragen, zum Beispiel 12.000.' },
];
const stueck = n => (n === 1 ? '1 Vertrag fehlt' : `${zahl(n)} Verträge fehlen`);

function fuelle(el, k) {
  const wert = vertragVon(k.zustand, k.stamm, k.lage.modus);
  const r = vertragsluecke(wert, k.lage.heute, k.lage.wunschtermin);
  const titel = r.luecke === null ? 'Wie viele Verträge fehlen Ihnen?'
    : r.erreicht ? 'Ihr Ziel ist erreicht.'
      : r.vertraege === null ? `Bis ${prozent(wert.ziel)} fehlen ${euro(r.luecke)} aus Verträgen.`
        : `${stueck(r.vertraege)} bis ${prozent(wert.ziel)} Umsatz aus Verträgen.`;
  const kopf = el.querySelector('h1');
  if (kopf.textContent !== titel) kopf.textContent = titel;

  const strich = (name, anteil, text) => {
    const b = h('span', { class: 'strich-balken', 'aria-hidden': 'true' }, h('span')); b.style.setProperty('--anteil', `${Math.min(100, anteil)}%`);
    return h('li', null, h('span', { class: 'strich-name' }, name), b, h('span', { class: 'ziffern leise' }, text));
  };
  fuege(leere(el.querySelector('[data-vertrag-ergebnis]')), r.luecke === null
    ? h('p', { class: 'bitte' }, 'Tragen Sie Umsatz und Anteil ein. Dann steht hier, was bis zum Ziel fehlt.')
    : [
      h('ul', { class: 'strich-auswertung vertrag-balken' },
        strich('Heute', wert.anteil, prozent(wert.anteil, Number.isInteger(wert.anteil) ? 0 : 1)),
        strich('Ziel', wert.ziel, prozent(wert.ziel, Number.isInteger(wert.ziel) ? 0 : 1))),
      h('ol', { class: 'rechenweg', data: { rechenweg: true } },
        h('li', null, h('span', null, 'Heute aus Verträgen'), h('span', { class: 'ziffern' }, `${euro(r.heuteEuro)} im Jahr`)),
        h('li', null, h('span', null, 'Am Ziel'), h('span', { class: 'ziffern' }, `${euro(r.zielEuro)} im Jahr`)),
        h('li', null, h('span', null, 'Es fehlen'), h('span', { class: 'ziffern' },
          r.vertraege === null || r.erreicht ? euro(r.luecke) : `${euro(r.luecke)} ÷ ${euro(wert.vertragswert)} = ${zahl(r.vertraege)} ${r.vertraege === 1 ? 'Vertrag' : 'Verträge'}`))),
      r.takt ? h('p', { class: 'freiheit-vergleich', data: { takt: true } },
        `Bis zum Wunschtermin (${monat(k.lage.wunschtermin)}) sind das `, h('strong', null, `rund ${zahl(r.takt.proJahr)} ${r.takt.proJahr === 1 ? 'neuer Vertrag' : 'neue Verträge'} im Jahr.`)) : null,
      r.erreicht ? h('p', { class: 'freiheit-vergleich' }, 'Mehr als das Ziel schadet nicht: Jeder laufende Vertrag macht den Umsatz planbarer.') : null,
    ]);
}

function zeichne(el, k) {
  const wert = vertragVon(k.zustand, k.stamm, k.lage.modus);
  const setze = (id, n) => k.speicher.aendere(z => { z.werk.vertragsrechner[k.lage.modus] = { ...vertragVon(z, k.stamm, k.lage.modus), [id]: n }; });
  const felder = FELDER.map(f => {
    const feld = zahlfeld({ id: f.eingabe, name: f.name, attribut: { eingabe: f.eingabe }, hilfe: f.hilfe || `Die Formel gibt die volle Punktzahl ab ${prozent(k.stamm.werk.vertragsrechner.ziel)}.`, einheit: f.einheit, gueltig: f.gueltig, fehlertext: f.fehlertext,
      beiEingabe: n => setze(f.id, f.gueltig(n) ? n : null) });
    if (wert[f.id] !== null) feld.querySelector('input').value = zahl(wert[f.id], Number.isInteger(wert[f.id]) ? 0 : 1);
    return feld;
  });
  fuege(el, h('div', { class: 'seite', data: { vertragsrechner: true } },
    h('header', { class: 'seitenkopf' },
      h('p', { class: 'vorzeile' }, 'Für den Betrieb · Vertrags-Rechner'),
      h('h1', { 'aria-live': 'polite' }),
      h('p', { class: 'einleitung' }, 'Umsatz, der ohne neuen Auftrag wiederkommt, zählt für einen Käufer besonders. Der Rechner zeigt, wie viele laufende Verträge Ihnen bis zum Ziel fehlen.')),
    h('section', { class: 'abschnitt', 'aria-labelledby': 'vertrag-rechnung' },
      h('div', { class: 'abschnitt-kopf' }, h('h2', { id: 'vertrag-rechnung' }, 'Ihre Rechnung'), h('p', { class: 'leise' }, 'vier Zahlen, grob geschätzt reicht')),
      h('div', { class: 'rechenfelder' }, felder),
      h('div', { class: 'freiheit-ergebnis', data: { 'vertrag-ergebnis': true } }),
      h('p', { class: 'fussnote' }, 'Rechnung mit Ihrem Durchschnitt: Große Verträge zählen mehr, kleine weniger. Der Rechner ändert Ihren Exit-Score nicht.')),
    h('div', { class: 'knopfzeile' },
      erlaubt(k.zustand.sicht, 'schritt/3') ? verweis('Stammkunden ohne Vertrag ansehen', 'schritt/3', 'primary') : null,
      verweis('Zum Aktionsplan', 'aktionsplan'))));
  fuelle(el, k);
}

export const vertragsrechnerAnsicht = {
  titel: () => 'Vertrags-Rechner',
  zeichne,
  aktualisiere(el, k) { fuelle(el, k); },
};
