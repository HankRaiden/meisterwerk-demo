// Statischer Server für Entwicklung und Tests. Liefert web/ aus und setzt
// dieselben Kopfzeilen wie vercel.json, damit die Sicherheitsrichtlinie
// schon lokal gilt. Aufruf: node werkzeug/server.mjs  (Port über PORT)
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { dirname, extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const WURZEL = join(dirname(fileURLToPath(import.meta.url)), '..');
const WEB = join(WURZEL, 'web');
const ARTEN = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.ico': 'image/x-icon',
};

function kopfzeilen() {
  const v = JSON.parse(readFileSync(join(WURZEL, 'vercel.json'), 'utf8'));
  const alle = v.headers.find(h => h.source === '/(.*)');
  return Object.fromEntries((alle ? alle.headers : []).map(h => [h.key, h.value]));
}

async function finde(pfad) {
  // cleanUrls wie bei Vercel: /impressum liefert impressum.html
  for (const kandidat of [pfad, pfad + '.html', join(pfad, 'index.html')]) {
    try { if ((await stat(kandidat)).isFile()) return kandidat; } catch { /* nächster Kandidat */ }
  }
  return null;
}

// ohneDatenbank: liefert konfig.js mit leerer Konfiguration aus. So senden die
// automatischen Prüfungen nie an die echte Datenbank.
export function starte(port = 0, { ohneDatenbank = false } = {}) {
  const fest = kopfzeilen();
  const server = createServer(async (anfrage, antwort) => {
    try {
      const url = new URL(anfrage.url, 'http://lokal');
      const ziel = normalize(join(WEB, decodeURIComponent(url.pathname)));
      if (ziel !== WEB && !ziel.startsWith(WEB + sep)) { antwort.writeHead(403).end('Nicht erlaubt'); return; }
      const datei = await finde(ziel);
      if (!datei) {
        // Wie bei Vercel: Eine falsche Seitenadresse bekommt 404.html, eine fehlende Datei nur die Meldung.
        if (extname(ziel) === '') { antwort.writeHead(404, { ...fest, 'content-type': ARTEN['.html'], 'cache-control': 'no-store' }).end(await readFile(join(WEB, '404.html'))); return; }
        antwort.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('Nicht gefunden'); return;
      }
      let inhalt = await readFile(datei);
      if (ohneDatenbank && datei === join(WEB, 'js', 'konfig.js')) {
        inhalt = inhalt.toString('utf8').replace(/export const KONFIG = \{[^}]*\};/, "export const KONFIG = { url: '', schluessel: '' };");
      }
      antwort.writeHead(200, { ...fest, 'content-type': ARTEN[extname(datei)] || 'application/octet-stream', 'cache-control': 'no-store' });
      antwort.end(inhalt);
    } catch (fehler) {
      antwort.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' }).end('Fehler');
    }
  });
  return new Promise(fertig => server.listen(port, '127.0.0.1', () => fertig({ server, port: server.address().port })));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { port } = await starte(Number(process.env.PORT) || 4173);
  console.log(`Meisterwerk-Demo läuft auf http://127.0.0.1:${port}`);
}
