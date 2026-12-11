// Welche Fassung der Demo-Tour läuft. Fassung 1 führt durch die Funktionen,
// Fassung 2 ordnet nach dem Nutzen für den Inhaber.
// Zurück auf Fassung 1: TOUR_STANDARD = 1. Gemerkt wird nichts, also sieht danach
// jeder Besucher sofort Fassung 1. Zum Vergleich wählt ?tour=1 oder ?tour=2 in
// der Adresse die Fassung für diesen Aufruf.
export const TOUR_STANDARD = 2;

export function tourFassung(suche) {
  const wahl = new URLSearchParams(suche).get('tour');
  return wahl === '1' || wahl === '2' ? Number(wahl) : TOUR_STANDARD;
}
