// Ihr Ergebnis auf einer Seite, druckbar. Zeigt immer die eigenen Zahlen,
// auch wenn die übrigen Bildschirme gerade das Beispiel zeigen.
import { h, fuege, neuZeichnen } from '../dom.js';
import { zahl, euro, prozent, punktzahl, monat } from '../format.js';
import { balken, kennzeichen, knopf } from '../bausteine.js';
import { leiteAb } from '../kern/ableitung.js';
import { offeneMassnahmen, schrittZuMessgroesse, aufwandText, standwort, belegtSatz, belegtZusatz } from './gemeinsam.js';
import { fahrplanSatz } from './fahrplan.js';

const pz = n => prozent(n, Number.isInteger(Math.round(n * 10) / 10) ? 0 : 1);

function zeichne(el, k) {
  const z = k.zustand;
  if (!z.eigen) {
    fuege(el, h('div', { class: 'seite' },
      h('header', { class: 'seitenkopf' },
        h('p', { class: 'vorzeile' }, 'Ihr Ergebnis'),
        h('h1', null, 'Noch keine eigenen Zahlen.'),
        h('p', { class: 'einleitung' }, 'Beantworten Sie sechs Fragen zu Ihrem Unternehmen. Danach steht hier Ihr Stand auf einer Seite.')),
      h('div', { class: 'knopfzeile' }, h('a', { class: 'btn btn-primary', href: '#/meine-zahlen' }, 'Mit meinen Zahlen rechnen'))));
    return;
  }
  const lage = k.lage.modus === 'eigen' ? k.lage : leiteAb(k.stamm, { ...z, modus: 'eigen', sicht: 'inhaber' }, k.lage.heute);
  const e = lage.ergebnis;
  const luecken = e.messgroessen.filter(m => m.wert === null).length;
  const hebel = offeneMassnahmen(lage).slice(0, 3);
  const { brille, preis: p } = lage;

  fuege(el, h('div', { class: 'seite' },
    h('header', { class: 'seitenkopf' },
      h('p', { class: 'vorzeile' }, `Ihr Ergebnis · Stand ${monat(lage.heute)}`),
      h('h1', null, `Sie sagen ${zahl(e.score)} von 100 Punkten. ${belegtSatz(e.score_belegt)}`),
      h('p', { class: 'einleitung', data: { 'belegt-erklaerung': true } },
        'Ein Käufer glaubt, was belegt ist. Ihre Antworten sind Eigenangaben. Belegt ist erst, was sich mit Unterlagen zeigen lässt, und genau dort beginnt die Arbeit.')),

    h('section', { class: 'zweizahlen', 'aria-label': 'Exit-Score' },
      h('div', { class: 'zweizahl' },
        h('span', { class: 'kennzahl-name' }, 'Gesagt'),
        h('span', { class: 'zweizahl-wert' }, h('span', { class: 'kennzahl-zahl', data: { wert: 'score' } }, zahl(e.score)), h('span', { class: 'kennzahl-einheit' }, 'von 100')),
        h('span', { class: 'leise' }, e.stufe)),
      h('div', { class: 'zweizahl' },
        h('span', { class: 'kennzahl-name' }, 'Davon belegt'),
        h('span', { class: 'zweizahl-wert' }, h('span', { class: 'kennzahl-zahl', data: { wert: 'score-belegt' } }, zahl(e.score_belegt)), h('span', { class: 'kennzahl-einheit' }, 'von 100')),
        h('span', { class: 'leise' }, belegtZusatz(e.score_belegt)))),

    h('section', { class: 'unterblock unterblock-fest', 'aria-labelledby': 'erg-schritte' },
      h('h2', { id: 'erg-schritte' }, 'Ihr Stand in den fünf Schritten'),
      h('ul', { class: 'zeilenliste ergebnis-schritte' }, lage.schritte.map(s => {
        const schritt = k.stamm.schritte.find(x => x.nr === s.nr);
        return h('li', { class: 'zeile', data: { schritt: s.nr } },
          h('span', { class: 'leiste-nr ziffern' }, `${s.nr}`),
          h('a', { href: `#/schritt/${s.nr}` }, schritt.satz),
          balken(s.punkte / s.gewicht, s.punkte_belegt / s.gewicht, `${punktzahl(s.punkte)} von ${zahl(s.gewicht)} Punkten gesagt, ${s.punkte_belegt > 0 ? `${punktzahl(s.punkte_belegt)} belegt` : 'nichts belegt'}`),
          h('span', { class: 'ziffern rechts' }, `${punktzahl(s.punkte)} von ${zahl(s.gewicht)}`),
          h('span', { class: 'leise rechts' }, standwort(s.punkte, s.gewicht)));
      })),
      luecken ? h('p', { class: 'leise', data: { luecken: true } },
        `${zahl(luecken)} ${luecken === 1 ? 'Frage ist' : 'Fragen sind'} ohne Antwort geblieben. Jede zählt als Lücke mit 0 Punkten, bis ein Wert da ist.`) : null),

    hebel.length ? h('section', { class: 'unterblock unterblock-fest', 'aria-labelledby': 'erg-hebel' },
      h('h2', { id: 'erg-hebel' }, hebel.length === 1 ? 'Ihr größter Hebel' : `Ihre ${['', '', 'zwei', 'drei'][hebel.length]} größten Hebel`),
      h('ol', { class: 'hebel' }, hebel.map(r => {
        const schritt = schrittZuMessgroesse(k.stamm, r.massnahme.messgroesse);
        return h('li', { data: { hebel: r.massnahme.id } },
          h('strong', null, r.massnahme.titel),
          h('span', { class: 'eintrag-meta' }, `Schritt ${schritt.nr} · ${aufwandText(r.massnahme.aufwand_tage)} · +${punktzahl(r.punktgewinn)} Punkte`),
          h('span', { class: 'eintrag-text' }, r.massnahme.beschreibung));
      })),
      h('p', { class: 'leise' }, `Mit allen Maßnahmen des Plans steigt der Score auf ${zahl(lage.plan.prognose_vorsichtig)} bis ${zahl(lage.plan.prognose_score)} Punkte: vorn mit halber, hinten mit voller Wirkung. `,
        h('a', { href: '#/aktionsplan' }, 'Zum ganzen Aktionsplan'))) : null,

    h('section', { class: 'unterblock unterblock-fest', data: { brille: true }, 'aria-labelledby': 'erg-brille' },
      h('h2', { id: 'erg-brille' }, 'Die Käuferbrille'),
      brille.treffer.length
        ? h('ul', { class: 'zeilenliste' }, brille.treffer.map(punkt => h('li', { class: 'zeile ergebnis-treffer' },
          h('span', null, h('strong', null, punkt.name), kennzeichen('treffer')),
          h('span', { class: 'leise' }, punkt.erste_schritte))))
        : h('p', null, 'Nach Ihren Antworten trifft kein Ausschlussgrund zu.'),
      h('p', { class: 'leise' }, brille.ungeklaert.length
        ? `${zahl(brille.ungeklaert.length)} von 7 ${brille.ungeklaert.length === 1 ? 'Punkt ist' : 'Punkten sind'} ungeklärt. Ein Käufer fragt danach. `
        : 'Alle sieben Punkte sind beantwortet. ',
      h('a', { href: '#/kaeuferbrille' }, 'Zur Käuferbrille'))),

    lage.fahrplan ? h('section', { class: 'unterblock unterblock-fest', data: { 'ergebnis-fahrplan': true }, 'aria-labelledby': 'erg-fahrplan' },
      h('h2', { id: 'erg-fahrplan' }, `Fahrplan für einen Verkauf im ${monat(lage.wunschtermin)}`),
      h('p', { class: 'fahrplan-satz' }, fahrplanSatz(lage.fahrplan)),
      h('p', { class: 'leise' }, 'Die Dauern sind Annahmen. ', h('a', { href: '#/fahrplan' }, 'Zum Fahrplan'))) : null,

    p ? h('section', { class: 'unterblock unterblock-fest', data: { 'ergebnis-preis': true }, 'aria-labelledby': 'erg-preis' },
      h('h2', { id: 'erg-preis' }, 'Der Preishebel'),
      h('dl', { class: 'kennzahlen kennzahlen-drei' },
        h('div', { class: 'kennzahl' }, h('dt', { class: 'kennzahl-name' }, 'Ausgangswert'), h('dd', { class: 'kennzahl-wert' }, h('span', { class: 'kennzahl-zahl preiszahl' }, euro(p.ausgangswert)))),
        h('div', { class: 'kennzahl' }, h('dt', { class: 'kennzahl-name' }, 'Abschlag'), h('dd', { class: 'kennzahl-wert' }, h('span', { class: 'kennzahl-zahl preiszahl' }, euro(p.abschlagEuro))),
          h('dd', { class: 'kennzahl-zusatz' }, `${pz(p.gesamtProzent)} vom Ausgangswert`)),
        h('div', { class: 'kennzahl' }, h('dt', { class: 'kennzahl-name' }, 'Spanne nach Abschlag'),
          h('dd', { class: 'kennzahl-wert spanne' }, h('span', { class: 'kennzahl-zahl preiszahl' }, euro(p.preisUnten)), h('span', { class: 'kennzahl-einheit' }, 'bis'), h('span', { class: 'kennzahl-zahl preiszahl' }, euro(p.preisOben))))),
      h('p', { class: 'fussnote fussnote-fest' }, 'Rechenbeispiel mit Ihren Annahmen. Die Abschläge sind Annahmen, keine Marktzahlen. Das ist keine Unternehmensbewertung.'),
      h('p', { class: 'leise' }, h('a', { href: '#/preishebel' }, 'Zum Preishebel'))) : null,

    h('p', { class: 'fussnote' }, 'Der Score misst Struktur, nicht Wert. Er beruht auf Ihren Antworten und ersetzt keine Prüfung Ihrer Unterlagen.'),
    h('div', { class: 'knopfzeile' },
      h('a', { class: 'btn btn-primary', href: '#/kontakt' }, 'Über dieses Ergebnis sprechen'),
      knopf('Drucken oder als PDF sichern', { data: { aktion: 'drucken' }, onclick: () => window.print() }),
      h('a', { class: 'btn btn-secondary', href: '#/meine-zahlen' }, 'Zahlen ändern'))));
}

export const ergebnis = {
  titel: () => 'Ihr Ergebnis',
  zeichne,
  aktualisiere(el, k) { neuZeichnen(el, feld => zeichne(feld, k)); },
};
