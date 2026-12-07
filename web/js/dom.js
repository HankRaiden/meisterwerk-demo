// Kleine Hilfe zum Bauen von Elementen. Text kommt immer als Textknoten in
// die Seite, nie als HTML. So kann keine Eingabe Markup einschleusen.

const SVG_NS = 'http://www.w3.org/2000/svg';

function fuelle(el, eigenschaften, kinder) {
  for (const [name, wert] of Object.entries(eigenschaften || {})) {
    if (wert === null || wert === undefined || wert === false) continue;
    if (name === 'class') el.setAttribute('class', wert);
    else if (name === 'data') for (const [k, v] of Object.entries(wert)) { if (v !== null && v !== undefined && v !== false) el.setAttribute(`data-${k}`, v === true ? '' : String(v)); }
    else if (name === 'aria') for (const [k, v] of Object.entries(wert)) { if (v !== null && v !== undefined) el.setAttribute(`aria-${k}`, String(v)); }
    else if (name === 'stil') for (const [k, v] of Object.entries(wert)) el.style.setProperty(k, String(v));
    else if (name.startsWith('on') && typeof wert === 'function') el.addEventListener(name.slice(2), wert);
    else if (wert === true) el.setAttribute(name, '');
    else el.setAttribute(name, String(wert));
  }
  haengeAn(el, kinder);
  return el;
}

function haengeAn(el, kinder) {
  for (const kind of kinder) {
    if (kind === null || kind === undefined || kind === false || kind === '') continue;
    if (Array.isArray(kind)) haengeAn(el, kind);
    else if (kind instanceof Node) el.appendChild(kind);
    else el.appendChild(document.createTextNode(String(kind)));
  }
}

// h('p', { class: 'hinweis' }, 'Text', h('b', null, 'fett'))
export function h(tag, eigenschaften, ...kinder) {
  return fuelle(document.createElement(tag), eigenschaften, kinder);
}

// Wie h(), aber für SVG-Elemente.
export function s(tag, eigenschaften, ...kinder) {
  return fuelle(document.createElementNS(SVG_NS, tag), eigenschaften, kinder);
}

export function leere(el) {
  while (el.firstChild) el.removeChild(el.firstChild);
  return el;
}

// Setzt den Text aller Elemente mit data-wert="<name>" unterhalb von el.
export function setzeWert(el, name, text) {
  for (const ziel of el.querySelectorAll(`[data-wert="${name}"]`)) {
    if (ziel.textContent !== text) ziel.textContent = text;
  }
}
