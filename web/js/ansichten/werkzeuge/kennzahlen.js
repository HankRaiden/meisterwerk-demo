// Werkzeug zu Schritt 4 (Digitale, skalierbare Systeme): die Wachstumsprobe.
// Sie rechnet, was mehr Aufträge an Schreibarbeit von Hand kosten, zeigt je Ablauf, ob ihn
// die Technik erledigt, und vier Monatszahlen mit kleinem Verlauf.
import { h, fuege, neuZeichnen } from '../../dom.js';
import { zahl, euro, prozent, monat } from '../../format.js';
import { kennzeichen, kennzahl, knopf } from '../../bausteine.js';
import { verlauf } from '../../diagramm.js';
import { wachstumsprobe, STUFEN } from '../../kern/wachstum.js';

const STAND = { ja: ['belegt', 'läuft digital'], teils: ['eigenangabe', 'teils digital'], zettel: ['ungeklaert', 'von Hand'] };
const REIHEN = [
  { id: 'umsatz', name: 'Umsatz', format: euro },
  { id: 'auftragseingang', name: 'Auftragseingang', format: euro },
  { id: 'offene_rechnungen', name: 'Offene Rechnungen', format: euro },
  { id: 'auslastung', name: 'Auslastung', format: n => prozent(n) },
];

// Die gewählte Stufe gilt, solange die Seite offen ist.
let stufe = 20;
const stunden = n => zahl(n, Number.isInteger(n) ? 0 : 1);

function zeichne(el, k) {
  const b = k.zustand.beispiel;
  const { ablaeufe } = b.ablaeufe;
  const zahlen = b.kennzahlen;
  const sicht = k.zustand.sicht;
  const darf = sicht !== 'kaeufer';
  const letzterMonat = zahlen.monate[zahlen.monate.length - 1];
  // Die Stunden kommen aus den Stammdaten: Ein älterer gespeicherter Stand kennt sie nicht.
  const stammStunden = Object.fromEntries(k.stamm.beispiel.ablaeufe.ablaeufe.map(a => [a.id, a.handarbeit_std]));
  const probe = wachstumsprobe(ablaeufe, stammStunden, stufe);
  const zustaendig = probe.zeilen.filter(z => z.beimInhaber && z.heute > 0).length;

  fuege(el,
    h('div', { class: 'werkzeug-zahlen' },
      h('p', null, h('strong', { class: 'ziffern', data: { wert: 'digital-anteil' } }, `${zahl(probe.digital)} von ${zahl(ablaeufe.length)}`),
        h('span', null, 'Kernabläufen laufen digital: Die Technik erledigt die Routine, niemand tippt etwas ab'))),

    h('div', { class: 'unterblock wachstum', data: { wachstum: true } },
      h('h3', { id: 'wachstum-titel' }, 'Was kosten mehr Aufträge?'),
      h('p', { class: 'leise' }, 'Schreibarbeit von Hand wächst mit jedem Auftrag: Zettel, Abtippen, Nachtragen. Irgendwann braucht es dafür mehr Mitarbeiter. Was digital läuft, wächst nicht mit. Wählen Sie, wie viele Aufträge dazukommen.'),
      h('div', { class: 'seg wachstum-wahl', role: 'radiogroup', 'aria-label': 'So viele Aufträge mehr' },
        STUFEN.map(s => h('label', { class: 'seg-opt', data: { stufe: s } },
          h('input', { type: 'radio', name: 'wachstum-stufe', value: s, checked: s === probe.mehrProzent, data: { fokus: `wachstum-${s}` },
            onchange: () => { stufe = s; neuZeichnen(el, feld => zeichne(feld, k)); } }), `${zahl(s)} % mehr`))),
      h('dl', { class: 'kennzahlen kennzahlen-drei', 'aria-label': `Schreibarbeit bei ${zahl(probe.mehrProzent)} % mehr Aufträgen` },
        kennzahl({ name: 'Schreibarbeit heute', wert: stunden(probe.heute), einheit: 'Std.', zusatz: 'pro Woche, wächst mit den Aufträgen', wertName: 'hand-heute' }),
        kennzahl({ name: 'Kommt dazu', wert: `+${stunden(probe.mehr)}`, einheit: 'Std.',
          zusatz: probe.mehr > 0 ? `pro Woche, rund ${stunden(probe.arbeitstage)} ${probe.arbeitstage === 1 ? 'Arbeitstag' : 'Arbeitstage'}` : 'pro Woche', wertName: 'hand-mehr' }),
        kennzahl({ name: sicht === 'inhaber' ? 'Davon bei Ihnen' : 'Davon beim Inhaber', wert: `+${stunden(probe.beimInhaber)}`, einheit: 'Std.',
          zusatz: zustaendig > 0 ? `pro Woche, aus ${zahl(zustaendig)} ${zustaendig === 1 ? 'Ablauf' : 'Abläufen'}` : 'pro Woche', wertName: 'hand-inhaber' })),
      h('p', { class: 'wachstum-engpass', data: { engpass: true }, 'aria-live': 'polite' }, probe.engpass
        ? [h('span', { class: 'vorzeile' }, 'Hier wird es zuerst eng'), ` „${probe.engpass.name}“: ${stunden(probe.engpass.mehr)} Stunden mehr Schreibarbeit pro Woche.`]
        : [h('span', { class: 'vorzeile' }, 'Kein Engpass'), ' Mehr Aufträge bringen keine Schreibarbeit von Hand mehr mit sich.']),
      h('p', { class: 'fussnote' }, 'Eine Überschlagsrechnung, keine Vorhersage. Gezählt ist nur die Schreibarbeit, nicht die Arbeit beim Kunden. Die Stunden je Ablauf sind im Beispiel geschätzt.')),

    h('div', { class: 'unterblock' },
      h('h3', null, 'Wer die Routine erledigt'),
      h('div', { class: 'tabelle' },
        h('ul', { class: 'zeilenliste', 'aria-label': 'Kernabläufe: digital oder von Hand' }, probe.zeilen.map(z => h('li', { class: 'zeile system-spalten', data: { ablauf: z.id, 'im-system': z.stand } },
          h('span', { class: 'bereich-name' }, z.name),
          h('span', { class: 'system-stand' }, kennzeichen(...STAND[z.stand]),
            z.heute > 0 ? h('span', { class: 'leise ziffern' }, `${stunden(z.heute)} Std. pro Woche`) : null),
          h('span', { class: 'bereich-aktion' }, z.stand !== 'ja' && darf ? knopf('Als umgestellt markieren', {
            class: 'btn-klein', data: { aktion: 'umgestellt', fokus: `system-${z.id}` }, 'aria-label': `„${z.name}“ als umgestellt markieren`,
            onclick: () => {
              k.speicher.aendere(zustand => { zustand.beispiel.ablaeufe.ablaeufe.find(x => x.id === z.id).im_system = 'ja'; });
              k.melde(`„${z.name}“ läuft jetzt digital.`);
            } }) : null)))))),

    h('div', { class: 'unterblock' },
      h('h3', null, 'Zahlen auf Knopfdruck'),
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
      h('p', { class: 'fussnote' }, 'Zwölf Monate auf einen Blick. Wer wachsen will, steuert nach Zahlen. Sie kommen nur dann auf Knopfdruck, wenn die Abläufe digital laufen.')));
}

export const werkzeug = {
  zeichne,
  aktualisiere(el, k) { neuZeichnen(el, feld => zeichne(feld, k)); },
};
