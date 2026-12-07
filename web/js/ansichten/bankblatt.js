// Blatt für die Bank: der Stand der Vorbereitung auf einer Seite, zum
// Ausdrucken für Hausbank, Steuerberater oder Verkaufsberater.
import { h, fuege, neuZeichnen } from '../dom.js';
import { zahl, monat, punktzahl } from '../format.js';
import { knopf, verweis } from '../bausteine.js';
import { bankblatt } from '../kern/alltag.js';

const VON_HAND = ['Ansprechpartner im Unternehmen', 'Gespräch am'];
const vorzeichen = n => (n > 0 ? `+${zahl(n)}` : n < 0 ? `−${zahl(-n)}` : '±0');

function zeichne(el, k) {
  const b = bankblatt(k.stamm, k.zustand, k.lage);
  const zeile = (links, rechts, daten = {}, offen = false) => h('li', { data: { ...daten, offen: offen ? 'ja' : null } },
    h('span', null, links), h('span', { class: 'blatt-wert' }, rechts));

  fuege(el, h('div', { class: 'seite blattseite' },
    h('header', { class: 'seitenkopf' },
      h('p', { class: 'vorzeile' }, 'Übergabe · Blatt für die Bank'),
      h('h1', null, 'Eine Seite für Ihre Bank und Ihren Steuerberater.'),
      h('p', { class: 'einleitung' }, 'Wer Sie beim Verkauf unterstützen soll, muss Ihren Stand kennen. Dieses Blatt zeigt ihn auf einer Seite: was belegt ist, was offen ist und was als Nächstes geschieht.')),

    h('div', { class: 'knopfzeile' },
      knopf('Blatt drucken oder als PDF sichern', { data: { aktion: 'drucken' }, onclick: () => window.print() }, 'primary'),
      verweis('Zur Übergabemappe', 'uebergabemappe')),

    h('section', { class: 'blatt', data: { bankblatt: true }, 'aria-labelledby': 'bankblatt-titel' },
      h('div', { class: 'blatt-kopf' },
        h('h2', { id: 'bankblatt-titel' }, 'Stand der Vorbereitung'),
        h('p', null, `${b.name} · ${monat(b.monat)}`)),
      h('p', { class: 'blatt-satz' }, `${zahl(b.belegt)} von 100 Punkten sind belegt, ${zahl(b.gesagt)} sind gesagt.`),

      h('h3', { class: 'blatt-titel' }, 'Die fünf Schritte der Meisterwerk-Formel'),
      h('ul', { class: 'blatt-tabelle' }, b.schritte.map(s => zeile(
        `${s.nr} · ${s.kurz} (${s.wirkung})`, `${punktzahl(s.belegt)} von ${zahl(s.max)} Punkten belegt`, { 'blatt-schritt': s.nr }))),

      h('h3', { class: 'blatt-titel' }, 'Ausschlussgründe'),
      h('ul', { class: 'blatt-tabelle' },
        b.ausschluss.offen.length ? b.ausschluss.offen.map(name => zeile(name, 'trifft zu', {}, true)) : zeile('Kein Ausschlussgrund trifft zu.', ''),
        b.ausschluss.ungeklaert ? zeile(`${zahl(b.ausschluss.ungeklaert)} weitere ${b.ausschluss.ungeklaert === 1 ? 'Punkt' : 'Punkte'}`, 'noch ungeklärt') : null),

      h('h3', { class: 'blatt-titel' }, 'Die nächsten Maßnahmen'),
      h('ul', { class: 'blatt-tabelle' }, b.massnahmen.length
        ? b.massnahmen.map(m => zeile(m.titel, [m.wer || 'noch nicht verteilt', m.bis ? `bis ${monat(m.bis)}` : ''].filter(Boolean).join(', '), { 'blatt-massnahme': m.id }))
        : zeile('Alle Maßnahmen des Plans sind erledigt.', '')),

      h('h3', { class: 'blatt-titel' }, 'Termine und Unterlagen'),
      h('ul', { class: 'blatt-tabelle' },
        zeile('Wunschtermin für den Verkauf', b.wunschtermin ? monat(b.wunschtermin) : 'noch offen'),
        b.beginn ? zeile('Vorbereitung beginnt spätestens', monat(b.beginn)) : null,
        zeile('Unterlagen für die Prüfung', `${zahl(b.unterlagen.vorhanden)} von ${zahl(b.unterlagen.gesamt)} liegen bereit`),
        b.verlauf ? zeile('Verlauf', `seit ${monat(b.verlauf.seit)}: ${vorzeichen(b.verlauf.veraenderung)} belegte Punkte`) : null),

      h('ul', { class: 'blatt-linien', 'aria-label': 'Von Hand auszufüllen' },
        VON_HAND.map(text => h('li', null, h('span', null, `${text}:`), h('span', { class: 'blatt-linie', 'aria-hidden': 'true' })))),
      h('p', { class: 'fussnote' }, 'Eigene Angaben des Unternehmens, erstellt mit Meisterwerk. Belegt heißt: Es gibt einen Nachweis im System. Keine Bewertung, kein Gutachten und keine Aussage über einen Preis.'))));
}

export const bankblattAnsicht = {
  titel: () => 'Blatt für die Bank',
  zeichne,
  aktualisiere(el, k) { neuZeichnen(el, feld => zeichne(feld, k)); },
};
