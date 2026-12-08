// Edge Function „bestaetigung“: verschickt die Bitte um Bestätigung an alle
// offenen Einträge. Der Aufruf trägt keine Daten und gibt keine Adressen
// zurück. Zugang zur Datenbank und zum Postfach kommen nur aus der Umgebung
// von Supabase (Edge Functions → Secrets):
//   SMTP_BENUTZER  Anmeldename des Postfachs, meist die E-Mail-Adresse
//   SMTP_PASSWORT  Passwort des Postfachs
//   SMTP_HOST      nur, wenn es nicht smtp.mailbox.org ist
//   MAIL_ABSENDER  nur, wenn der Absender vom Anmeldenamen abweicht
import { laufe, einstellung, eingerichtet, befund } from './ablauf.js';

const umgebung = (name: string) => Deno.env.get(name);
const kopf = { 'Content-Type': 'application/json' };

function geheim(): string {
  try {
    const alle = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}');
    if (alle && typeof alle.default === 'string') return alle.default;
  } catch { /* ältere Projekte haben nur den einen Schlüssel */ }
  return Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
}

async function rufe(funktion: string, daten: unknown) {
  const schluessel = geheim();
  const antwort = await fetch(`${Deno.env.get('SUPABASE_URL')}/rest/v1/rpc/${funktion}`, {
    method: 'POST',
    headers: { apikey: schluessel, Authorization: `Bearer ${schluessel}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(daten),
  });
  if (!antwort.ok) throw new Error(`${funktion}: ${antwort.status}`);
  return antwort.status === 204 ? null : await antwort.json();
}

const db = {
  offen: async () => (await rufe('bestaetigung_offen', {})) ?? [],
  zurueck: async (id: string, zaehlen: boolean) => { await rufe('bestaetigung_zurueck', { p_id: id, p_zaehlen: zaehlen }); },
};

// Verschlüsselte Leitung zum Postausgang (Port 465).
async function oeffne(host: string, port: number) {
  const draht = await Deno.connectTls({ hostname: host, port });
  const lesen = new TextDecoder();
  const schreiben = new TextEncoder();
  const puffer = new Uint8Array(8192);
  return {
    lies: async () => {
      const menge = await draht.read(puffer);
      return menge === null ? null : lesen.decode(puffer.subarray(0, menge), { stream: true });
    },
    schreibe: async (text: string) => {
      const bytes = schreiben.encode(text);
      let stelle = 0;
      while (stelle < bytes.length) stelle += await draht.write(bytes.subarray(stelle));
    },
    schliesse: () => draht.close(),
  };
}

// Solange kein Passwort hinterlegt ist: prüft auf Wunsch, ob Datenbank und Postausgang erreichbar sind.
async function probe() {
  const e = einstellung(umgebung);
  let datenbank = false;
  let postausgang = false;
  try { await db.zurueck('00000000-0000-0000-0000-000000000000', false); datenbank = true; } catch { /* bleibt falsch */ }
  try {
    const leitung = await oeffne(e.host, e.port);
    const gruss = await Promise.race([leitung.lies(), new Promise<null>(fertig => setTimeout(() => fertig(null), 8000))]);
    postausgang = typeof gruss === 'string' && gruss.startsWith('220');
    try { await leitung.schreibe('QUIT\r\n'); } catch { /* egal */ }
    leitung.schliesse();
  } catch { /* bleibt falsch */ }
  return { ok: false, grund: 'nicht-eingerichtet', datenbank, postausgang };
}

// Fehlersuche ohne Anmeldung: schreibt Merkmale der Zugangsdaten und die
// Anmeldewege des Servers ins Protokoll. Nach außen geht nur „ok“.
async function diagnose() {
  const e = einstellung(umgebung);
  const ergebnis: Record<string, unknown> = { diagnose: befund(e) };
  try {
    const leitung = await oeffne(e.host, e.port);
    let puffer = '';
    const warte = async (fertig: (p: string) => boolean) => {
      const ende = Date.now() + 8000;
      while (!fertig(puffer) && Date.now() < ende) {
        const stueck = await Promise.race([leitung.lies(), new Promise<null>(f => setTimeout(() => f(null), 8000))]);
        if (stueck === null) break;
        puffer += stueck;
      }
    };
    await warte(p => /^\d{3} /m.test(p));
    ergebnis.gruss = puffer.slice(0, 3);
    puffer = '';
    await leitung.schreibe('EHLO meisterwerk\r\n');
    await warte(p => /^250 /m.test(p));
    ergebnis.anmeldewege = (puffer.split('\r\n').find(z => /^250[ -]AUTH /i.test(z)) || '').slice(9);
    try { await leitung.schreibe('QUIT\r\n'); } catch { /* egal */ }
    leitung.schliesse();
  } catch {
    ergebnis.leitung = 'nicht erreichbar';
  }
  console.log(JSON.stringify(ergebnis));
  return { ok: true, diagnose: 'im Protokoll' };
}

Deno.serve(async (anfrage: Request) => {
  if (anfrage.method !== 'POST') return new Response(JSON.stringify({ ok: false, grund: 'methode' }), { status: 405, headers: kopf });
  let wunsch: { probe?: boolean; diagnose?: boolean } = {};
  try { wunsch = await anfrage.json(); } catch { /* leerer Aufruf */ }
  if (wunsch && wunsch.diagnose === true) return new Response(JSON.stringify(await diagnose()), { headers: kopf });
  const ergebnis = wunsch && wunsch.probe === true && !eingerichtet(einstellung(umgebung))
    ? await probe()
    : await laufe({ umgebung, db, oeffne });
  // Ins Protokoll kommen nur Zahlen und Gründe, keine Adressen.
  console.log(JSON.stringify(ergebnis));
  return new Response(JSON.stringify(ergebnis), { headers: kopf });
});
