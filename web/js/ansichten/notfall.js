// Notfallkoffer: zwölf Dinge, die bereitliegen müssen, wenn der Inhaber morgen
// ausfällt. Abhaken, eintragen, wo der Koffer liegt, Inhaltsverzeichnis drucken.
import { h, fuege } from '../dom.js';
import { zahl } from '../format.js';
import { kennzahl, knopf, verweis, zaehle } from '../bausteine.js';
import { notfallVon, notfallstand } from '../kern/werk.js';

function fuelle(el, k) {
  const stand = notfallstand(k.stamm.werk.notfall, notfallVon(k.zustand, k.stamm, k.lage.modus));
  el.querySelector('h1').textContent = stand.bereit ? 'Ihr Notfallkoffer ist gepackt.'
    : stand.vorhanden === stand.gesamt ? `Alle ${zahl(stand.gesamt)} Dinge liegen bereit. Es fehlt noch der Ort.`
      : `${zahl(stand.vorhanden)} von ${zahl(stand.gesamt)} Dingen liegen im Notfallkoffer.`;
  zaehle(el.querySelector('[data-wert="notfall-da"]'), stand.vorhanden);
  zaehle(el.querySelector('[data-wert="notfall-fehlen"]'), stand.gesamt - stand.vorhanden);
  el.querySelector('[data-wert="notfall-ort"]').textContent = stand.ort || 'noch nicht eingetragen';
  el.querySelector('[data-wert="notfall-wer"]').textContent = stand.wer ? `Davon weiß: ${stand.wer}` : 'Wer weiß davon?';
  for (const [name, wert] of [['notfall-ort', stand.ort], ['notfall-wer', stand.wer]]) {
    const feld = el.querySelector(`[data-eingabe="${name}"]`);
    if (feld !== el.ownerDocument.activeElement && feld.value !== wert) feld.value = wert;
  }
  for (const gruppe of stand.gruppen) {
    el.querySelector(`[data-notfall-gruppe="${gruppe.id}"] [data-gruppenstand]`).textContent = `${zahl(gruppe.vorhanden)} von ${zahl(gruppe.gesamt)} liegen bereit`;
    for (const x of gruppe.dinge) {
      const feld = el.querySelector(`input[data-ding="${x.id}"]`);
      if (feld.checked !== x.da) feld.checked = x.da;
      feld.closest('[data-eintrag]').toggleAttribute('data-da', x.da);
    }
  }
}

function zeichne(el, k) {
  const aendere = fn => k.speicher.aendere(z => {
    const wert = notfallVon(z, k.stamm, k.lage.modus);
    fn(wert);
    z.werk.notfall[k.lage.modus] = wert;
  });
  const schalte = (id, an) => aendere(w => { w.da = an ? [...w.da, id] : w.da.filter(x => x !== id); });
  const textfeld = (name, schluessel, etikett, beispiel) => h('div', { class: 'field' },
    h('label', { for: name }, etikett),
    h('input', { class: 'input', id: name, type: 'text', maxlength: 80, autocomplete: 'off', placeholder: beispiel, data: { eingabe: name },
      onchange: ereignis => aendere(w => { w[schluessel] = ereignis.target.value.trim(); }) }));
  const daten = k.stamm.werk.notfall;

  fuege(el, h('div', { class: 'seite', data: { notfall: true } },
    h('header', { class: 'seitenkopf' },
      h('p', { class: 'vorzeile' }, 'Für den Betrieb · Notfallkoffer'),
      h('h1', null),
      h('p', { class: 'einleitung' }, 'Ein Unfall, eine Krankheit: Dann muss Ihr Betrieb am nächsten Morgen weiterlaufen. Diese zwölf Dinge gehören an einen Ort, den zwei Menschen kennen. Das nützt Ihnen heute, ob Sie verkaufen oder nicht.')),

    h('dl', { class: 'kennzahlen kennzahlen-drei' },
      kennzahl({ name: 'Liegen bereit', wert: '', einheit: `von ${zahl(daten.gruppen.reduce((s, g) => s + g.dinge.length, 0))}`, zusatz: 'im Koffer', wertName: 'notfall-da' }),
      kennzahl({ name: 'Fehlen noch', wert: '', einheit: 'Dinge', zusatz: 'Ziel: 0', wertName: 'notfall-fehlen' }),
      h('div', { class: 'kennzahl' }, h('dt', { class: 'kennzahl-name' }, 'Der Koffer liegt'),
        h('dd', { class: 'kennzahl-text', data: { wert: 'notfall-ort' } }),
        h('dd', { class: 'kennzahl-zusatz', data: { wert: 'notfall-wer' } }))),

    daten.gruppen.map(gruppe => h('section', { class: 'abschnitt', data: { 'notfall-gruppe': gruppe.id }, 'aria-labelledby': `notfall-${gruppe.id}` },
      h('div', { class: 'abschnitt-kopf' }, h('h2', { id: `notfall-${gruppe.id}` }, gruppe.name), h('p', { class: 'leise', data: { gruppenstand: true } })),
      h('ul', { class: 'eintraege' }, gruppe.dinge.map(x => h('li', { class: 'eintrag', data: { eintrag: x.id } },
        h('label', { class: 'wahl' },
          h('input', { type: 'checkbox', data: { ding: x.id }, onchange: ereignis => schalte(x.id, ereignis.target.checked) }),
          h('span', { class: 'wahl-kasten', 'aria-hidden': 'true' }),
          h('span', { class: 'wahl-text' }, x.name)),
        h('p', { class: 'eintrag-text leise' }, x.warum)))))),

    h('section', { class: 'abschnitt', 'aria-labelledby': 'notfall-wo' },
      h('div', { class: 'abschnitt-kopf' }, h('h2', { id: 'notfall-wo' }, 'Wo liegt der Koffer?')),
      h('div', { class: 'feldpaar' },
        textfeld('notfall-ort', 'ort', 'Ort', 'zum Beispiel: Tresor im Büro'),
        textfeld('notfall-wer', 'wer', 'Wer weiß davon? Am besten zwei Menschen.', 'zum Beispiel: Ehepartner und Kaufmännische Leitung'))),

    h('p', { class: 'fussnote' }, 'Die Liste nennt, was üblich ist. Sie ist kein Rechtsrat. Vollmachten und Testament besprechen Sie mit Notar oder Anwalt. Passwörter gehören nicht in diese Software.'),
    h('div', { class: 'knopfzeile' },
      knopf('Inhaltsverzeichnis drucken', { data: { aktion: 'drucken' }, onclick: () => window.print() }, 'primary'),
      verweis('Zum Ausfall-Test', 'ausfall'))));
  fuelle(el, k);
}

export const notfallkoffer = {
  titel: () => 'Notfallkoffer',
  zeichne,
  aktualisiere(el, k) { fuelle(el, k); },
};
