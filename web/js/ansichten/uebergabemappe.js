// Übergabemappe: die Ein-Klick-Funktion der Demo. Vor dem Klick die Liste der
// Abschnitte mit ihrer Vollständigkeit, danach das Dokument zum Drucken.
import { h, fuege, neuZeichnen } from '../dom.js';
import { zahl, monat } from '../format.js';
import { kennzeichen, knopf, zeichen } from '../bausteine.js';
import { mappe } from '../kern/mappe.js';

const ZAHLWORT = ['Kein', 'Einer', 'Zwei', 'Drei', 'Vier', 'Fünf', 'Sechs', 'Sieben'];
// Wo sich ein offener Abschnitt belegen lässt.
const WEG = {
  schritte: ['#/exit-score', 'Zwei Messgrößen sind nur gesagt. Im Exit-Score steht, welche.', 'Zum Exit-Score'],
  ablaeufe: ['#/schritt/2', 'Schreiben Sie den ersten Ablauf auf.', 'Zu Schritt 2'],
  vertretung: ['#/schritt/1', 'Werten Sie einen Urlaubstest aus.', 'Zu Schritt 1'],
  vertraege: ['#/schritt/3', 'Erfassen Sie die laufenden Verträge.', 'Zu Schritt 3'],
  kennzahlen: ['#/schritt/4', 'Die Kennzahlen müssen auf Knopfdruck kommen. Dafür laufen die Abläufe digital.', 'Zu Schritt 4'],
  offene_punkte: ['#/kaeuferbrille', 'In der Käuferbrille sind Punkte offen. Sie stehen ehrlich in der Mappe.', 'Zur Käuferbrille'],
};
const AUFBAU_MS = 1100;
const ruhig = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let fokusAufsDokument = false;
let aufbau = null;

function dokument(m, k, kaeufer) {
  const u = k.zustand.beispiel.unternehmen;
  return h('article', { class: 'mappe', data: { 'mappe-dokument': true }, tabindex: '-1', 'aria-label': `Übergabemappe ${u.name}` },
    h('header', { class: 'mappe-kopf' },
      h('div', { class: 'mappe-marke' }, zeichen(22), h('span', null, 'Übergabemappe')),
      h('h2', { class: 'mappe-titel' }, u.name),
      h('p', { class: 'leise' }, `Stand ${monat(k.lage.heute)} · ${zahl(m.belegtAnzahl)} von ${zahl(m.gesamt)} Abschnitten belegt${kaeufer ? '' : ' · erfundenes Beispiel'}`)),
    m.abschnitte.map((a, i) => h('section', { class: 'mappe-abschnitt', data: { abschnitt: a.id }, 'aria-labelledby': `mappe-${a.id}` },
      h('div', { class: 'mappe-abschnitt-kopf' },
        h('h3', { id: `mappe-${a.id}` }, h('span', { class: 'mappe-nr ziffern' }, `${i + 1}`), a.titel),
        kennzeichen(a.belegt ? 'belegt' : 'ungeklaert', a.belegt ? 'belegt' : 'noch offen')),
      h('dl', { class: 'mappe-zeilen' }, a.zeilen.map(z => h('div', { class: 'mappe-zeile', data: { offen: z.offen ? 'ja' : null } },
        h('dt', null, z.name),
        h('dd', null,
          h('span', { class: 'mappe-wert' }, z.wert),
          z.zusatz ? h('span', { class: 'mappe-zusatz' }, z.zusatz) : null,
          z.beleg ? h('span', { class: 'mappe-beleg' }, `Beleg: ${z.beleg}`) : null)))))),
    h('footer', { class: 'mappe-fuss' }, 'In dieser Mappe steht nur, was belegt ist. Was fehlt, ist als offen benannt.'));
}

