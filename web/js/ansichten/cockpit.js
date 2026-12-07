// Cockpit des Inhabers: ein Satz zur Lage, der nächste Handgriff, vier Zahlen,
// die fünf Schritte und was diese Woche ansteht.
import { h, leere, setzeWert } from '../dom.js';
import { zahl, monat, punktzahl } from '../format.js';
import { balken, setzeBalken, kennzahl, zaehle, verweis, rahmen, symbol } from '../bausteine.js';
import { monatszahl } from '../kern/fahrplan.js';

const ZAHLWORT = ['Kein', 'Ein', 'Zwei', 'Drei', 'Vier', 'Fünf', 'Sechs', 'Sieben'];

// Der Satz zur Lage, aus den Zahlen gebildet.
export function lagesatz(lage) {
  const { ergebnis, brille } = lage;
  const treffer = brille.treffer.length;
  const offen = treffer === 0
    ? (brille.ungeklaert.length ? `Kein Ausschlussgrund trifft zu, ${zahl(brille.ungeklaert.length)} sind noch ungeklärt.` : 'Kein Ausschlussgrund ist offen.')
    : `${ZAHLWORT[treffer] || zahl(treffer)} ${treffer === 1 ? 'Ausschlussgrund ist' : 'Ausschlussgründe sind'} offen.`;
  if (lage.modus === 'eigen') return `Sie sagen ${zahl(ergebnis.score)} von 100 Punkten. Belegt ist davon noch nichts. ${offen}`;
  return `Ein Käufer sähe heute ${zahl(ergebnis.score_belegt)} von 100 Punkten belegt. ${offen}`;
}

// Ein Wort zum Stand eines Schritts.
export function standwort(punkte, gewicht) {
  const anteil = gewicht > 0 ? punkte / gewicht : 0;
  if (anteil >= 0.995) return 'steht';
  if (anteil >= 0.67) return 'fast da';
  if (anteil >= 0.34) return 'auf dem Weg';
  return 'am Anfang';
}

// Alle eingeplanten Maßnahmen in Reihenfolge des Plans, ohne Erledigtes.
export function offeneMassnahmen(lage) {
  const { plan, erledigt } = lage;
  return [...plan.tage_30, ...plan.tage_90, ...plan.tage_180, ...plan.spaeter].filter(r => !erledigt.includes(r.massnahme.id));
}

export function schrittZuMessgroesse(stamm, messgroesse) {
  return stamm.schritte.find(s => s.messgroessen.includes(messgroesse));
}

const aufwand = ([von, bis]) => (von === bis ? `${zahl(von)} Tage` : `${zahl(von)} bis ${zahl(bis)} Tage`);

function monateBisTermin(lage) {
  const ziel = monatszahl(lage.wunschtermin);
  const jetzt = monatszahl(lage.heute);
  return ziel === null || jetzt === null ? null : ziel - jetzt;
}

