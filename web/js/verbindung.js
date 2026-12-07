// Verbindung zu Supabase, ohne Bibliothek. Von außen erreichbar sind nur
// Datenbankfunktionen, die neue Einträge annehmen. Ist nichts eingerichtet,
// wird nichts gesendet.
import { KONFIG } from './konfig.js';

export function erzeugeVerbindung({ konfig = KONFIG, holen = (adresse, optionen) => fetch(adresse, optionen), frist = 6000 } = {}) {
  const eingerichtet = () => !!(konfig.url && konfig.schluessel);

  async function rufe(funktion, daten) {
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
      if (antwort.ok) return { ok: true };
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
  };
}

export const verbindung = erzeugeVerbindung();

// „mobil“ oder „computer“. Mehr wird über das Gerät nicht festgehalten.
export const geraetetyp = () => (window.matchMedia('(max-width: 899.98px)').matches ? 'mobil' : 'computer');