function zeichne(el, k) {
  const m = mappe(k.stamm, k.zustand, k.lage);
  const kaeufer = k.zustand.sicht === 'kaeufer';
  const erstellt = kaeufer || k.zustand.mappeErstellt === true;
  const u = k.zustand.beispiel.unternehmen;

  if (kaeufer) {
    fuege(el, h('div', { class: 'seite' },
      h('header', { class: 'seitenkopf' },
        h('p', { class: 'vorzeile' }, 'Übergabe · Übergabemappe'),
        h('h1', null, `Der belegte Stand der ${u.name}.`),
        h('p', { class: 'einleitung' }, 'Jede Angabe trägt ihren Beleg. Was noch nicht belegt ist, steht als offen darin.')),
      h('div', { class: 'knopfzeile' }, knopf('Drucken oder als PDF sichern', { data: { aktion: 'drucken' }, onclick: () => window.print() }, 'primary')),
      dokument(m, k, true)));
    return;
  }

  const liste = h('ol', { class: 'mappe-liste' }, m.abschnitte.map((a, i) => h('li', { class: 'mappe-eintrag', data: { 'mappe-abschnitt': a.id, belegt: a.belegt ? 'ja' : 'nein' } },
    h('span', { class: 'mappe-nr ziffern' }, `${i + 1}`),
    h('span', { class: 'mappe-eintrag-text' },
      h('strong', null, a.titel),
      !a.belegt && WEG[a.id] ? h('span', { class: 'leise' }, `${WEG[a.id][1]} `, h('a', { href: WEG[a.id][0] }, WEG[a.id][2])) : null),
    kennzeichen(a.belegt ? 'belegt' : 'ungeklaert', a.belegt ? 'belegt' : 'noch offen'))));

  const kopf = h('header', { class: 'seitenkopf' },
    h('p', { class: 'vorzeile' }, 'Übergabe · Übergabemappe'),
    h('h1', null, `${ZAHLWORT[m.belegtAnzahl]} von sieben Abschnitten der Übergabemappe ${m.belegtAnzahl === 1 ? 'ist' : 'sind'} belegt.`),
    h('p', { class: 'einleitung' }, 'Die Mappe ist das, was ein Käufer in die Hand bekommt: der belegte Stand Ihres Unternehmens, auf Knopfdruck. Was nicht belegt ist, steht als offen darin.'));

  if (!erstellt) {
    fuege(el, h('div', { class: 'seite' }, kopf,
      h('p', { class: 'mappe-stand' }, h('span', { class: 'kennzahl-zahl', data: { wert: 'mappe-belegt' } }, `${zahl(m.belegtAnzahl)} von ${zahl(m.gesamt)}`), h('span', { class: 'leise' }, 'Abschnitten belegt')),
      liste,
      h('div', { class: 'knopfzeile', data: { tour: 'mappe' } },
        knopf('Übergabemappe erstellen', { data: { aktion: 'mappe-erstellen', fokus: 'mappe-erstellen' }, onclick: ereignis => {
          const fertig = () => { aufbau = null; fokusAufsDokument = true; k.speicher.aendere(z => { z.mappeErstellt = true; }); };
          if (ruhig()) { fertig(); return; }
          if (aufbau) return;
          ereignis.currentTarget.setAttribute('aria-busy', 'true');
          const feld = el.querySelector('[data-aufbau-feld]');
          fuege(feld, h('div', { class: 'mappe-aufbau', data: { 'mappe-aufbau': true }, role: 'status' },
            h('p', { class: 'vorzeile' }, 'Die Mappe entsteht'),
            h('ol', null, m.abschnitte.map((a, i) => { const li = h('li', null, a.titel); li.style.setProperty('--i', String(i)); return li; }))));
          aufbau = setTimeout(fertig, AUFBAU_MS);
        } }, 'primary')),
      h('div', { data: { 'aufbau-feld': true } })));
    return;
  }

  fuege(el, h('div', { class: 'seite' }, kopf,
    h('section', { class: 'vorher-nachher', data: { 'vorher-nachher': true }, 'aria-label': 'Vorher und nachher' },
      h('div', null, h('span', { class: 'kennzahl-name' }, 'Unterlagen für einen Käufer zusammenstellen, bisher'),
        h('span', { class: 'vn-zahl' }, `rund ${zahl(u.mappe_vorher_tage)} Arbeitstage`)),
      h('span', { class: 'vn-pfeil', 'aria-hidden': 'true' }, '→'),
      h('div', null, h('span', { class: 'kennzahl-name' }, 'Mit der Übergabemappe'),
        h('span', { class: 'vn-zahl vn-nachher' }, '1 Klick')),
      h('p', { class: 'fussnote' }, 'Die Arbeitstage sind eine Schätzung. Wie lange das Zusammenstellen bei Ihnen heute dauert, lässt sich erst im Projekt messen.')),
    h('div', { class: 'knopfzeile' },
      knopf('Drucken oder als PDF sichern', { data: { aktion: 'drucken' }, onclick: () => window.print() }, 'primary'),
      knopf('Zurück zur Übersicht', { data: { aktion: 'mappe-schliessen', fokus: 'mappe-erstellen' }, onclick: () => k.speicher.aendere(z => { z.mappeErstellt = false; }) })),
    dokument(m, k, false),
    h('div', { class: 'knopfzeile' },
      h('a', { class: 'btn btn-secondary', href: '#/pakete' }, 'So entsteht das in Ihrem Unternehmen'))));
}

export const uebergabemappe = {
  titel: () => 'Übergabemappe',
  zeichne(el, k) { clearTimeout(aufbau); aufbau = null; zeichne(el, k); },
  aktualisiere(el, k) {
    clearTimeout(aufbau); aufbau = null;
    neuZeichnen(el, feld => zeichne(feld, k));
    if (fokusAufsDokument) {
      fokusAufsDokument = false;
      const blatt = el.querySelector('[data-mappe-dokument]');
      if (blatt) { blatt.focus({ preventScroll: true }); blatt.scrollIntoView({ block: 'start', behavior: ruhig() ? 'auto' : 'smooth' }); }
    }
  },
};
