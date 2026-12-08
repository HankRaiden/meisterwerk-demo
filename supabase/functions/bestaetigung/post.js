// Bestätigungs-Mail: Wortlaut, Aufbau der Nachricht und das Gespräch mit dem
// Postausgang (SMTP). Ohne Bibliothek; läuft in Deno und in Node.

export const BETREFF = 'Meisterwerk: Bitte bestätigen Sie Ihre E-Mail-Adresse';

// Der Wortlaut enthält keine Werbung: nur die Bitte um Bestätigung.
export function mailText({ seite, schluessel }) {
  return [
    'Guten Tag,',
    '',
    'Sie haben die Meisterwerk-Demo geöffnet und dabei diese E-Mail-Adresse angegeben. Bitte bestätigen Sie, dass die Adresse Ihnen gehört:',
    '',
    `${seite}/bestaetigen#${schluessel}`,
    '',
    'Erst nach Ihrer Bestätigung schreiben wir Ihnen zur Demo und zu Meisterwerk. Sie können das jederzeit widerrufen. Eine kurze Antwort auf diese E-Mail genügt.',
    '',
    'Waren Sie das nicht? Dann müssen Sie nichts tun. Ohne Ihre Bestätigung schreiben wir Ihnen nicht.',
    '',
    'Freundliche Grüße',
    'Felipe Medeiros Holanda',
    'Meisterwerk',
    `${seite}/impressum`,
  ].join('\n');
}

const bytes = text => new TextEncoder().encode(text);
export function b64(text) {
  let binaer = '';
  for (const b of bytes(text)) binaer += String.fromCharCode(b);
  return btoa(binaer);
}

// Eine Adresse, die gefahrlos in eine SMTP-Zeile passt.
export const adresseSauber = a => typeof a === 'string' && a.length <= 254 && /^[^\s<>@,;:"()[\]\\]+@[^\s<>@,;:"()[\]\\]+$/.test(a);

// Kopfzeilen dürfen nur ASCII tragen. Umlaute werden nach RFC 2047 verpackt, in Stücken von höchstens 39 Bytes, damit keine Zeile über 76 Zeichen wächst.
export function kopfwort(text) {
  if (/^[\x20-\x7e]*$/.test(text)) return text;
  const stuecke = [];
  let stueck = '';
  for (const zeichen of text) {
    if (bytes(stueck + zeichen).length > 39) { stuecke.push(stueck); stueck = ''; }
    stueck += zeichen;
  }
  if (stueck) stuecke.push(stueck);
  return stuecke.map(s => `=?UTF-8?B?${b64(s)}?=`).join('\r\n ');
}

const TAGE = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONATE = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const zwei = n => String(n).padStart(2, '0');
const datumszeile = d => `${TAGE[d.getUTCDay()]}, ${zwei(d.getUTCDate())} ${MONATE[d.getUTCMonth()]} ${d.getUTCFullYear()} ${zwei(d.getUTCHours())}:${zwei(d.getUTCMinutes())}:${zwei(d.getUTCSeconds())} +0000`;

export function baueNachricht({ von, an, betreff, text, datum, kennung, name = 'Meisterwerk' }) {
  const rumpf = b64(text.replace(/\r?\n/g, '\r\n')).match(/.{1,76}/g) || [];
  return [
    `From: ${kopfwort(name)} <${von}>`,
    `To: <${an}>`,
    `Subject: ${kopfwort(betreff)}`,
    `Date: ${datumszeile(datum)}`,
    `Message-ID: <${kennung}@${von.split('@')[1]}>`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=utf-8',
    'Content-Transfer-Encoding: base64',
    'Auto-Submitted: auto-generated',
    '',
    ...rumpf,
  ].join('\r\n');
}

