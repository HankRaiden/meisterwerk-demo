// Fahrplan: rückwärts vom Wunschtermin des Verkaufs. Die Dauern sind
// Annahmen, die der Besucher ändern kann.

export const STANDARD = Object.freeze({ verkauf: 12, nachweis: 3, vorbereitung: 6 });

// "JJJJ-MM" als fortlaufende Monatszahl, oder null.
export function monatszahl(text) {
  const m = typeof text === 'string' && /^(\d{4})-(0[1-9]|1[0-2])$/.exec(text);
  return m ? Number(m[1]) * 12 + Number(m[2]) - 1 : null;
}

export function monatstext(zahl) {
  const jahr = Math.floor(zahl / 12);
  return `${String(jahr).padStart(4, '0')}-${String(zahl - jahr * 12 + 1).padStart(2, '0')}`;
}

export function gueltigeAnnahmen(annahmen) {
  const a = annahmen || {};
  const fest = {};
  for (const [name, standard] of Object.entries(STANDARD)) {
    const wert = a[name];
    fest[name] = Number.isInteger(wert) && wert >= 0 && wert <= 120 ? wert : standard;
  }
  return fest;
}

// pufferMonate negativ heißt: so viele Monate fehlen.
export function fahrplan(wunschtermin, heute, annahmen = STANDARD) {
  const ziel = monatszahl(wunschtermin);
  const jetzt = monatszahl(heute);
  if (ziel === null || jetzt === null) return null;
  const a = gueltigeAnnahmen(annahmen);

  const verkaufVon = ziel - a.verkauf;
  const nachweisVon = verkaufVon - a.nachweis;
  const beginn = nachweisVon - a.vorbereitung;
  return {
    beginnSpaetestens: monatstext(beginn),
    pufferMonate: beginn - jetzt,
    abschnitte: [
      { id: 'vorbereitung', von: monatstext(beginn), bis: monatstext(nachweisVon) },
      { id: 'nachweis', von: monatstext(nachweisVon), bis: monatstext(verkaufVon) },
      { id: 'verkauf', von: monatstext(verkaufVon), bis: monatstext(ziel) },
    ],
  };
}
