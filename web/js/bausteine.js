// Wiederkehrende Bausteine der Oberfläche: Zeichen, Symbole, Kennzeichen,
// Balken und Zahlen, die kurz hochzählen.
import { h, s } from './dom.js';
import { zahl } from './format.js';

// Das Zeichen: vier Felder um eine Mitte, aus der Formel-Figur abgeleitet.
export function zeichen(groesse = 22) {
  const feld = (x, y) => s('rect', { x, y, width: 8.5, height: 8.5 });
  return s('svg', { class: 'zeichen', viewBox: '0 0 32 32', width: groesse, height: groesse, 'aria-hidden': 'true', focusable: 'false' },
    feld(3.75, 3.75), feld(19.75, 3.75), feld(3.75, 19.75), feld(19.75, 19.75),
    s('rect', { class: 'zeichen-mitte', x: 13, y: 13, width: 6, height: 6 }));
}

export function wortmarke(ziel = '/') {
  return h('a', { class: 'marke', href: ziel, 'aria-label': 'Meisterwerk, zur Startseite' }, zeichen(), h('span', null, 'Meisterwerk'));
}

const PFADE = {
  cockpit: 'M4 16a8 8 0 1 1 16 0 M12 16l4-5',
  formel: 'M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z',
  reife: 'M5 19v-7 M12 19V5 M19 19v-4',
  mappe: 'M7 3h7l4 4v14H7z M14 3v4h4 M10 12h5 M10 16h5',
  mehr: 'M4 7h16 M4 12h16 M4 17h16',
  heute: 'M5 6h14v14H5z M5 10h14 M9 3v4 M15 3v4',
  personen: 'M8.5 11a3 3 0 1 0 0-6a3 3 0 0 0 0 6z M3 19a5.5 5.5 0 0 1 11 0 M16 11a3 3 0 1 0-1-5.8 M17 14.2a5.5 5.5 0 0 1 4 4.8',
  liste: 'M9 6h11 M9 12h11 M9 18h11 M4.5 6h.01 M4.5 12h.01 M4.5 18h.01',
  brille: 'M3 14.5a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0 M14 14.5a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0 M10 14.5h4 M3.2 13.5L5 7 M20.8 13.5L19 7',
  sonne: 'M12 8a4 4 0 1 0 0 8a4 4 0 0 0 0-8z M12 2v2 M12 20v2 M4.9 4.9l1.4 1.4 M17.7 17.7l1.4 1.4 M2 12h2 M20 12h2 M4.9 19.1l1.4-1.4 M17.7 6.3l1.4-1.4',
  mond: 'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z',
  pfeil: 'M5 12h14 M13 6l6 6l-6 6',
  schliessen: 'M6 6l12 12 M18 6L6 18',
  haken: 'M5 12.5l4.5 4.5L19 7.5',
  drucken: 'M7 9V4h10v5 M7 17H4V9h16v8h-3 M7 14h10v6H7z',
};

export function symbol(name, groesse = 20) {
  return s('svg', { class: 'symbol', viewBox: '0 0 24 24', width: groesse, height: groesse, 'aria-hidden': 'true', focusable: 'false' },
    s('path', { d: PFADE[name] || '' }));
}

// Kennzeichen eines Werts: belegt oder nur gesagt.
const KENNZEICHEN = {
  belegt: ['belegt', 'kennzeichen-belegt'],
  eigenangabe: ['nur gesagt', 'kennzeichen-gesagt'],
  unbekannt: ['unbekannt', 'kennzeichen-offen'],
  treffer: ['trifft zu', 'kennzeichen-warnung'],
  ungeklaert: ['ungeklärt', 'kennzeichen-offen'],
  entwarnt: ['trifft nicht zu', 'kennzeichen-belegt'],
  erledigt: ['erledigt', 'kennzeichen-belegt'],
  beispiel: ['Beispiel', 'kennzeichen-offen'],
};

export function kennzeichen(art, text) {
  const [standard, klasse] = KENNZEICHEN[art] || [art, 'kennzeichen-offen'];
  return h('span', { class: `kennzeichen ${klasse}`, data: { kennzeichen: art === 'eigenangabe' ? 'nur-gesagt' : art } }, text || standard);
}

const anteil = x => String(Math.max(0, Math.min(1, Number.isFinite(x) ? x : 0)));

// Balken mit zwei Schichten: gesagt (schraffiert) und davon belegt (voll).
export function balken(gesagt, belegt, beschriftung) {
  const el = h('span', { class: 'balken', role: 'img', 'aria-label': beschriftung || null },
    h('span', { class: 'balken-gesagt' }), h('span', { class: 'balken-belegt' }));
  setzeBalken(el, gesagt, belegt, beschriftung);
  return el;
}

export function setzeBalken(el, gesagt, belegt, beschriftung) {
  el.style.setProperty('--gesagt', anteil(gesagt));
  el.style.setProperty('--belegt', anteil(belegt));
  if (beschriftung) el.setAttribute('aria-label', beschriftung);
}

const ruhig = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const laeufe = new WeakMap();

// Setzt eine Zahl; ändert sie sich, zählt sie kurz vom alten zum neuen Wert.
export function zaehle(el, ziel, format = zahl) {
  const von = Number(el.dataset.zahl);
  el.dataset.zahl = String(ziel);
  cancelAnimationFrame(laeufe.get(el));
  if (!Number.isFinite(ziel) || !Number.isFinite(von) || von === ziel || ruhig()) { el.textContent = format(ziel); return; }
  const beginn = performance.now();
  const DAUER = 420;
  const schritt = jetzt => {
    const t = Math.min(1, (jetzt - beginn) / DAUER);
    const weich = 1 - Math.pow(1 - t, 3);
    el.textContent = format(t === 1 ? ziel : von + (ziel - von) * weich);
    if (t < 1) laeufe.set(el, requestAnimationFrame(schritt));
  };
  laeufe.set(el, requestAnimationFrame(schritt));
}

// Kennzahl: Beschriftung, große Zahl, Zusatzzeile.
export function kennzahl({ name, wert, einheit, zusatz, wertName }) {
  return h('div', { class: 'kennzahl' },
    h('dt', { class: 'kennzahl-name' }, name),
    h('dd', { class: 'kennzahl-wert' },
      h('span', { class: 'kennzahl-zahl', data: { wert: wertName } }, wert),
      // „von 100“ bleibt zusammen; passt es nicht neben die Zahl, rückt es als Ganzes darunter.
      einheit ? h('span', { class: 'kennzahl-einheit' }, einheit.replace(/^von (\d+)$/, 'von\u00A0$1')) : null),
    h('dd', { class: 'kennzahl-zusatz', data: { zusatz: wertName } }, zusatz));
}

// Rahmen mit Passermarken an den Ecken, wie in einer technischen Zeichnung.
export function rahmen(eigenschaften, ...kinder) {
  const klasse = `rahmen blueprint ${(eigenschaften && eigenschaften.class) || ''}`.trim();
  return h('section', { ...eigenschaften, class: klasse },
    ...['tl', 'tr', 'bl', 'br'].map(ecke => h('span', { class: `corner ${ecke}`, 'aria-hidden': 'true' })), ...kinder);
}

export function knopf(text, eigenschaften = {}, art = 'secondary') {
  return h('button', { type: 'button', ...eigenschaften, class: `btn btn-${art} ${eigenschaften.class || ''}`.trim() }, text);
}

export function verweis(text, route, art = 'secondary', eigenschaften = {}) {
  return h('a', { href: `#/${route}`, ...eigenschaften, class: `btn btn-${art} ${eigenschaften.class || ''}`.trim() }, text);
}
