// Preishebel: ein Rechenbeispiel mit den Annahmen des Besuchers. Keine
// Unternehmensbewertung. Die Eingabefelder bleiben beim Tippen stehen; nur
// das Ergebnis darunter wird neu gezeichnet.
import { h, fuege, leere } from '../dom.js';
import { zahl, euro, prozent } from '../format.js';
import { leseZahl } from '../eingabe.js';
import { knopf } from '../bausteine.js';
import { STANDARD, gueltigeAnnahmen } from '../kern/preishebel.js';

const ANNAHMEN = [
  ['strukturMax', 'Abschlag für fehlende Struktur bei 0 belegten Punkten'],
  ['jeTreffer', 'Abschlag je Ausschlussgrund, der zutrifft'],
  ['jeUngeklaert', 'Abschlag je ungeklärtem Ausschlussgrund'],
  ['deckel', 'Obergrenze für den gesamten Abschlag'],
];
const pz = n => prozent(n, Number.isInteger(Math.round(n * 10) / 10) ? 0 : 1);
const eingabeText = n => (typeof n === 'number' && Number.isFinite(n) ? zahl(n, Number.isInteger(n) ? 0 : 1) : '');

const quelle = (z, eigen) => (eigen ? z.eigen : z.beispiel.unternehmen);

function zeichneErgebnis(el, k) {
  leere(el);
  const { lage } = k;
  const p = lage.preis;
  if (!p) {
    fuege(el, h('p', { class: 'bitte', data: { 'bitte-angaben': true }, role: 'status' },
      'Bitte geben Sie oben ein Jahresergebnis und einen Faktor an. Beide müssen größer als null sein. Dann rechnet der Preishebel.'));
    return;
  }
  const balken = h('div', { class: 'preisbalken', 'aria-hidden': 'true' },
    h('span', { class: 'preisbalken-unten' }), h('span', { class: 'preisbalken-spanne' }), h('span', { class: 'preisbalken-abschlag' }));
  balken.style.setProperty('--unten', String(p.preisUnten / p.ausgangswert));
  balken.style.setProperty('--oben', String(p.preisOben / p.ausgangswert));

  const nach = lage.nachPlan;
  const zurueck = nach.preisVorsichtig && nach.preisVoll
    ? [p.abschlagEuro - nach.preisVorsichtig.abschlagEuro, p.abschlagEuro - nach.preisVoll.abschlagEuro] : null;

  fuege(el,
    h('dl', { class: 'kennzahlen kennzahlen-drei' },
      h('div', { class: 'kennzahl' }, h('dt', { class: 'kennzahl-name' }, 'Ausgangswert'),
        h('dd', { class: 'kennzahl-wert' }, h('span', { class: 'kennzahl-zahl preiszahl', data: { wert: 'ausgangswert' } }, euro(p.ausgangswert))),
        h('dd', { class: 'kennzahl-zusatz' }, 'Jahresergebnis × Faktor')),
      h('div', { class: 'kennzahl' }, h('dt', { class: 'kennzahl-name' }, 'Abschlag'),
        h('dd', { class: 'kennzahl-wert' }, h('span', { class: 'kennzahl-zahl preiszahl', data: { wert: 'abschlag-euro' } }, euro(p.abschlagEuro))),
        h('dd', { class: 'kennzahl-zusatz' }, h('span', { data: { wert: 'abschlag-prozent' } }, pz(p.gesamtProzent)), ' vom Ausgangswert')),
      h('div', { class: 'kennzahl' }, h('dt', { class: 'kennzahl-name' }, 'Spanne nach Abschlag'),
        h('dd', { class: 'kennzahl-wert spanne' },
          h('span', { class: 'kennzahl-zahl preiszahl', data: { wert: 'preis-unten' } }, euro(p.preisUnten)),
          h('span', { class: 'kennzahl-einheit' }, 'bis'),
          h('span', { class: 'kennzahl-zahl preiszahl', data: { wert: 'preis-oben' } }, euro(p.preisOben))),
        h('dd', { class: 'kennzahl-zusatz' }, 'unten mit vollem, oben mit halbem Abschlag'))),
    balken,
    p.gedeckelt ? h('p', { class: 'leise', data: { 'deckel-hinweis': true } },
      `Die einzelnen Abschläge ergeben zusammen ${pz(p.strukturProzent + p.risikoProzent)}. Der gesamte Abschlag ist nach Ihrer Annahme bei ${pz(p.gesamtProzent)} gedeckelt.`) : null,

    h('div', { class: 'unterblock' },
      h('h2', null, 'Was jeder Punkt kostet'),
      h('ul', { class: 'zeilenliste postenliste' }, p.posten.map(posten => h('li', { class: 'zeile posten', data: { posten: posten.id, art: posten.art } },
        h('span', { class: 'bereich-name' }, posten.name),
        h('span', { class: 'leise' }, posten.art === 'struktur' ? `${zahl(lage.ergebnis.score_belegt)} von 100 Punkten belegt` : (posten.art === 'treffer' ? 'Ausschlussgrund trifft zu' : 'Ausschlussgrund ungeklärt')),
        h('span', { class: 'ziffern rechts' }, pz(posten.prozent)),
        h('span', { class: 'ziffern rechts posten-euro' }, euro(posten.euro)))))),

    zurueck && zurueck[1] > 0 ? h('div', { class: 'unterblock' },
      h('h2', null, 'Was der Aktionsplan zurückholt'),
      h('p', { class: 'zurueck', data: { zurueck: true } },
        h('span', { class: 'ziffern' }, euro(zurueck[0])), ' bis ', h('span', { class: 'ziffern' }, euro(zurueck[1]))),
      h('p', { class: 'leise' }, 'So viel kleiner wird der Abschlag, wenn die Maßnahmen des Plans erledigt und belegt sind: vorn mit halber, hinten mit voller Wirkung. Offene Ausschlussgründe bleiben in dieser Rechnung stehen.'),
      h('p', null, h('a', { class: 'btn btn-secondary', href: '#/aktionsplan' }, 'Zum Aktionsplan'))) : null);
}

