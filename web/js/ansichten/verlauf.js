// Verlauf: Der Inhaber hält seinen Stand fest, am besten einmal im Monat,
// und sieht, ob es vorangeht. Derselbe Verlauf zeigt später einem Käufer,
// seit wann etwas belegt ist.
import { h, fuege, neuZeichnen } from '../dom.js';
import { zahl, monat } from '../format.js';
import { kennzahl, kennzeichen, knopf, balken, verweis } from '../bausteine.js';
import { verlaufVon, haltFest, verlaufsstand } from '../kern/alltag.js';

const vorzeichen = n => (n > 0 ? `+${zahl(n)}` : n < 0 ? `−${zahl(-n)}` : '±0');

function zeichne(el, k) {
  const { lage } = k;
  const e = lage.ergebnis;
  const liste = verlaufVon(k.zustand, lage.modus, lage.heute);
  const stand = verlaufsstand(liste);
  const heuteDa = liste.some(x => x.monat === lage.heute && !x.beispiel);

  const zeilen = liste.map((x, i) => h('li', { class: 'zeile verlauf-zeile', data: { 'verlauf-zeile': x.monat } },
    h('span', { class: 'verlauf-monat' }, monat(x.monat), x.beispiel ? kennzeichen('beispiel') : null),
    balken(x.gesagt / 100, x.belegt / 100, `${zahl(x.belegt)} von 100 Punkten belegt, ${zahl(x.gesagt)} gesagt`),
    h('span', { class: 'verlauf-zahlen' },
      h('span', { class: 'ziffern' }, `${zahl(x.belegt)} belegt · ${zahl(x.gesagt)} gesagt`),
      h('span', { class: 'leise' }, `Ausschlussgründe offen: ${zahl(x.offen)}`)),
    h('span', { class: 'verlauf-delta ziffern' }, i === 0 ? h('span', { class: 'leise' }, 'Start') : vorzeichen(x.belegt - liste[i - 1].belegt)),
    h('span', { class: 'verlauf-aktion' }, x.beispiel ? null : knopf('Entfernen', {
      class: 'btn-klein', data: { aktion: 'stand-entfernen', fokus: `entfernen-${x.monat}` }, 'aria-label': `Stand für ${monat(x.monat)} entfernen`,
      onclick: () => {
        k.speicher.aendere(z => { z.alltag.verlauf = z.alltag.verlauf.filter(s => !(s.monat === x.monat && s.modus === lage.modus)); });
        k.melde(`Der Stand für ${monat(x.monat)} ist entfernt.`);
      },
    }, 'ghost'))));

  fuege(el, h('div', { class: 'seite', data: { verlauf: true } },
    h('header', { class: 'seitenkopf' },
      h('p', { class: 'vorzeile' }, 'Im Alltag · Verlauf'),
      h('h1', null, liste.length > 1 ? `Seit ${monat(stand.seit)}: ${vorzeichen(stand.veraenderung)} belegte Punkte.`
        : liste.length === 1 ? 'Der erste Stand ist festgehalten.' : 'Halten Sie Ihren Stand fest. Dann sehen Sie, ob es vorangeht.'),
      h('p', { class: 'einleitung' }, 'Einmal im Monat genügt, ein Klick. Der Verlauf zeigt Ihnen, ob es vorangeht. Später zeigt er einem Käufer, seit wann etwas belegt ist.')),

    h('dl', { class: 'kennzahlen kennzahlen-drei' },
      kennzahl({ name: 'Heute belegt', wert: zahl(e.score_belegt), einheit: 'von 100', zusatz: 'zählt für einen Käufer', wertName: 'verlauf-belegt' }),
      kennzahl({ name: 'Heute gesagt', wert: zahl(e.score), einheit: 'von 100', zusatz: 'Ihre Angaben', wertName: 'verlauf-gesagt' }),
      kennzahl({ name: 'Stände', wert: zahl(liste.length), einheit: 'gesichert', zusatz: stand.seit ? `seit ${monat(stand.seit)}` : 'noch keiner', wertName: 'verlauf-anzahl' })),

    h('div', { class: 'knopfzeile' },
      knopf(heuteDa ? `Stand für ${monat(lage.heute)} erneuern` : 'Stand heute festhalten', {
        data: { aktion: 'stand-festhalten', fokus: 'stand-festhalten' },
        onclick: () => {
          k.speicher.aendere(z => {
            z.alltag.verlauf = haltFest(z.alltag.verlauf, { monat: lage.heute, modus: lage.modus, gesagt: e.score, belegt: e.score_belegt, offen: lage.brille.treffer.length });
          });
          k.melde(`Der Stand für ${monat(lage.heute)} ist festgehalten: ${zahl(e.score_belegt)} Punkte belegt.`);
        },
      }, 'primary'),
      verweis('Was als Nächstes zu tun ist', 'aktionsplan')),

    h('section', { class: 'abschnitt', 'aria-labelledby': 'verlauf-titel' },
      h('div', { class: 'abschnitt-kopf' }, h('h2', { id: 'verlauf-titel' }, 'Monat für Monat'),
        h('p', { class: 'legende' }, h('span', { class: 'legende-belegt' }, 'belegt'), h('span', { class: 'legende-gesagt' }, 'nur gesagt'))),
      liste.length ? h('ol', { class: 'zeilenliste' }, zeilen) : h('p', { class: 'leise' }, 'Noch ist kein Stand festgehalten. Der erste Klick oben legt den Start fest.')),

    h('p', { class: 'fussnote' }, lage.modus === 'eigen'
      ? 'Ihre Stände bleiben auf diesem Gerät. Ein Stand je Monat; ein zweiter Klick im selben Monat erneuert ihn.'
      : 'Die früheren Stände des Beispiels sind erfunden, wie das ganze Beispielunternehmen. Ein Stand je Monat; ein zweiter Klick im selben Monat erneuert ihn.')));
}

export const verlaufAnsicht = {
  titel: () => 'Verlauf',
  zeichne,
  aktualisiere(el, k) { neuZeichnen(el, feld => zeichne(feld, k)); },
};
