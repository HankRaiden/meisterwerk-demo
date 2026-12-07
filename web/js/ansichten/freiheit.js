// Freiheitszahl mit Umschlag: Wie viel muss nach dem Verkauf übrig bleiben?
// Und: der Mindestbetrag, heute mit kühlem Kopf aufgeschrieben. Nur für den Inhaber.
import { h, fuege, leere } from '../dom.js';
import { zahl, euro, monat } from '../format.js';
import { knopf, verweis } from '../bausteine.js';
import { zahlfeld } from '../felder.js';
import { leseZahl } from '../eingabe.js';
import { erlaubt } from '../sichten.js';
import { freiheitVon, freiheitszahl } from '../kern/werk.js';

const betrag = n => n !== null && n <= 999999999;
const FELDER = [
  { id: 'bedarf', name: 'Das brauchen Sie im Monat', einheit: '€', hilfe: 'Alles zusammen: Wohnen, Leben, Reisen, Versicherungen.', gueltig: n => betrag(n) && n > 0, fehlertext: 'Bitte einen Betrag über 0 eintragen, zum Beispiel 5.000.' },
  { id: 'einkommen', name: 'Das kommt ohnehin im Monat', einheit: '€', hilfe: 'Rente, Mieten, anderes Einkommen. Leer heißt: nichts.', gueltig: betrag, fehlertext: 'Bitte einen Betrag eintragen, zum Beispiel 2.000.' },
  { id: 'jahre', name: 'So viele Jahre soll es reichen', einheit: 'J.', hilfe: 'Viele rechnen mit 25 Jahren.', gueltig: n => n !== null && n >= 1 && n <= 60, fehlertext: 'Bitte eine Zahl von 1 bis 60 eintragen.' },
  { id: 'ruecklagen', name: 'Das haben Sie schon auf der Seite', einheit: '€', hilfe: 'Erspartes, das Sie dafür einsetzen wollen. Leer heißt: nichts.', gueltig: betrag, fehlertext: 'Bitte einen Betrag eintragen, zum Beispiel 100.000.' },
];

