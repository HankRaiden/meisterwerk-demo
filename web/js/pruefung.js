// Prüfung der Kontaktangaben. Dieselben Grenzen prüft die Datenbankfunktion
// kontakt_senden noch einmal (supabase/migrations). Bei der E-Mail-Adresse ist
// die Regel hier strenger: Was hier durchgeht, nimmt die Datenbank immer an.
import { emailMangel, EMAIL_MELDUNG } from './zugang.js';
import { leiteAb } from './kern/ableitung.js';

export const GRENZEN = { name: [2, 120], email: 254, unternehmen: 160, telefon: 40, branche: 80 };

const text = wert => (typeof wert === 'string' ? wert.trim() : '');

export function pruefeKontakt({ name, email, unternehmen, telefon, branche, falle } = {}) {
  const fehler = {};
  const n = text(name), e = text(email), u = text(unternehmen), t = text(telefon), b = text(branche);
  if (n.length < GRENZEN.name[0]) fehler.name = 'Bitte nennen Sie Ihren Namen.';
  else if (n.length > GRENZEN.name[1]) fehler.name = `Der Name ist zu lang. Es passen ${GRENZEN.name[1]} Zeichen.`;
  const mangel = emailMangel(e);
  if (mangel) fehler.email = EMAIL_MELDUNG[mangel];
  if (u.length > GRENZEN.unternehmen) fehler.unternehmen = `Der Name des Unternehmens ist zu lang. Es passen ${GRENZEN.unternehmen} Zeichen.`;
  if (!/^[0-9 +()/-]*$/.test(t)) fehler.telefon = 'Bitte nur Ziffern, Leerzeichen und die Zeichen + ( ) / - verwenden.';
  else if (t.length > GRENZEN.telefon) fehler.telefon = `Die Telefonnummer ist zu lang. Es passen ${GRENZEN.telefon} Zeichen.`;
  if (b.length > GRENZEN.branche) fehler.branche = `Die Branche ist zu lang. Es passen ${GRENZEN.branche} Zeichen.`;
  if (text(falle) !== '') fehler.falle = 'Automatischer Eintrag.';
  return { gueltig: Object.keys(fehler).length === 0, fehler };
}

// Was beim Häkchen „Mein Ergebnis mitsenden“ mitgeht. Keine Eurobeträge.
export function ergebnisFuerKontakt(zustand, lage, stamm) {
  if (!zustand.eigen) return null;
  const eigene = lage.modus === 'eigen' ? lage : leiteAb(stamm, { ...zustand, modus: 'eigen', sicht: 'inhaber' }, lage.heute);
  return {
    score: eigene.ergebnis.score,
    stufe: eigene.ergebnis.stufe,
    messwerte: { ...zustand.eigen.messwerte },
    kaeuferbrille: { ...zustand.eigen.kaeuferbrille },
    wunschtermin: zustand.eigen.wunschtermin || null,
  };
}
