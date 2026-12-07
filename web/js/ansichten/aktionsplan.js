// Aktionsplan: Ausschlussgründe zuerst, dann klären, dann Maßnahmen nach Rang
// auf 30, 90 und 180 Tage. Abhaken ist der eine Moment der Demo: Score, Euro
// und Stunden bewegen sich im mitlaufenden Streifen.
import { h, fuege } from '../dom.js';
import { zahl, euro, punktzahl } from '../format.js';
import { kennzeichen, zaehle } from '../bausteine.js';
import { schrittZuMessgroesse, aufwandText } from './gemeinsam.js';

const ABSCHNITTE = [
  ['tage_30', 'In 30 Tagen'], ['tage_90', 'In 90 Tagen'], ['tage_180', 'In 180 Tagen'], ['spaeter', 'Später'],
];
const summePunkte = lage => lage.ergebnis.messgroessen.reduce((s, m) => s + m.punkte, 0);

function fuelle(el, k) {
  const { lage } = k;
  const e = lage.ergebnis;
  el.querySelector('h1').textContent = lage.plan.prognose_score > lage.ergebnisBasis.score
    ? `Der Plan hebt den Score von ${zahl(lage.ergebnisBasis.score)} auf ${zahl(lage.plan.prognose_vorsichtig)} bis ${zahl(lage.plan.prognose_score)} Punkte.`
    : 'Der Plan ist abgearbeitet.';

  const streifen = el.querySelector('[data-streifen]');
  zaehle(streifen.querySelector('[data-wert="score"]'), e.score);
  zaehle(streifen.querySelector('[data-wert="score-belegt"]'), e.score_belegt);
  const abschlag = streifen.querySelector('[data-wert="abschlag-euro"]');
  if (lage.preis) zaehle(abschlag, lage.preis.abschlagEuro, euro); else { abschlag.textContent = '–'; delete abschlag.dataset.zahl; }
  streifen.querySelector('[data-abschlag-zusatz]').textContent = lage.preis ? 'Abschlag heute' : 'Abschlag: Angaben fehlen';
  const stunden = streifen.querySelector('[data-stunden-feld]');
  stunden.hidden = !lage.stunden;
  if (lage.stunden) zaehle(streifen.querySelector('[data-wert="stunden"]'), lage.stunden.jetzt, n => zahl(n, Number.isInteger(n) ? 0 : 1));

  for (const feld of el.querySelectorAll('input[data-massnahme]')) {
    const erledigt = lage.erledigt.includes(feld.dataset.massnahme);
    if (feld.checked !== erledigt) feld.checked = erledigt;
    feld.closest('[data-eintrag]').toggleAttribute('data-erledigt', erledigt);
  }
  const anzahl = el.querySelectorAll('input[data-massnahme]').length;
  const fertig = [...el.querySelectorAll('input[data-massnahme]')].filter(f => f.checked).length;
  el.querySelector('[data-fortschritt]').textContent = anzahl ? `${zahl(fertig)} von ${zahl(anzahl)} Maßnahmen erledigt` : '';
}

function massnahme(r, k) {
  const m = r.massnahme;
  const schritt = schrittZuMessgroesse(k.stamm, m.messgroesse);
  return h('li', { class: 'eintrag', data: { eintrag: m.id } },
    h('label', { class: 'wahl' },
      h('input', { type: 'checkbox', data: { massnahme: m.id },
        onchange: ereignis => {
          const an = ereignis.target.checked;
          const vorher = { punkte: summePunkte(k.lage), abschlag: k.lage.preis ? k.lage.preis.abschlagEuro : null };
          k.speicher.aendere(z => {
            const liste = z.erledigt[k.lage.modus];
            const stelle = liste.indexOf(m.id);
            if (an && stelle < 0) liste.push(m.id);
            if (!an && stelle >= 0) liste.splice(stelle, 1);
          });
          if (!an) return;
          const gewinn = summePunkte(k.lage) - vorher.punkte;
          const weniger = vorher.abschlag !== null && k.lage.preis ? vorher.abschlag - k.lage.preis.abschlagEuro : 0;
          k.melde(`Erledigt: +${punktzahl(gewinn)} Punkte, jetzt belegt.${weniger > 0 ? ` Der Abschlag sinkt um ${euro(weniger)}.` : ''}`);
        } }),
      h('span', { class: 'wahl-kasten', 'aria-hidden': 'true' }),
      h('span', { class: 'wahl-text' }, m.titel)),
    h('p', { class: 'eintrag-meta' },
      h('a', { href: `#/schritt/${schritt.nr}` }, `Schritt ${schritt.nr}`), ` · ${aufwandText(m.aufwand_tage)} · +${punktzahl(r.punktgewinn)} Punkte`),
    h('p', { class: 'eintrag-text' }, m.beschreibung),
    m.ki_hebel ? h('p', { class: 'eintrag-text leise' }, h('span', { class: 'vorzeile' }, 'Wo KI hilft'), ` ${m.ki_hebel}`) : null);
}

