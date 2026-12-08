// Ein Schritt der Formel, für alle fünf gleich aufgebaut: der Satz, was ein
// Käufer sehen will, die Testfrage, der Stand, das Werkzeug, der nächste Handgriff.
import { lageplan } from '../formelfigur.js';
import { h, leere, fuege } from '../dom.js';
import { zahl, punktzahl } from '../format.js';
import { balken, kennzeichen, rahmen, symbol } from '../bausteine.js';
import { erlaubt } from '../sichten.js';
import { offeneMassnahmen, aufwandText, wertText } from './gemeinsam.js';
import { belegText } from '../kern/ableitung.js';
import { werkzeug as vertretung } from './werkzeuge/vertretung.js';
import { werkzeug as ablaeufe } from './werkzeuge/ablaeufe.js';
import { werkzeug as vertraege } from './werkzeuge/vertraege.js';
import { werkzeug as kennzahlen } from './werkzeuge/kennzahlen.js';
import { werkzeug as marktstellung } from './werkzeuge/marktstellung.js';

const WERKZEUGE = { vertretung, ablaeufe, vertraege, kennzahlen, marktstellung };

const finde = k => k.stamm.schritte.find(s => String(s.nr) === String(k.parameter));

function zeichneStand(el, k, schritt) {
  leere(el);
  const { lage, stamm } = k;
  const kaeufer = k.zustand.sicht === 'kaeufer';
  for (const id of schritt.messgroessen) {
    const zeile = lage.ergebnis.messgroessen.find(m => m.id === id);
    const formel = stamm.formel.messgroessen.find(m => m.id === id);
    const belegt = zeile.status === 'belegt';
    const zeigt = !kaeufer || belegt;        // Ein Käufer sieht nur, was belegt ist.
    const punkte = kaeufer ? zeile.punkte_belegt : zeile.punkte;
    const beleg = zeile.belege[0];
    fuege(el, h('div', { class: 'standzeile', data: { messgroesse: id } },
      h('div', { class: 'stand-kopf' },
        h('span', { class: 'stand-name' }, zeile.name),
        kennzeichen(zeile.wert === null ? 'unbekannt' : (belegt ? 'belegt' : 'eigenangabe'), !zeigt ? 'noch nicht belegt' : null)),
      h('div', { class: 'stand-wert ziffern' }, zeigt ? wertText(zeile) : '–'),
      balken((kaeufer ? zeile.punkte_belegt : zeile.punkte) / zeile.gewicht, zeile.punkte_belegt / zeile.gewicht),
      h('div', { class: 'stand-fuss' },
        h('span', { class: 'ziffern' }, `${punktzahl(punkte)} von ${zahl(zeile.gewicht)} Punkten`),
        h('span', null, `Ziel: ${formel.ziel}`)),
      h('p', { class: 'stand-beleg' }, belegt && beleg
        ? [h('span', { class: 'vorzeile' }, 'Beleg'), ` ${belegText(zeile)}`]
        : (zeile.wert === null ? 'Noch kein Wert. Erst messen, dann handeln.'
          : (kaeufer ? 'Für diesen Punkt liegt noch kein Beleg vor.' : 'Nur gesagt, noch ohne Beleg. Ein Käufer rechnet diesen Wert nicht mit.')))));
  }
}

function zeichneHandgriff(el, k, schritt) {
  leere(el);
  const naechste = offeneMassnahmen(k.lage).find(r => schritt.messgroessen.includes(r.massnahme.messgroesse));
  if (!naechste) {
    fuege(el, h('h2', null, 'Der nächste Handgriff'),
      h('p', { class: 'leise' }, 'In diesem Schritt ist keine Maßnahme mehr offen. Jetzt zählt, den Stand zu halten und zu belegen.'));
    return;
  }
  const m = naechste.massnahme;
  fuege(el, 
    h('h2', null, 'Der nächste Handgriff'),
    h('p', { class: 'handgriff-titel' }, m.titel),
    h('p', null, m.beschreibung),
    h('dl', { class: 'eckdaten' },
      h('div', null, h('dt', null, 'Aufwand'), h('dd', null, aufwandText(m.aufwand_tage))),
      h('div', null, h('dt', null, 'Bringt'), h('dd', null, `+${punktzahl(naechste.punktgewinn)} Punkte`))),
    m.ki_hebel ? h('p', { class: 'ki-hebel' }, h('span', { class: 'vorzeile' }, 'Wo KI hilft'), ` ${m.ki_hebel}`) : null,
    h('p', null, h('a', { class: 'btn btn-secondary', href: '#/aktionsplan' }, 'Im Aktionsplan abhaken')));
}

// Voller Name des Bausteins, ein Satz zur Abgrenzung und der Weg zum anderen Schritt nach innen.
function abgrenzung(k, s) {
  const anderer = s.nr === 2 ? 4 : 2;
  return h('p', { class: 'abgrenzung', data: { abgrenzung: true } },
    h('span', { class: 'vorzeile' }, k.stamm.formel.bausteine.find(b => b.nr === s.nr).name), ` ${s.abgrenzung} `,
    erlaubt(k.zustand.sicht, `schritt/${anderer}`) ? h('a', { href: `#/schritt/${anderer}` }, `Zu Schritt ${anderer}`) : null);
}

