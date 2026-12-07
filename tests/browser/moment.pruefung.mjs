import assert from 'node:assert/strict';

const keinUnsinn = `/\\b(null|undefined|NaN|Infinity)\\b/.test(document.querySelector('main').innerText)`;
const glatt = async (t, selektor) => (await t.text(selektor)).replace(/\s/g, ' ');

export async function pruefe(t) {
  // Aktionsplan: Abschnitte wie im Rechenkern.
  await t.oeffne('/demo#/aktionsplan');
  assert.match(await t.text('h1'), /38.*65.*93/);
  assert.deepEqual(await t.js(`[...document.querySelectorAll('[data-abschnitt]')].map(a => [a.dataset.abschnitt, a.querySelectorAll('[data-eintrag]').length])`),
    [['sofort', 1], ['klaeren', 3], ['tage_30', 4], ['tage_90', 6], ['tage_180', 6], ['spaeter', 3]]);
  assert.equal(await t.js('document.querySelectorAll("input[type=checkbox][data-massnahme]").length'), 19);
  assert.match(await t.text('[data-eintrag="p1_top5_checklisten"]'), /Schritt 2.*3 bis 5 Tage.*\+6,3 Punkte/);
  assert.match(await t.text('[data-eintrag="p1_top5_checklisten"]'), /spricht ihn ins Handy/);

  // Der eine Moment: abhaken, und Score, Euro und Stunden bewegen sich.
  assert.deepEqual([await t.text('[data-streifen] [data-wert="score"]'), await t.text('[data-streifen] [data-wert="score-belegt"]')], ['38', '27']);
  assert.equal(await glatt(t, '[data-streifen] [data-wert="abschlag-euro"]'), '894.400 €');
  assert.equal(await t.text('[data-streifen] [data-wert="stunden"]'), '52');
  // Wie mit der Tastatur: erst hin, dann auslösen. Der Bildschirm wird dabei nicht neu gebaut.
  await t.js(`document.querySelector('[data-massnahme="p1_top5_checklisten"]').focus()`);
  await t.klick('[data-massnahme="p1_top5_checklisten"]');
  await t.warteBis(`document.querySelector('[data-streifen] [data-wert="score"]').textContent === '44'`);
  assert.equal(await t.text('[data-streifen] [data-wert="score-belegt"]'), '33');
  assert.equal(await glatt(t, '[data-streifen] [data-wert="abschlag-euro"]'), '847.600 €');
  assert.equal(await t.js('document.querySelector("[data-massnahme=\\"p1_top5_checklisten\\"]").checked'), true);
  assert.equal(await t.text('[data-streifen] [data-wert="stunden"]'), '51');
  assert.equal(await t.js('document.activeElement.dataset.massnahme'), 'p1_top5_checklisten', 'das Kästchen behält den Fokus');
  assert.match(await glatt(t, '[data-meldung]'), /6,3 Punkte.*46\.800 €/);
  // Die Maßnahme bleibt an ihrem Platz und lässt sich zurücknehmen.
  assert.equal(await t.js(`document.querySelector('[data-abschnitt="tage_30"]').querySelectorAll('[data-eintrag]').length`), 4);
  await t.oeffne('/demo#/aktionsplan');
  assert.equal(await t.js('document.querySelector("[data-massnahme=\\"p1_top5_checklisten\\"]").checked'), true);
  await t.klick('[data-massnahme="p1_top5_checklisten"]');
  await t.warteBis(`document.querySelector('[data-streifen] [data-wert="score"]').textContent === '38'`);
  await t.klick('[data-massnahme="p1_top5_checklisten"]');
  await t.warteBis(`document.querySelector('[data-streifen] [data-wert="score"]').textContent === '44'`);
  assert.equal(await t.js(keinUnsinn), false);

  // Preishebel.
  await t.oeffne('/demo#/preishebel');
  assert.match(await t.text('[data-fussnote]'), /Rechenbeispiel mit Ihren Annahmen\. Die Abschläge sind Annahmen, keine Marktzahlen\. Das ist keine Unternehmensbewertung\./);
  assert.equal(await glatt(t, '[data-wert="abschlag-euro"]'), '847.600 €');
  assert.equal(await glatt(t, '[data-wert="abschlag-prozent"]'), '32,6 %');
  await t.klick('[data-aktion="demo-zuruecksetzen"]');
  await t.warteBis(`document.querySelector('[data-wert="abschlag-euro"]').textContent.replace(/\\s/g, ' ') === '894.400 €'`);
  assert.equal(await glatt(t, '[data-wert="abschlag-prozent"]'), '34,4 %');
  assert.deepEqual([await glatt(t, '[data-wert="preis-unten"]'), await glatt(t, '[data-wert="preis-oben"]')], ['1.705.600 €', '2.152.800 €']);
  assert.equal(await t.js('document.querySelectorAll("[data-posten]").length'), 5);
  assert.match(await glatt(t, '[data-posten="struktur"]'), /21,9 %.*569\.400 €/);
  assert.match(await glatt(t, '[data-zurueck]'), /€.*bis.*€/);
  assert.equal(await t.gibtEs('[data-bitte-angaben]'), false);

  // Eigene Annahmen wirken sofort; das Feld behält den Fokus.
  await t.tippe('[data-eingabe="faktor"]', '4');
  await t.warteBis(`document.querySelector('[data-wert="preis-unten"]').textContent.replace(/\\s/g, ' ') === '1.364.480 €'`);
  assert.equal(await t.js('document.activeElement.dataset.eingabe'), 'faktor');
  // Die Annahmen stehen in einem zugeklappten Bereich: erst öffnen, dann tippen.
  if (!(await t.js(`document.querySelector('details[data-id="annahmen"]').open`))) await t.klick('details[data-id="annahmen"] > summary');
  await t.tippe('[data-annahme="jeTreffer"]', '10');
  await t.warteBis(`document.querySelector('[data-wert="abschlag-prozent"]').textContent.replace(/\\s/g, ' ') === '39,4 %'`);

  // Unsinnige Eingaben: Hinweis statt Rechenmüll.
  for (const eingabe of ['0', '', 'abc', '-3']) {
    await t.tippe('[data-eingabe="faktor"]', eingabe);
    await t.warteAuf('[data-bitte-angaben]');
    assert.equal(await t.js('/NaN|Infinity|undefined/.test(document.body.innerText)'), false, `Faktor „${eingabe}“`);
    assert.equal(await t.gibtEs('[data-wert="abschlag-euro"]'), false);
  }
  await t.tippe('[data-eingabe="faktor"]', '4,5');
  await t.warteBis(`!document.querySelector('[data-bitte-angaben]')`);
  assert.equal(await glatt(t, '[data-wert="ausgangswert"]'), '2.340.000 €');
  await t.tippe('[data-eingabe="jahresergebnis"]', '1.000.000');
  await t.warteBis(`document.querySelector('[data-wert="ausgangswert"]').textContent.replace(/\\s/g, ' ') === '4.500.000 €'`);
  await t.tippe('[data-annahme="deckel"]', '20');
  await t.warteBis(`document.querySelector('[data-wert="abschlag-prozent"]').textContent.replace(/\\s/g, ' ') === '20 %'`);
  assert.match(await t.text('[data-deckel-hinweis]'), /gedeckelt/);
  assert.equal(await t.js(keinUnsinn), false);

  for (const route of ['aktionsplan', 'preishebel']) {
    await t.oeffne(`/demo#/${route}`, 390);
    assert.equal(await t.js('document.documentElement.scrollWidth <= innerWidth'), true, `${route} läuft über`);
    assert.ok(await t.js(`Math.min(...[...document.querySelectorAll('main .btn, main summary, main label.wahl, main input.input')].filter(e => e.getClientRects().length).map(e => e.getBoundingClientRect().height)) >= 44`), `${route}: Tippflächen`);
    assert.ok(await t.js(`[...document.querySelectorAll('main input.input')].every(e => parseFloat(getComputedStyle(e).fontSize) >= 16)`), `${route}: Eingabeschrift`);
  }
  // Der Streifen bleibt beim Scrollen sichtbar.
  await t.oeffne('/demo#/aktionsplan', 390);
  await t.js('window.scrollTo(0, 1600)');
  await t.warte(60);
  assert.ok(await t.js(`(() => { const r = document.querySelector('[data-streifen]').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight - 60; })()`), 'Streifen sichtbar');
}
