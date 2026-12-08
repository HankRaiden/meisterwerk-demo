// Zugang zur Demo: Die Demo öffnet sich, nachdem der Besucher auf der
// Landingpage seine E-Mail-Adresse eingetragen hat. Gemerkt wird das im
// Browser; versiegelt ist nichts.
export const SCHLUESSEL = 'mw:zugang';
export const OFFEN = 'mw:zugang:offen';

// Eine saubere Adresse: ein Name vor dem @, dahinter ein Haus mit Punkt und
// einer Endung aus Buchstaben. Keine Leerzeichen, keine doppelten Punkte,
// kein Komma. Dieselbe Regel steht in zugang-frueh.js; ein Test hält beide gleich.
const NAME = /^[a-z0-9_%+-]+(\.[a-z0-9_%+-]+)*$/;
const GLIED = /^[a-z0-9äöüß]([a-z0-9äöüß-]*[a-z0-9äöüß])?$/;
const ENDUNG = /^[a-zäöüß]{2,24}$/;
// Adressen, die niemandem gehören: unser Beispiel im Feld und die Namen, die für Beispiele und Tests reserviert sind.
const BEISPIEL_ADRESSE = 'name@firma.de';
const BEISPIEL_ENDUNGEN = ['test', 'example', 'invalid', 'localhost', 'local'];
const BEISPIEL_HAEUSER = ['example.com', 'example.org', 'example.net'];

// Dienste für Wegwerf-Adressen: Postfächer, die nach Minuten verfallen. Unter so einer
// Adresse erreichen wir niemanden. Große Anbieter und Weiterleitungen mit festem Postfach
// stehen bewusst nicht hier. Dieselbe Liste steht in zugang-frueh.js; ein Test hält beide gleich.
export const WEGWERF_HAEUSER = [
  '10minutemail.com', '10minutemail.de', '10minutemail.net', '1secmail.com', '1secmail.net', '1secmail.org', '20minutemail.com',
  'anonbox.net', 'burnermail.io', 'byom.de', 'crazymailing.com', 'discard.email', 'discardmail.com', 'discardmail.de',
  'dispostable.com', 'dropmail.me', 'einrot.com', 'emailfake.com', 'emailondeck.com', 'emltmp.com', 'fakeinbox.com',
  'fakemail.net', 'getnada.com', 'grr.la', 'guerrillamail.biz', 'guerrillamail.com', 'guerrillamail.de', 'guerrillamail.info',
  'guerrillamail.net', 'guerrillamail.org', 'guerrillamailblock.com', 'harakirimail.com', 'inboxkitten.com', 'jetable.org', 'luxusmail.org',
  'mail-temp.com', 'mailcatch.com', 'maildrop.cc', 'mailexpire.com', 'mailinator.com', 'mailinator.net', 'mailnesia.com',
  'mailnull.com', 'mailsac.com', 'mintemail.com', 'minuteinbox.com', 'moakt.com', 'mohmal.com', 'muellmail.com',
  'mvrht.net', 'mytemp.email', 'nada.email', 'pokemail.net', 'sharklasers.com', 'sofort-mail.de', 'spam4.me',
  'spambog.com', 'spambog.de', 'spambog.ru', 'spamgourmet.com', 'spoofmail.de', 'temp-mail.de', 'temp-mail.io',
  'temp-mail.org', 'tempail.com', 'tempinbox.com', 'tempmail.com', 'tempmail.net', 'tempmail.plus', 'tempmailo.com',
  'tempr.email', 'throwawaymail.com', 'tmail.ws', 'tmpmail.net', 'tmpmail.org', 'trash-mail.com', 'trash-mail.de',
  'trashmail.com', 'trashmail.de', 'trashmail.net', 'trbvm.com', 'wegwerfemail.de', 'wegwerfmail.de', 'wegwerfmail.net',
  'wegwerfmail.org', 'yopmail.com', 'yopmail.fr', 'yopmail.net', 'zehnminutenmail.de',
];
const istWegwerf = haus => WEGWERF_HAEUSER.some(w => haus === w || haus.endsWith(`.${w}`));

// Sagt, was an einer Adresse fehlt: 'leer', 'unvollstaendig', 'beispiel', 'wegwerf' oder null, wenn sie sauber ist.
export function emailMangel(text) {
  if (typeof text !== 'string' || text.trim() === '') return 'leer';
  const adresse = text.trim().toLowerCase();
  const teile = adresse.split('@');
  if (adresse.length > 254 || teile.length !== 2) return 'unvollstaendig';
  const glieder = teile[1].split('.');
  const endung = glieder[glieder.length - 1];
  if (teile[0].length > 64 || !NAME.test(teile[0]) || glieder.length < 2 || !ENDUNG.test(endung)
    || !glieder.every(glied => glied.length <= 63 && GLIED.test(glied))) return 'unvollstaendig';
  if (adresse === BEISPIEL_ADRESSE || BEISPIEL_ENDUNGEN.includes(endung) || BEISPIEL_HAEUSER.includes(glieder.slice(-2).join('.'))) return 'beispiel';
  if (istWegwerf(teile[1])) return 'wegwerf';
  return null;
}

export const gueltigeEmail = text => emailMangel(text) === null;

// Der Satz am Feld zu jedem Mangel.
export const EMAIL_MELDUNG = {
  leer: 'Bitte geben Sie Ihre E-Mail-Adresse ein.',
  unvollstaendig: 'Diese E-Mail-Adresse ist unvollständig. Ein Beispiel: name@firma.de',
  beispiel: 'Das ist eine Beispiel-Adresse. Bitte geben Sie Ihre eigene E-Mail-Adresse ein.',
  wegwerf: 'Das ist eine Wegwerf-Adresse. Bitte geben Sie eine E-Mail-Adresse ein, unter der wir Sie erreichen.',
};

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