function fuelle(el, k, stand) {
  const wert = freiheitVon(k.zustand, k.stamm, k.lage.modus);
  const f = freiheitszahl(wert, k.lage.preis);
  const titel = f.vollstaendig ? `Ihre Freiheitszahl: ${euro(f.zahl)}` : 'Wie viel brauchen Sie, um frei zu sein?';
  const kopf = el.querySelector('h1');
  if (kopf.textContent !== titel) kopf.textContent = titel;

  fuege(leere(el.querySelector('[data-freiheit-ergebnis]')), f.vollstaendig ? [
    h('ol', { class: 'rechenweg', data: { rechenweg: true } },
      h('li', null, h('span', null, 'Lücke im Monat'), h('span', { class: 'ziffern' }, `${euro(wert.bedarf)} − ${euro(wert.einkommen || 0)} = ${euro(f.luecke)}`)),
      h('li', null, h('span', null, 'Für die ganze Zeit'), h('span', { class: 'ziffern' }, `${euro(f.luecke)} × 12 Monate × ${zahl(wert.jahre)} Jahre = ${euro(f.summe)}`)),
      h('li', null, h('span', null, 'Abzüglich Rücklagen'), h('span', { class: 'ziffern' }, `${euro(f.summe)} − ${euro(wert.ruecklagen || 0)} = ${euro(f.zahl)}`))),
    f.vergleich ? h('p', { class: 'freiheit-vergleich', data: { vergleich: f.vergleich.lage } },
      `Der Preishebel rechnet ${k.lage.modus === 'beispiel' ? 'im Beispiel' : 'mit Ihren Zahlen'} heute mit ${euro(f.vergleich.unten)} bis ${euro(f.vergleich.oben)}. `,
      h('strong', null, f.vergleich.lage === 'darunter' ? 'Ihre Freiheitszahl liegt darunter.' : f.vergleich.lage === 'darin' ? 'Ihre Freiheitszahl liegt in dieser Spanne.' : 'Ihre Freiheitszahl liegt darüber.'),
      f.vergleich.lage === 'darueber' ? ' Dann zählt jeder Hebel, der den Wert hebt. ' : ' Das ist keine Zusage für einen Preis. ',
      erlaubt(k.zustand.sicht, 'preishebel') ? h('a', { href: '#/preishebel' }, 'Zum Preishebel') : null)
      : h('p', { class: 'freiheit-vergleich leise', data: { vergleich: 'ohne' } }, 'Für den Vergleich mit dem Preishebel fehlen noch Jahresergebnis und Faktor.'),
  ] : h('p', { class: 'bitte' }, 'Tragen Sie ein, was Sie im Monat brauchen und für wie viele Jahre. Dann steht hier Ihre Zahl mit dem Rechenweg.'));

  // Der Umschlag wird nur neu gezeichnet, wenn sich an ihm etwas ändert. Sonst ginge eine halbe Eingabe verloren.
  const schluessel = `${stand.ansicht}:${JSON.stringify(wert.umschlag)}`;
  const feld = el.querySelector('[data-umschlag-inhalt]');
  if (feld.dataset.stand === schluessel) return;
  feld.dataset.stand = schluessel;
  const wechsle = (ansicht, fokus) => { stand.ansicht = ansicht; fuelle(el, k, stand); const ziel = el.querySelector(fokus); if (ziel) ziel.focus(); };
  const u = wert.umschlag;
  if (u && stand.ansicht !== 'schreibt') {
    fuege(leere(feld),
      h('p', { class: 'umschlag-zeile' }, `Im Umschlag liegt Ihre Zahl vom ${monat(u.monat)}.`),
      stand.ansicht === 'offen' ? h('p', { class: 'umschlag-zahl ziffern', data: { 'umschlag-zahl': true } }, euro(u.betrag)) : null,
      stand.ansicht === 'offen' ? h('p', { class: 'leise' }, 'Unter diesem Betrag wollten Sie nicht verkaufen. Gilt das noch?') : null,
      h('div', { class: 'knopfzeile' },
        stand.ansicht === 'offen'
          ? knopf('Umschlag schließen', { data: { aktion: 'umschlag-schliessen' }, onclick: () => wechsle('zu', '[data-aktion="umschlag-oeffnen"]') })
          : knopf('Umschlag öffnen', { data: { aktion: 'umschlag-oeffnen' }, onclick: () => wechsle('offen', '[data-aktion="umschlag-schliessen"]') }),
        knopf('Neu schreiben', { data: { aktion: 'umschlag-neu' }, onclick: () => wechsle('schreibt', '[data-eingabe="umschlag-betrag"]') }, 'ghost')));
    return;
  }
  const eingabe = h('input', { class: 'input', id: 'umschlag-betrag', type: 'text', inputmode: 'decimal', autocomplete: 'off', data: { eingabe: 'umschlag-betrag' }, 'aria-describedby': 'umschlag-fehler' });
  const fehler = h('p', { class: 'feldfehler', id: 'umschlag-fehler', role: 'alert', hidden: true });
  const lege = () => {
    const n = leseZahl(eingabe.value);
    if (n === null || n <= 0 || n > 999999999) {
      eingabe.setAttribute('aria-invalid', 'true'); fehler.textContent = 'Bitte einen Betrag über 0 eintragen, zum Beispiel 1.500.000.'; fehler.hidden = false; eingabe.focus();
      return;
    }
    stand.ansicht = 'zu';
    k.speicher.aendere(z => { z.werk.freiheit[k.lage.modus] = { ...freiheitVon(z, k.stamm, k.lage.modus), umschlag: { betrag: n, monat: k.lage.heute } }; });
    const ziel = el.querySelector('[data-aktion="umschlag-oeffnen"]'); if (ziel) ziel.focus();
    k.melde('Die Zahl liegt im Umschlag.');
  };
  fuege(leere(feld),
    h('div', { class: 'field umschlag-feld' },
      h('label', { for: 'umschlag-betrag' }, 'Unter diesem Betrag verkaufe ich nicht'),
      h('div', { class: 'feld-mit-einheit' }, eingabe, h('span', { 'aria-hidden': 'true' }, '€')), fehler),
    h('div', { class: 'knopfzeile' },
      knopf('In den Umschlag legen', { data: { aktion: 'umschlag-legen' }, onclick: lege }),
      u ? knopf('Abbrechen', { data: { aktion: 'umschlag-abbrechen' }, onclick: () => wechsle('zu', '[data-aktion="umschlag-oeffnen"]') }, 'ghost') : null));
}

