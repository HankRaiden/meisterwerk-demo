// Rechnen für den Alltag des Inhabers. Reine Funktionen: Sie lesen den Stand
// und ändern nichts daran.

// Ausfall-Test: Was steht still, wenn eine Person morgen ausfällt?
// Ein Bereich steht still, wenn ihn außer ihr niemand kann.
export function ausfall(vertretung, personId) {
  const person = vertretung.personen.find(p => p.id === personId);
  if (!person) return null;
  const still = [];
  const weiter = [];
  for (const bereich of vertretung.bereiche) {
    const andere = bereich.koennen.filter(id => id !== personId).map(id => vertretung.personen.find(p => p.id === id)).filter(Boolean);
    if (andere.length) weiter.push({ bereich, uebernimmt: andere });
    else still.push(bereich);
  }
  return { person, gesamt: vertretung.bereiche.length, still, weiter };
}
