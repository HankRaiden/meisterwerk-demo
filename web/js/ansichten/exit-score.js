// Exit-Score: gesagt und davon belegt, sechs Messgrößen mit Beleg und ein
// Was-wäre-wenn, das getrennt vom echten Stand rechnet.
import { h, fuege } from '../dom.js';
import { zahl, punktzahl } from '../format.js';
import { balken, setzeBalken, kennzeichen, zaehle, rahmen, knopf } from '../bausteine.js';
import { berechne } from '../kern/score.js';
import { schrittZuMessgroesse, wertText, belegtSatz } from './gemeinsam.js';
import { belegText } from '../kern/ableitung.js';

// Bereich der Regler je Einheit.
const reglerMax = m => (m.einheit === 'arbeitstage' ? Math.max(15, m.voll_bei) : 100);

// Der Probestand: der echte Stand, überschrieben mit den Reglern.
function probe(k) {
  const wahl = k.zustand.wasWaereWenn || {};
  const messwerte = {};
  for (const zeile of k.lage.ergebnis.messgroessen) {
    const eigen = Object.hasOwn(wahl, zeile.id) && Number.isFinite(wahl[zeile.id]);
    const wert = eigen ? wahl[zeile.id] : zeile.wert;
    messwerte[zeile.id] = { wert, status: wert === null ? 'unbekannt' : 'eigenangabe' };
  }
  return { ergebnis: berechne({ messwerte }, k.stamm.formel), messwerte };
}

// Skala von 0 bis 100 mit den vier Stufen und zwei Marken.
function skala(formel) {
  let von = 0;
  const stufen = formel.stufen.map(stufe => {
    const teil = h('span', { class: 'skala-stufe' }, h('span', null, stufe.name));
    teil.style.setProperty('--breite', String((stufe.bis - von) / 100));
    von = stufe.bis;
    return teil;
  });
  return h('div', { class: 'skala', 'aria-hidden': 'true' },
    h('div', { class: 'skala-spur' }, stufen),
    h('span', { class: 'skala-marke skala-gesagt', data: { marke: 'gesagt' } }, h('span', null, 'gesagt')),
    h('span', { class: 'skala-marke skala-belegt', data: { marke: 'belegt' } }, h('span', null, 'belegt')));
}

function fuelle(el, k) {
  const { lage, stamm } = k;
  const e = lage.ergebnis;
  const eigen = lage.modus === 'eigen';

  el.querySelector('h1').textContent = eigen
    ? `Sie sagen ${zahl(e.score)} von 100 Punkten. ${belegtSatz(e.score_belegt)}`
    : `Gesagt sind ${zahl(e.score)} von 100 Punkten. Belegt sind ${zahl(e.score_belegt)}.`;
  zaehle(el.querySelector('[data-wert="score"]'), e.score);
  zaehle(el.querySelector('[data-wert="score-belegt"]'), e.score_belegt);
  el.querySelector('[data-wert="stufe"]').textContent = e.stufe;
  el.querySelector('[data-wert="stufe-belegt"]').textContent = e.stufe_belegt;
  el.querySelector('[data-marke="gesagt"]').style.setProperty('--stelle', String(e.score / 100));
  el.querySelector('[data-marke="belegt"]').style.setProperty('--stelle', String(e.score_belegt / 100));

  for (const zeile of e.messgroessen) {
    const feld = el.querySelector(`[data-messgroesse="${zeile.id}"]`);
    const belegt = zeile.status === 'belegt';
    const beleg = zeile.belege[0];
    feld.querySelector('[data-wertfeld]').textContent = wertText(zeile);
    feld.querySelector('[data-punkte]').textContent = `${punktzahl(zeile.punkte)} von ${zahl(zeile.gewicht)}`;
    setzeBalken(feld.querySelector('.balken'), zeile.punkte / zeile.gewicht, zeile.punkte_belegt / zeile.gewicht,
      `${punktzahl(zeile.punkte)} von ${zahl(zeile.gewicht)} Punkten, davon ${punktzahl(zeile.punkte_belegt)} belegt`);
    const marke = feld.querySelector('[data-kennzeichen-feld]');
    marke.replaceChildren(kennzeichen(zeile.wert === null ? 'unbekannt' : (belegt ? 'belegt' : 'eigenangabe')));
    feld.querySelector('[data-beleg]').textContent = zeile.wert === null ? 'Noch kein Wert.'
      : (belegt && beleg ? belegText(zeile) : 'Noch ohne Beleg.');
  }

  // Was-wäre-wenn.
  const p = probe(k);
  const wahl = k.zustand.wasWaereWenn || {};
  zaehle(el.querySelector('[data-wert="score-probe"]'), p.ergebnis.score);
  const unterschied = p.ergebnis.score - e.score;
  el.querySelector('[data-probe-unterschied]').textContent = unterschied === 0 ? 'wie der heutige Stand'
    : `${unterschied > 0 ? '+' : '−'}${zahl(Math.abs(unterschied))} gegenüber heute · ${p.ergebnis.stufe}`;
  el.querySelector('[data-aktion="zurueck-zum-stand"]').hidden = Object.keys(wahl).length === 0;
  for (const m of stamm.formel.messgroessen) {
    const regler = el.querySelector(`[data-regler="${m.id}"]`);
    const wert = p.messwerte[m.id].wert;
    const soll = String(Math.round(wert === null ? 0 : wert));
    // Der Regler, den der Besucher gerade zieht, bleibt unangetastet.
    if (document.activeElement !== regler && regler.value !== soll) regler.value = soll;
    const zeile = p.ergebnis.messgroessen.find(z => z.id === m.id);
    const text = wert === null ? 'kein Wert' : wertText({ ...zeile, wert });
    regler.setAttribute('aria-valuetext', text);
    el.querySelector(`[data-probe-zeile="${m.id}"] output`).textContent = `${text} · ${punktzahl(zeile.punkte)} von ${zahl(m.gewicht)} Punkten`;
  }
}

