// Cockpit des Inhabers: ein Satz zur Lage, der nächste Handgriff, vier Zahlen,
// die fünf Schritte und was diese Woche ansteht.
import { ausfall, aufgabenVon, aufgabenstand, verlaufVon, unterlagenVon, unterlagenstand } from '../kern/alltag.js';
import { h, leere, setzeWert, fuege } from '../dom.js';
import { zahl, monat, punktzahl } from '../format.js';
import { balken, setzeBalken, kennzahl, zaehle, verweis, rahmen, symbol } from '../bausteine.js';
import { monatszahl } from '../kern/fahrplan.js';
import { werkzeugkarte } from '../kern/werk.js';
import { offeneMassnahmen, schrittZuMessgroesse, aufwandText, standwort, belegtSatz, belegtZusatz } from './gemeinsam.js';

const ZAHLWORT = ['Kein', 'Ein', 'Zwei', 'Drei', 'Vier', 'Fünf', 'Sechs', 'Sieben'];

// Der Satz zur Lage, aus den Zahlen gebildet.
export function lagesatz(lage) {
  const { ergebnis, brille } = lage;
  const treffer = brille.treffer.length;
  const offen = treffer === 0
    ? (brille.ungeklaert.length ? `Kein Ausschlussgrund trifft zu, ${zahl(brille.ungeklaert.length)} sind noch ungeklärt.` : 'Kein Ausschlussgrund ist offen.')
    : `${ZAHLWORT[treffer] || zahl(treffer)} ${treffer === 1 ? 'Ausschlussgrund ist' : 'Ausschlussgründe sind'} offen.`;
  if (lage.modus === 'eigen') return `Sie sagen ${zahl(ergebnis.score)} von 100 Punkten. ${belegtSatz(ergebnis.score_belegt)} ${offen}`;
  return `Ein Käufer sähe heute ${zahl(ergebnis.score_belegt)} von 100 Punkten belegt. ${offen}`;
}