// Liest ganze Antworten des Servers: „250-…“ geht weiter, „250 …“ schließt ab.
function leser(leitung, frist) {
  let puffer = '';
  return async function lies() {
    for (;;) {
      const zeilen = puffer.split('\r\n');
      const ende = zeilen.findIndex((z, i) => i < zeilen.length - 1 && /^\d{3}( |$)/.test(z));
      if (ende >= 0) {
        puffer = zeilen.slice(ende + 1).join('\r\n');
        return { code: Number(zeilen[ende].slice(0, 3)), text: zeilen.slice(0, ende + 1).join('\n') };
      }
      let uhr;
      const stueck = await Promise.race([
        leitung.lies(),
        new Promise((_, nein) => { uhr = setTimeout(() => nein(new Error('frist')), frist); }),
      ]).finally(() => clearTimeout(uhr));
      if (stueck === null) throw new Error('ende');
      puffer += stueck;
    }
  };
}

// Verschickt die Nachrichten über eine offene, verschlüsselte Leitung.
// Ergebnis: verbunden (Anmeldung gelungen) und je Nachricht, in derselben Reihenfolge, ok oder der Grund.
// Fehlt für eine Nachricht das Ergebnis, ist die Leitung vorher abgerissen.
export async function sendeAlle(leitung, { gruss = 'localhost', benutzer, passwort, nachrichten, frist = 15000 }) {
  const lies = leser(leitung, frist);
  const sage = async zeile => { await leitung.schreibe(`${zeile}\r\n`); return lies(); };
  const ergebnisse = [];
  let verbunden = false;
  try {
    let a = await lies();
    if (a.code !== 220) return { verbunden, grund: 'gruss', code: a.code, ergebnisse };
    a = await sage(`EHLO ${gruss}`);
    if (a.code !== 250) return { verbunden, grund: 'gruss', code: a.code, ergebnisse };
    const wege = (a.text.split('\n').find(z => /^250[ -]AUTH /i.test(z)) || '').toUpperCase().split(/\s+/);
    if (wege.includes('PLAIN')) {
      a = await sage(`AUTH PLAIN ${b64(`\u0000${benutzer}\u0000${passwort}`)}`);
    } else if (wege.includes('LOGIN')) {
      a = await sage('AUTH LOGIN');
      if (a.code === 334) a = await sage(b64(benutzer));
      if (a.code === 334) a = await sage(b64(passwort));
    } else {
      return { verbunden, grund: 'anmeldung', code: 0, ergebnisse };
    }
    // Die Antwort des Servers enthält keine Zugangsdaten und nennt oft die Ursache.
    if (a.code !== 235) return { verbunden, grund: 'anmeldung', code: a.code, antwort: a.text.replace(/\s+/g, ' ').trim().slice(0, 160), ergebnisse };
    verbunden = true;

    const zurueck = async (schritt, code, dauerhaft) => { await sage('RSET'); return { ok: false, schritt, code, dauerhaft }; };
    for (const n of nachrichten) {
      a = await sage(`MAIL FROM:<${n.von}>`);
      if (a.code !== 250) { ergebnisse.push(await zurueck('von', a.code, false)); continue; }
      a = await sage(`RCPT TO:<${n.an}>`);
      if (a.code !== 250 && a.code !== 251) { ergebnisse.push(await zurueck('an', a.code, a.code >= 500)); continue; }
      a = await sage('DATA');
      if (a.code !== 354) { ergebnisse.push(await zurueck('daten', a.code, false)); continue; }
      // Eine Zeile, die mit einem Punkt beginnt, würde die Nachricht vorzeitig beenden.
      a = await sage(`${n.inhalt.replace(/(^|\r\n)\./g, '$1..')}\r\n.`);
      ergebnisse.push(a.code === 250 ? { ok: true } : { ok: false, schritt: 'inhalt', code: a.code, dauerhaft: a.code >= 500 });
    }
    try { await leitung.schreibe('QUIT\r\n'); } catch { /* die Post ist schon draußen */ }
    return { verbunden, ergebnisse };
  } catch {
    return { verbunden, grund: 'leitung', code: 0, ergebnisse };
  } finally {
    try { leitung.schliesse(); } catch { /* schon zu */ }
  }
}
