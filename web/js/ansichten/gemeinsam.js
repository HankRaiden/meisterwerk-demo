// Hilfen, die mehrere Ansichten brauchen. Sie lesen die Lage, rechnen aber nicht neu.
import { zahl, prozent, tage } from '../format.js';

// Alle eingeplanten Maßnahmen in Reihenfolge des Plans, ohne Erledigtes.
export function offeneMassnahmen(lage) {
  const { plan, erledigt } = lage;
  return [...plan.tage_30, ...plan.tage_90, ...plan.tage_180, ...plan.spaeter].filter(r => !erledigt.includes(r.massnahme.id));
}

export function schrittZuMessgroesse(stamm, messgroesse) {
  return stamm.schritte.find(s => s.messgroessen.includes(messgroesse));
}

export const aufwandText = ([von, bis]) => (von === bis ? `${zahl(von)} Tage` : `${zahl(von)} bis ${zahl(bis)} Tage`);

// Messwert in seiner Einheit: "33,3 %" oder "4 Arbeitstage".
export function wertText(zeile) {
  if (zeile.wert === null || zeile.wert === undefined) return 'kein Wert';
  if (zeile.einheit === 'arbeitstage') return tage(zeile.wert);
  return prozent(zeile.wert, Number.isInteger(Math.round(zeile.wert * 10) / 10) ? 0 : 1);
}

// Ein Wort zum Stand eines Schritts.
export function standwort(punkte, gewicht) {
  const anteil = gewicht > 0 ? punkte / gewicht : 0;
  if (anteil >= 0.995) return 'steht';
  if (anteil >= 0.67) return 'fast da';
  if (anteil >= 0.34) return 'auf dem Weg';
  return 'am Anfang';
}

// Eigene Zahlen sind Eigenangaben. Belegt ist nur, was aus erledigten Maßnahmen kommt.
export function belegtSatz(belegt) {
  return belegt > 0 ? `Belegt sind davon ${zahl(belegt)}.` : 'Belegt ist davon noch nichts.';
}
export const belegtZusatz = belegt => (belegt > 0 ? 'aus erledigten Maßnahmen' : 'Eigenangaben belegen noch nichts');

