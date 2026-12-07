// Zahlen und Daten in deutscher Schreibweise. Was sich nicht darstellen
// lässt, wird ein Gedankenstrich, nie "NaN".
const STRICH = '–';
const gueltig = n => typeof n === 'number' && Number.isFinite(n);

export function zahl(n, stellen = 0) {
  if (!gueltig(n)) return STRICH;
  return new Intl.NumberFormat('de-DE', { minimumFractionDigits: stellen, maximumFractionDigits: stellen }).format(n);
}

export function euro(n) {
  if (!gueltig(n)) return STRICH;
  return `${zahl(Math.round(n))} €`;
}

export function prozent(n, stellen = 0) {
  if (!gueltig(n)) return STRICH;
  return `${zahl(n, stellen)} %`;
}

const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];

// "2029-06" → "Juni 2029"
export function monat(text) {
  const m = typeof text === 'string' && /^(\d{4})-(0[1-9]|1[0-2])$/.exec(text);
  return m ? `${MONATE[Number(m[2]) - 1]} ${m[1]}` : STRICH;
}

// "2026-09-14" → "14.09.2026"
export function datum(text) {
  const m = typeof text === 'string' && /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  return m ? `${m[3]}.${m[2]}.${m[1]}` : STRICH;
}

export function tage(n) {
  if (!gueltig(n)) return STRICH;
  return `${zahl(n)} ${n === 1 ? 'Arbeitstag' : 'Arbeitstage'}`;
}

// Punkte mit einer Nachkommastelle, ganze Zahlen ohne.
export function punktzahl(n) {
  if (!gueltig(n)) return STRICH;
  return zahl(n, Number.isInteger(Math.round(n * 10) / 10) ? 0 : 1);
}
