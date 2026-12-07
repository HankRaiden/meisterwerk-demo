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
  assert.equal(await t.sichtbar('[data-entwurf]'), true);
  assert.match(await t.text('[data-entwurf]'), /Entwurf, vor Veröffentlichung zu prüfen/);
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
