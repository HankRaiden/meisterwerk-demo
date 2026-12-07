// Übergang beim ersten Öffnen der Demo im Tab: Die vier Felder des Zeichens
// wandern nach außen und geben die Software frei. Höchstens 1,2 Sekunden.
import { h, fuege } from './dom.js';

const SCHLUESSEL = 'mw:offen';

// Gibt true zurück, wenn die Demo in diesem Tab zum ersten Mal öffnet.
export function spieleUebergang() {
  try {
    if (window.sessionStorage.getItem(SCHLUESSEL)) return false;
    window.sessionStorage.setItem(SCHLUESSEL, '1');
  } catch { /* ohne Speicher: jedes Mal */ }
  const ruhig = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const blende = h('div', { class: 'uebergang', 'aria-hidden': 'true', data: { uebergang: true } },
    h('span', { class: 'ue-feld ue-1' }), h('span', { class: 'ue-feld ue-2' }),
    h('span', { class: 'ue-feld ue-3' }), h('span', { class: 'ue-feld ue-4' }), h('span', { class: 'ue-mitte' }));
  fuege(document.body, blende);
  setTimeout(() => blende.remove(), ruhig ? 220 : 1100);
  return true;
}