function fuelle(el, k) {
  const { lage, stamm } = k;
  const { ergebnis, brille } = lage;

  el.querySelector('[data-lage]').textContent = lagesatz(lage);
  el.querySelector('[data-vorzeile]').textContent = lage.modus === 'eigen'
    ? `Ihre Zahlen · Stand ${monat(lage.heute)}` : `${stamm.beispiel.unternehmen.name} · Stand ${monat(lage.heute)}`;

  // Nächster Handgriff.
  const naechste = offeneMassnahmen(lage);
  const handgriff = leere(el.querySelector('[data-handgriff]'));
  if (naechste.length) {
    const erste = naechste[0];
    const schritt = schrittZuMessgroesse(stamm, erste.massnahme.messgroesse);
    handgriff.append(
      verweis(`Weiter mit Schritt ${schritt.nr}`, `schritt/${schritt.nr}`, 'primary', { data: { hauptknopf: true } }),
      verweis('Aktionsplan', 'aktionsplan'), verweis('Preishebel', 'preishebel'), verweis('Übergabemappe', 'uebergabemappe'),
      h('p', { class: 'handgriff-zeile' }, h('span', { class: 'vorzeile' }, 'Nächster Handgriff'), ` ${erste.massnahme.titel}`));
  } else {
    handgriff.append(verweis('Übergabemappe erstellen', 'uebergabemappe', 'primary', { data: { hauptknopf: true } }),
      verweis('Aktionsplan', 'aktionsplan'), verweis('Preishebel', 'preishebel'),
      h('p', { class: 'handgriff-zeile' }, 'Alle Maßnahmen des Plans sind erledigt. Jetzt zählt, den Stand zu halten und zu belegen.'));
  }

  // Vier Zahlen.
  zaehle(el.querySelector('[data-wert="score"]'), ergebnis.score);
  zaehle(el.querySelector('[data-wert="score-belegt"]'), ergebnis.score_belegt);
  zaehle(el.querySelector('[data-wert="treffer"]'), brille.treffer.length);
  el.querySelector('[data-zusatz="score"]').textContent = ergebnis.stufe;
  el.querySelector('[data-zusatz="score-belegt"]').textContent = lage.modus === 'eigen' ? 'Eigenangaben belegen noch nichts' : ergebnis.stufe_belegt;
  el.querySelector('[data-zusatz="treffer"]').textContent = brille.ungeklaert.length ? `${zahl(brille.ungeklaert.length)} weitere ungeklärt` : 'keiner ungeklärt';
  const monate = monateBisTermin(lage);
  setzeWert(el, 'monate', monate === null ? '–' : zahl(monate));
  el.querySelector('[data-zusatz="monate"]').textContent = monate === null ? 'Wunschtermin im Fahrplan angeben'
    : `${monat(lage.wunschtermin)}${lage.fahrplan ? (lage.fahrplan.pufferMonate >= 0 ? ` · ${zahl(lage.fahrplan.pufferMonate)} Monate Puffer` : ` · es fehlen ${zahl(-lage.fahrplan.pufferMonate)} Monate`) : ''}`;

  // Die fünf Schritte.
  for (const s of lage.schritte) {
    const zeile = el.querySelector(`[data-schritt="${s.nr}"]`);
    const nurGesagt = s.punkte - s.punkte_belegt > 0.05;
    setzeBalken(zeile.querySelector('.balken'), s.punkte / s.gewicht, s.punkte_belegt / s.gewicht,
      `${punktzahl(s.punkte)} von ${zahl(s.gewicht)} Punkten, davon ${punktzahl(s.punkte_belegt)} belegt`);
    zeile.querySelector('[data-punkte]').textContent = `${punktzahl(s.punkte)} von ${zahl(s.gewicht)}`;
    zeile.querySelector('[data-stand]').textContent = nurGesagt
      ? (s.punkte_belegt > 0.05 ? `${standwort(s.punkte, s.gewicht)} · teils nur gesagt` : `${standwort(s.punkte, s.gewicht)} · nur gesagt`)
      : standwort(s.punkte, s.gewicht);
  }

  // Diese Woche.
  const woche = leere(el.querySelector('[data-woche]'));
  for (const r of naechste.slice(0, 3)) {
    const schritt = schrittZuMessgroesse(stamm, r.massnahme.messgroesse);
    woche.append(h('li', null,
      h('a', { href: '#/aktionsplan', class: 'woche-titel' }, r.massnahme.titel),
      h('span', { class: 'woche-meta' }, `Schritt ${schritt.nr} · ${aufwand(r.massnahme.aufwand_tage)} · +${punktzahl(r.punktgewinn)} Punkte`)));
  }
  el.querySelector('[data-woche-leer]').hidden = naechste.length > 0;

  // Auch ohne Verkauf.
  const ohne = el.querySelector('[data-ohne-verkauf]');
  ohne.hidden = !lage.stunden;
  if (lage.stunden) {
    zaehle(el.querySelector('[data-wert="stunden"]'), lage.stunden.jetzt, n => zahl(n, Number.isInteger(n) ? 0 : 1));
    el.querySelector('[data-stunden-zusatz]').textContent = lage.stunden.jetzt < lage.stunden.basis
      ? `Zum Start waren es ${zahl(lage.stunden.basis)}. Jede erledigte Maßnahme nimmt dem Inhaber Arbeit ab.`
      : 'Jede erledigte Maßnahme nimmt dem Inhaber Arbeit ab. Das bleibt, auch wenn Sie nicht verkaufen.';
  }
}

