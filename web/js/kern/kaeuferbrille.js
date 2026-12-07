// Käuferbrille: Ausschlussgründe, an denen ein Verkauf ganz scheitern kann.
// Sie stehen getrennt vom Exit-Score. Rechnet wie meisterwerk/kaeuferbrille.py.

// Teilt die Punkte auf in treffer (trifft zu), ungeklaert und entwarnt.
export function auswerten(befund, katalog) {
  const angaben = (befund && befund.kaeuferbrille) || {};
  const ergebnis = { treffer: [], ungeklaert: [], entwarnt: [] };
  for (const punkt of katalog) {
    const eintrag = angaben[punkt.id] || {};
    const zeile = { ...punkt, status: eintrag.status || 'unbekannt', belege: eintrag.belege || [], notiz: eintrag.notiz || '' };
    if (eintrag.zutreffend === true) ergebnis.treffer.push(zeile);
    else if (eintrag.zutreffend === false) ergebnis.entwarnt.push(zeile);
    else ergebnis.ungeklaert.push(zeile);
  }
  return ergebnis;
}
