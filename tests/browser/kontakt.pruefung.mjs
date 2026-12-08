import assert from 'node:assert/strict';

const richteEin = t => t.js(`import('/js/konfig.js').then(m => { m.KONFIG.url = 'https://test.supabase.co'; m.KONFIG.schluessel = 'oeffentlich'; return true; })`);
const antworte = (t, art) => t.js(`(() => {
  window.__aufrufe = []; 
  window.fetch = (adresse, optionen) => { window.__aufrufe.push({ adresse: String(adresse), koerper: JSON.parse(optionen.body) });
    return ${art === 'gut' ? `new Promise(r => setTimeout(() => r(new Response(null, { status: 204 })), 300))` : art === 'netz' ? `Promise.reject(new TypeError('Failed to fetch'))` : `new Promise(() => {})`}; };
})()`);

export async function pruefe(t) {
  // In der Demo: der Bildschirm Kontakt ist kein Platzhalter mehr.
  await t.oeffne('/demo#/kontakt');
  assert.match(await t.text('main h1'), /Sprechen wir über Ihr Unternehmen/);
  assert.equal(await t.js(`document.querySelectorAll('main form [name]').length`), 6, 'fünf Felder und die Falle');
  assert.equal(await t.gibtEs('main [name="ergebnis"]'), false, 'ohne eigene Zahlen kein Häkchen');
  assert.equal(await t.js(`getComputedStyle(document.querySelector('main [name="website"]').closest('[data-falle]')).display`), 'none');
  assert.equal(await t.js(`[...document.querySelectorAll('main form label')].length >= 5`), true);
  assert.equal(await t.js(`document.querySelector('main form a[href="/datenschutz"]') !== null`), true);

  // Leer absenden: zwei Meldungen, Fokus im ersten falschen Feld.
  await t.klick('main [data-aktion="senden"]');
  assert.equal(await t.js('document.querySelectorAll("main [data-fehler]").length'), 2);
  assert.equal(await t.js(`document.activeElement.name`), 'name');
  assert.equal(await t.js(`document.querySelector('main [name="name"]').getAttribute('aria-invalid')`), 'true');

  // Meldung verschwindet beim Tippen; Telefon wird beim Verlassen geprüft.
  await t.tippe('main [name="name"]', 'Test Person');
  assert.equal(await t.js('document.querySelectorAll("main [data-fehler]").length'), 1);
  await t.tippe('main [name="telefon"]', 'abc'); await t.verlasse('main [name="telefon"]');
  assert.match(await t.text('main [data-fehler-fuer="telefon"]'), /Ziffern/);
  await t.tippe('main [name="telefon"]', '+49 30 1234567');
  await t.tippe('main [name="email"]', 'test@beispielbetrieb.de');
  assert.equal(await t.js('document.querySelectorAll("main [data-fehler]").length'), 0);

  // Senden: ein Aufruf trotz Doppelklick, danach die Bestätigung im selben Bildschirm.
  await richteEin(t);
  await antworte(t, 'gut');
  await t.klick('main [data-aktion="senden"]');
  assert.equal(await t.js(`document.querySelector('main [data-aktion="senden"]').getAttribute('aria-busy')`), 'true');
  await t.klick('main [data-aktion="senden"]');
  await t.warteAuf('main [data-gesendet]');
  const aufrufe = await t.js('window.__aufrufe');
  assert.equal(aufrufe.length, 1);
  assert.equal(aufrufe[0].adresse, 'https://test.supabase.co/rest/v1/rpc/kontakt_senden');
  assert.deepEqual(aufrufe[0].koerper, { p_name: 'Test Person', p_email: 'test@beispielbetrieb.de', p_unternehmen: '', p_telefon: '+49 30 1234567', p_branche: '', p_ergebnis: null, p_geraet: 'computer', p_herkunft: 'demo' });
  assert.match(await t.text('main [data-gesendet]'), /Ihre Anfrage ist angekommen/);
  assert.equal(await t.gibtEs('main form'), false);
  assert.equal(await t.js(`document.querySelector('main [data-gesendet]').contains(document.activeElement)`), true);

  // Netzfehler: Ausweg mit E-Mail-Adresse, die Eingaben stehen noch da.
  await t.oeffne('/demo#/kontakt');
  await richteEin(t);
  await antworte(t, 'netz');
  await t.tippe('main [name="name"]', 'Test Person'); await t.tippe('main [name="email"]', 'test@beispielbetrieb.de'); await t.tippe('main [name="unternehmen"]', 'Muster GmbH');
  await t.klick('main [data-aktion="senden"]');
  await t.warteAuf('main [data-ausweg]:not([hidden])');
  assert.match(await t.text('main [data-ausweg]'), /info@felipe-holanda\.com/);
  assert.equal(await t.js(`document.querySelector('main [data-ausweg] a').getAttribute('href').startsWith('mailto:info@felipe-holanda.com')`), true);
  assert.equal(await t.js(`document.querySelector('main [name="unternehmen"]').value`), 'Muster GmbH');
  assert.equal(await t.js(`document.querySelector('main [data-aktion="senden"]').getAttribute('aria-busy')`), null);

  // Ohne eingerichtete Datenbank: derselbe Ausweg, kein Aufruf.
  await t.oeffne('/demo#/kontakt');
  await t.tippe('main [name="name"]', 'Test Person'); await t.tippe('main [name="email"]', 'test@beispielbetrieb.de');
  await t.klick('main [data-aktion="senden"]');
  await t.warteAuf('main [data-ausweg]:not([hidden])');

  // Automatische Einträge: gefüllte Falle sendet nichts und zeigt trotzdem die Bestätigung.
  await t.oeffne('/demo#/kontakt');
  await richteEin(t); await antworte(t, 'gut');
  await t.tippe('main [name="name"]', 'Bot'); await t.tippe('main [name="email"]', 'bot@beispielbetrieb.de');
  await t.js(`document.querySelector('main [name="website"]').value = 'http://spam.example'`);
  await t.klick('main [data-aktion="senden"]');
  await t.warteAuf('main [data-gesendet]');
  assert.equal(await t.js('window.__aufrufe.length'), 0);

  // Mit eigenen Zahlen: Häkchen, nicht vorangekreuzt; angekreuzt geht das Ergebnis ohne Eurobeträge mit.
  await t.oeffne('/demo#/meine-zahlen');
  for (const [frage, wert] of [['prozess_dokumentation', '40'], ['inhaber_unabhaengigkeit', '5']]) await t.tippe(`[data-frage="${frage}"]`, wert);
  await t.klick('[data-aktion="weiter"]'); await t.klick('[data-aktion="weiter"]');
  await t.tippe('[data-eingabe="jahresergebnis"]', '800000'); await t.tippe('[data-eingabe="faktor"]', '5');
  await t.klick('[data-aktion="auswerten"]');
  await t.warteBis(`location.hash === '#/ergebnis'`);
  await t.klick('main a[href="#/kontakt"]');
  await t.warteAuf('main [name="ergebnis"]');
  assert.equal(await t.js(`document.querySelector('main [name="ergebnis"]').checked`), false);
  await richteEin(t); await antworte(t, 'gut');
  await t.tippe('main [name="name"]', 'Test Person'); await t.tippe('main [name="email"]', 'test@beispielbetrieb.de');
  await t.klick('main [name="ergebnis"]');
  await t.klick('main [data-aktion="senden"]');
  await t.warteAuf('main [data-gesendet]');
  const mit = (await t.js('window.__aufrufe'))[0].koerper.p_ergebnis;
  assert.deepEqual(Object.keys(mit).sort(), ['kaeuferbrille', 'messwerte', 'score', 'stufe', 'wunschtermin']);
  assert.equal(mit.messwerte.prozess_dokumentation, 40);
  assert.equal(/800000|jahresergebnis|faktor/.test(JSON.stringify(mit)), false);

  // Die Demo startet auch in einem neuen Tab ohne Datenbank. Die hängende Verbindung prüft tests/technik/verbindung.test.mjs.
  await t.js('sessionStorage.clear()');
  await t.oeffne('/demo#/cockpit');
  assert.equal(await t.gibtEs('[data-lage]'), true);

  // Auf der Landingpage steht dasselbe Formular, mit eigener Herkunft.
  await t.oeffne('/');
  await t.warteAuf('#kontakt form [name="name"]');
  assert.equal(await t.gibtEs('#kontakt .lp-kontaktwege'), false, 'der Ausweg ohne Skript ist ersetzt');
  await richteEin(t); await antworte(t, 'gut');
  await t.tippe('#kontakt [name="name"]', 'Test Person'); await t.tippe('#kontakt [name="email"]', 'test@beispielbetrieb.de');
  await t.klick('#kontakt [data-aktion="senden"]');
  await t.warteAuf('#kontakt [data-gesendet]');
  assert.equal((await t.js('window.__aufrufe'))[0].koerper.p_herkunft, 'landingpage');
  for (const breite of [390, 320]) {
    await t.oeffne('/', breite);
    await t.warteAuf('#kontakt form [name="name"]');
    assert.equal(await t.js('document.documentElement.scrollWidth <= innerWidth'), true, `Überlauf bei ${breite}`);
    assert.equal(await t.js(`[...document.querySelectorAll('#kontakt input:not([name="website"]):not([type="checkbox"])')].every(e => parseFloat(getComputedStyle(e).fontSize) >= 16 && e.getBoundingClientRect().height >= 44)`), true);
  }
  await t.oeffne('/demo#/kontakt', 390);
  assert.equal(await t.js('document.documentElement.scrollWidth <= innerWidth'), true);
}
