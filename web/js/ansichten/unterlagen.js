// Unterlagen-Check: was ein Käufer in der Prüfung anfordert. Der Inhaber hakt
// ab, was griffbereit ist, und sieht, was noch fehlt.
import { h, fuege } from '../dom.js';
import { zahl, prozent } from '../format.js';
import { kennzahl, knopf, verweis, zaehle } from '../bausteine.js';
import { unterlagenVon, unterlagenstand } from '../kern/alltag.js';

function fuelle(el, k) {
  const stand = unterlagenstand(k.stamm.unterlagen, unterlagenVon(k.zustand, k.stamm, k.lage.modus));
  el.querySelector('h1').textContent = stand.vorhanden === stand.gesamt
    ? `Alle ${zahl(stand.gesamt)} Unterlagen liegen bereit.`
    : `${zahl(stand.vorhanden)} von ${zahl(stand.gesamt)} Unterlagen liegen bereit.`;
  zaehle(el.querySelector('[data-wert="unterlagen-da"]'), stand.vorhanden);
  zaehle(el.querySelector('[data-wert="unterlagen-fehlen"]'), stand.gesamt - stand.vorhanden);
  el.querySelector('[data-wert="unterlagen-anteil"]').textContent = prozent(Math.round(100 * stand.vorhanden / stand.gesamt));
  for (const gruppe of stand.gruppen) {
    el.querySelector(`[data-unterlagen-gruppe="${gruppe.id}"] [data-gruppenstand]`).textContent = `${zahl(gruppe.vorhanden)} von ${zahl(gruppe.gesamt)} liegen bereit`;
    for (const u of gruppe.unterlagen) {
      const feld = el.querySelector(`input[data-unterlage="${u.id}"]`);
      if (feld.checked !== u.da) feld.checked = u.da;
      feld.closest('[data-eintrag]').toggleAttribute('data-da', u.da);
    }
  }
}

function zeichne(el, k) {
  const schalte = (id, an) => k.speicher.aendere(z => {
    const liste = [...unterlagenVon(z, k.stamm, k.lage.modus)];
    const stelle = liste.indexOf(id);
    if (an && stelle < 0) liste.push(id);
    if (!an && stelle >= 0) liste.splice(stelle, 1);
    z.alltag.unterlagen[k.lage.modus] = liste;
  });

  fuege(el, h('div', { class: 'seite', data: { unterlagen: true } },
    h('header', { class: 'seitenkopf' },
      h('p', { class: 'vorzeile' }, 'Übergabe · Unterlagen-Check'),
      h('h1', null),
      h('p', { class: 'einleitung' }, 'Diese Unterlagen fordert ein Käufer in der Prüfung an. Haken Sie ab, was griffbereit ist. Was fehlt, besorgen Sie jetzt in Ruhe, nicht später unter Zeitdruck.')),

    h('dl', { class: 'kennzahlen kennzahlen-drei' },
      kennzahl({ name: 'Liegen bereit', wert: '', einheit: `von ${zahl(k.stamm.unterlagen.gruppen.reduce((s, g) => s + g.unterlagen.length, 0))}`, zusatz: 'griffbereit', wertName: 'unterlagen-da' }),
      kennzahl({ name: 'Fehlen noch', wert: '', einheit: 'Unterlagen', zusatz: 'Ziel: 0', wertName: 'unterlagen-fehlen' }),
      kennzahl({ name: 'Bereit', wert: '', einheit: '', zusatz: 'der Liste', wertName: 'unterlagen-anteil' })),

    k.stamm.unterlagen.gruppen.map(gruppe => h('section', { class: 'abschnitt', data: { 'unterlagen-gruppe': gruppe.id }, 'aria-labelledby': `unterlagen-${gruppe.id}` },
      h('div', { class: 'abschnitt-kopf' }, h('h2', { id: `unterlagen-${gruppe.id}` }, gruppe.name), h('p', { class: 'leise', data: { gruppenstand: true } })),
      h('ul', { class: 'eintraege' }, gruppe.unterlagen.map(u => h('li', { class: 'eintrag', data: { eintrag: u.id } },
        h('label', { class: 'wahl' },
          h('input', { type: 'checkbox', data: { unterlage: u.id }, onchange: ereignis => schalte(u.id, ereignis.target.checked) }),
          h('span', { class: 'wahl-kasten', 'aria-hidden': 'true' }),
          h('span', { class: 'wahl-text' }, u.name)),
        h('p', { class: 'eintrag-text leise' }, u.warum)))))),

    h('p', { class: 'fussnote' }, 'Die Liste nennt, was üblich ist. Sie ist kein Rechtsrat und nicht für jeden Fall vollständig. Ihr Steuerberater oder Anwalt ergänzt sie.'),
    h('div', { class: 'knopfzeile' },
      knopf('Liste drucken', { data: { aktion: 'drucken' }, onclick: () => window.print() }, 'primary'),
      verweis('Zur Übergabemappe', 'uebergabemappe'))));
  fuelle(el, k);
}

export const unterlagenCheck = {
  titel: () => 'Unterlagen-Check',
  zeichne,
  aktualisiere(el, k) { fuelle(el, k); },
};
