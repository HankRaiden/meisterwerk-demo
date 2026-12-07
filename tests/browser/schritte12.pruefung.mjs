import assert from 'node:assert/strict';

export async function pruefe(t) {
  await t.oeffne('/demo#/schritt/1');
  assert.match(await t.text('h1'), /Es läuft auch mal ohne Sie\./);
  assert.match(await t.text('[data-kaeufer-will]'), /Ein Käufer will sehen/);
  assert.match(await t.text('[data-testfrage]'), /zwei Wochen wegbleiben/);
  assert.equal(await t.js('document.title'), 'Schritt 1: Unabhängigkeit · Meisterwerk');

  // Stand: zwei Messgrößen, beide belegt, mit Fundstelle.
  assert.equal(await t.js('document.querySelectorAll("[data-stand] [data-messgroesse]").length'), 2);
  assert.match(await t.text('[data-messgroesse="inhaber_unabhaengigkeit"]'), /belegt.*4 Arbeitstage.*8 von 20 Punkten.*Urlaubstest/);
  assert.match(await t.text('[data-messgroesse="team_kompetenz"]'), /40 %.*6 von 15 Punkten/);

  // Vertretung: zweite Person eintragen.
  assert.equal(await t.text('[data-wert="schluesselwissen"]'), '7');
  assert.equal(await t.js('document.querySelectorAll("[data-bereich]").length'), 10);
  assert.equal(await t.js('document.querySelectorAll("[data-inhaber-allein=\\"ja\\"]").length'), 6);
  await t.klick('[data-inhaber-allein="ja"] [data-aktion="zweite-person"]');
  await t.warteBis(`document.querySelector('[data-wert="schluesselwissen"]').textContent === '6'`);
  assert.equal(await t.js('document.querySelectorAll("[data-inhaber-allein=\\"ja\\"]").length'), 5);
  assert.match(await t.text('[data-messgroesse="team_kompetenz"]'), /50 %.*7,5 von 15 Punkten/);
  assert.match(await t.text('[data-meldung]'), /zweite Person/);

  // Urlaubstest: einer ausgewertet, ein neuer lässt sich planen und zurücknehmen.
  assert.match(await t.text('[data-urlaubstest="ausgewertet"]'), /4 Arbeitstage ohne Störung/);
  assert.equal(await t.js('document.querySelectorAll("[data-protokoll] li").length'), 3);
  await t.klick('[data-aktion="urlaubstest-planen"]');
  assert.equal(await t.js('document.querySelectorAll("[data-urlaubstest=\\"geplant\\"]").length'), 1);
  assert.equal(await t.gibtEs('[data-aktion="urlaubstest-planen"]'), false);
  assert.match(await t.text('[data-messgroesse="inhaber_unabhaengigkeit"]'), /4 Arbeitstage/);

  // Nächster Handgriff des Schritts.
  assert.match(await t.text('[data-handgriff]'), /Stellvertretung und Vollmachten regeln/);
  assert.match(await t.text('[data-handgriff]'), /2 bis 4 Tage/);

  // Schritt 2: Abläufe und Diktat.
  await t.klick('[data-weiter]');
  await t.warteBis(`location.hash === '#/schritt/2'`);
  assert.match(await t.text('h1'), /Es steht aufgeschrieben\./);
  assert.equal(await t.text('[data-wert="ablaeufe-aufgeschrieben"]'), '4 von 12');
  assert.equal(await t.js('document.querySelectorAll("[data-ablauf]").length'), 12);
  assert.equal(await t.js('document.querySelectorAll("details[data-ablauf]").length'), 4);
  assert.match(await t.text('[data-diktat-hinweis]'), /Im Produkt macht das eine KI aus Ihrer Sprachaufnahme\. In der Demo ist das Beispiel vorbereitet\./);
  await t.klick('[data-aktion="diktieren"]');
  assert.match(await t.text('[data-diktat]'), /Kalkulationsvorlage/);
  assert.equal(await t.js('document.querySelectorAll("[data-diktat] ol li").length'), 6);
  await t.klick('[data-aktion="diktat-freigeben"]');
  await t.warteBis(`document.querySelector('[data-wert="ablaeufe-aufgeschrieben"]').textContent === '5 von 12'`);
  assert.equal(await t.gibtEs('[data-aktion="diktieren"]'), false);
  assert.equal(await t.js('document.querySelectorAll("details[data-ablauf]").length'), 5);
  assert.match(await t.text('details[data-ablauf="angebot"]'), /aufgeschrieben/);

  // Beides wirkt im Cockpit: 37,78 + 1,5 (Team 50 %) + 2,08 (5 von 12 Abläufen).
  await t.oeffne('/demo#/cockpit');
  assert.equal(await t.text('[data-wert="score"]'), '41');
  assert.equal(await t.text('[data-wert="score-belegt"]'), '30');

  // Bedingte Teile hinterlassen kein Wort "null" oder "undefined".
  for (const nr of [1, 2]) {
    await t.oeffne(`/demo#/schritt/${nr}`);
    assert.equal(await t.js(`/\\b(null|undefined|NaN)\\b/.test(document.querySelector('main').innerText)`), false, `Schritt ${nr}`);
  }

  // Handy: kein seitliches Scrollen, Knöpfe groß genug.
  for (const nr of [1, 2]) {
    await t.oeffne(`/demo#/schritt/${nr}`, 390);
    assert.equal(await t.js('document.documentElement.scrollWidth <= innerWidth'), true, `Schritt ${nr} läuft über`);
    assert.ok(await t.js(`Math.min(...[...document.querySelectorAll('main .btn, main summary')].filter(e => e.getClientRects().length).map(e => e.getBoundingClientRect().height)) >= 44`), `Schritt ${nr}: Tippflächen`);
  }
}
