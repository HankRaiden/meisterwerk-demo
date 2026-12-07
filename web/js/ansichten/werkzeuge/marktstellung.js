// Werkzeug zu Schritt 5: der eine Satz, wofür das Unternehmen steht, und der
// Umsatz nach Leistungsart. Markierte Leistungsarten bilden das Kerngebiet.
import { h, fuege, leere } from '../../dom.js';
import { euro, prozent } from '../../format.js';
import { balken } from '../../diagramm.js';

const LAENGE = 200;
const anteilText = p => prozent(p, Number.isInteger(Math.round(p * 10) / 10) ? 0 : 1);

function werte(k) {
  const { satz, leistungsarten } = k.zustand.beispiel.marktstellung;
  const gesamt = leistungsarten.reduce((s, l) => s + l.umsatz, 0);
  const kern = leistungsarten.filter(l => l.kern).reduce((s, l) => s + l.umsatz, 0);
  return { satz, leistungsarten, gesamt, kern, anteil: gesamt > 0 ? (kern / gesamt) * 100 : 0 };
}

// Füllt, was sich ändert, ohne das Eingabefeld neu zu bauen: So bleiben Fokus
// und Schreibmarke beim Tippen erhalten.
function fuelle(el, k) {
  const w = werte(k);
  const anzeige = el.querySelector('[data-satz-anzeige]');
  const text = w.satz.trim();
  anzeige.textContent = text ? `„${text}“` : 'Noch kein Satz. Wofür steht das Unternehmen?';
  anzeige.classList.toggle('leise', !text);
  el.querySelector('[data-satz-laenge]').textContent = `${w.satz.length} von ${LAENGE} Zeichen`;
  const feld = el.querySelector('textarea[data-satz]');
  if (feld && feld.value !== w.satz) feld.value = w.satz;

  el.querySelector('[data-wert="kerngebiet-anteil"]').textContent = anteilText(w.anteil);
  el.querySelector('[data-kern-summe]').textContent = `des Umsatzes kommen aus dem Kerngebiet: ${euro(w.kern)} von ${euro(w.gesamt)}`;
  for (const l of w.leistungsarten) {
    const zeile = el.querySelector(`[data-leistung="${l.id}"]`);
    const haken = zeile.querySelector('input');
    if (haken) haken.checked = l.kern;
    zeile.toggleAttribute('data-kern', l.kern);
  }
  const diagramm = leere(el.querySelector('[data-leistungs-diagramm]'));
  fuege(diagramm, balken(w.leistungsarten.map(l => ({ name: l.name, wert: Math.round((l.umsatz / w.gesamt) * 1000) / 10, betont: l.kern })), { einheit: ' %' }));
}

function zeichne(el, k) {
  const w = werte(k);
  const darf = k.zustand.sicht !== 'kaeufer';

  fuege(el,
    h('div', { class: 'satzblock' },
      h('p', { class: 'vorzeile' }, 'Wofür das Unternehmen steht'),
      h('p', { class: 'satz-anzeige', data: { 'satz-anzeige': true }, 'aria-live': 'polite' }),
      darf ? h('div', { class: 'field' },
        h('label', { for: 'satz-feld' }, 'Der eine Satz. Schärfen Sie ihn, bis ihn jeder im Unternehmen sagen kann.'),
        h('textarea', { class: 'input', id: 'satz-feld', rows: 2, maxlength: LAENGE, data: { satz: true, fokus: 'satz' }, 'aria-describedby': 'satz-laenge',
          oninput: ereignis => k.speicher.aendere(z => { z.beispiel.marktstellung.satz = ereignis.target.value.slice(0, LAENGE); }) }, w.satz)) : null,
      h('p', { class: 'fussnote', id: 'satz-laenge', data: { 'satz-laenge': true } })),

    h('div', { class: 'unterblock' },
      h('h3', null, 'Umsatz nach Leistungsart'),
      h('div', { class: 'werkzeug-zahlen' },
        h('p', null, h('strong', { class: 'ziffern', data: { wert: 'kerngebiet-anteil' } }), h('span', { data: { 'kern-summe': true } }))),
      darf ? h('p', { class: 'leise' }, 'Markieren Sie, was zum Kerngebiet gehört. Je klarer der Schwerpunkt, desto leichter kann ein Käufer sagen, was er kauft.') : null,
      h('ul', { class: 'zeilenliste leistungen', 'aria-label': 'Leistungsarten' }, w.leistungsarten.map(l => h('li', { class: 'zeile', data: { leistung: l.id } },
        darf ? h('label', { class: 'wahl' },
          h('input', { type: 'checkbox', data: { fokus: `leistung-${l.id}` },
            onchange: ereignis => k.speicher.aendere(z => { z.beispiel.marktstellung.leistungsarten.find(x => x.id === l.id).kern = ereignis.target.checked; }) }),
          h('span', { class: 'wahl-kasten', 'aria-hidden': 'true' }),
          h('span', { class: 'wahl-text' }, l.name))
          : h('span', { class: 'wahl-text' }, l.name),
        h('span', { class: 'ziffern leise' }, euro(l.umsatz))))),
      h('div', { data: { 'leistungs-diagramm': true } }),
      h('p', { class: 'fussnote' }, 'Dunkle Balken gehören zum Kerngebiet.')));
  fuelle(el, k);
}

export const werkzeug = {
  zeichne,
  aktualisiere(el, k) { fuelle(el, k); },
};