export const exitScore = {
  titel: () => 'Exit-Score',

  zeichne(el, k) {
    const { stamm } = k;
    const zeilen = stamm.formel.messgroessen.map(m => {
      const schritt = schrittZuMessgroesse(stamm, m.id);
      return h('li', { class: 'messzeile', data: { messgroesse: m.id } },
        h('div', { class: 'mess-name' },
          h('a', { href: `#/schritt/${schritt.nr}` }, m.name),
          h('span', { class: 'leise' }, `Schritt ${schritt.nr} · ${schritt.kurz}`)),
        h('div', { class: 'mess-wert ziffern', data: { wertfeld: true } }),
        h('div', { class: 'mess-balken' }, balken(0, 0), h('span', { class: 'ziffern leise', data: { punkte: true } })),
        h('div', { class: 'mess-beleg' }, h('span', { data: { 'kennzeichen-feld': true } }), h('span', { class: 'leise', data: { beleg: true } })));
    });

    const regler = stamm.formel.messgroessen.map(m => h('div', { class: 'probezeile', data: { 'probe-zeile': m.id } },
      h('label', { for: `regler-${m.id}` }, m.name),
      h('input', { type: 'range', id: `regler-${m.id}`, min: 0, max: reglerMax(m), step: 1, data: { regler: m.id },
        oninput: ereignis => k.speicher.aendere(z => { z.wasWaereWenn = { ...(z.wasWaereWenn || {}), [m.id]: Number(ereignis.target.value) }; }) }),
      h('output', { for: `regler-${m.id}`, class: 'ziffern leise' })));

    fuege(el, h('div', { class: 'seite' },
      h('header', { class: 'seitenkopf' },
        h('p', { class: 'vorzeile' }, 'Verkaufsreife · Exit-Score'),
        h('h1', null),
        h('p', { class: 'einleitung' }, 'Ein Käufer glaubt, was belegt ist. Darum stehen hier zwei Zahlen: was Sie über Ihr Unternehmen sagen, und was davon mit Unterlagen belegt ist.')),

      h('section', { class: 'zweizahlen', 'aria-label': 'Exit-Score', data: { tour: 'score' } },
        h('div', { class: 'zweizahl' },
          h('span', { class: 'kennzahl-name' }, 'Gesagt'),
          h('span', { class: 'zweizahl-wert' }, h('span', { class: 'kennzahl-zahl', data: { wert: 'score' } }), h('span', { class: 'kennzahl-einheit' }, 'von 100')),
          h('span', { class: 'leise', data: { wert: 'stufe' } })),
        h('div', { class: 'zweizahl' },
          h('span', { class: 'kennzahl-name' }, 'Davon belegt'),
          h('span', { class: 'zweizahl-wert' }, h('span', { class: 'kennzahl-zahl', data: { wert: 'score-belegt' } }), h('span', { class: 'kennzahl-einheit' }, 'von 100')),
          h('span', { class: 'leise', data: { wert: 'stufe-belegt' } })),
        skala(stamm.formel)),

      rahmen({ 'aria-labelledby': 'mess-titel' },
        h('div', { class: 'rahmen-kopf' }, h('h2', { id: 'mess-titel' }, 'Die sechs Messgrößen'),
          h('p', { class: 'legende' }, h('span', { class: 'legende-belegt' }, 'belegt'), h('span', { class: 'legende-gesagt' }, 'nur gesagt'))),
        h('ul', { class: 'messliste' }, zeilen)),

      h('section', { class: 'probe', 'aria-labelledby': 'probe-titel' },
        h('div', { class: 'probe-kopf' },
          h('div', null,
            h('h2', { id: 'probe-titel' }, 'Was wäre, wenn?'),
            h('p', { class: 'leise' }, 'Ziehen Sie die Regler. Der Score rechnet sofort mit. Ihr echter Stand bleibt, wie er ist.')),
          h('div', { class: 'probe-zahl', 'aria-live': 'polite' },
            h('span', { class: 'kennzahl-zahl', data: { wert: 'score-probe' } }),
            h('span', { class: 'leise', data: { 'probe-unterschied': true } }))),
        h('div', { class: 'probe-regler' }, regler),
        knopf('Zurück zum Stand', { data: { aktion: 'zurueck-zum-stand' }, onclick: () => k.speicher.aendere(z => { z.wasWaereWenn = null; }) })),

      h('p', { class: 'fussnote', data: { fussnote: true } },
        'Der Score misst Struktur, nicht Wert. Er sagt nichts darüber, was Ihr Unternehmen wert ist. Gewichte und Zielwerte sind Festlegungen, keine Messungen.'),
      h('div', { class: 'knopfzeile' },
        h('a', { class: 'btn btn-primary', href: '#/kaeuferbrille' }, 'Weiter zur Käuferbrille'),
        h('a', { class: 'btn btn-secondary', href: '#/aktionsplan' }, 'Aktionsplan'))));
    fuelle(el, k);
  },

  aktualisiere(el, k) { fuelle(el, k); },
};
