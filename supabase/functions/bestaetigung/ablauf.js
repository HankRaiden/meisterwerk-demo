// Ein Lauf: offene Bestätigungen aus der Datenbank holen, verschicken, und
// zurückgeben, was nicht hinausging. Datenbank und Leitung kommen von außen,
// damit sich der Ablauf ohne Netz prüfen lässt.
import { BETREFF, mailText, baueNachricht, sendeAlle, adresseSauber } from './post.js';

export function einstellung(umgebung) {
  const lies = name => String(umgebung(name) || '').trim();
  const benutzer = lies('SMTP_BENUTZER');
  return {
    host: lies('SMTP_HOST') || 'smtp.mailbox.org',
    // Supabase sperrt die Ports 25 und 587. Bleibt der Port mit sofortiger Verschlüsselung.
    port: Number(lies('SMTP_PORT')) || 465,
    benutzer,
    // Ein Enter nach dem Passwort landet im Feld von Supabase mit. Leerzeichen gehören zum Passwort.
    passwort: String(umgebung('SMTP_PASSWORT') || '').replace(/[\r\n]+$/, ''),
    von: lies('MAIL_ABSENDER') || benutzer,
    seite: (lies('SEITE') || 'https://lebenswerk-meisterwerk.vercel.app').replace(/\/+$/, ''),
  };
}

// Merkmale der Anmeldedaten fürs Protokoll. Das Passwort selbst kommt nie hinein.
export function befund(e) {
  const art = !e.benutzer ? 'fehlt' : !e.benutzer.includes('@') ? 'ohne @' : /@mailbox\.org$/i.test(e.benutzer) ? 'mailbox.org-Adresse' : 'Adresse einer eigenen Domain';
  return {
    host: e.host,
    port: e.port,
    benutzerArt: art,
    benutzerGleichAbsender: !!e.benutzer && e.benutzer.toLowerCase() === e.von.toLowerCase(),
    absenderGesetzt: !!e.von && e.von !== e.benutzer,
    passwortLaenge: e.passwort.length,
    passwortRandLeerzeichen: /^\s|\s$/.test(e.passwort),
  };
}

export const eingerichtet = e => !!(e.benutzer && e.passwort && adresseSauber(e.von));

export async function laufe({ umgebung, db, oeffne, jetzt = () => new Date(), kennung = () => crypto.randomUUID() }) {
  const e = einstellung(umgebung);
  // Ohne Zugang zum Postfach wird nichts aus der Datenbank geholt.
  if (!eingerichtet(e)) return { ok: false, grund: 'nicht-eingerichtet' };

  let zeilen;
  try { zeilen = await db.offen(); } catch { return { ok: false, grund: 'datenbank' }; }
  if (!zeilen.length) return { ok: true, gesendet: 0, fehler: 0 };

  // Eine Adresse, die nicht in eine Kopfzeile passt, wird nicht verschickt.
  const gut = zeilen.filter(z => adresseSauber(z.email) && /^[0-9a-f]{64}$/.test(z.schluessel));
  const schlecht = zeilen.filter(z => !gut.includes(z));
  const gibZurueck = (liste, zaehlen) => Promise.all(liste.map(z => db.zurueck(z.id, zaehlen).catch(() => {})));
  await gibZurueck(schlecht, true);
  if (!gut.length) return { ok: true, gesendet: 0, fehler: schlecht.length };

  let leitung;
  try { leitung = await oeffne(e.host, e.port); } catch {
    await gibZurueck(gut, false);
    return { ok: false, grund: 'postausgang' };
  }
  const nachrichten = gut.map(z => ({
    von: e.von,
    an: z.email,
    inhalt: baueNachricht({ von: e.von, an: z.email, betreff: BETREFF, text: mailText({ seite: e.seite, schluessel: z.schluessel }), datum: jetzt(), kennung: kennung() }),
  }));
  const lauf = await sendeAlle(leitung, { gruss: 'meisterwerk', benutzer: e.benutzer, passwort: e.passwort, nachrichten });

  let gesendet = 0;
  let fehler = schlecht.length;
  for (const [i, z] of gut.entries()) {
    const r = lauf.ergebnisse[i];
    if (r && r.ok) { gesendet += 1; continue; }
    // Ohne Ergebnis lag es an der Leitung oder der Anmeldung, nicht an der Adresse: kein Fehlversuch.
    await db.zurueck(z.id, !!(r && r.dauerhaft)).catch(() => {});
    fehler += 1;
  }
  if (!lauf.verbunden) return { ok: false, grund: lauf.grund, code: lauf.code, ...(lauf.antwort ? { antwort: lauf.antwort } : {}) };
  return { ok: true, gesendet, fehler, ...(lauf.grund ? { abbruch: lauf.grund } : {}) };
}
