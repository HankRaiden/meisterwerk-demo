// Steuert Chrome ohne Fenster über das DevTools-Protokoll und liefert die
// Seite über werkzeug/server.mjs aus. Muster: meisterwerk-ai/tests/geraete_messung.mjs
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { starte as starteServer } from '../../werkzeug/server.mjs';

const KANDIDATEN = [
  process.env.CHROME,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
];
export const chromePfad = () => KANDIDATEN.find(p => p && existsSync(p)) || null;

const warte = ms => new Promise(r => setTimeout(r, ms));
const ZUGANG = `try { localStorage.setItem('mw:zugang', JSON.stringify({ email: 'inhaber@beispielbetrieb.de', zeit: '2026-12-07T10:00:00.000Z' })); } catch {}`;

export async function starte() {
  const chrome = chromePfad();
  if (!chrome) throw new Error('Chrome nicht gefunden');
  const { server, port: serverPort } = await starteServer(0, { ohneDatenbank: true });
  const basis = `http://127.0.0.1:${serverPort}`;
  const port = 9400 + Math.floor(Math.random() * 400);
  const profil = mkdtempSync(join(tmpdir(), 'mw-chrome-'));
  const prozess = spawn(chrome, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
    `--remote-debugging-port=${port}`, `--user-data-dir=${profil}`, 'about:blank'], { stdio: 'ignore' });

  let seiten;
  for (let i = 0; i < 80 && !seiten; i++) {
    try { const liste = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); if (liste.some(z => z.type === 'page')) seiten = liste; } catch { /* noch nicht da */ }
    if (!seiten) await warte(150);
  }
  const schliesse = async () => {
    try { ws && ws.close(); } catch { /* egal */ }
    try { prozess.kill(); } catch { /* egal */ }
    await new Promise(r => server.close(r));
    try { rmSync(profil, { recursive: true, force: true }); } catch { /* egal */ }
  };
  let ws;
  if (!seiten) { await schliesse(); throw new Error('Chrome ist nicht gestartet.'); }

  ws = new WebSocket(seiten.find(z => z.type === 'page').webSocketDebuggerUrl);
  await new Promise((gut, schlecht) => { ws.addEventListener('open', gut); ws.addEventListener('error', schlecht); });
  let nr = 0;
  const offen = new Map();
  let anfragen = [];
  let fehler = [];
  ws.addEventListener('message', e => {
    const m = JSON.parse(e.data);
    if (m.id && offen.has(m.id)) { offen.get(m.id)(m); offen.delete(m.id); return; }
    if (m.method === 'Network.requestWillBeSent') anfragen.push(m.params.request.url);
    if (m.method === 'Runtime.exceptionThrown') fehler.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') fehler.push(m.params.entry.text);
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') fehler.push(m.params.args.map(a => a.value ?? a.description ?? '').join(' '));
  });
  const cdp = (method, params = {}) => new Promise((gut, schlecht) => {
    const id = ++nr;
    const uhr = setTimeout(() => { offen.delete(id); schlecht(new Error(`Keine Antwort auf ${method}`)); }, 15000);
    offen.set(id, m => { clearTimeout(uhr); gut(m); });
    ws.send(JSON.stringify({ id, method, params }));
  });
  for (const bereich of ['Page', 'Network', 'Runtime', 'Log']) await cdp(`${bereich}.enable`);
  // Ohne Bewegung laufen die Prüfungen gleichmäßig; bewegung(true) schaltet sie ein.
  // Das Farbschema des Geräts ist fest hell, damit die Prüfungen überall gleich laufen.
  const medien = { bewegung: false, dunkel: false };
  const setzeMedien = () => cdp('Emulation.setEmulatedMedia', { features: [
    { name: 'prefers-reduced-motion', value: medien.bewegung ? 'no-preference' : 'reduce' },
    { name: 'prefers-color-scheme', value: medien.dunkel ? 'dark' : 'light' }] });
  const bewegung = an => { medien.bewegung = an; return setzeMedien(); };
  const geraetDunkel = an => { medien.dunkel = an; return setzeMedien(); };
  await setzeMedien();
  // Wie ein Fenster im Vordergrund: Fokus- und Blur-Ereignisse feuern wie beim Menschen.
  await cdp('Emulation.setFocusEmulationEnabled', { enabled: true });
  let zugangSkript = (await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ZUGANG })).result.identifier;

  async function js(ausdruck) {
    const antwort = await cdp('Runtime.evaluate', { expression: ausdruck, awaitPromise: true, returnByValue: true });
    // Wechselt die Seite genau während der Abfrage, kommt keine Antwort der Seite, sondern ein Fehler des Browsers.
    if (!antwort.result) throw Object.assign(new Error(`Seite wechselt gerade: ${antwort.error?.message || 'keine Antwort'}`), { seitenwechsel: true });
    if (antwort.result.exceptionDetails) {
      const d = antwort.result.exceptionDetails;
      throw new Error(`Fehler in der Seite: ${d.exception?.description || d.text}\n  bei: ${ausdruck.slice(0, 200)}`);
    }
    return antwort.result.result.value;
  }

  async function warteAuf(selektor, ms = 5000) {
    const ende = Date.now() + ms;
    const frage = `!!document.querySelector(${JSON.stringify(selektor)})`;
    while (Date.now() < ende) { if (await js(frage)) return; await warte(40); }
    throw new Error(`Nicht gefunden: ${selektor} (Adresse ${await js('location.href')})`);
  }

  // Wartet, bis ein Ausdruck wahr wird. Für Zahlen, die kurz hochzählen.
  async function warteBis(ausdruck, ms = 5000) {
    const ende = Date.now() + ms;
    // Ein Seitenwechsel mitten in der Abfrage heißt nur: noch nicht so weit.
    while (Date.now() < ende) { if (await js(ausdruck).catch(f => { if (f.seitenwechsel) return false; throw f; })) return; await warte(40); }
    throw new Error(`Wurde nicht wahr: ${ausdruck.slice(0, 200)}`);
  }

  // Das erste sichtbare Element zum Selektor, als Ausdruck für die Seite.
  const sichtbares = selektor => `[...document.querySelectorAll(${JSON.stringify(selektor)})].find(e => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden' && e.checkVisibility())`;

  return {
    basis, js, warteAuf, warteBis, warte, bewegung, geraetDunkel,
    cdp,
    // Öffnet eine Adresse. Wartet, bis die Seite sich als bereit meldet
    // (data-bereit an <html>), sofern sie das tut.
    // beruehrung: ein Gerät mit Finger statt Maus, auch in der Breite eines Tablets im Querformat.
    async oeffne(pfad, breite = 1280, { bereit = true, beruehrung } = {}) {
      const mobil = breite < 900;
      await cdp('Emulation.setDeviceMetricsOverride', { width: breite, height: mobil ? 844 : 900, deviceScaleFactor: 1, mobile: mobil });
      await cdp('Emulation.setTouchEmulationEnabled', { enabled: beruehrung === undefined ? mobil : beruehrung });
      await cdp('Page.navigate', { url: 'about:blank' });
      await cdp('Page.navigate', { url: basis + pfad });
      if (bereit) await warteAuf('html[data-bereit]');
      await js('document.fonts.ready.then(() => true)');
    },
    // Mit oder ohne gemerkten Zugang zur Demo (Standard: mit).
    async setzeZugang(an) {
      if (zugangSkript) { await cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier: zugangSkript }); zugangSkript = null; }
      if (an) zugangSkript = (await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ZUGANG })).result.identifier;
    },
    // Leert den Speicher der Seite, damit jede Prüfung frisch beginnt.
    async leereSpeicher() {
      await cdp('Storage.clearDataForOrigin', { origin: basis, storageTypes: 'local_storage,session_storage' });
    },
    // Wählt einen Eintrag der Seitenleiste wie ein Besucher: erst die Gruppe aufklappen, dann der Eintrag.
    async ausMenue(route) {
      const eintrag = `[data-gliederung] a[href="#/${route}"]`;
      await warteAuf(eintrag);
      const zu = await js(`(() => { const d = document.querySelector(${JSON.stringify(eintrag)}).closest('details'); return !!d && !d.open; })()`);
      if (zu) await this.klick(`[data-gliederung] details:has(a[href="#/${route}"]) > summary`);
      await this.klick(eintrag);
    },
    async klick(selektor) {
      await warteAuf(selektor);
      // Ein Mensch tippt erst, wenn er das Ziel sieht: kurz auf das Einblenden warten.
      await warteBis(`!!${sichtbares(selektor)}`, 1500).catch(() => {});
      const ok = await js(`(() => { const e = ${sichtbares(selektor)}; if (!e) return false; e.scrollIntoView({ block: 'center' }); e.click(); return true; })()`);
      if (!ok) throw new Error(`Nicht sichtbar: ${selektor}`);
      await warte(30);
    },
    // Tippt in ein Feld und meldet die Eingabe so, wie es ein Mensch auslöst.
    async tippe(selektor, text) {
      await warteAuf(selektor);
      const ok = await js(`(() => { const e = ${sichtbares(selektor)}; if (!e) return false; e.focus();
        const setzer = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e), 'value').set; setzer.call(e, ${JSON.stringify(String(text))});
        e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
      if (!ok) throw new Error(`Nicht sichtbar: ${selektor}`);
      await warte(30);
    },
    async verlasse(selektor) { await js(`document.querySelector(${JSON.stringify(selektor)}).blur()`); await warte(30); },
    async taste(key) {
      // Enter trägt wie auf einer echten Tastatur ein Zeichen: Erst damit löst der Browser Knöpfe und Klappen aus.
      for (const type of ['keyDown', 'keyUp']) await cdp('Input.dispatchKeyEvent', { type, key, code: key, windowsVirtualKeyCode: { Escape: 27, Enter: 13, Tab: 9 }[key] || 0, ...(key === 'Enter' && type === 'keyDown' ? { text: '\r' } : {}) });
      await warte(30);
    },
    async text(selektor) {
      await warteAuf(selektor);
      return js(`(() => { const e = ${sichtbares(selektor)} || document.querySelector(${JSON.stringify(selektor)}); return e.textContent.replace(/\\s+/g, ' ').trim(); })()`);
    },
    async gibtEs(selektor) { return js(`!!document.querySelector(${JSON.stringify(selektor)})`); },
    async sichtbar(selektor) { return js(`!!${sichtbares(selektor)}`); },
    // Speichert ein Bild der Seite (ganz oder nur der sichtbare Teil).
    async bild(datei, ganz = false) {
      const antwort = await cdp('Page.captureScreenshot', { format: 'png', captureBeyondViewport: ganz });
      writeFileSync(datei, Buffer.from(antwort.result.data, 'base64'));
    },
    anfragen: async () => [...anfragen],
    leereAnfragen() { anfragen = []; },
    fehler: () => [...fehler],
    leereFehler() { fehler = []; },
    schliesse,
  };
}
