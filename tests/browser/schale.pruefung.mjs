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
  // Die vier Reiter der ersten Gruppe passen am üblichen Handy ganz in die Zeile.
  assert.ok(await t.js(`(() => { const u = document.querySelector('.unterleiste'); return u.scrollWidth <= u.clientWidth; })()`), 'Reiterzeile ohne Abschneiden');
  assert.equal(await t.js(`[...document.querySelectorAll('.fussleiste a, .fussleiste button')].length`), 5);
  assert.ok(await t.js(`Math.min(...[...document.querySelectorAll('.fussleiste a, .fussleiste button, .kopf .btn')].filter(e => e.getClientRects().length).map(e => e.getBoundingClientRect().height)) >= 44`));
  assert.equal(await t.js(`[...document.querySelectorAll('.kopf .btn')].filter(e => e.getClientRects().length).length`), 3, 'Handy: Schrift, Farbschema, Kontakt');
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

  // Große Schrift: ein Knopf im Kopf, bleibt über das Neuladen, vergrößert den Inhalt und die Navigation.
  await t.leereSpeicher();
  await t.oeffne('/demo#/exit-score');
  const mass = `(() => { const r = e => document.querySelector(e).getBoundingClientRect().height; return { titel: r('main h1'), nav: r('[data-gliederung] a') }; })()`;
  const vorher = await t.js(mass);
  assert.equal(await t.js(`document.querySelector('[data-aktion="schrift"]').getAttribute('aria-pressed')`), 'false');
  assert.match(await t.js(`document.querySelector('[data-aktion="schrift"]').getAttribute('aria-label')`), /Große Schrift einschalten/);
  await t.klick('[data-aktion="schrift"]');
  assert.equal(await t.js('document.documentElement.dataset.schrift'), 'gross');
  assert.equal(await t.js(`document.querySelector('[data-aktion="schrift"]').getAttribute('aria-pressed')`), 'true');
  assert.match(await t.text('[data-meldung]'), /Große Schrift ist eingeschaltet/);
  const gross = await t.js(mass);
  assert.ok(gross.titel >= vorher.titel * 1.1, `Überschrift ${vorher.titel} → ${gross.titel}`);
  assert.ok(gross.nav >= vorher.nav, 'Navigation nicht kleiner');
  assert.ok(await t.js(`parseFloat(getComputedStyle(document.querySelector('[data-gliederung] a')).fontSize)`) >= 17, 'Navigation mindestens 17 Pixel');
  await t.oeffne('/demo#/exit-score');
  assert.equal(await t.js('document.documentElement.dataset.schrift'), 'gross');
  // Mit großer Schrift läuft kein Bildschirm seitlich über, vom kleinen Handy bis zum Desktop.
  const ueberlauf = [];
  for (const breite of [320, 390, 768, 1280]) {
    for (const route of ['cockpit', 'schritt/1', 'schritt/3', 'exit-score', 'kaeuferbrille', 'preishebel', 'aktionsplan', 'fahrplan', 'uebergabemappe', 'meine-zahlen',
      'ausfall', 'verlauf', 'unterlagen', 'bankblatt', 'woche', 'sichern', 'pakete', 'kontakt']) {
      await t.oeffne(`/demo#/${route}`, breite);
      if (!await t.js('document.documentElement.scrollWidth <= innerWidth')) ueberlauf.push(`${breite} #/${route}`);
    }
  }
  assert.deepEqual(ueberlauf, []);
  // Die Seitenleiste bleibt ganz erreichbar: Ihr letzter Eintrag lässt sich in den Blick rollen.
  await t.oeffne('/demo#/cockpit', 1280);
  assert.ok(await t.js(`(() => { const l = document.querySelector('.leiste'); return l.getBoundingClientRect().height <= innerHeight + 1; })()`), 'Seitenleiste nicht höher als das Fenster');
  await t.klick('[data-aktion="schrift"]');
  assert.equal(await t.js('document.documentElement.dataset.schrift || ""'), '');
  assert.match(await t.text('[data-meldung]'), /Normale Schrift/);
  await t.leereSpeicher();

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
