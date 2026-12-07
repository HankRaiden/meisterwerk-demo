// Rangfolge der Maßnahmen: Was bringt die meisten Punkte je Aufwand?
// Rechnet wie meisterwerk/massnahmen.py. Wirkung und Aufwand im Katalog sind
// Erfahrungswerte, keine Messungen.
import { punkte } from './score.js';

// Unter dieser Schwelle lohnt eine Maßnahme rechnerisch nicht mehr.
export const MINDESTGEWINN = 0.05;

// Wählt Schritt für Schritt die Maßnahme mit dem höchsten Punktgewinn je
// Personentag. Nach jeder Wahl wird neu gerechnet: Was die erste Maßnahme
// schon geholt hat, kann die zweite nicht noch einmal holen.
// Messgrößen ohne Wert bekommen keine Maßnahme. Erst messen, dann handeln.
export function rangfolge(ergebnis, formel, katalog) {
  const formelNachId = Object.fromEntries(formel.messgroessen.map(m => [m.id, m]));
  const stand = {};
  for (const m of ergebnis.messgroessen) {
    if (m.wert === null || m.wert === undefined) continue;
    stand[m.id] = { wert: m.wert, anzahl: m.anzahl_bewertungen ?? null };
  }

  const offen = katalog.filter(x => x.messgroesse in stand);
  const rang = [];

  while (offen.length) {
    let beste = null;
    for (const x of offen) {
      const m = formelNachId[x.messgroesse];
      const s = stand[x.messgroesse];
      const neuerWert = Math.min(s.wert + x.wirkung, m.max);
      let neueAnzahl = s.anzahl;
      // Wer um Bewertungen bittet, kommt über die Mindestzahl.
      if (m.mindest_bewertungen) neueAnzahl = Math.max(s.anzahl || 0, m.mindest_bewertungen);
      const gewinn = punkte(m, neuerWert, neueAnzahl) - punkte(m, s.wert, s.anzahl);
      const aufwand = (x.aufwand_tage[0] + x.aufwand_tage[1]) / 2;
      const kandidat = { massnahme: x, punktgewinn: gewinn, aufwand_mitte: aufwand, rang_wert: gewinn / aufwand, neu: { wert: neuerWert, anzahl: neueAnzahl } };
      // Bei Gleichstand gewinnt wie in Python der erste Kandidat.
      if (beste === null || kandidat.rang_wert > beste.rang_wert) beste = kandidat;
    }

    if (beste.punktgewinn <= MINDESTGEWINN) break;
    stand[beste.massnahme.messgroesse] = beste.neu;
    offen.splice(offen.indexOf(beste.massnahme), 1);
    const { neu, ...eintrag } = beste;
    rang.push(eintrag);
  }
  return rang;
}
