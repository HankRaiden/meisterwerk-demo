// Einordnung: was sich sagen lässt und was nicht.
import { h, fuege } from '../dom.js';

const PUNKTE = [
  ['Keine Garantie', 'Meisterwerk gibt keine Garantie. Auch wer alle fünf Schritte umsetzt, findet nicht sicher einen Käufer. Käufer achten aber auf genau diese fünf Punkte. Wer sie belegen kann, steht besser da als ein vergleichbares Unternehmen, das es nicht kann.'],
  ['Noch kein Verkauf', 'Stand: ein lauffähiges Werkzeug und diese Demo. Mit Meisterwerk selbst wurde noch kein Unternehmen vorbereitet und dann verkauft. Die Methode dahinter ist erprobt, die Software ist neu.'],
  ['Annahmen liegen offen', 'Gewichte, Zielwerte, die Wirkung der Maßnahmen, die Abschläge im Preishebel und die Dauern im Fahrplan sind Festlegungen und Erfahrungswerte, keine Messungen. Wo Sie rechnen, können Sie die Annahmen ändern.'],
  ['Keine Bewertung, keine Beratung', 'Der Exit-Score misst Struktur, nicht Wert. Er ist keine Unternehmensbewertung. Nichts in dieser Demo ist Rechts- oder Steuerberatung.'],
  ['Was wir tun und was nicht', 'Wir sind Ihr Umsetzungspartner. Wir stellen die Software bereit. Mit ihr und der Meisterwerk-Formel machen wir Ihr Unternehmen verkaufsfertig. Das Ziel: Ihr Unternehmen wird für Käufer attraktiver, und die Chance auf einen passenden Käufer steigt. Wir suchen keinen Käufer. Wir bewerten Ihr Unternehmen nicht und prüfen keine Verträge mit Käufern oder Banken. Das bleibt bei Ihren Beratern für den Verkauf, bei Steuerberatung und Anwalt.'],
  ['Woher die Formel kommt', 'Die Formel ist keine eigene Erfindung. Sie geht auf John Warrillow zurück, auf sein Buch „Built to Sell“ und das Value-Builder-System. „Built to Sell“ und „Value Builder System“ sind Titel und Marke von John Warrillow. Meisterwerk ist mit ihm nicht verbunden.'],
  ['Das Beispiel ist erfunden', 'Die Beispiel GmbH gibt es nicht. In dieser Demo stehen keine Daten, Namen oder Zahlen echter Unternehmen. Was Sie selbst eingeben, bleibt in Ihrem Browser.'],
];

export const einordnung = {
  titel: () => 'Einordnung',

  zeichne(el) {
    fuege(el, h('div', { class: 'seite' },
      h('header', { class: 'seitenkopf' },
        h('p', { class: 'vorzeile' }, 'Ehrliche Einordnung'),
        h('h1', null, 'Was sich sagen lässt und was nicht.'),
        h('p', { class: 'einleitung' }, 'Wer sein Lebenswerk verkauft, soll wissen, worauf er sich verlässt. Darum steht hier, was diese Demo zeigt und was sie nicht verspricht.')),
      h('dl', { class: 'einordnung' }, PUNKTE.map(([titel, text]) => h('div', null, h('dt', null, titel), h('dd', null, text)))),
      h('blockquote', { class: 'grundsatz' },
        h('p', null, '„Wir versprechen keinen Käufer. Wir erhöhen die Wahrscheinlichkeit, dass ein Unternehmen für Käufer infrage kommt.“'),
        h('footer', null, 'Grundsatz von Meisterwerk')),
      h('div', { class: 'knopfzeile' },
        h('a', { class: 'btn btn-primary', href: '#/kontakt' }, 'Gespräch anfragen'),
        h('a', { class: 'btn btn-secondary', href: '#/pakete' }, 'Die drei Pakete'))));
  },
};
