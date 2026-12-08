// Seite /bestaetigen: der Link aus der Bestätigungs-Mail. Die Datenbank ist hier nur gespielt.
import assert from 'node:assert/strict';

const S = 'ab'.repeat(32);
const sichtbar = `[...document.querySelectorAll('[data-zustand]')].filter(e => !e.hidden).map(e => e.dataset.zustand)`;
// Richtet eine gespielte Datenbank ein: antwortet nach Drehbuch und merkt sich die Aufrufe.
const spiele = antworten => `import('/js/konfig.js').then(m => {
  m.KONFIG.url = 'https://test.supabase.co'; m.KONFIG.schluessel = 'oeffentlich';
  window.__rufe = []; const antworten = ${JSON.stringify(antworten)};
  window.fetch = (adresse, optionen) => { window.__rufe.push({ adresse: String(adresse), daten: JSON.parse(optionen.body) });
    const a = antworten.shift();
    return a === 'netz' ? Promise.reject(new Error('netz')) : Promise.resolve(new Response(JSON.stringify(a), { status: 200, headers: { 'content-type': 'application/json' } })); };
})`;

export async function pruefe(t) {
  // Ohne Schlüssel: kein Knopf, keine Anfrage, ein Weg zurück.
  await t.oeffne('/bestaetigen', 1280, { bereit: false });
  await t.warteBis(`${sichtbar}.length === 1`);
  assert.deepEqual(await t.js(sichtbar), ['unbekannt']);
  assert.equal(await t.text('h1:not([hidden])'), 'Dieser Link gilt nicht.');
  assert.equal(await t.js(`[...document.querySelectorAll('h1')].filter(h => h.offsetParent !== null).length`), 1, 'genau eine Überschrift zu sehen');

  for (const breite of [1280, 390]) {
    // Mit Schlüssel: Die Seite fragt, sendet aber erst nach dem Klick (ein Prüfprogramm für Links bestätigt nichts).
    await t.oeffne(`/bestaetigen#${S}`, breite, { bereit: false });
    await t.warteBis(`${sichtbar}.length === 1`);
    assert.deepEqual(await t.js(sichtbar), ['frage']);
    // Die Datenbank ist eingerichtet, das Skript der Seite startet noch einmal: Auch dann geht vor dem Klick nichts hinaus.
    await t.js(spiele([]));
    await t.js(`import('/js/bestaetigen.js?nochmal').then(() => true)`);
    await t.warte(300);
    assert.equal(await t.js('window.__rufe.length'), 0, 'vor dem Klick keine Anfrage');
    await t.oeffne(`/bestaetigen#${S}`, breite, { bereit: false });
    await t.warteBis(`${sichtbar}[0] === 'frage'`);
    await t.js(spiele(['netz', 'bestaetigt']));
    assert.equal(await t.js('document.documentElement.scrollWidth <= innerWidth'), true);
    const knopf = await t.js(`(() => { const k = document.querySelector('[data-bestaetigen-knopf]').getBoundingClientRect(); return { h: k.height, unten: k.bottom, hoehe: innerHeight }; })()`);
    assert.ok(knopf.h >= 44, 'Knopf mindestens 44 hoch');
    assert.ok(knopf.unten <= knopf.hoehe, 'Knopf im ersten Bildschirm');
    // Erster Klick: Das Netz fehlt. Die Meldung erscheint, der Knopf bleibt.
    await t.klick('[data-bestaetigen-knopf]');
    await t.warteBis(`!document.querySelector('[data-meldung]').hidden`);
    assert.match(await t.text('[data-meldung]'), /Das hat gerade nicht geklappt\./);
    assert.deepEqual(await t.js(sichtbar), ['frage']);
    assert.equal(await t.js(`document.querySelector('[data-bestaetigen-knopf]').disabled`), false);
    // Zweiter Klick: bestätigt.
    await t.klick('[data-bestaetigen-knopf]');
    await t.warteBis(`${sichtbar}[0] === 'danke'`);
    assert.deepEqual(await t.js('window.__rufe'), [1, 2].map(() => ({ adresse: 'https://test.supabase.co/rest/v1/rpc/demo_bestaetigen', daten: { p_schluessel: S } })));
    assert.equal(await t.js(`document.activeElement.textContent`), 'Danke. Ihre E-Mail-Adresse ist bestätigt.', 'Fokus auf der neuen Überschrift');
    assert.equal(await t.js(`document.querySelector('[data-zustand="danke"] a.btn').getAttribute('href')`), '/demo');
    assert.equal(await t.js('document.documentElement.scrollWidth <= innerWidth'), true);
  }

  // Die Datenbank kennt den Schlüssel nicht (mehr).
  await t.oeffne(`/bestaetigen?t=${S}`, 390, { bereit: false });
  await t.warteBis(`${sichtbar}[0] === 'frage'`);
  await t.js(spiele(['unbekannt']));
  // Ein Doppelklick sendet nur einmal.
  await t.js(`(() => { const k = document.querySelector('[data-bestaetigen-knopf]'); k.click(); k.click(); })()`);
  await t.warteBis(`${sichtbar}[0] === 'unbekannt'`);
  assert.equal(await t.js('window.__rufe.length'), 1);
  assert.match(await t.text('[data-zustand="unbekannt"]'), /Bitte öffnen Sie den Link aus unserer E-Mail noch einmal/);
}
