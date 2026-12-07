import assert from 'node:assert/strict';

const keinUnsinn = `/\\b(null|undefined|NaN|Infinity)\\b/.test(document.querySelector('main').innerText)`;
// Wählt Monat und Jahr, wie es ein Mensch tut: erst das eine Feld, dann das andere.
const setze = wert => `(() => { const [jahr, monat] = ${JSON.stringify(wert)} ? ${JSON.stringify(wert)}.split('-') : ['', ''];
  for (const [name, w] of [['wunschtermin-monat', monat], ['wunschtermin-jahr', jahr]]) {
    const feld = document.querySelector('[data-eingabe="' + name + '"]'); feld.focus(); feld.value = w; feld.dispatchEvent(new Event('change', { bubbles: true }));
  } })()`;
const monatAb = n => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };

export async function pruefe(t) {
  // Fahrplan: rückwärts vom Wunschtermin.
  await t.oeffne('/demo#/fahrplan');
  assert.equal(await t.js('document.querySelectorAll("[data-abschnitt]").length'), 3);
  assert.deepEqual(await t.js(`[...document.querySelectorAll('[data-abschnitt]')].map(a => a.dataset.abschnitt)`), ['vorbereitung', 'nachweis', 'verkauf']);
  assert.match(await t.text('[data-fahrplan-satz]'), /Spätester Beginn: \S+ \d{4}\. Sie haben 9 Monate Puffer\./);
  assert.match(await t.text('main'), /Die Dauern sind Annahmen/);

  await t.js(setze(monatAb(6)));
  await t.warteBis(`/Es fehlen/.test(document.querySelector('[data-fahrplan-satz]').textContent)`);
  assert.match(await t.text('[data-fahrplan-satz]'), /Es fehlen 15 Monate\. Dann zählen die ersten 30 Tage des Plans\./);
  assert.equal(await t.js('document.activeElement.dataset.eingabe'), 'wunschtermin-jahr');
  await t.js(setze(monatAb(22)));
  await t.warteBis(`/1\\sMonat\\sPuffer/.test(document.querySelector('[data-fahrplan-satz]').textContent)`);
  await t.js(setze(monatAb(21)));
  await t.warteBis(`/genau jetzt/.test(document.querySelector('[data-fahrplan-satz]').textContent)`);

  // Annahmen ändern den Zeitstrahl.
  await t.klick('details[data-id="annahmen"] summary');
  await t.tippe('[data-annahme="verkauf"]', '6');
  await t.warteBis(`/6\\sMonate\\sPuffer/.test(document.querySelector('[data-fahrplan-satz]').textContent)`);
  assert.match(await t.text('[data-abschnitt="verkauf"]'), /6 Monate/);
  for (const unsinn of ['', 'abc', '-4', '2,5']) {
    await t.tippe('[data-annahme="verkauf"]', unsinn);
    await t.warte(40);
    assert.equal(await t.js(keinUnsinn), false, `Annahme „${unsinn}“`);
    assert.equal(await t.js('document.querySelectorAll("[data-abschnitt]").length'), 3);
  }
  // Ohne Termin: Hinweis statt Zeitstrahl.
  await t.js(setze(''));
  await t.warteAuf('[data-bitte-termin]');
  assert.equal(await t.js('document.querySelectorAll("[data-abschnitt]").length'), 0);
  assert.equal(await t.js(keinUnsinn), false);
  await t.klick('[data-aktion="demo-zuruecksetzen"]');
  await t.warteBis(`document.querySelectorAll('[data-abschnitt]').length === 3`);

  // Übergabemappe.
  await t.oeffne('/demo#/uebergabemappe');
  assert.equal(await t.text('[data-wert="mappe-belegt"]'), '4 von 7');
  assert.equal(await t.js('document.querySelectorAll("[data-mappe-abschnitt]").length'), 7);
  assert.equal(await t.js('document.querySelectorAll("[data-mappe-abschnitt][data-belegt=\\"nein\\"]").length'), 3);
  assert.equal(await t.gibtEs('[data-mappe-dokument]'), false);
  await t.klick('[data-aktion="mappe-erstellen"]');
  await t.warteAuf('[data-mappe-dokument]');
  assert.equal(await t.js('document.querySelectorAll("[data-mappe-dokument] section").length'), 7);
  assert.equal(await t.gibtEs('[data-aktion="drucken"]'), true);
  assert.match(await t.text('[data-mappe-dokument]'), /Beispiel GmbH/);
  assert.match(await t.text('[data-mappe-dokument] section[data-abschnitt="schritte"]'), /noch nicht belegt/);
  assert.doesNotMatch(await t.text('[data-mappe-dokument] section[data-abschnitt="schritte"]'), /41,7/);
  assert.match(await t.text('[data-mappe-dokument] section[data-abschnitt="offene_punkte"]'), /Wissen bei einer Person/);
  assert.match(await t.text('[data-vorher-nachher]'), /1 Klick/);
  assert.match(await t.text('[data-vorher-nachher]'), /Schätzung.*erst im Projekt messen/);
  assert.equal(await t.js(`document.activeElement === document.querySelector('[data-mappe-dokument]')`), true, 'Fokus liegt auf dem Dokument');
  assert.equal(await t.js(keinUnsinn), false);

  // Die Mappe bleibt nach einem Wechsel erstellt und folgt dem Stand.
  await t.oeffne('/demo#/schritt/1');
  await t.oeffne('/demo#/uebergabemappe');
  await t.warteAuf('[data-mappe-dokument]');

  // Druck: Schale und Knöpfe verschwinden, das Dokument bleibt.
  await t.cdp('Emulation.setEmulatedMedia', { media: 'print' });
  assert.equal(await t.js(`['.leiste', '.kopf', '.unterleiste', '[data-aktion="drucken"]', '.fussleiste'].every(s => { const e = document.querySelector(s); return !e || getComputedStyle(e).display === 'none'; })`), true);
  assert.equal(await t.sichtbar('[data-mappe-dokument]'), true);
  await t.cdp('Emulation.setEmulatedMedia', { media: '' });
  await t.bewegung(false);

  // Käufer-Sicht: die Mappe ist der Einstieg, ohne Demo-Rahmen.
  await t.klick('[data-sicht="kaeufer"]');
  await t.warteAuf('[data-mappe-dokument]');
  assert.equal(await t.gibtEs('[data-vorher-nachher]'), false);

  // Mit Bewegung dauert der Aufbau sichtbar, aber höchstens 1,5 Sekunden.
  await t.leereSpeicher();
  await t.bewegung(true);
  await t.oeffne('/demo#/uebergabemappe');
  const beginn = Date.now();
  await t.klick('[data-aktion="mappe-erstellen"]');
  assert.equal(await t.gibtEs('[data-mappe-aufbau]'), true);
  await t.warteAuf('[data-mappe-dokument]');
  assert.ok(Date.now() - beginn <= 1700, `Aufbau dauerte ${Date.now() - beginn} ms`);
  await t.bewegung(false);

  for (const route of ['fahrplan', 'uebergabemappe']) {
    await t.oeffne(`/demo#/${route}`, 390);
    assert.equal(await t.js('document.documentElement.scrollWidth <= innerWidth'), true, `${route} läuft über`);
  }
}
