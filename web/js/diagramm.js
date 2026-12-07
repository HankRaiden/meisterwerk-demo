// Einfache Diagramme aus HTML, CSS und SVG, ohne Bibliothek. Jedes hat eine
// Textalternative mit den Werten.
import { h, s, fuege } from './dom.js';
import { zahl } from './format.js';

// Waagerechte Balken. eintraege: [{name, wert, text?, betont?}]; wert und
// linieBei in derselben Einheit. Die Linie markiert eine Grenze.
export function balken(eintraege, { linieBei = null, linieText = '', einheit = '' } = {}) {
  const hoechst = Math.max(0, ...eintraege.map(e => e.wert), linieBei || 0);
  const skala = hoechst > 0 ? hoechst * 1.12 : 1;
  const text = e => e.text || `${zahl(e.wert, Number.isInteger(e.wert) ? 0 : 1)}${einheit}`;
  const beschreibung = eintraege.map(e => `${e.name} ${text(e)}`).join(', ')
    + (linieBei !== null ? `. Linie bei ${zahl(linieBei)}${einheit}${linieText ? `: ${linieText}` : ''}` : '');

  const el = h('div', { class: 'diagramm-balken', role: 'img', 'aria-label': beschreibung },
    eintraege.map(e => {
      const spur = h('span', { class: 'diagramm-spur' }, h('span', { class: `diagramm-fuellung${e.betont ? ' diagramm-betont' : ''}` }));
      spur.firstChild.style.setProperty('--anteil', String(Math.max(0, e.wert) / skala));
      return h('div', { class: 'diagramm-zeile', 'aria-hidden': 'true' },
        h('span', { class: 'diagramm-name' }, e.name), spur, h('span', { class: 'diagramm-wert ziffern' }, text(e)));
    }));
  if (linieBei !== null) {
    const linie = h('span', { class: 'diagramm-linie', 'aria-hidden': 'true' }, h('span', null, linieText || `${zahl(linieBei)}${einheit}`));
    linie.style.setProperty('--stelle', String(linieBei / skala));
    fuege(el, linie);
  }
  return el;
}

// Kleiner Verlauf als Linie. Der letzte Wert ist als Punkt markiert.
export function verlauf(werte, { format = zahl, name = 'Verlauf' } = {}) {
  const B = 120, H = 36, RAND = 4;
  const gueltig = werte.filter(Number.isFinite);
  const min = Math.min(...gueltig), max = Math.max(...gueltig);
  const spanne = max - min || 1;
  const punkte = werte.map((w, i) => [
    RAND + (werte.length > 1 ? i / (werte.length - 1) : 0.5) * (B - RAND * 2),
    H - RAND - ((w - min) / spanne) * (H - RAND * 2)]);
  const letzter = punkte[punkte.length - 1];
  return s('svg', { class: 'verlauf', viewBox: `0 0 ${B} ${H}`, role: 'img', preserveAspectRatio: 'none',
    'aria-label': `${name} über ${werte.length} Monate: von ${format(werte[0])} bis ${format(werte[werte.length - 1])}, niedrigster Wert ${format(min)}, höchster ${format(max)}` },
    s('polyline', { points: punkte.map(p => p.map(x => x.toFixed(1)).join(',')).join(' ') }),
    s('circle', { cx: letzter[0].toFixed(1), cy: letzter[1].toFixed(1), r: 2.6 }));
}
