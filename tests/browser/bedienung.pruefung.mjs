// Bedienbarkeit: Beschriftungen, Tastatur, sichtbarer Fokus, Kontrast in beiden
// Farbschemata und Ruhe bei „Bewegung reduzieren“.
import assert from 'node:assert/strict';
import { BESCHRIFTUNG, KONTRAST } from './hilfe-messen.mjs';

const ROUTEN = ['cockpit', 'schritt/1', 'schritt/2', 'schritt/3', 'schritt/4', 'schritt/5', 'exit-score', 'kaeuferbrille', 'preishebel',
  'aktionsplan', 'fahrplan', 'uebergabemappe', 'meine-zahlen', 'pakete', 'kontakt', 'einordnung',
  'ausfall', 'verlauf', 'unterlagen', 'bankblatt', 'woche', 'sichern', 'woerter', 'notfall', 'danach', 'kurzprofil', 'teamfragen', 'freiheit', 'brief', 'rahmen', 'wunschkaeufer', 'vertragsrechner', 'aushang'];

export async function pruefe(t) {
  await t.oeffne('/demo#/cockpit');
  await t.klick('[data-aktion="tour-beenden"]');

  // Beschriftungen und Textalternativen auf jedem Bildschirm.
  const ohne = [];
  for (const route of ROUTEN) {
    await t.oeffne(`/demo#/${route}`);
    for (const v of await t.js(BESCHRIFTUNG)) ohne.push(`#/${route}: ${v}`);
    assert.equal(await t.js('document.querySelectorAll("h1").length'), 1, `eine Überschrift erster Ordnung auf #/${route}`);
  }
  for (const seite of ['/', '/impressum', '/datenschutz']) {
    await t.oeffne(seite, 1280, { bereit: seite === '/' });
    for (const v of await t.js(BESCHRIFTUNG)) ohne.push(`${seite}: ${v}`);
  }
  assert.deepEqual(ohne, []);

  // Tastatur: Tab erreicht jeden Menüpunkt, der Fokus ist sichtbar, der Sprung zum Inhalt steht vorn.
  await t.oeffne('/demo#/cockpit');
  const ziele = await t.js(`[...document.querySelectorAll('.leiste a[href], .leiste button, .leiste summary')].filter(e => e.getClientRects().length > 0 && e.checkVisibility()).length`);
  assert.ok(ziele >= 16, `Menüpunkte: ${ziele}`);
  const erreicht = new Set(); const ohneRing = [];
  for (let i = 0; i < ziele + 12; i++) {
    await t.taste('Tab');
    const stand = await t.js(`(() => { const e = document.activeElement; if (!e || e === document.body) return null; const s = getComputedStyle(e);
      const nr = [...document.querySelectorAll('.leiste a[href], .leiste button, .leiste summary')].filter(x => x.getClientRects().length > 0 && x.checkVisibility()).indexOf(e);
      return { nr, ring: s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2, wer: e.tagName + ' ' + e.textContent.trim().slice(0, 24), erster: e.matches('.sprung, [href="#inhalt"], [data-sprung]') }; })()`);
    if (!stand) continue;
    if (i === 0) assert.equal(stand.erster, true, `Der erste Halt ist der Sprung zum Inhalt, nicht „${stand.wer}“`);
    if (stand.nr >= 0) erreicht.add(stand.nr);
    if (!stand.ring) ohneRing.push(stand.wer);
  }
  assert.equal(erreicht.size, ziele, 'Tab erreicht jeden Menüpunkt');
  assert.deepEqual(ohneRing, [], 'Fokus ohne sichtbaren Rahmen');

  // Landingpage: Tab erreicht Feld und Knopf, mit sichtbarem Rahmen.
  await t.setzeZugang(false);
  await t.leereSpeicher();
  await t.oeffne('/');
  const halte = [];
  for (let i = 0; i < 10; i++) {
    await t.taste('Tab');
    halte.push(await t.js(`(() => { const e = document.activeElement, s = getComputedStyle(e); return (e.id || e.getAttribute('aria-label') || e.textContent.trim().slice(0, 20)) + (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2 ? '' : ' OHNE RAHMEN'); })()`));
  }
  assert.equal(halte.some(h => /OHNE RAHMEN/.test(h)), false, halte.join(' | '));
  assert.ok(halte.includes('email-oben'), halte.join(' | '));
  assert.ok(halte.includes('Dunkles Farbschema einschalten'), halte.join(' | '));
  await t.setzeZugang(true);
  await t.oeffne('/demo#/cockpit');
  await t.klick('[data-aktion="tour-beenden"]');

  // Kontrast, hell und dunkel.
  const schwach = [];
  for (const dunkel of [false, true]) {
    await t.geraetDunkel(dunkel);
    for (const route of ['cockpit', 'schritt/1', 'schritt/3', 'exit-score', 'kaeuferbrille', 'preishebel', 'aktionsplan', 'fahrplan', 'uebergabemappe', 'meine-zahlen', 'pakete', 'kontakt', 'einordnung']) {
      await t.oeffne(`/demo#/${route}`);
      assert.equal(await t.js('document.documentElement.dataset.schema'), dunkel ? 'dunkel' : 'hell');
      if (route === 'kontakt') { await t.klick('main [data-aktion="senden"]'); await t.warte(60); }
      const { gemessen, liste } = await t.js(KONTRAST);
      assert.ok(gemessen >= 10, `zu wenige Stichproben auf #/${route}: ${gemessen}`);
      for (const v of liste) schwach.push(`${dunkel ? 'dunkel' : 'hell'} #/${route}: ${v}`);
    }
    for (const seite of ['/', '/impressum', '/datenschutz']) {
      await t.oeffne(seite, 1280, { bereit: seite === '/' });
      await t.warte(seite === '/' ? 250 : 0);
      const { liste } = await t.js(KONTRAST);
      for (const v of liste) schwach.push(`${dunkel ? 'dunkel' : 'hell'} ${seite}: ${v}`);
    }
    // Tour-Karte (umgekehrte Farben).
    await t.leereSpeicher();
    await t.oeffne('/demo#/cockpit');
    await t.warteAuf('[data-tourkarte]');
    for (const v of (await t.js(KONTRAST)).liste) schwach.push(`${dunkel ? 'dunkel' : 'hell'} Tour: ${v}`);
    await t.klick('[data-aktion="tour-beenden"]');
  }
  await t.geraetDunkel(false);
  assert.deepEqual(schwach, []);

  // „Bewegung reduzieren“: nichts läuft länger als 200 ms, Zahlen stehen sofort.
  const laeuft = `document.getAnimations().filter(a => a.playState === 'running' && (() => { const z = a.effect.getComputedTiming(); return z.endTime > 200 || z.iterations === Infinity; })()).map(a => a.animationName || a.transitionProperty || 'Animation')`;
  await t.js('sessionStorage.clear()');
  await t.oeffne('/demo#/cockpit');
  assert.deepEqual(await t.js(laeuft), []);
  assert.equal(await t.text('[data-wert="score"]'), '38');
  await t.oeffne('/demo#/exit-score');
  assert.deepEqual(await t.js(laeuft), []);
  await t.setzeZugang(false);
  await t.leereSpeicher();
  await t.oeffne('/');
  assert.deepEqual(await t.js(laeuft), []);
  assert.equal(await t.js(`getComputedStyle(document.querySelector('.formel-figur')).opacity`), '1');
  await t.setzeZugang(true);

  // Die Sicht lässt sich mit den Pfeiltasten durchgehen: Der Fokus bleibt im Schalter, auch wenn die Seite wechselt.
  await t.bewegung(false);
  await t.leereSpeicher();
  await t.oeffne('/demo#/cockpit');
  const sicht = () => t.js(`JSON.stringify([document.querySelector('.sicht-schalter input:checked').value, document.activeElement.closest('.sicht-schalter') ? document.activeElement.value : document.activeElement.tagName])`);
  await t.js(`document.querySelector('.sicht-schalter input:checked').focus()`);
  for (const erwartet of ['team', 'kaeufer', 'inhaber']) {
    await t.taste('ArrowRight');
    await t.warteBis(`document.querySelector('.sicht-schalter input:checked').value === '${erwartet}' && !!document.querySelector('main h1')`);
    await t.warte(150);
    assert.equal(await sicht(), JSON.stringify([erwartet, erwartet]));
  }
  // Ein Wechsel der Seite über einen Verweis setzt den Fokus weiter auf die Überschrift.
  await t.js(`document.querySelector('main a[href="#/aktionsplan"]').focus()`);
  await t.klick('main a[href="#/aktionsplan"]');
  await t.warteBis(`location.hash === '#/aktionsplan' && document.activeElement === document.querySelector('main h1')`);

  // Menü am Handy: Vorleseprogramme erfahren, ob es offen ist und dass es ein Dialog ist.
  await t.oeffne('/demo#/cockpit', 390);
  const menue = () => t.js(`JSON.stringify([document.querySelector('.fussleiste [data-aktion="mehr"]').getAttribute('aria-expanded'), document.getElementById('leiste').getAttribute('role'), document.getElementById('leiste').getAttribute('aria-modal')])`);
  assert.equal(await menue(), JSON.stringify(['false', null, null]));
  await t.klick('.fussleiste [data-aktion="mehr"]');
  await t.warteBis(`document.getElementById('leiste').hasAttribute('data-offen')`);
  assert.equal(await menue(), JSON.stringify(['true', 'dialog', 'true']));
  await t.klick('.leiste-zu');
  await t.warteBis(`!document.getElementById('leiste').hasAttribute('data-offen')`);
  assert.equal(await menue(), JSON.stringify(['false', null, null]));

  // Aktionsplan: Die Punkte je Maßnahme gelten in der gezeigten Reihenfolge; das steht da.
  await t.leereSpeicher();
  await t.oeffne('/demo#/aktionsplan');
  assert.match(await t.text('main .fussnote'), /gelten in der gezeigten Reihenfolge/);
  // Ein Plan ohne Maßnahmen, aber mit offenen Fragen heißt nicht „abgearbeitet“:
  // beste Zahlen eingetragen, die sieben Fragen der Käuferbrille übersprungen.
  await t.oeffne('/demo#/meine-zahlen');
  for (const [id, w] of [['prozess_dokumentation', '100'], ['inhaber_unabhaengigkeit', '365'], ['team_kompetenz', '100'], ['wiederkehrende_umsaetze', '100'], ['digitale_reife', '100'], ['kerngebiet', '100']]) await t.tippe(`[data-frage="${id}"]`, w);
  await t.klick('[data-aktion="weiter"]');
  await t.warteAuf('[data-blatt="2"]');
  await t.klick('[data-aktion="weiter"]');
  await t.warteAuf('[data-blatt="3"]');
  await t.klick('[data-aktion="auswerten"]');
  await t.warteBis(`location.hash === '#/ergebnis'`);
  await t.oeffne('/demo#/aktionsplan');
  assert.equal(await t.js(`document.querySelectorAll('main input[data-massnahme]').length`), 0);
  assert.equal(await t.js(`document.querySelectorAll('[data-abschnitt="klaeren"] [data-eintrag]').length`), 7);
  assert.equal(await t.text('h1'), '7 Punkte sind noch zu klären.');
  await t.leereSpeicher();
}
