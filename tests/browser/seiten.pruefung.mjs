import assert from 'node:assert/strict';

export async function pruefe(t) {
  // Pakete: drei Strecken, keine Preise, ein Weg zum Kontakt.
  await t.oeffne('/demo#/pakete');
  assert.deepEqual(await t.js(`[...document.querySelectorAll('[data-paket] .paket-name')].map(e => e.textContent)`), ['Befund', 'Aufbau', 'Übergabe']);
  assert.equal(await t.js(`/€|Euro|\\d\\s?EUR/.test(document.querySelector('main').innerText)`), false);
  assert.match(await t.text('main'), /Auch ohne Verkauf bleibt Ihnen ein besser geführtes Unternehmen\./);
  assert.match(await t.text('main'), /Kein Paket garantiert einen Verkauf oder einen Preis\./);
  assert.equal(await t.js(`document.querySelectorAll('main .btn-primary').length`), 1);
  assert.equal(await t.js(`document.querySelector('main .btn-primary').getAttribute('href')`), '#/kontakt');
  assert.equal(await t.js(`document.querySelectorAll('.fundament li').length`), 4);

  // Einordnung.
  await t.oeffne('/demo#/einordnung');
  assert.equal(await t.js(`document.querySelectorAll('.einordnung dt').length`), 7);
  assert.match(await t.text('main'), /noch kein Unternehmen/);

  // Beide sind in jeder Sicht erreichbar, weil sie nicht zur gezeigten Software gehören.
  await t.klick('[data-sicht="team"]');
  await t.oeffne('/demo#/pakete');
  assert.equal(await t.js('location.hash'), '#/pakete');
  await t.klick('[data-sicht="inhaber"]');

  // Falsche Adresse: eine eigene Seite mit Weg zurück, als „nicht gefunden“ gemeldet.
  assert.deepEqual(t.fehler(), [], 'bis hierher keine Fehler in der Konsole');
  for (const breite of [1280, 390]) {
    await t.oeffne('/gibt-es-nicht', breite, { bereit: false });
    await t.warteAuf('main h1');
    assert.equal(await t.text('h1'), 'Diese Seite gibt es nicht.');
    assert.equal(await t.js(`fetch('/gibt-es-nicht').then(a => a.status)`), 404);
    assert.equal(await t.js('document.documentElement.scrollWidth <= innerWidth'), true);
    const wege = await t.js(`[...document.querySelectorAll('main a.btn')].map(a => ({ ziel: a.getAttribute('href'), text: a.textContent.trim(), hoehe: Math.round(a.getBoundingClientRect().height) }))`);
    assert.deepEqual(wege.map(w => [w.ziel, w.text]), [['/', 'Zur Startseite'], ['/demo', 'Zur Demo']]);
    assert.ok(wege.every(w => w.hoehe >= 44));
    assert.equal(await t.js(`getComputedStyle(document.querySelector('h1')).fontFamily.includes('Barlow Condensed')`), true, 'Schrift geladen');
  }
  // Ein fehlendes Bild oder Skript bekommt keine ganze Seite, nur die Meldung.
  assert.equal(await t.js(`fetch('/js/gibt-es-nicht.js').then(a => a.status)`), 404);
  // Der Browser meldet jede dieser Antworten in der Konsole. Das ist hier gewollt; alles andere bleibt ein Fehler.
  assert.deepEqual(t.fehler().filter(f => !/status of 404/.test(f)), []);
  t.leereFehler();

  // Rechtsseiten: eigenständig, mit Rückweg, ohne Überlauf am Handy.
  for (const [pfad, titel] of [['/impressum', /Wer hinter Meisterwerk steht/], ['/datenschutz', /Was mit Ihren Daten geschieht/]]) {
    for (const breite of [1280, 390]) {
      await t.oeffne(pfad, breite, { bereit: false });
      await t.warteAuf('main h1');
      assert.match(await t.text('h1'), titel);
      assert.equal(await t.js('document.documentElement.scrollWidth <= innerWidth'), true, `${pfad} läuft bei ${breite} über`);
      assert.equal(await t.js(`getComputedStyle(document.querySelector('main p')).fontFamily.includes('Barlow')`), true, 'Schrift geladen');
      assert.equal(await t.js(`[...document.querySelectorAll('a[href="/demo"]')].length >= 1`), true);
    }
  }
  await t.oeffne('/datenschutz', 1280, { bereit: false });
  await t.warteAuf('main h1');
  assert.equal(await t.gibtEs('[data-entwurf]'), false);
  // Die Rechtsseiten folgen der Wahl von Hell und Dunkel in der Demo.
  await t.oeffne('/demo#/cockpit');
  await t.klick('[data-aktion="schema"]');
  await t.oeffne('/impressum', 1280, { bereit: false });
  await t.warteAuf('main h1');
  assert.equal(await t.js('document.documentElement.dataset.schema'), 'dunkel');

  for (const route of ['pakete', 'einordnung']) {
    await t.oeffne(`/demo#/${route}`, 390);
    assert.equal(await t.js('document.documentElement.scrollWidth <= innerWidth'), true, `${route} läuft über`);
  }
}
