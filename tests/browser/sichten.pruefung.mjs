import assert from 'node:assert/strict';

const VERBOTEN = `/verkauf|käufer|exit|preis|übergabe/i`;
const appText = `[...document.querySelectorAll('[data-app]')].map(e => e.innerText).join('\\n')`;
const bedienbar = `[...document.querySelectorAll('main button, main input, main textarea, main select')].filter(e => e.getClientRects().length && !['drucken'].includes(e.dataset.aktion)).length`;

export async function pruefe(t) {
  await t.oeffne('/demo#/cockpit');
  const demoLinks = await t.js(`document.querySelectorAll('.leiste-demo a, .leiste-demo button').length`);

  // Als Inhaber eine Abwesenheit planen: Das Team sieht sie, ohne den Grund zu kennen.
  await t.oeffne('/demo#/schritt/1');
  await t.klick('[data-aktion="urlaubstest-planen"]');

  // Team: eigene Startseite, nur Schritt 1 und 2, kein Wort vom Verkauf.
  await t.klick('[data-sicht="team"]');
  await t.warteBis(`location.hash === '#/heute'`);
  assert.match(await t.text('h1'), /Heute/);
  assert.deepEqual(await t.js(`[...document.querySelectorAll('[data-gliederung] a')].map(a => a.getAttribute('href'))`), ['#/heute', '#/schritt/1', '#/schritt/2']);
  assert.match(await t.text('[data-heute-rolle]'), /Buchhaltung/);
  assert.equal(await t.js('document.querySelectorAll("[data-heute-ablauf]").length'), 2);
  assert.match(await t.text('[data-heute-ablauf="rechnung"]'), /Rechnung stellen.*Dezember 2026/);
  assert.equal(await t.js('document.querySelectorAll("[data-heute-vertretung]").length'), 2);
  assert.match(await t.text('[data-heute-vertretung="lohn"]'), /Nur Sie/);
  assert.match(await t.text('[data-heute-vertretung="rechnungen"]'), /KL/);
  assert.match(await t.text('[data-abwesenheit]'), /nicht erreichbar/);
  assert.match(await t.text('[data-abwesenheit]'), /\d{2}\.\d{2}\.\d{4}/);
  for (const breite of [1280, 390]) {
    for (const route of ['heute', 'schritt/1', 'schritt/2']) {
      await t.oeffne(`/demo#/${route}`, breite);
      const text = await t.js(appText);
      assert.equal(await t.js(`${VERBOTEN}.test(${appText})`), false, `${route} bei ${breite}: ${(text.match(/.{0,30}(verkauf|käufer|exit|preis|übergabe).{0,30}/i) || [''])[0]}`);
      assert.equal(await t.js(`/\\b(null|undefined|NaN)\\b/.test(document.querySelector('main').innerText)`), false);
      assert.equal(await t.js('document.documentElement.scrollWidth <= innerWidth'), true, `${route} läuft über`);
    }
  }
  assert.equal(await t.gibtEs('[data-stand]'), false, 'kein Stand in Punkten');
  assert.equal(await t.gibtEs('[data-kaeufer-will]'), false);
  assert.equal(await t.gibtEs('[data-handgriff]'), false);
  assert.doesNotMatch(await t.js('document.title'), /verkauf|käufer|exit|preis|übergabe/i);
  // Das Team arbeitet in seinen Werkzeugen wirklich mit.
  await t.oeffne('/demo#/schritt/1');
  assert.ok(await t.js(`document.querySelectorAll('main [data-aktion="zweite-person"]').length`) > 0);
  // Gesperrte Bildschirme führen zur Startseite der Sicht.
  for (const route of ['preishebel', 'exit-score', 'schritt/3', 'uebergabemappe', 'cockpit', 'meine-zahlen']) {
    await t.oeffne(`/demo#/${route}`);
    assert.equal(await t.js('location.hash'), '#/heute', route);
  }
  assert.equal(await t.js(`document.querySelectorAll('.leiste-demo a, .leiste-demo button').length`), demoLinks, 'der Demo-Bereich bleibt gleich');
  // Ohne geplante Abwesenheit sagt die Seite das auch.
  await t.klick('[data-sicht="inhaber"]');
  await t.warteBis(`location.hash === '#/cockpit'`);
  await t.oeffne('/demo#/schritt/1');
  await t.klick('[data-aktion="urlaubstest-zuruecknehmen"]');
  await t.klick('[data-sicht="team"]');
  await t.warteBis(`location.hash === '#/heute'`);
  assert.match(await t.text('[data-abwesenheit]'), /keine Abwesenheit/i);

  // Käufer: Übergabemappe als Startseite, nur Belegtes, alles nur lesbar.
  await t.klick('[data-sicht="kaeufer"]');
  await t.warteBis(`location.hash === '#/uebergabemappe'`);
  assert.deepEqual(await t.js(`[...document.querySelectorAll('[data-gliederung] a')].map(a => a.getAttribute('href'))`),
    ['#/schritt/1', '#/schritt/2', '#/schritt/3', '#/schritt/4', '#/schritt/5', '#/kaeuferbrille', '#/uebergabemappe']);
  assert.equal(await t.js(bedienbar), 0);
  await t.oeffne('/demo#/schritt/4');
  assert.match(await t.text('[data-stand]'), /noch nicht belegt/);
  assert.doesNotMatch(await t.text('main'), /41,7/);
  assert.doesNotMatch(await t.text('main'), /nur gesagt/i);
  // Ein Schritt ohne Beleg zeigt dem Käufer sein Werkzeug noch nicht.
  assert.equal(await t.gibtEs('[data-werkzeug-gesperrt]'), true);
  assert.doesNotMatch(await t.text('main'), /495\.000|5 von 12/);
  await t.oeffne('/demo#/schritt/3');
  assert.equal(await t.gibtEs('[data-werkzeug-gesperrt]'), false);
  assert.match(await t.text('[data-stand]'), /Beleg.*Verträge/);
  for (const route of ['schritt/1', 'schritt/2', 'schritt/3', 'schritt/4', 'schritt/5', 'kaeuferbrille']) {
    await t.oeffne(`/demo#/${route}`);
    assert.equal(await t.js(bedienbar), 0, `${route} ist nicht nur lesbar`);
    assert.equal(await t.gibtEs('[data-handgriff]'), false);
    assert.equal(await t.js(`/\\b(null|undefined|NaN)\\b/.test(document.querySelector('main').innerText)`), false);
  }
  assert.equal(await t.js('document.querySelectorAll("main [data-punkt]").length'), 7);
  for (const route of ['aktionsplan', 'preishebel', 'fahrplan', 'exit-score', 'cockpit', 'ergebnis']) {
    await t.oeffne(`/demo#/${route}`);
    assert.equal(await t.js('location.hash'), '#/uebergabemappe', route);
  }
  assert.equal(await t.js(`document.querySelectorAll('.leiste-demo a, .leiste-demo button').length`), demoLinks);

  // Zurück zum Inhaber.
  await t.klick('[data-sicht="inhaber"]');
  await t.warteBis(`location.hash === '#/cockpit'`);
  assert.equal(await t.text('[data-wert="score"]'), '38');
}
