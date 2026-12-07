// „Was heißt das?“: die Wörter der Demo, je in einem Satz erklärt, mit dem
// Weg zu der Seite, auf der sie vorkommen.
import { h, fuege, leere } from '../dom.js';
import { zahl } from '../format.js';
import { knopf } from '../bausteine.js';
import { sucheWoerter } from '../kern/woerter.js';

function fuelle(el, k, frage) {
  const alle = k.stamm.woerter.woerter;
  const liste = sucheWoerter(alle, frage);
  el.querySelector('[data-woerter-stand]').textContent = frage.trim() === ''
    ? `${zahl(alle.length)} Wörter, nach dem Alphabet`
    : `${liste.length === 1 ? '1 Wort' : `${zahl(liste.length)} Wörter`} von ${zahl(alle.length)}`;
  el.querySelector('[data-aktion="suche-leeren"]').hidden = frage === '';
  const ort = leere(el.querySelector('[data-woerter-liste]'));
  if (!liste.length) {
    fuege(ort, h('p', { class: 'bitte', data: { 'woerter-leer': true } },
      'Kein Wort gefunden. Fehlt Ihnen eine Erklärung? ', h('a', { href: '#/kontakt' }, 'Schreiben Sie uns.')));
    return;
  }
  fuege(ort, h('dl', { class: 'woerter' }, liste.map(w => h('div', { class: 'wort', data: { wort: w.id } },
    h('dt', null, w.wort),
    h('dd', null, h('p', null, w.satz),
      h('a', { class: 'wort-ort', href: `#/${w.route}`, 'aria-label': `${w.wort}: zu sehen unter ${w.ort}` },
        h('span', { class: 'leise', 'aria-hidden': 'true' }, 'Wo sehe ich das?'), h('span', { class: 'wort-ziel' }, w.ort)))))));
}

export const woerterAnsicht = {
  titel: () => 'Was heißt das?',

  zeichne(el, k) {
    const suche = h('input', { class: 'input', id: 'wort-suche', type: 'search', autocomplete: 'off', enterkeyhint: 'search', placeholder: 'zum Beispiel: Abschlag',
      data: { eingabe: 'wort-suche' }, oninput: ereignis => fuelle(el, k, ereignis.target.value) });
    fuege(el, h('div', { class: 'seite', data: { woerter: true } },
      h('header', { class: 'seitenkopf' },
        h('p', { class: 'vorzeile' }, 'Hilfe · Was heißt das?'),
        h('h1', null, 'Jedes Wort in einem Satz erklärt.'),
        h('p', { class: 'einleitung' }, 'Sie müssen kein Fachmann für Unternehmensverkäufe sein. Hier steht, was die Wörter in dieser Software bedeuten und wo Sie sie finden.')),
      h('div', { class: 'wort-suche' },
        h('div', { class: 'field' }, h('label', { for: 'wort-suche' }, 'Wort suchen'), suche),
        knopf('Suche leeren', { class: 'btn-klein', hidden: true, data: { aktion: 'suche-leeren' },
          onclick: () => { suche.value = ''; fuelle(el, k, ''); suche.focus(); } })),
      h('p', { class: 'leise', role: 'status', data: { 'woerter-stand': true } }),
      h('div', { data: { 'woerter-liste': true } })));
    fuelle(el, k, '');
  },

  aktualisiere(el, k) { fuelle(el, k, el.querySelector('[data-eingabe="wort-suche"]').value); },
};
