// Kontakt in der Demo: dasselbe Formular wie auf der Landingpage. Wer mit
// eigenen Zahlen gerechnet hat, kann sein Ergebnis mitsenden.
import { h, fuege } from '../dom.js';
import { kontaktformular } from '../kontaktformular.js';
import { ergebnisFuerKontakt } from '../pruefung.js';

export const kontakt = {
  titel: () => 'Kontakt',

  zeichne(el, k) {
    fuege(el, h('div', { class: 'seite seite-schmal' },
      h('header', { class: 'seitenkopf' },
        h('p', { class: 'vorzeile' }, 'Kontakt'),
        h('h1', null, 'Sprechen wir über Ihr Unternehmen.'),
        h('p', { class: 'einleitung' }, 'Wir stellen die Software bereit. Mit ihr und der Meisterwerk-Formel machen wir Ihr Unternehmen verkaufsfertig. Im ersten Gespräch klären wir, wo Sie stehen und welcher Schritt zuerst kommt.')),
      kontaktformular({ herkunft: 'demo', ergebnis: () => ergebnisFuerKontakt(k.zustand, k.lage, k.stamm) })));
  },

  // Die Eingaben bleiben stehen, wenn sich der Zustand der Demo ändert.
  aktualisiere() {},
};
