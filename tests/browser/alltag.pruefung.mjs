// Die Funktionen für den Alltag: Ausfall-Test und Notfallblatt, Aufgaben, Verlauf, Unterlagen und mehr.
import assert from 'node:assert/strict';

const waehle = (selektor, wert) => `(() => { const s = document.querySelector(${JSON.stringify(selektor)}); s.value = ${JSON.stringify(wert)}; s.dispatchEvent(new Event('change', { bubbles: true })); })()`;

async function ausfallTest(t) {
  await t.oeffne('/demo#/cockpit');
  await t.klick('[data-aktion="tour-beenden"]');
  assert.equal(await t.text('[data-gliederung] a[href="#/ausfall"]'), 'Ausfall-Test');
  await t.klick('[data-gliederung] a[href="#/ausfall"]');
  await t.warteBis(`location.hash === '#/ausfall' && !!document.querySelector('[data-notfallblatt]')`);
  assert.equal(await t.js('document.title'), 'Ausfall-Test · Meisterwerk');
  assert.match(await t.text('h1'), /6 von 10/);
  assert.equal(await t.js(`document.querySelectorAll('[data-still]').length`), 6);
  assert.equal(await t.js(`document.querySelectorAll('[data-weiter]').length`), 4);
  assert.match(await t.text('[data-weiter="projekte"]'), /Projektleitung/);

  // Das Notfallblatt nennt je Aufgabe, wer übernimmt, und benennt Lücken als offen.
  assert.equal(await t.js(`document.querySelectorAll('[data-notfallblatt] [data-blatt-zeile]').length`), 10);
  assert.match(await t.text('[data-notfallblatt]'), /Beispiel GmbH/);
  assert.equal(await t.js(`document.querySelectorAll('[data-notfallblatt] [data-blatt-zeile][data-offen]').length`), 6);
  assert.match(await t.text('[data-notfallblatt]'), /ersetzt keine Vollmacht/);
  assert.equal(await t.gibtEs('[data-aktion="drucken"]'), true);

  // Eine zweite Person eintragen: Der Bereich steht nicht mehr still, überall.
  await t.klick('[data-still="angebote"] [data-aktion="zweite-person"]');
  await t.warteBis(`/5 von 10/.test(document.querySelector('h1').textContent)`);
  assert.equal(await t.js(`document.querySelectorAll('[data-notfallblatt] [data-blatt-zeile][data-offen]').length`), 5);

  // Jede Person lässt sich prüfen.
  await t.js(waehle('[data-eingabe="ausfall-wer"]', 'bu'));
  await t.warteBis(`/1 von 10/.test(document.querySelector('h1').textContent)`);
  assert.match(await t.text('[data-still="lohn"]'), /Lohnabrechnung/);
  await t.js(waehle('[data-eingabe="ausfall-wer"]', 'pl'));
  await t.warteBis(`/läuft alles weiter/.test(document.querySelector('h1').textContent)`);
  assert.equal(await t.js(`document.querySelectorAll('[data-still]').length`), 0);

  // Handy: erreichbar über die Reiter unter „Cockpit“, nichts ragt hinaus.
  await t.oeffne('/demo#/ausfall', 390);
  assert.equal(await t.js('document.documentElement.scrollWidth <= innerWidth'), true);
  assert.match(await t.text('.fussleiste [aria-current="true"]'), /Cockpit/);
  assert.deepEqual(await t.js(`[...document.querySelectorAll('.unterleiste a')].map(a => a.getAttribute('href')).slice(0, 2)`), ['#/cockpit', '#/ausfall']);

  // Team und Käufer sehen den Test nicht.
  await t.oeffne('/demo#/cockpit');
  await t.klick('[data-sicht="team"]');
  await t.warteBis(`location.hash === '#/heute'`);
  assert.equal(await t.gibtEs('[data-gliederung] a[href="#/ausfall"]'), false);
  await t.klick('[data-sicht="inhaber"]');
  await t.warteBis(`location.hash === '#/cockpit'`);
}

export async function pruefe(t) {
  await ausfallTest(t);
}