export const schritt = {
  titel(k) {
    const s = finde(k);
    return k.zustand.sicht === 'team' ? s.werkzeug_name : `Schritt ${s.nr}: ${s.kurz}`;
  },

  zeichne(el, k) {
    const s = finde(k);
    const sicht = k.zustand.sicht;
    const team = sicht === 'team';
    const kaeufer = sicht === 'kaeufer';
    // Ein Käufer sieht ein Werkzeug erst, wenn der Stand des Schritts belegt ist.
    const belegt = s.messgroessen.every(id => k.lage.ergebnis.messgroessen.find(m => m.id === id).status === 'belegt');
    const werkzeug = kaeufer && !belegt ? null : WERKZEUGE[s.werkzeug];
    const nachbar = nr => (erlaubt(sicht, `schritt/${nr}`) ? k.stamm.schritte.find(x => x.nr === nr) : null);
    const davor = nachbar(s.nr - 1);
    const danach = nachbar(s.nr + 1);

    const seite = h('div', { class: 'seite schrittseite' },
      h('header', { class: 'seitenkopf' },
        team ? null : lageplan(k.stamm.schritte, s.nr),
        h('p', { class: 'vorzeile' }, team ? 'Im Alltag' : `Schritt ${s.nr} von 5 · ${s.wirkung}`),
        h('h1', null, team ? s.werkzeug_name : s.satz),
        team ? h('p', { class: 'einleitung' }, s.team_zeile)
          : h('p', { class: 'einleitung', data: { 'kaeufer-will': true } }, s.kaeufer_will),
        team || kaeufer ? null : h('p', { class: 'testfrage', data: { testfrage: true, tour: 'testfrage' } }, h('span', { class: 'vorzeile' }, 'Die Testfrage'), h('span', null, s.testfrage)),
        // Prozesse und Systeme wirken beide nach innen. Jeder der beiden Schritte sagt, was er misst und was der andere.
        team || !s.abgrenzung ? null : abgrenzung(k, s)),

      team ? null : rahmen({ 'aria-labelledby': 'stand-titel' },
        h('div', { class: 'rahmen-kopf' }, h('h2', { id: 'stand-titel' }, 'Stand'),
          kaeufer ? null : h('p', { class: 'legende' }, h('span', { class: 'legende-belegt' }, 'belegt'), h('span', { class: 'legende-gesagt' }, 'nur gesagt'))),
        h('div', { class: 'stand', data: { stand: true } })),

      werkzeug ? h('section', { class: 'werkzeug', 'aria-labelledby': 'werkzeug-titel', data: { tour: 'werkzeug' } },
        h('div', { class: 'werkzeug-kopf' },
          h('p', { class: 'vorzeile' }, 'Das Werkzeug'),
          h('h2', { id: 'werkzeug-titel' }, s.werkzeug_name),
          k.lage.modus === 'eigen' ? h('p', { class: 'werkzeug-beispiel' }, kennzeichen('beispiel'), ' Das Werkzeug zeigt das Beispielunternehmen. Der Stand oben rechnet mit Ihren Zahlen.') : null),
        h('div', { class: 'werkzeug-inhalt', data: { werkzeug: s.werkzeug } }))
        : (kaeufer ? h('section', { class: 'werkzeug', data: { 'werkzeug-gesperrt': true }, 'aria-labelledby': 'werkzeug-titel' },
          h('div', { class: 'werkzeug-kopf' }, h('p', { class: 'vorzeile' }, 'Das Werkzeug'), h('h2', { id: 'werkzeug-titel' }, s.werkzeug_name)),
          h('p', { class: 'bitte' }, 'Dieser Schritt ist noch nicht belegt. Der Einblick in das Werkzeug folgt, sobald die Unterlagen dazu vorliegen.')) : null),

      sicht === 'inhaber' ? h('section', { class: 'handgriff', data: { handgriff: true }, 'aria-label': 'Der nächste Handgriff' }) : null,

      h('nav', { class: 'schrittwechsel', 'aria-label': 'Weitere Schritte' },
        davor ? h('a', { href: `#/schritt/${davor.nr}`, class: 'schrittwechsel-zurueck', data: { zurueck: true } },
          h('span', { class: 'vorzeile' }, team ? 'Zurück' : `Schritt ${davor.nr}`), h('span', null, team ? davor.werkzeug_name : davor.satz)) : h('span'),
        danach ? h('a', { href: `#/schritt/${danach.nr}`, class: 'schrittwechsel-weiter', data: { weiter: true } },
          h('span', { class: 'vorzeile' }, team ? 'Weiter' : `Schritt ${danach.nr}`), h('span', null, team ? danach.werkzeug_name : danach.satz), symbol('pfeil', 18))
          : (erlaubt(sicht, 'exit-score') ? h('a', { href: '#/exit-score', class: 'schrittwechsel-weiter', data: { weiter: true } },
            h('span', { class: 'vorzeile' }, 'Weiter'), h('span', null, 'Exit-Score: gesagt und belegt'), symbol('pfeil', 18))
            : (kaeufer ? h('a', { href: '#/kaeuferbrille', class: 'schrittwechsel-weiter', data: { weiter: true } },
              h('span', { class: 'vorzeile' }, 'Weiter'), h('span', null, 'Käuferbrille: offene Punkte'), symbol('pfeil', 18)) : h('span')))));
    fuege(el, seite);

    if (werkzeug) werkzeug.zeichne(seite.querySelector('[data-werkzeug]'), k);
    this.aktualisiere(el, k, true);
  },

  aktualisiere(el, k, erstesMal) {
    const s = finde(k);
    const stand = el.querySelector('[data-stand]');
    if (stand) zeichneStand(stand, k, s);
    const handgriff = el.querySelector('[data-handgriff]');
    if (handgriff) zeichneHandgriff(handgriff, k, s);
    const werkzeug = WERKZEUGE[s.werkzeug];
    const feld = el.querySelector('[data-werkzeug]:not([data-werkzeug-gesperrt])');
    if (!erstesMal && werkzeug && feld) (werkzeug.aktualisiere || werkzeug.zeichne).call(werkzeug, feld, k);
  },
};
