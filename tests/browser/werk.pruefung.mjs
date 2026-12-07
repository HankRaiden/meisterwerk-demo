// Runde 2: Werkzeuge für Inhaber und Betrieb.
import assert from 'node:assert/strict';

const schmal = async (t, route) => {
  await t.oeffne(`/demo#/${route}`, 390);
  assert.equal(await t.js('document.documentElement.scrollWidth <= innerWidth'), true, `${route}: kein seitliches Scrollen`);
};

async function notfallkoffer(t) {
  await t.leereSpeicher();
  await t.oeffne('/demo#/ausfall');
  await t.klick('main a[href="#/notfall"]');
  await t.warteBis(`location.hash === '#/notfall' && !!document.querySelector('[data-notfall]')`);
  assert.equal(await t.js('document.title'), 'Notfallkoffer · Meisterwerk');
  assert.equal(await t.text('[data-gliederung] a[href="#/notfall"]'), 'Notfallkoffer');
  assert.match(await t.text('main h1'), /4 von 12 Dingen liegen im Notfallkoffer/);
  assert.equal(await t.js(`document.querySelectorAll('[data-notfall] input[type="checkbox"]').length`), 12);
  assert.equal(await t.js(`[...document.querySelectorAll('[data-notfall] input')].every(f => f.labels.length === 1)`), true);
  assert.match(await t.text('[data-wert="notfall-ort"]'), /noch nicht eingetragen/);
  // Abhaken zählt sofort.
  await t.klick('label:has([data-ding="n_bankvollmacht"])');
  await t.warteBis(`/5 von 12/.test(document.querySelector('main h1').textContent)`);
  assert.match(await t.text('[data-notfall-gruppe="vollmachten"] [data-gruppenstand]'), /2 von 3/);
  // Wo der Koffer liegt und wer davon weiß.
  await t.tippe('[data-eingabe="notfall-ort"]', 'Tresor im Büro');
  await t.verlasse('[data-eingabe="notfall-ort"]');
  await t.warteBis(`/Tresor im Büro/.test(document.querySelector('[data-wert="notfall-ort"]').textContent)`);
  await t.tippe('[data-eingabe="notfall-wer"]', 'Kaufmännische Leitung');
  await t.verlasse('[data-eingabe="notfall-wer"]');
  await t.oeffne('/demo#/notfall');
  assert.match(await t.text('main h1'), /5 von 12/);
  assert.equal(await t.js(`document.querySelector('[data-eingabe="notfall-wer"]').value`), 'Kaufmännische Leitung');
  assert.equal(await t.gibtEs('[data-aktion="drucken"]'), true);
  assert.match(await t.text('main'), /kein Rechtsrat/);
  await schmal(t, 'notfall');
  // Das Team sieht den Koffer nicht.
  await t.oeffne('/demo#/cockpit');
  await t.klick('[data-sicht="team"]');
  await t.warteBis(`location.hash === '#/heute'`);
  assert.equal(await t.gibtEs('[data-gliederung] a[href="#/notfall"]'), false);
  await t.klick('[data-sicht="inhaber"]');
  await t.warteBis(`location.hash === '#/cockpit'`);
}

export async function pruefe(t) {
  await notfallkoffer(t);
}