function fuelle(el, k) {
  const { lage } = k;
  const eigen = lage.modus === 'eigen';
  const q = quelle(k.zustand, eigen);
  const p = lage.preis;
  el.querySelector('h1').textContent = p
    ? `Nach diesen Annahmen kostet fehlende Struktur heute ${euro(p.abschlagEuro)}.`
    : 'Was fehlende Struktur in Euro heißt.';
  el.querySelector('[data-herkunft]').textContent = eigen
    ? 'Ihre Angaben bleiben auf diesem Gerät.'
    : 'Im Beispiel sind Jahresergebnis und Faktor Annahmen des Szenarios. Ändern Sie beide nach Belieben.';
  for (const feld of el.querySelectorAll('input[data-eingabe]')) {
    if (document.activeElement !== feld) feld.value = eingabeText(q[feld.dataset.eingabe]);
  }
  const fest = gueltigeAnnahmen(k.zustand.annahmen.preishebel);
  for (const feld of el.querySelectorAll('input[data-annahme]')) {
    if (document.activeElement !== feld) feld.value = eingabeText(fest[feld.dataset.annahme]);
  }
  zeichneErgebnis(el.querySelector('[data-ergebnis]'), k);
}

// Meldet am Feld, wenn die Eingabe keine brauchbare Zahl ist. Erst beim Verlassen.
function pruefeFeld(feld, gueltig, text) {
  const hinweis = feld.closest('.field').querySelector('.feldfehler');
  const falsch = feld.value.trim() !== '' && !gueltig(leseZahl(feld.value));
  feld.setAttribute('aria-invalid', falsch ? 'true' : 'false');
  hinweis.textContent = falsch ? text : '';
  hinweis.hidden = !falsch;
}

