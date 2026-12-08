// Wachstumsprobe zu Schritt 4 (Digitale, skalierbare Systeme):
// Was kosten mehr Aufträge an Schreibarbeit von Hand (Zettel, Abtippen, Nachtragen),
// und wo wird es zuerst eng? Die Arbeit beim Kunden zählt nicht mit.
//
// Annahme, die auch auf der Seite steht: Was von Hand läuft, wächst mit den Aufträgen.
// Was digital läuft, wächst nicht mit. Die Stunden je Ablauf sind geschätzt.

export const STUFEN = [10, 20, 30];
const STANDARD = 20;
const STUNDEN_JE_TAG = 8;

const rund = n => Math.round(n * 10) / 10;
const stundenzahl = n => (Number.isFinite(n) && n > 0 ? n : 0);

// ablaeufe: die Abläufe im Stand des Besuchers (im_system: ja | teils | zettel).
// stunden: Handarbeit pro Woche je Ablauf aus den Stammdaten, { <id>: Stunden }.
//          Ein älterer gespeicherter Stand kennt die Stunden nicht; darum kommen sie von außen.
// inhaber: Kürzel der Person, deren Anteil eigens ausgewiesen wird.
export function wachstumsprobe(ablaeufe, stunden, mehrProzent, inhaber = 'GF') {
  const stufe = STUFEN.includes(mehrProzent) ? mehrProzent : STANDARD;
  const zeilen = ablaeufe.map(a => {
    const heute = a.im_system === 'ja' ? 0 : stundenzahl(stunden[a.id]);
    return { id: a.id, name: a.name, stand: a.im_system, zustaendig: a.zustaendig, beimInhaber: a.zustaendig === inhaber, heute, mehr: rund(heute * stufe / 100) };
  });
  const summe = (liste, feld) => rund(liste.reduce((s, z) => s + z[feld], 0));
  const mehr = rund(summe(zeilen, 'heute') * stufe / 100);
  const engpass = zeilen.reduce((bisher, z) => (z.heute > (bisher ? bisher.heute : 0) ? z : bisher), null);
  return {
    mehrProzent: stufe,
    digital: zeilen.filter(z => z.stand === 'ja').length,
    heute: summe(zeilen, 'heute'),
    mehr,
    arbeitstage: rund(mehr / STUNDEN_JE_TAG),
    beimInhaber: rund(summe(zeilen.filter(z => z.beimInhaber), 'heute') * stufe / 100),
    engpass,
    zeilen,
  };
}
