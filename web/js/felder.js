// Eingabefelder, die mehrere Bildschirme brauchen: ein Zahlfeld mit Einheit,
// Hilfe und Fehlermeldung, und die Wahl von Monat und Jahr.
import { h } from './dom.js';
import { leseZahl } from './eingabe.js';

// Meldet am Feld, wenn die Eingabe keine brauchbare Zahl ist. Erst beim Verlassen.
function pruefeFeld(feld, gueltig, text) {
  const hinweis = feld.closest('.field').querySelector('.feldfehler');
  const falsch = feld.value.trim() !== '' && !gueltig(leseZahl(feld.value));
  feld.setAttribute('aria-invalid', falsch ? 'true' : 'false');
  hinweis.textContent = falsch ? text : '';
  hinweis.hidden = !falsch;
}

export function zahlfeld({ id, name, attribut, hilfe, einheit, beiEingabe, gueltig, fehlertext }) {
  const eingabe = h('input', { class: 'input', id, type: 'text', inputmode: 'decimal', autocomplete: 'off', data: attribut, 'aria-describedby': `${id}-hilfe ${id}-fehler`,
    oninput: ereignis => { beiEingabe(leseZahl(ereignis.target.value)); if (ereignis.target.getAttribute('aria-invalid') === 'true') pruefeFeld(ereignis.target, gueltig, fehlertext); },
    onblur: ereignis => pruefeFeld(ereignis.target, gueltig, fehlertext) });
  return h('div', { class: 'field' },
    h('label', { for: id }, name),
    h('div', { class: 'feld-mit-einheit' }, eingabe, h('span', { 'aria-hidden': 'true' }, einheit)),
    h('p', { class: 'feldhilfe', id: `${id}-hilfe` }, hilfe),
    h('p', { class: 'feldfehler', id: `${id}-fehler`, role: 'alert', hidden: true }));
}

const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const teile = wert => { const m = typeof wert === 'string' && /^(\d{4})-(\d{2})$/.exec(wert); return m ? [m[1], m[2]] : ['', '']; };

// Monat und Jahr als zwei Auswahlfelder. Ein Monatsfeld des Browsers gibt es
// nicht überall. beiAenderung bekommt "JJJJ-MM" oder '' (kein Termin).
export function monatswahl({ id, titel, hilfe, wert, beiAenderung }) {
  const jahr0 = new Date().getFullYear();
  const [jahr, monat] = teile(wert);
  const jahre = Array.from({ length: 16 }, (_, i) => String(jahr0 + i));
  if (jahr && !jahre.includes(jahr)) jahre.unshift(jahr);
  const wahl = (name, beschriftung, leer, optionen, gewaehlt) => h('label', { class: 'monatswahl-feld' },
    h('span', { class: 'sr-only' }, beschriftung),
    h('select', { class: 'input', data: { eingabe: `${id}-${name}`, fokus: `${id}-${name}` },
      onchange: () => {
        const m = gruppe.querySelector(`[data-eingabe="${id}-monat"]`).value;
        const j = gruppe.querySelector(`[data-eingabe="${id}-jahr"]`).value;
        beiAenderung(m && j ? `${j}-${m}` : '');
      } },
      h('option', { value: '' }, leer),
      optionen.map(([w, text]) => h('option', { value: w, selected: w === gewaehlt }, text))));
  const gruppe = h('fieldset', { class: 'monatswahl', data: { monatswahl: id } },
    h('legend', null, titel),
    h('div', { class: 'monatswahl-felder' },
      wahl('monat', 'Monat', 'Monat', MONATE.map((name, i) => [String(i + 1).padStart(2, '0'), name]), monat),
      wahl('jahr', 'Jahr', 'Jahr', jahre.map(j => [j, j]), jahr)),
    hilfe ? h('p', { class: 'feldhilfe' }, hilfe) : null);
  return gruppe;
}

// Gleicht die Auswahl an den Stand an. Ein Feld, in dem der Besucher gerade
// wählt, und eine halbe Auswahl bleiben stehen.
export function setzeMonatswahl(gruppe, wert) {
  const [jahr, monat] = teile(wert);
  if (!jahr) return;
  for (const [name, soll] of [['monat', monat], ['jahr', jahr]]) {
    const feld = gruppe.querySelector(`[data-eingabe$="-${name}"]`);
    if (document.activeElement === feld || feld.value === soll) continue;
    if (![...feld.options].some(o => o.value === soll)) feld.add(new Option(soll, soll));
    feld.value = soll;
  }
}