function feld({ id, name, attribut, hilfe, einheit, beiEingabe, gueltig, fehlertext }) {
  const eingabe = h('input', { class: 'input', id, type: 'text', inputmode: 'decimal', autocomplete: 'off', data: attribut, 'aria-describedby': `${id}-hilfe ${id}-fehler`,
    oninput: ereignis => { beiEingabe(leseZahl(ereignis.target.value)); if (ereignis.target.getAttribute('aria-invalid') === 'true') pruefeFeld(ereignis.target, gueltig, fehlertext); },
    onblur: ereignis => pruefeFeld(ereignis.target, gueltig, fehlertext) });
  return h('div', { class: 'field' },
    h('label', { for: id }, name),
    h('div', { class: 'feld-mit-einheit' }, eingabe, h('span', { 'aria-hidden': 'true' }, einheit)),
    h('p', { class: 'feldhilfe', id: `${id}-hilfe` }, hilfe),
    h('p', { class: 'feldfehler', id: `${id}-fehler`, role: 'alert', hidden: true }));
}

export const preishebel = {
  titel: () => 'Preishebel',

  zeichne(el, k) {
    const eigen = () => k.lage.modus === 'eigen';
    const positiv = n => n !== null && n > 0;
    const anteil = n => n !== null && n >= 0 && n <= 100;

    fuege(el, h('div', { class: 'seite' },
      h('header', { class: 'seitenkopf' },
        h('p', { class: 'vorzeile' }, 'Verkaufsreife · Preishebel'),
        h('h1', null),
        h('p', { class: 'einleitung' }, 'Ein Käufer zahlt weniger für das, was er nicht prüfen kann. Der Preishebel rechnet mit Ihren Annahmen durch, was das in Euro heißt.')),

      h('section', { class: 'eingaben', 'aria-label': 'Ihre Annahmen zum Wert' },
        feld({ id: 'feld-ergebnis', name: 'Jahresergebnis', attribut: { eingabe: 'jahresergebnis' }, einheit: '€', gueltig: positiv,
          fehlertext: 'Bitte eine Zahl größer als null eingeben, zum Beispiel 520.000.',
          hilfe: 'Der Gewinn eines normalen Jahres, vor Steuern.',
          beiEingabe: wert => k.speicher.aendere(z => { quelle(z, eigen()).jahresergebnis = wert; }) }),
        feld({ id: 'feld-faktor', name: 'Faktor', attribut: { eingabe: 'faktor' }, einheit: '×', gueltig: positiv,
          fehlertext: 'Bitte eine Zahl größer als null eingeben, zum Beispiel 5 oder 4,5.',
          hilfe: 'Das Vielfache des Jahresergebnisses, das Sie für Ihr Unternehmen annehmen.',
          beiEingabe: wert => k.speicher.aendere(z => { quelle(z, eigen()).faktor = wert; }) }),
        h('p', { class: 'leise eingaben-hinweis', data: { herkunft: true } })),

      h('section', { class: 'ergebnis', data: { ergebnis: true }, 'aria-live': 'polite', 'aria-label': 'Ergebnis' }),

      h('details', { class: 'annahmen', data: { id: 'annahmen' } },
        h('summary', null, 'Annahmen ändern'),
        h('div', { class: 'annahmen-inhalt' },
          h('p', { class: 'leise' }, 'Diese Prozentsätze sind Festlegungen dieser Demo, keine Marktzahlen. Setzen Sie ein, was Sie für richtig halten.'),
          h('div', { class: 'annahmen-felder' }, ANNAHMEN.map(([id, name]) => feld({
            id: `annahme-${id}`, name, attribut: { annahme: id }, einheit: '%', gueltig: anteil,
            fehlertext: 'Bitte eine Zahl von 0 bis 100 eingeben.', hilfe: `Vorgabe: ${zahl(STANDARD[id], Number.isInteger(STANDARD[id]) ? 0 : 1)} %`,
            beiEingabe: wert => k.speicher.aendere(z => { z.annahmen.preishebel[id] = wert; }) }))),
          knopf('Vorgaben wiederherstellen', { class: 'btn-klein', data: { aktion: 'annahmen-zuruecksetzen' },
            onclick: () => k.speicher.aendere(z => { z.annahmen.preishebel = { ...STANDARD }; }) }))),

      h('p', { class: 'fussnote fussnote-fest', data: { fussnote: true } },
        'Rechenbeispiel mit Ihren Annahmen. Die Abschläge sind Annahmen, keine Marktzahlen. Das ist keine Unternehmensbewertung.')));
    fuelle(el, k);
  },

  aktualisiere(el, k) { fuelle(el, k); },
};
