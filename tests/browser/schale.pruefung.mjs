import assert from 'node:assert/strict';

export async function pruefe(t) {
  await t.oeffne('/demo#/cockpit');
  assert.match(await t.text('[data-lage]'), /27 von 100 Punkten belegt/);
  assert.match(await t.text('[data-lage]'), /Ein Ausschlussgrund ist offen\./);
  await t.warteBis(`document.querySelector('[data-wert="score"]').textContent === '38'`);
  assert.equal(await t.text('[data-wert="score-belegt"]'), '27');
  assert.equal(await t.text('[data-wert="treffer"]'), '1');
  assert.equal(await t.text('[data-wert="stunden"]'), '52');
  assert.equal(await t.js('document.querySelectorAll("main [data-schritt]").length'), 5);
  assert.match(await t.text('main [data-schritt="1"]'), /Es läuft auch mal ohne Sie\./);
  assert.equal(await t.js('document.querySelectorAll("[data-woche] li").length'), 3);
  assert.equal(await t.js('document.title'), 'Cockpit · Meisterwerk');
  assert.equal(await t.js('document.querySelectorAll("h1").length'), 1);

  // Unbekannte Adresse führt zur Startseite der Sicht.
  await t.oeffne('/demo#/quatsch');
  assert.equal(await t.js('location.hash'), '#/cockpit');
  await t.oeffne('/demo');
  assert.equal(await t.js('location.hash'), '#/cockpit');

  // Die Seitenleiste zeigt die fünf Sätze und markiert den offenen Bildschirm.
  assert.equal(await t.js(`document.querySelectorAll('.leiste a[href^="#/schritt/"]').length`), 5);
  assert.equal(await t.text('.leiste [aria-current="page"]'), 'Cockpit');
  await t.klick('.leiste a[href="#/schritt/1"]');
  await t.warteBis(`location.hash === '#/schritt/1'`);
  assert.match(await t.text('.leiste [aria-current="page"]'), /Es läuft auch mal ohne Sie\./);

  // Handy: kein seitliches Scrollen, untere Leiste statt Seitenleiste.
  await t.oeffne('/demo#/cockpit', 390);
  assert.equal(await t.js('document.documentElement.scrollWidth <= innerWidth'), true);
  assert.equal(await t.sichtbar('.leiste'), false);
  assert.equal(await t.sichtbar('.fussleiste'), true);
  assert.equal(await t.js(`[...document.querySelectorAll('.fussleiste a, .fussleiste button')].length`), 5);
  assert.ok(await t.js(`Math.min(...[...document.querySelectorAll('.fussleiste a, .fussleiste button, .kopf .btn')].map(e => e.getBoundingClientRect().height)) >= 44`));
  await t.klick('[data-aktion="mehr"]');
  await t.warteBis(`getComputedStyle(document.querySelector('.leiste')).visibility === 'visible'`);
  assert.equal(await t.sichtbar('.leiste'), true);
  await t.taste('Escape');
  // Das Schließen endet mit dem nächsten Bild des Browsers, nicht im selben Augenblick.
  await t.warteBis(`getComputedStyle(document.querySelector('.leiste')).visibility === 'hidden'`);
  assert.equal(await t.sichtbar('.leiste'), false);

  // Nichts kommt von fremden Adressen.
  const anfragen = await t.anfragen();
  assert.ok(anfragen.length > 5);
  assert.deepEqual(anfragen.filter(u => !u.startsWith(t.basis) && !u.startsWith('about:')), []);

  // Hell/Dunkel bleibt über das Neuladen erhalten.
  await t.klick('[data-aktion="schema"]');
  assert.equal(await t.js('document.documentElement.dataset.schema'), 'dunkel');
  await t.oeffne('/demo#/cockpit');
  assert.equal(await t.js('document.documentElement.dataset.schema'), 'dunkel');
  assert.notEqual(await t.js('getComputedStyle(document.body).backgroundColor'), 'rgb(242, 242, 243)');

  // Ohne eigene Wahl gilt die Einstellung des Geräts.
  await t.leereSpeicher(); await t.geraetDunkel(true);
  await t.oeffne('/demo#/cockpit');
  assert.equal(await t.js('document.documentElement.dataset.schema'), 'dunkel');
  await t.geraetDunkel(false);
  await t.warteBis(`document.documentElement.dataset.schema === 'hell'`);

  assert.match(await t.text('[data-demo-hinweis]'), /erfunden/);
  assert.equal(await t.gibtEs('[data-aktion="demo-zuruecksetzen"]'), true);

  // Zurücksetzen stellt das Beispiel wieder her.
  await t.klick('[data-aktion="schema"]');   // erste Änderung legt den Stand im Speicher an
  await t.js(`(() => { const z = JSON.parse(localStorage.getItem('mw:zustand:v1')); z.erledigt.beispiel = ['p1_top5_checklisten']; localStorage.setItem('mw:zustand:v1', JSON.stringify(z)); })()`);
  await t.oeffne('/demo#/cockpit');
  await t.warteBis(`document.querySelector('[data-wert="score"]').textContent === '44'`);
  assert.equal(await t.text('[data-wert="stunden"]'), '51');
  await t.klick('[data-aktion="demo-zuruecksetzen"]');
  await t.warteBis(`document.querySelector('[data-wert="score"]').textContent === '38'`);
}