function monateBisTermin(lage) {
  const ziel = monatszahl(lage.wunschtermin);
  const jetzt = monatszahl(lage.heute);
  return ziel === null || jetzt === null || lage.terminVergangen ? null : ziel - jetzt;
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
  // Der Weg zu den eigenen Zahlen steht auch hier: Am Handy ist das Menü zu.
  const eigene = verweis(lage.modus === 'eigen' ? 'Zahlen ändern' : 'Mit meinen Zahlen rechnen', 'meine-zahlen');
  if (naechste.length) {
    const erste = naechste[0];
    const schritt = schrittZuMessgroesse(stamm, erste.massnahme.messgroesse);
    fuege(handgriff, 
      verweis(`Weiter mit Schritt ${schritt.nr}`, `schritt/${schritt.nr}`, 'primary', { data: { hauptknopf: true } }),
      verweis('Aktionsplan', 'aktionsplan'), verweis('Preishebel', 'preishebel'), verweis('Übergabemappe', 'uebergabemappe'), eigene,
      h('p', { class: 'handgriff-zeile' }, h('span', { class: 'vorzeile' }, 'Nächster Handgriff'), ` ${erste.massnahme.titel}`));
  } else {
    fuege(handgriff, verweis('Übergabemappe erstellen', 'uebergabemappe', 'primary', { data: { hauptknopf: true } }),
      verweis('Aktionsplan', 'aktionsplan'), verweis('Preishebel', 'preishebel'), eigene,
      h('p', { class: 'handgriff-zeile' }, 'Alle Maßnahmen des Plans sind erledigt. Jetzt zählt, den Stand zu halten und zu belegen.'));
  }

  // Im Alltag: je Werkzeug eine Zahl und der Weg dorthin.
  const b = k.zustand.beispiel;
  const inhaber = b.vertretung.personen.find(p => p.inhaber) || b.vertretung.personen[0];
  const still = ausfall(b.vertretung, inhaber.id);
  const aufgaben = aufgabenstand(lage.plan, aufgabenVon(k.zustand, lage.modus, lage.heute), lage.erledigt, lage.heute);
  const festgehalten = verlaufVon(k.zustand, lage.modus, lage.heute).some(x => x.monat === lage.heute && !x.beispiel);
  const unterlagen = unterlagenstand(stamm.unterlagen, unterlagenVon(k.zustand, stamm, lage.modus));
  const zeile = (route, name, text) => h('li', null, h('a', { href: `#/${route}` },
    h('span', { class: 'alltag-name' }, name), h('span', { class: 'alltag-text' }, text), h('span', { class: 'schritt-pfeil', 'aria-hidden': 'true' }, symbol('pfeil', 18))));
  fuege(leere(el.querySelector('[data-alltag]')),
    zeile('ausfall', 'Ausfall-Test', `${zahl(still.still.length)} von ${zahl(still.gesamt)} Aufgabenbereichen stehen still, wenn Sie ausfallen${lage.modus === 'eigen' ? ' (Beispiel)' : ''}.`),
    zeile('aktionsplan', 'Aufgaben', `${zahl(aufgaben.verteilt)} von ${zahl(aufgaben.gesamt)} Maßnahmen verteilt${aufgaben.ueberfaellig ? `, ${zahl(aufgaben.ueberfaellig)} überfällig` : ''}.`),
    zeile('verlauf', 'Verlauf', festgehalten ? `Der Stand für ${monat(lage.heute)} ist festgehalten.` : `Der Stand für ${monat(lage.heute)} ist noch nicht festgehalten.`),
    zeile('unterlagen', 'Unterlagen', `${zahl(unterlagen.vorhanden)} von ${zahl(unterlagen.gesamt)} Unterlagen für die Prüfung liegen bereit.`));

  // Werkzeuge für Betrieb und Inhaber: je Werkzeug ein Satz zum Stand.
  fuege(leere(el.querySelector('[data-werkzeuge]')), werkzeugkarte(stamm, k.zustand, lage.modus).map(x => zeile(x.route, x.name, x.text)));

  // Vier Zahlen.
  zaehle(el.querySelector('[data-wert="score"]'), ergebnis.score);
  zaehle(el.querySelector('[data-wert="score-belegt"]'), ergebnis.score_belegt);
  zaehle(el.querySelector('[data-wert="treffer"]'), brille.treffer.length);
  el.querySelector('[data-zusatz="score"]').textContent = ergebnis.stufe;
  el.querySelector('[data-zusatz="score-belegt"]').textContent = lage.modus === 'eigen' ? belegtZusatz(ergebnis.score_belegt) : ergebnis.stufe_belegt;
  el.querySelector('[data-zusatz="treffer"]').textContent = brille.ungeklaert.length ? `${zahl(brille.ungeklaert.length)} weitere ungeklärt` : 'keiner ungeklärt';
  const monate = monateBisTermin(lage);
  setzeWert(el, 'monate', monate === null ? '–' : zahl(monate));
  el.querySelector('[data-zusatz="monate"]').textContent = monate === null ? (lage.terminVergangen ? `${monat(lage.wunschtermin)} liegt in der Vergangenheit` : 'Wunschtermin im Fahrplan angeben')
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
    fuege(woche, h('li', null,
      h('a', { href: '#/aktionsplan', class: 'woche-titel' }, r.massnahme.titel),
      h('span', { class: 'woche-meta' }, `Schritt ${schritt.nr} · ${aufwandText(r.massnahme.aufwand_tage)} · +${punktzahl(r.punktgewinn)} Punkte`)));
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
          h('span', { class: 'schritt-satz' }, s.satz, h('span', { class: 'schritt-wirkung', data: { wirkung: true } }, s.wirkung)),
          balken(0, 0),
          h('span', { class: 'schritt-fuss' }, h('span', { data: { stand: true } }), h('span', { data: { punkte: true }, class: 'ziffern' }))),
        h('span', { class: 'schritt-pfeil', 'aria-hidden': 'true' }, symbol('pfeil', 18)))));

    fuege(el, h('div', { class: 'seite cockpit' },
      h('header', { class: 'seitenkopf' },
        h('p', { class: 'vorzeile', data: { vorzeile: true } }),
        h('h1', { class: 'lage', data: { lage: true } }),
        h('div', { class: 'knopfzeile', data: { handgriff: true } })),

      h('dl', { class: 'kennzahlen', 'aria-label': 'Die Lage in vier Zahlen' },
        kennzahl({ name: 'Exit-Score gesagt', wert: '', einheit: 'von 100', wertName: 'score' }),
        kennzahl({ name: 'davon belegt', wert: '', einheit: 'von 100', wertName: 'score-belegt' }),
        kennzahl({ name: 'Ausschluss\u00ADgründe offen', wert: '', einheit: 'von 7', wertName: 'treffer' }),
        kennzahl({ name: 'Bis zum Wunschtermin', wert: '', einheit: 'Monate', wertName: 'monate' })),

      h('div', { class: 'cockpit-raster' },
        h('div', { class: 'cockpit-seite' },
          rahmen({ class: 'cockpit-formel', 'aria-labelledby': 'formel-titel', data: { tour: 'formel' } },
            h('div', { class: 'rahmen-kopf' },
              h('h2', { id: 'formel-titel' }, 'Die Formel in fünf Schritten'),
              h('p', { class: 'legende' }, h('span', { class: 'legende-belegt' }, 'belegt'), h('span', { class: 'legende-gesagt' }, 'nur gesagt'))),
            h('ol', { class: 'schrittliste' }, schritte)),
          rahmen({ class: 'cockpit-werkzeuge', 'aria-labelledby': 'werkzeuge-titel' },
            h('div', { class: 'rahmen-kopf' }, h('h2', { id: 'werkzeuge-titel' }, 'Ihre Werkzeuge')),
            h('ul', { class: 'alltag-liste', data: { werkzeuge: true } }))),

        h('div', { class: 'cockpit-seite' },
          rahmen({ 'aria-labelledby': 'woche-titel' },
            h('div', { class: 'rahmen-kopf' }, h('h2', { id: 'woche-titel' }, 'Diese Woche')),
            h('ol', { class: 'woche', data: { woche: true } }),
            h('p', { class: 'leise', data: { 'woche-leer': true }, hidden: true }, 'Es steht nichts mehr an.')),
          rahmen({ 'aria-labelledby': 'alltag-titel' },
            h('div', { class: 'rahmen-kopf' }, h('h2', { id: 'alltag-titel' }, 'Im Alltag')),
            h('ul', { class: 'alltag-liste', data: { alltag: true } })),
          rahmen({ 'aria-labelledby': 'ohne-titel', data: { 'ohne-verkauf': true } },
            h('div', { class: 'rahmen-kopf' }, h('h2', { id: 'ohne-titel' }, 'Auch ohne Verkauf')),
            h('p', { class: 'stunden' },
              h('span', { class: 'stunden-zahl ziffern', data: { wert: 'stunden' } }),
              h('span', null, 'Stunden pro Woche bindet das Tagesgeschäft den Inhaber.')),
            h('p', { class: 'leise', data: { 'stunden-zusatz': true } }),
            h('p', { class: 'fussnote' }, 'Annahme des Beispiels, keine Messung.'),
            h('div', { class: 'knopfzeile' }, verweis('Meine Woche ansehen', 'woche')))))));
    fuelle(el, k);
  },

  aktualisiere(el, k) { fuelle(el, k); },
};
