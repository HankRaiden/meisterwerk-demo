import assert from 'node:assert/strict';

const FORM = '#demo-starten';
const FELD = `${FORM} input[name="email"]`;
const FEHLER = `${FORM} [role="alert"]`;

export async function pruefe(t) {
  await t.setzeZugang(false);
  await t.leereSpeicher();

  // Ohne Zugang führt die Demo zur Landingpage, direkt zum Formular.
  await t.oeffne('/demo#/cockpit', 1280, { bereit: false });
  await t.warteBis(`location.pathname === '/' && location.hash === '#demo-starten'`);
  await t.warteAuf('html[data-bereit]');
  assert.equal(await t.text('h1'), 'Verkaufen Sie Ihr Unternehmen leichter. Und zu einem besseren Preis.');
  assert.match(await t.text('[data-claim]'), /Vom Lebenswerk zum Meisterwerk/);
  await t.warteBis(`document.activeElement === document.querySelector('${FELD}')`);
  assert.equal(await t.sichtbar('[data-zugang-hinweis]'), true, 'Hinweis, warum man hier gelandet ist');
  // Nutzen, Aufruf und Knopf stehen am Rechner im ersten Bild.
  const erstesBild = await t.js(`['h1', '[data-aufruf]', '${FORM} button[type="submit"]', '[data-nutzen]'].map(s => Math.round(document.querySelector(s).getBoundingClientRect().bottom + scrollY))`);
  assert.ok(erstesBild.every(unten => unten <= 900), `Kopf reicht über das erste Bild: ${erstesBild}`);

  // Alle Abschnitte sind da.
  for (const id of ['problem', 'formel', 'bekommen', 'ohne-verkauf', 'pakete', 'einordnung', 'kontakt']) assert.equal(await t.gibtEs(`section#${id}`), true, id);
  assert.equal(await t.js(`document.querySelectorAll('#formel [data-schritt]').length`), 5);
  assert.equal(await t.js(`document.querySelectorAll('#pakete [data-paket]').length`), 3);
  assert.equal(await t.js(`[...document.querySelectorAll('main h2')].length >= 6`), true);
  assert.equal(await t.js(`getComputedStyle(document.querySelector('h1')).fontFamily.includes('Barlow Condensed')`), true);

  // Leer absenden: Meldung am Feld, Fokus im Feld, nichts verlässt die Seite.
  await t.klick(`${FORM} button[type="submit"]`);
  assert.match(await t.text(FEHLER), /Bitte geben Sie Ihre E-Mail-Adresse ein/);
  assert.equal(await t.js(`document.querySelector('${FELD}').getAttribute('aria-invalid')`), 'true');
  assert.equal(await t.js(`document.activeElement === document.querySelector('${FELD}')`), true);
  assert.equal(await t.js(`document.querySelector('${FELD}').getAttribute('aria-describedby').split(' ').includes(document.querySelector('${FEHLER}').id)`), true);

  // Unvollständige Adresse: Meldung beim Verlassen, sie verschwindet beim Weitertippen.
  await t.tippe(FELD, 'chef@firma');
  await t.verlasse(FELD);
  assert.match(await t.text(FEHLER), /unvollständig/);
  await t.tippe(FELD, 'chef@firma.de');
  assert.equal(await t.sichtbar(FEHLER), false);
  assert.equal(await t.js(`document.querySelector('${FELD}').getAttribute('aria-invalid')`), 'false');
  assert.equal(await t.js(`document.querySelector('${FELD}').value`), 'chef@firma.de');

  // Absenden öffnet die Demo. Die Adresse ist gemerkt.
  await t.klick(`${FORM} button[type="submit"]`);
  await t.warteBis(`location.pathname === '/demo'`, 4000);
  await t.warteAuf('html[data-bereit="ja"]');
  assert.equal(await t.js('location.hash'), '#/cockpit');
  assert.equal(await t.js(`JSON.parse(localStorage.getItem('mw:zugang')).email`), 'chef@firma.de');
  // Ohne eingerichtete Datenbank bleibt die Adresse zum Nachreichen liegen, mit Wortlaut der Einwilligung.
  const offen = await t.js(`JSON.parse(localStorage.getItem('mw:zugang:offen'))`);
  assert.equal(offen.email, 'chef@firma.de');
  assert.equal(offen.geraet, 'computer');
  assert.match(offen.einwilligung, /willigen Sie ein/);
  // Der Übergang ist kurz und verschwindet von selbst; danach beginnt die Tour.
  await t.warteBis(`!document.querySelector('[data-uebergang]')`, 1600);
  await t.warteAuf('[data-tourkarte]');
  assert.equal(await t.js(`sessionStorage.getItem('mw:offen')`), '1');

  // Im selben Tab gibt es den Übergang kein zweites Mal.
  await t.oeffne('/demo#/cockpit');
  assert.equal(await t.gibtEs('[data-uebergang]'), false);

  // Zurück auf der Landingpage: kein Formular mehr, sondern der direkte Weg.
  await t.oeffne('/');
  assert.equal(await t.sichtbar(FORM), false);
  assert.equal(await t.sichtbar('[data-zugang-offen]'), true);
  assert.equal(await t.js(`document.querySelector('[data-zugang-offen] a.btn-primary').getAttribute('href')`), '/demo');
  assert.equal(await t.sichtbar('[data-zugang-hinweis]'), false);

  // Mit Bewegung: Der Übergang dauert höchstens 1,2 Sekunden.
  await t.js(`sessionStorage.clear()`);
  await t.bewegung(true);
  await t.oeffne('/demo#/cockpit');
  const beginn = Date.now();
  assert.equal(await t.gibtEs('[data-uebergang]'), true);
  await t.warteBis(`!document.querySelector('[data-uebergang]')`, 1500);
  assert.ok(Date.now() - beginn <= 1400, `Übergang dauerte ${Date.now() - beginn} ms`);
  await t.bewegung(false);

  // Automatische Einträge: Ist das versteckte Feld gefüllt, passiert nichts.
  await t.leereSpeicher();
  await t.oeffne('/');
  await t.tippe(FELD, 'bot@beispiel.de');
  await t.js(`document.querySelector('${FORM} input[name="website"]').value = 'http://spam.example'`);
  await t.klick(`${FORM} button[type="submit"]`);
  await t.warte(400);
  assert.equal(await t.js('location.pathname'), '/');
  assert.equal(await t.js(`localStorage.getItem('mw:zugang')`), null);
  assert.equal(await t.js(`getComputedStyle(document.querySelector('${FORM} input[name="website"]').closest('[data-falle]')).display`), 'none');

  // Lässt der Browser das Speichern nicht zu, sagt die Seite das, statt im Kreis zu leiten.
  await t.oeffne('/');
  await t.js(`Storage.prototype.setItem = () => { throw new Error('gesperrt'); }`);
  await t.tippe(FELD, 'chef@firma.de');
  await t.klick(`${FORM} button[type="submit"]`);
  assert.match(await t.text(FEHLER), /lässt das Speichern nicht zu/);
  assert.equal(await t.js('location.pathname'), '/');

  // Das zweite Formular am Ende der Seite öffnet die Demo genauso.
  await t.leereSpeicher();
  await t.oeffne('/');
  await t.tippe('#demo-starten-unten input[name="email"]', 'zweite@firma.de');
  await t.klick('#demo-starten-unten button[type="submit"]');
  await t.warteBis(`location.pathname === '/demo'`, 4000);
  assert.equal(await t.js(`JSON.parse(localStorage.getItem('mw:zugang')).email`), 'zweite@firma.de');

  // Nichts wird von fremden Servern geladen.
  const fremd = (await t.anfragen()).filter(adresse => !adresse.startsWith(t.basis) && !adresse.startsWith('data:') && !adresse.startsWith('about:'));
  assert.deepEqual(fremd, []);

  // Am Handy: kein Überlauf, Formular und Knopf im ersten Bild, Tippflächen groß genug.
  await t.leereSpeicher();
  for (const breite of [390, 320]) {
    await t.oeffne('/', breite);
    assert.equal(await t.js('document.documentElement.scrollWidth <= innerWidth'), true, `Überlauf bei ${breite}`);
    const knopf = await t.js(`(() => { const r = document.querySelector('${FORM} button[type="submit"]').getBoundingClientRect(); return { unten: r.bottom, hoehe: r.height }; })()`);
    assert.ok(knopf.unten <= 844, `„Demo starten“ liegt bei ${breite} unter dem ersten Bild (${Math.round(knopf.unten)})`);
    assert.equal(await t.sichtbar('[data-aufruf]'), true);
    assert.ok(knopf.hoehe >= 44);
    assert.equal(await t.js(`parseFloat(getComputedStyle(document.querySelector('${FELD}')).fontSize) >= 16`), true);
    const klein = await t.js(`[...document.querySelectorAll('a.btn, button, .lp-nav a, .lp-fuss a')].filter(e => e.getClientRects().length && e.getBoundingClientRect().height < 44).map(e => e.textContent.trim())`);
    assert.deepEqual(klein, [], 'Tippflächen unter 44 Pixel');
  }
  await t.setzeZugang(true);
}