function zeichne(el, k) {
  const stand = { ansicht: 'zu' };
  el._freiheit = stand;
  const wert = freiheitVon(k.zustand, k.stamm, k.lage.modus);
  const setze = (id, n) => k.speicher.aendere(z => { z.werk.freiheit[k.lage.modus] = { ...freiheitVon(z, k.stamm, k.lage.modus), [id]: n }; });
  const felder = FELDER.map(f => {
    const feld = zahlfeld({ id: `freiheit-${f.id}`, name: f.name, attribut: { eingabe: `freiheit-${f.id}` }, hilfe: f.hilfe, einheit: f.einheit, gueltig: f.gueltig, fehlertext: f.fehlertext,
      beiEingabe: n => setze(f.id, n) });
    if (wert[f.id] !== null) feld.querySelector('input').value = zahl(wert[f.id]);
    return feld;
  });

  fuege(el, h('div', { class: 'seite', data: { freiheit: true } },
    h('header', { class: 'seitenkopf' },
      h('p', { class: 'vorzeile' }, 'Für Sie persönlich · Freiheitszahl'),
      h('h1', { 'aria-live': 'polite' }),
      h('p', { class: 'einleitung' }, 'Wer weiß, wie viel er braucht, verhandelt ruhiger. Die Freiheitszahl sagt, was nach dem Verkauf mindestens übrig bleiben muss, damit Ihr Leben danach bezahlt ist.')),

    h('section', { class: 'abschnitt', 'aria-labelledby': 'freiheit-rechnung' },
      h('div', { class: 'abschnitt-kopf' }, h('h2', { id: 'freiheit-rechnung' }, 'Ihre Rechnung'), h('p', { class: 'leise' }, 'vier Zahlen, grob geschätzt reicht')),
      h('div', { class: 'freiheit-felder' }, felder),
      h('div', { class: 'freiheit-ergebnis', data: { 'freiheit-ergebnis': true } }),
      h('p', { class: 'fussnote' }, 'Einfache Rechnung: ohne Steuern auf den Verkauf, ohne Zinsen, ohne Teuerung. Ihr Steuerberater rechnet es genau. Keine Anlageberatung.')),

    h('section', { class: 'abschnitt umschlag', data: { umschlag: true }, 'aria-labelledby': 'umschlag-titel' },
      h('div', { class: 'abschnitt-kopf' }, h('h2', { id: 'umschlag-titel' }, 'Der Umschlag'), h('p', { class: 'leise' }, 'heute schreiben, beim Angebot öffnen')),
      h('p', { class: 'einleitung' }, 'Kommt ein Angebot, ist der Kopf selten kühl. Schreiben Sie heute auf, unter welchem Betrag Sie nicht verkaufen. Die Zahl bleibt verdeckt, bis Sie den Umschlag öffnen.'),
      h('div', { class: 'umschlag-inhalt', data: { 'umschlag-inhalt': true } })),

    h('p', { class: 'merksatz' }, 'Diese Seite sieht nur der Inhaber. Die Zahlen bleiben in diesem Browser. Sie stehen in keiner Mappe, in keinem Blatt und in keiner Anfrage.'),
    h('div', { class: 'knopfzeile' }, verweis('Das Leben danach', 'danach'))));
  fuelle(el, k, stand);
}

export const freiheitAnsicht = {
  titel: () => 'Freiheitszahl',
  zeichne,
  aktualisiere(el, k) { fuelle(el, k, el._freiheit); },
};
