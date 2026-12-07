// Werkzeug zu Schritt 4: welche Kernabläufe im System laufen, und vier
// Monatszahlen mit kleinem Verlauf.
import { h, fuege, neuZeichnen } from '../../dom.js';
import { zahl, euro, prozent, monat } from '../../format.js';
import { kennzeichen, knopf } from '../../bausteine.js';
import { verlauf } from '../../diagramm.js';

const STAND = { ja: ['belegt', 'läuft im System'], teils: ['eigenangabe', 'teils im System'], zettel: ['ungeklaert', 'auf Zettel'] };
const REIHEN = [
  { id: 'umsatz', name: 'Umsatz', format: euro },
  { id: 'auftragseingang', name: 'Auftragseingang', format: euro },
  { id: 'offene_rechnungen', name: 'Offene Rechnungen', format: euro },
  { id: 'auslastung', name: 'Auslastung', format: n => prozent(n) },
];

function zeichne(el, k) {
  const b = k.zustand.beispiel;
  const { ablaeufe } = b.ablaeufe;
  const zahlen = b.kennzahlen;
  const darf = k.zustand.sicht !== 'kaeufer';
  const imSystem = ablaeufe.filter(a => a.im_system === 'ja').length;
  const letzterMonat = zahlen.monate[zahlen.monate.length - 1];

  fuege(el,
    h('div', { class: 'werkzeug-zahlen' },
      h('p', null, h('strong', { class: 'ziffern', data: { wert: 'digital-anteil' } }, `${zahl(imSystem)} von ${zahl(ablaeufe.length)}`),
        h('span', null, 'Kernabläufen laufen im System, ohne Zettel und ohne Nachtragen von Hand'))),

    h('div', { class: 'monatszahlen' }, REIHEN.map(reihe => {
      const werte = zahlen[reihe.id];
      const jetzt = werte[werte.length - 1];
      const davor = werte[werte.length - 2];
      return h('div', { class: 'monatszahl', data: { kennzahl: reihe.id } },
        h('span', { class: 'kennzahl-name' }, reihe.name),
        h('span', { class: 'monatszahl-wert ziffern' }, reihe.format(jetzt)),
        verlauf(werte, { format: reihe.format, name: reihe.name }),
        h('span', { class: 'monatszahl-fuss leise' }, `${monat(letzterMonat)} · Vormonat ${reihe.format(davor)}`));
    })),
    h('p', { class: 'fussnote' }, 'Zwölf Monate auf einen Blick. Solche Zahlen findet ein Käufer nur, wenn die Abläufe im System laufen.'),

    h('div', { class: 'unterblock' },
      h('h3', null, 'Wo die Abläufe laufen'),
      h('div', { class: 'tabelle' },
        h('ul', { class: 'zeilenliste', 'aria-label': 'Kernabläufe und ihr System' }, ablaeufe.map(a => h('li', { class: 'zeile system-spalten', data: { ablauf: a.id, 'im-system': a.im_system } },
          h('span', { class: 'bereich-name' }, a.name),
          h('span', null, kennzeichen(...STAND[a.im_system])),
          h('span', { class: 'bereich-aktion' }, a.im_system !== 'ja' && darf ? knopf('Als umgestellt markieren', {
            class: 'btn-klein', data: { aktion: 'umgestellt', fokus: `system-${a.id}` }, 'aria-label': `„${a.name}“ als umgestellt markieren`,
            onclick: () => {
              k.speicher.aendere(z => { z.beispiel.ablaeufe.ablaeufe.find(x => x.id === a.id).im_system = 'ja'; });
              k.melde(`„${a.name}“ läuft jetzt im System.`);
            } }) : null)))))));
}

export const werkzeug = {
  zeichne,
  aktualisiere(el, k) { neuZeichnen(el, feld => zeichne(feld, k)); },
};
