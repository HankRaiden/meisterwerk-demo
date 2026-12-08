// Verbindung zu Supabase, ohne Bibliothek. Von außen erreichbar sind nur
// Datenbankfunktionen, die neue Einträge annehmen oder eine Adresse bestätigen. Ist nichts eingerichtet,
// wird nichts gesendet.
import { KONFIG } from './konfig.js';

export function erzeugeVerbindung({ konfig = KONFIG, holen = (adresse, optionen) => fetch(adresse, optionen), frist = 8000 } = {}) {
  const eingerichtet = () => !!(konfig.url && konfig.schluessel);

  // mitAntwort: Die Datenbank gibt einen Wert zurück, der gebraucht wird.
  async function rufe(funktion, daten, mitAntwort = false) {
    if (!eingerichtet()) return { ok: false, grund: 'aus' };
    const abbruch = typeof AbortController === 'function' ? new AbortController() : null;
    const uhr = abbruch ? setTimeout(() => abbruch.abort(), frist) : null;
    try {
      const antwort = await holen(`${konfig.url.replace(/\/+$/, '')}/rest/v1/rpc/${funktion}`, {
        method: 'POST',
        keepalive: true,
        headers: { apikey: konfig.schluessel, Authorization: `Bearer ${konfig.schluessel}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(daten),
        signal: abbruch ? abbruch.signal : undefined,
      });
      if (antwort.ok) return mitAntwort ? { ok: true, wert: await antwort.json() } : { ok: true };
      // Zu viele Anfragen und Serverfehler sind vorübergehend, alles andere ist eine Ablehnung.
      return { ok: false, grund: antwort.status === 429 || antwort.status >= 500 ? 'netz' : 'abgelehnt' };
    } catch {
      return { ok: false, grund: 'netz' };
    } finally {
      if (uhr) clearTimeout(uhr);
    }
  }

  return {
    eingerichtet,
    sendeZugang: ({ email, geraet, einwilligung }) => rufe('demo_zugang', { p_email: email, p_geraet: geraet, p_einwilligung: einwilligung }),
    meldeStart: ({ geraet }) => rufe('demo_start', { p_geraet: geraet }),
    // Antwort: „bestaetigt“ oder „unbekannt“.
    bestaetige: schluessel => rufe('demo_bestaetigen', { p_schluessel: schluessel }, true),
    sendeKontakt: ({ name, email, unternehmen = '', telefon = '', branche = '', ergebnis = null, geraet, herkunft }) => rufe('kontakt_senden', {
      p_name: name, p_email: email, p_unternehmen: unternehmen, p_telefon: telefon, p_branche: branche, p_ergebnis: ergebnis, p_geraet: geraet, p_herkunft: herkunft,
    }),
  };
}

export const verbindung = erzeugeVerbindung();

// „mobil“ oder „computer“. Mehr wird über das Gerät nicht festgehalten.
export const geraetetyp = () => (window.matchMedia('(max-width: 899.98px)').matches ? 'mobil' : 'computer');
