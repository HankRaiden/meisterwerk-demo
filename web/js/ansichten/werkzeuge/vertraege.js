// Werkzeug zu Schritt 3: laufende Verträge, ihr Anteil am Umsatz, die größten
// Kunden mit der 25-Prozent-Linie und Stammkunden, denen ein Vertrag fehlt.
import { h, fuege, neuZeichnen } from '../../dom.js';
import { zahl, euro, prozent, datum } from '../../format.js';
import { kennzeichen, knopf, verweis } from '../../bausteine.js';
import { erlaubt } from '../../sichten.js';
import { balken } from '../../diagramm.js';

const TAG = 24 * 60 * 60 * 1000;
const anteilText = p => prozent(p, Number.isInteger(Math.round(p * 10) / 10) ? 0 : 1);

function zeichne(el, k) {
  const b = k.zustand.beispiel;
  const { vertraege, kunden, vorschlaege } = b.vertraege;
  const umsatz = b.unternehmen.jahresumsatz;
  const darf = k.zustand.sicht !== 'kaeufer';
  const summe = vertraege.reduce((s, v) => s + v.jahreswert, 0);
  const anteil = umsatz > 0 ? (summe / umsatz) * 100 : 0;
  const stichtag = new Date(`${b.unternehmen.stichtag}T00:00:00`);
  const faellig = v => !v.verlaengert_automatisch && (new Date(`${v.laufzeit_bis}T00:00:00`) - stichtag) / TAG <= 90;
  const anzahlFaellig = vertraege.filter(faellig).length;

  const sortiert = [...kunden].sort((a, c) => c.jahresumsatz - a.jahresumsatz);
  const groesster = sortiert[0];
  const groessterAnteil = groesster && umsatz > 0 ? (groesster.jahresumsatz / umsatz) * 100 : 0;

  fuege(el,
    h('div', { class: 'werkzeug-zahlen' },
      h('p', null, h('strong', { class: 'ziffern', data: { wert: 'vertragsanteil' } }, anteilText(anteil)),
        h('span', { data: { vertragssumme: true } }, `des Umsatzes stehen schon in Verträgen: ${euro(summe)} von ${euro(umsatz)} im Jahr`)),
      h('p', null, h('strong', { class: 'ziffern' }, zahl(anzahlFaellig)),
        h('span', null, anzahlFaellig === 1 ? 'Vertrag läuft in den nächsten 90 Tagen aus' : 'Verträge laufen in den nächsten 90 Tagen aus'))),
    erlaubt(k.zustand.sicht, 'vertragsrechner') ? h('div', { class: 'knopfzeile' }, verweis('Wie viele Verträge fehlen bis zum Ziel?', 'vertragsrechner')) : null,

    h('div', { class: 'tabelle' },
      h('div', { class: 'tabelle-kopf vertrag-spalten', 'aria-hidden': 'true' },
        h('span', null, 'Kunde'), h('span', null, 'Vertrag'), h('span', { class: 'rechts' }, 'Jahreswert'), h('span', null, 'Läuft bis'), h('span', null, 'Verlängerung')),
      h('ul', { class: 'zeilenliste', 'aria-label': 'Laufende Verträge' }, vertraege.map(v => h('li', { class: 'zeile vertrag-spalten', data: { vertrag: v.id, faellig: faellig(v) || null } },
        h('span', { class: 'bereich-name' }, v.kunde),
        h('span', { class: 'leise' }, v.art),
        h('span', { class: 'rechts ziffern' }, euro(v.jahreswert)),
        h('span', { class: 'ziffern' }, datum(v.laufzeit_bis)),
        h('span', null, v.verlaengert_automatisch ? kennzeichen('belegt', 'verlängert sich') : (faellig(v) ? kennzeichen('treffer', 'jetzt verlängern') : kennzeichen('ungeklaert', 'läuft aus'))))))),

    vorschlaege.length ? h('div', { class: 'unterblock' },
      h('h3', null, 'Stammkunden ohne Vertrag'),
      h('p', { class: 'leise' }, 'Diese Kunden kaufen regelmäßig, aber ohne Vertrag. Ein Vertrag macht aus Gewohnheit einen Umsatz, der feststeht.'),
      h('ul', { class: 'vorschlaege' }, vorschlaege.map(v => h('li', { class: 'vorschlag', data: { vorschlag: v.kunde } },
        h('div', null, h('strong', null, `${v.kunde} · ${v.art}`), h('p', { class: 'leise' }, v.grund)),
        h('div', { class: 'vorschlag-wert' }, h('span', { class: 'ziffern' }, euro(v.jahreswert)), h('span', { class: 'leise' }, 'im Jahr')),
        darf ? knopf('Vertrag anbieten', { data: { aktion: 'vertrag-anbieten', fokus: 'vorschlag' },
          'aria-label': `${v.kunde} einen ${v.art} anbieten`,
          onclick: () => {
            k.speicher.aendere(z => {
              const liste = z.beispiel.vertraege;
              liste.vorschlaege = liste.vorschlaege.filter(x => x.kunde !== v.kunde);
              liste.vertraege.push({ id: `v-${v.kunde.replace(/\W+/g, '').toLowerCase()}`, kunde: v.kunde, art: v.art, jahreswert: v.jahreswert,
                laufzeit_bis: `${stichtag.getFullYear() + 2}-12-31`, verlaengert_automatisch: true });
            });
            k.melde(`${v.kunde} hat jetzt einen ${v.art}.`);
          } }) : null))),
      darf ? h('p', { class: 'fussnote' }, 'Im Beispiel nimmt der Kunde das Angebot an.') : null) : null,

    h('div', { class: 'unterblock' },
      h('h3', null, 'Die größten Kunden'),
      h('p', { class: 'leise', data: { 'groesster-kunde': true } },
        `Größter Kunde: ${groesster.name} mit ${anteilText(groessterAnteil)} des Umsatzes. ${groessterAnteil > 25
          ? 'Das liegt über der Linie von 25\u00a0%, ab der ein einzelner Kunde zum Risiko wird.'
          : 'Das liegt knapp unter der Linie von 25\u00a0%, ab der ein einzelner Kunde zum Risiko wird.'}`),
      fuege(balken(sortiert.map(kunde => ({ name: kunde.name, wert: Math.round((kunde.jahresumsatz / umsatz) * 1000) / 10, betont: kunde === groesster })),
        { linieBei: 25, linieText: '25 %', einheit: ' %' }), null)));
  el.querySelector('.diagramm-balken').setAttribute('data-kunden-diagramm', '');
}

export const werkzeug = {
  zeichne,
  aktualisiere(el, k) { neuZeichnen(el, feld => zeichne(feld, k)); },
};
