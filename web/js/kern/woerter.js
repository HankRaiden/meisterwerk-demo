// „Was heißt das?“: Suche in den erklärten Wörtern.
const glatt = text => String(text).toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').trim();

// Ohne Frage: alle, nach dem Alphabet. Mit Frage: Treffer im Wort zuerst, dann Treffer im Satz.
export function sucheWoerter(woerter, frage) {
  const f = glatt(frage || '');
  const sortiert = [...woerter].sort((a, b) => a.wort.localeCompare(b.wort, 'de'));
  if (!f) return sortiert;
  const imWort = sortiert.filter(w => glatt(w.wort).includes(f));
  const imSatz = sortiert.filter(w => !imWort.includes(w) && glatt(w.satz).includes(f));
  return [...imWort, ...imSatz];
}
