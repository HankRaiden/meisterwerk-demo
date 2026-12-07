// Zugang zur Demo: Die Demo öffnet sich, nachdem der Besucher auf der
// Landingpage seine E-Mail-Adresse eingetragen hat. Gemerkt wird das im
// Browser; versiegelt ist nichts.
export const SCHLUESSEL = 'mw:zugang';
export const OFFEN = 'mw:zugang:offen';

export function gueltigeEmail(text) {
  if (typeof text !== 'string') return false;
  const adresse = text.trim();
  return adresse.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/.test(adresse);
}

function lies(ablage, schluessel) {
  try { const roh = ablage.getItem(schluessel); return roh ? JSON.parse(roh) : null; } catch { return null; }
}

// Lässt der Browser das Speichern zu? In manchen In-App-Browsern und im privaten Modus nicht.
export function speicherNutzbar(ablage) {
  try { ablage.setItem('mw:probe', '1'); ablage.removeItem('mw:probe'); return true; } catch { return false; }
}

// Vermerk in der Adresse für Besucher, deren Browser nichts speichert. Die
// Landingpage setzt ihn nach dem Eintragen der E-Mail-Adresse. Mit arbeitendem
// Speicher öffnet er nichts.
export const OHNE_SPEICHER = 'ohne-speicher=1';

export function hatZugang(ablage, suche = '') {
  const eintrag = ablage ? lies(ablage, SCHLUESSEL) : null;
  if (!!eintrag && gueltigeEmail(eintrag.email)) return true;
  return !speicherNutzbar(ablage) && new RegExp(`[?&]${OHNE_SPEICHER}(&|$)`).test(suche);
}

export function merkeZugang(ablage, email, zeit = new Date().toISOString()) {
  if (!gueltigeEmail(email)) return false;
  try { ablage.setItem(SCHLUESSEL, JSON.stringify({ email: email.trim().toLowerCase(), zeit })); return true; } catch { return false; }
}

// Eine Adresse, die noch nicht in der Datenbank angekommen ist.
export function merkeOffen(ablage, eintrag) {
  try { ablage.setItem(OFFEN, JSON.stringify(eintrag)); } catch { /* ohne Speicher gibt es kein Nachreichen */ }
}

export function liesOffen(ablage) {
  const eintrag = ablage ? lies(ablage, OFFEN) : null;
  return eintrag && gueltigeEmail(eintrag.email) ? eintrag : null;
}

export function vergissOffen(ablage) {
  try { ablage.removeItem(OFFEN); } catch { /* nichts zu tun */ }
}

// Reicht eine liegen gebliebene Adresse nach. Bleibt liegen, solange das Netz
// fehlt oder nichts eingerichtet ist; eine abgelehnte wird nicht wiederholt.
export async function reicheNach(ablage, sende) {
  const eintrag = liesOffen(ablage);
  if (!eintrag) return false;
  const antwort = await sende(eintrag);
  if (antwort.ok || antwort.grund === 'abgelehnt') vergissOffen(ablage);
  return !!antwort.ok;
}
