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

async function aufgaben(t) {
  await t.oeffne('/demo#/aktionsplan');
  assert.match(await t.text('[data-aufgabenstand]'), /4 von 19 Maßnahmen verteilt/);
  assert.match(await t.text('[data-aufgabenstand]'), /1 überfällig/);
  assert.equal(await t.js(`document.querySelector('[data-aufgabe-wer="d4_kennzahlen"]').value`), 'bu');
  assert.match(await t.text('[data-eintrag="d4_kennzahlen"] [data-aufgabe-stand]'), /überfällig/);

  // Verteilen: wer und bis wann. Der Stand zählt mit und bleibt gespeichert.
  await t.js(waehle('[data-aufgabe-wer="i1_stellvertretung"]', 'kl'));
  await t.warteBis(`/5 von 19/.test(document.querySelector('[data-aufgabenstand]').textContent)`);
  const monat = await t.js(`document.querySelector('[data-aufgabe-bis="i1_stellvertretung"]').options[2].value`);
  await t.js(waehle('[data-aufgabe-bis="i1_stellvertretung"]', monat));
  await t.oeffne('/demo#/aktionsplan');
  assert.equal(await t.js(`document.querySelector('[data-aufgabe-wer="i1_stellvertretung"]').value`), 'kl');
  assert.equal(await t.js(`document.querySelector('[data-aufgabe-bis="i1_stellvertretung"]').value`), monat);
  for (const feld of ['wer', 'bis']) {
    assert.ok(await t.js(`[...document.querySelectorAll('[data-aufgabe-${feld}]')].every(s => s.labels.length === 1 || s.getAttribute('aria-label'))`), `Beschriftung ${feld}`);
  }

  // Das Team sieht seine Aufgaben, ohne Punkte und ohne ein Wort vom Verkauf, und meldet sie erledigt.
  await t.klick('[data-sicht="team"]');
  await t.warteBis(`location.hash === '#/heute'`);
  assert.equal(await t.js(`document.querySelectorAll('[data-heute-aufgabe]').length`), 2);
  assert.match(await t.text('[data-heute-aufgabe="d4_kennzahlen"]'), /Kennzahlen-Übersicht/);
  assert.match(await t.text('[data-heute-aufgabe="d4_kennzahlen"]'), /überfällig/);
  assert.doesNotMatch(await t.text('[data-heute-aufgaben]'), /Punkt|verkauf|käufer|exit|preis/i);
  await t.klick('[data-heute-aufgabe="d4_kennzahlen"] [data-aktion="aufgabe-erledigt"]');
  await t.warteBis(`document.querySelectorAll('[data-heute-aufgabe]').length === 1`);

  // Beim Inhaber ist die Maßnahme abgehakt, und nichts ist mehr überfällig.
  await t.klick('[data-sicht="inhaber"]');
  await t.warteBis(`location.hash === '#/cockpit'`);
  await t.oeffne('/demo#/aktionsplan');
  assert.equal(await t.js(`document.querySelector('input[data-massnahme="d4_kennzahlen"]').checked`), true);
  assert.doesNotMatch(await t.text('[data-aufgabenstand]'), /überfällig/);
  assert.match(await t.text('[data-aufgabenstand]'), /1 erledigt/);
}

export async function pruefe(t) {
  await ausfallTest(t);
  await aufgaben(t);
}