export const cockpit = {
  titel: () => 'Cockpit',

  zeichne(el, k) {
    const schritte = k.stamm.schritte.map(s => h('li', null,
      h('a', { class: 'schrittzeile', href: `#/schritt/${s.nr}`, data: { schritt: s.nr } },
        h('span', { class: 'schritt-nr', 'aria-hidden': 'true' }, s.nr),
        h('span', { class: 'schritt-text' },
          h('span', { class: 'schritt-satz' }, s.satz),
          balken(0, 0),
          h('span', { class: 'schritt-fuss' }, h('span', { data: { stand: true } }), h('span', { data: { punkte: true }, class: 'ziffern' }))),
        h('span', { class: 'schritt-pfeil', 'aria-hidden': 'true' }, symbol('pfeil', 18)))));

    el.append(h('div', { class: 'seite cockpit' },
      h('header', { class: 'seitenkopf' },
        h('p', { class: 'vorzeile', data: { vorzeile: true } }),
        h('h1', { class: 'lage', data: { lage: true } }),
        h('div', { class: 'knopfzeile', data: { handgriff: true } })),

      h('dl', { class: 'kennzahlen', 'aria-label': 'Die Lage in vier Zahlen' },
        kennzahl({ name: 'Exit-Score gesagt', wert: '', einheit: 'von 100', wertName: 'score' }),
        kennzahl({ name: 'davon belegt', wert: '', einheit: 'von 100', wertName: 'score-belegt' }),
        kennzahl({ name: 'Ausschlussgründe offen', wert: '', einheit: 'von 7', wertName: 'treffer' }),
        kennzahl({ name: 'Bis zum Wunschtermin', wert: '', einheit: 'Monate', wertName: 'monate' })),

      h('div', { class: 'cockpit-raster' },
        rahmen({ class: 'cockpit-formel', 'aria-labelledby': 'formel-titel' },
          h('div', { class: 'rahmen-kopf' },
            h('h2', { id: 'formel-titel' }, 'Die Formel in fünf Schritten'),
            h('p', { class: 'legende' }, h('span', { class: 'legende-belegt' }, 'belegt'), h('span', { class: 'legende-gesagt' }, 'nur gesagt'))),
          h('ol', { class: 'schrittliste' }, schritte)),

        h('div', { class: 'cockpit-seite' },
          rahmen({ 'aria-labelledby': 'woche-titel' },
            h('div', { class: 'rahmen-kopf' }, h('h2', { id: 'woche-titel' }, 'Diese Woche')),
            h('ol', { class: 'woche', data: { woche: true } }),
            h('p', { class: 'leise', data: { 'woche-leer': true }, hidden: true }, 'Es steht nichts mehr an.')),
          rahmen({ 'aria-labelledby': 'ohne-titel', data: { 'ohne-verkauf': true } },
            h('div', { class: 'rahmen-kopf' }, h('h2', { id: 'ohne-titel' }, 'Auch ohne Verkauf')),
            h('p', { class: 'stunden' },
              h('span', { class: 'stunden-zahl ziffern', data: { wert: 'stunden' } }),
              h('span', null, 'Stunden pro Woche bindet das Tagesgeschäft den Inhaber.')),
            h('p', { class: 'leise', data: { 'stunden-zusatz': true } }),
            h('p', { class: 'fussnote' }, 'Annahme des Beispiels, keine Messung.'))))));
    fuelle(el, k);
  },

  aktualisiere(el, k) { fuelle(el, k); },
};
