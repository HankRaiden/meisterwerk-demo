// Preishebel: ein Rechenbeispiel mit den Annahmen des Besuchers, keine
// Unternehmensbewertung. Die Abschläge sind Annahmen, keine Marktzahlen.
import { kaufmRunden } from './score.js';

export const STANDARD = Object.freeze({ strukturMax: 30, jeTreffer: 5, jeUngeklaert: 2.5, deckel: 60 });

const positiv = x => typeof x === 'number' && Number.isFinite(x) && x > 0;

// Jede Annahme muss eine Zahl von 0 bis 100 sein, sonst gilt der Standard.
export function gueltigeAnnahmen(annahmen) {
  const a = annahmen || {};
  const fest = {};
  for (const [name, standard] of Object.entries(STANDARD)) {
    const wert = a[name];
    fest[name] = typeof wert === 'number' && Number.isFinite(wert) && wert >= 0 && wert <= 100 ? wert : standard;
  }
  return fest;
}

// Ergebnis null heißt: Jahresergebnis oder Faktor fehlt. Dann bittet die
// Ansicht um Angaben, statt mit halben Zahlen zu rechnen.
export function preishebel({ jahresergebnis, faktor, scoreBelegt, treffer = [], ungeklaert = [] }, annahmen = STANDARD) {
  if (!positiv(jahresergebnis) || !positiv(faktor)) return null;
  const a = gueltigeAnnahmen(annahmen);
  const belegt = Math.max(0, Math.min(100, Number.isFinite(scoreBelegt) ? scoreBelegt : 0));

  const ausgangswert = kaufmRunden(jahresergebnis * faktor);
  const strukturProzent = a.strukturMax * (1 - belegt / 100);
  const risikoProzent = treffer.length * a.jeTreffer + ungeklaert.length * a.jeUngeklaert;
  const summe = strukturProzent + risikoProzent;
  const gesamtProzent = Math.min(a.deckel, summe);
  const euro = prozent => kaufmRunden(ausgangswert * prozent / 100);

  const posten = [
    { id: 'struktur', name: 'Struktur ist nicht belegt', art: 'struktur', prozent: strukturProzent, euro: euro(strukturProzent) },
    ...treffer.map(p => ({ id: p.id, name: p.name, art: 'treffer', prozent: a.jeTreffer, euro: euro(a.jeTreffer) })),
    ...ungeklaert.map(p => ({ id: p.id, name: p.name, art: 'ungeklaert', prozent: a.jeUngeklaert, euro: euro(a.jeUngeklaert) })),
  ];

  const abschlagEuro = euro(gesamtProzent);
  return {
    ausgangswert, strukturProzent, risikoProzent, gesamtProzent,
    gedeckelt: summe > a.deckel,
    abschlagEuro,
    // Spanne wie im Aktionsplan: unten mit dem vollen, oben mit dem halben Abschlag.
    preisUnten: ausgangswert - abschlagEuro,
    preisOben: ausgangswert - euro(gesamtProzent / 2),
    posten,
  };
}