export const aktionsplan = {
  titel: () => 'Aktionsplan',

  zeichne(el, k) {
    const { lage } = k;
    const { plan } = lage;
    const tage = liste => liste.reduce((s, r) => s + r.aufwand_mitte, 0);

    fuege(el, h('div', { class: 'seite' },
      h('header', { class: 'seitenkopf' },
        h('p', { class: 'vorzeile' }, 'Verkaufsreife · Aktionsplan'),
        h('h1', null),
        h('p', { class: 'einleitung' }, 'Die Reihenfolge ist gerechnet: Was bringt die meisten Punkte je Arbeitstag? Die Spanne zeigt vorn die halbe Wirkung aller Maßnahmen, hinten die volle. Haken Sie ab, was erledigt ist.')),

      h('div', { class: 'streifen', data: { streifen: true, tour: 'plan' }, role: 'group', 'aria-label': 'Stand, der mitläuft' },
        h('div', null, h('span', { class: 'streifen-name' }, 'Score'), h('span', { class: 'streifen-zahl ziffern', data: { wert: 'score' } })),
        h('div', null, h('span', { class: 'streifen-name' }, 'belegt'), h('span', { class: 'streifen-zahl ziffern', data: { wert: 'score-belegt' } })),
        h('div', { class: 'streifen-breit' }, h('span', { class: 'streifen-name', data: { 'abschlag-zusatz': true } }), h('span', { class: 'streifen-zahl ziffern', data: { wert: 'abschlag-euro' } })),
        h('div', { data: { 'stunden-feld': true } }, h('span', { class: 'streifen-name' }, 'Ihre Std. je Woche'), h('span', { class: 'streifen-zahl ziffern', data: { wert: 'stunden' } }))),

      plan.sofort.length ? h('section', { class: 'abschnitt abschnitt-warnung', data: { abschnitt: 'sofort' } },
        h('div', { class: 'abschnitt-kopf' }, h('h2', null, 'Sofort'), h('p', { class: 'leise' }, 'Ausschlussgründe gehen vor. An ihnen kann ein Verkauf ganz scheitern.')),
        h('ul', { class: 'eintraege' }, plan.sofort.map(p => h('li', { class: 'eintrag', data: { eintrag: p.id } },
          h('div', { class: 'eintrag-kopf' }, h('strong', null, p.name), kennzeichen('treffer')),
          h('p', { class: 'eintrag-text' }, p.erste_schritte),
          h('p', { class: 'eintrag-meta' }, h('a', { href: '#/kaeuferbrille' }, 'In der Käuferbrille ansehen')))))) : null,

      plan.klaeren.length ? h('section', { class: 'abschnitt', data: { abschnitt: 'klaeren' } },
        h('div', { class: 'abschnitt-kopf' }, h('h2', null, 'Klären'), h('p', { class: 'leise' }, 'Hier fehlt noch eine Antwort. Erst klären, dann handeln.')),
        h('ul', { class: 'eintraege' }, plan.klaeren.map(p => h('li', { class: 'eintrag', data: { eintrag: p.id } },
          h('div', { class: 'eintrag-kopf' }, h('strong', null, p.name), kennzeichen('ungeklaert')),
          h('p', { class: 'eintrag-text' }, p.frage),
          h('p', { class: 'eintrag-meta' }, p.art === 'kaeuferbrille'
            ? h('a', { href: '#/kaeuferbrille' }, 'In der Käuferbrille beantworten')
            : h('a', { href: '#/meine-zahlen' }, 'Wert nachtragen')))))) : null,

      ABSCHNITTE.map(([id, name]) => (plan[id].length ? h('section', { class: 'abschnitt', data: { abschnitt: id } },
        h('div', { class: 'abschnitt-kopf' }, h('h2', null, name),
          h('p', { class: 'leise' }, `${zahl(plan[id].length)} ${plan[id].length === 1 ? 'Maßnahme' : 'Maßnahmen'} · rund ${zahl(Math.round(tage(plan[id])))} Arbeitstage`)),
        h('ul', { class: 'eintraege' }, plan[id].map(r => massnahme(r, k)))) : null)),

      plan.hinweis ? h('p', { class: 'einleitung' }, plan.hinweis) : null,
      h('p', { class: 'leise', data: { fortschritt: true }, 'aria-live': 'polite' }),
      h('p', { class: 'fussnote' }, 'Wirkung und Aufwand der Maßnahmen sind Erfahrungswerte, keine Messungen. Erledigte Maßnahmen zählen als belegt, weil sie ihren Beleg im System hinterlassen.'),
      h('div', { class: 'knopfzeile' },
        h('a', { class: 'btn btn-primary', href: '#/preishebel' }, 'Was das in Euro heißt'),
        h('a', { class: 'btn btn-secondary', href: '#/fahrplan' }, 'Fahrplan'))));
    fuelle(el, k);
  },

  aktualisiere(el, k) { fuelle(el, k); },
};
