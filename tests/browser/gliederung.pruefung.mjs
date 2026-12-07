// Seitenleiste des Inhabers: 29 Einträge in sieben Gruppen. Die Gruppen sind
// einklappbar, damit alle Namen ohne Scrollen sichtbar sind.
import assert from 'node:assert/strict';

const OFFEN = `[...document.querySelectorAll('[data-gliederung] details[open]')].map(d => d.dataset.gruppe)`;
const zusehen = selektor => `(() => { const e = document.querySelector('${selektor}'); return !!e && e.getClientRects().length > 0 && e.checkVisibility(); })()`;

export async function pruefe(t) {
  await t.leereSpeicher();
  await t.oeffne('/demo#/cockpit');
  await t.warteAuf('[data-gliederung] details');
  // Sieben Gruppen mit Namen und Anzahl; offen ist am Start nur die Formel.
  assert.deepEqual(await t.js(`[...document.querySelectorAll('[data-gliederung] details')].map(d => d.dataset.gruppe)`),
    ['alltag', 'formel', 'reife', 'uebergabe', 'betrieb', 'ich', 'hilfe']);
  assert.deepEqual(await t.js(OFFEN), ['formel']);
  assert.match(await t.text('[data-gruppe="betrieb"] > summary'), /Für den Betrieb\s*5/);
  assert.equal(await t.js(`document.querySelectorAll('[data-gliederung] a').length`), 29, 'alle Einträge bleiben im Dokument');
  assert.equal(await t.js(zusehen('[data-gliederung] a[href="#/cockpit"]')), true);
  assert.equal(await t.js(zusehen('[data-gliederung] a[href="#/freiheit"]')), false);
  // Jeder Gruppenname steht in einer Zeile.
  assert.ok(await t.js(`Math.max(...[...document.querySelectorAll('[data-gliederung] summary')].map(s => s.firstElementChild.getBoundingClientRect().height / parseFloat(getComputedStyle(s).fontSize))) < 1.6`), 'ein Gruppenname bricht um');
  // Im Fenster 1280 × 900 stehen alle Gruppen ohne Scrollen in der Leiste.
  const unten = await t.js(`Math.round(document.querySelector('[data-gruppe="hilfe"] > summary').getBoundingClientRect().bottom)`);
  assert.ok(unten <= 900, `Die letzte Gruppe endet bei ${unten} Pixel`);

  // Die Gruppe des offenen Bildschirms ist offen. Geht man weiter, klappt sie wieder zu.
  await t.oeffne('/demo#/freiheit');
  assert.deepEqual(await t.js(OFFEN), ['formel', 'ich']);
  assert.equal(await t.js(zusehen('[data-gliederung] a[aria-current="page"]')), true);
  await t.klick('[data-gliederung] a[href="#/wunschkaeufer"]');
  await t.warteBis(`location.hash === '#/wunschkaeufer'`);
  assert.deepEqual(await t.js(OFFEN), ['formel', 'ich']);
  await t.klick('[data-gliederung] a[href="#/cockpit"]');
  await t.warteBis(`location.hash === '#/cockpit'`);
  assert.deepEqual(await t.js(OFFEN), ['formel']);

  // Was der Besucher selbst aufklappt, bleibt offen, bis er es zuklappt. Auch nach einer Änderung am Stand.
  await t.klick('[data-gruppe="uebergabe"] > summary');
  assert.deepEqual(await t.js(OFFEN), ['formel', 'uebergabe']);
  await t.klick('[data-gliederung] a[href="#/brief"]');
  await t.warteBis(`location.hash === '#/brief'`);
  await t.klick('[data-aktion="schema"]');
  await t.klick('[data-gliederung] a[href="#/cockpit"]');
  await t.warteBis(`location.hash === '#/cockpit'`);
  assert.deepEqual(await t.js(OFFEN), ['formel', 'uebergabe']);
  await t.klick('[data-gruppe="uebergabe"] > summary');
  await t.klick('[data-gruppe="formel"] > summary');
  assert.deepEqual(await t.js(OFFEN), []);
  await t.klick('main a[href="#/preishebel"]');
  await t.warteBis(`location.hash === '#/preishebel'`);
  assert.deepEqual(await t.js(OFFEN), ['reife']);
  // Die Gruppe des offenen Bildschirms lässt sich zuklappen und bleibt zu, auch wenn sich der Stand ändert.
  await t.klick('[data-gruppe="reife"] > summary');
  await t.klick('[data-aktion="schema"]');
  assert.deepEqual(await t.js(OFFEN), []);

  // Mit der Tastatur: Die Gruppe ist ein Halt, Enter klappt sie auf.
  await t.js(`document.querySelector('[data-gruppe="hilfe"] > summary').focus()`);
  await t.taste('Enter');
  await t.warteBis(`document.querySelector('[data-gruppe="hilfe"]').open`);
  assert.equal(await t.js(zusehen('[data-gliederung] a[href="#/woerter"]')), true);

  // Team und Käufer haben wenige Einträge: dort klappt nichts.
  await t.klick('[data-sicht="team"]');
  await t.warteBis(`document.querySelectorAll('[data-gliederung] a').length === 3`);
  assert.equal(await t.js(`document.querySelectorAll('[data-gliederung] details').length`), 0);
  await t.klick('[data-sicht="kaeufer"]');
  await t.warteBis(`document.querySelectorAll('[data-gliederung] a').length === 7`);
  assert.equal(await t.js(`document.querySelectorAll('[data-gliederung] details').length`), 0);

  // Am Handy steht dieselbe Liste im Menü: große Zeilen, ein Tipp öffnet die Gruppe.
  await t.leereSpeicher();
  await t.oeffne('/demo#/cockpit', 390);
  await t.klick('[data-aktion="mehr"]');
  await t.warteBis(`document.querySelector('.leiste').hasAttribute('data-offen')`);
  assert.ok(await t.js(`Math.min(...[...document.querySelectorAll('[data-gliederung] summary')].map(s => s.getBoundingClientRect().height)) >= 44`), 'Gruppenzeilen mindestens 44 Pixel');
  await t.klick('[data-gruppe="ich"] > summary');
  await t.klick('[data-gliederung] a[href="#/danach"]');
  await t.warteBis(`location.hash === '#/danach' && !document.querySelector('.leiste').hasAttribute('data-offen')`);
}
