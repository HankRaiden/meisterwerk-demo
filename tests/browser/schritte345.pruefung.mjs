import assert from 'node:assert/strict';

const keinUnsinn = `/\\b(null|undefined|NaN|Infinity)\\b/.test(document.querySelector('main').innerText)`;

export async function pruefe(t) {
  // Schritt 3: Verträge.
  await t.oeffne('/demo#/schritt/3');
  assert.match(await t.text('h1'), /Das Geld kommt wieder\./);
  assert.equal(await t.text('[data-wert="vertragsanteil"]'), '14 %');
  assert.match(await t.text('[data-vertragssumme]'), /868\.000 €/);
  assert.equal(await t.js('document.querySelectorAll("[data-vertrag]").length'), 6);
  assert.equal(await t.js('document.querySelectorAll("[data-vertrag][data-faellig]").length'), 2);
  assert.match(await t.text('[data-groesster-kunde]'), /Kunde A.*24 %/);
  assert.match(await t.js('document.querySelector("[data-kunden-diagramm]").getAttribute("aria-label")'), /Kunde A 24 %.*Linie bei 25 %/);
  assert.equal(await t.js('document.querySelectorAll("[data-vorschlag]").length'), 2);
  await t.klick('[data-aktion="vertrag-anbieten"]');
  await t.warteBis(`document.querySelector('[data-wert="vertragsanteil"]').textContent.replace(/\\s/g, ' ') === '16,9 %'`);
  assert.equal(await t.js('document.querySelectorAll("[data-vertrag]").length'), 7);
  assert.equal(await t.js('document.querySelectorAll("[data-vorschlag]").length'), 1);
  assert.match(await t.text('[data-messgroesse="wiederkehrende_umsaetze"]'), /16,9 %.*5,1 von 15 Punkten/);
  assert.equal(await t.js(keinUnsinn), false);

  // Schritt 2 sagt, was er misst, und grenzt sich von Schritt 4 ab.
  await t.oeffne('/demo#/schritt/2');
  assert.match(await t.text('[data-kaeufer-will]'), /an einem Ort/);
  assert.match(await t.text('[data-abgrenzung]'), /Standardisierte Prozesse.*Schritt 4/s);
  await t.klick('[data-abgrenzung] a');
  await t.warteBis(`location.hash === '#/schritt/4' && /wachsen/.test(document.querySelector('h1').textContent)`);

  // Schritt 4: Digitale, skalierbare Systeme. Die Wachstumsprobe rechnet, was mehr Aufträge an Handarbeit kosten.
  assert.match(await t.text('h1'), /Es kann wachsen\./);
  assert.match(await t.text('[data-abgrenzung]'), /Digitale, skalierbare Systeme.*Schritt 2/s);
  assert.equal(await t.text('#werkzeug-titel'), 'Wachstumsprobe');
  assert.equal(await t.text('[data-wert="digital-anteil"]'), '5 von 12');
  const probe = () => t.js(`['hand-heute', 'hand-mehr', 'hand-inhaber'].map(n => document.querySelector('[data-wert="' + n + '"]').textContent.replace(/\\s/g, ' '))`);
  assert.deepEqual(await probe(), ['45', '+9', '+3,6']);
  assert.match(await t.text('[data-engpass]'), /Leistung erbringen und dokumentieren.*3,2 Stunden mehr Schreibarbeit/s);
  // Die Probe sagt, wozu die Stunden führen und was sie zählt.
  assert.match(await t.text('[data-wachstum]'), /braucht es dafür mehr Mitarbeiter/);
  assert.match(await t.text('[data-wachstum]'), /nur die Schreibarbeit, nicht die Arbeit beim Kunden/);
  assert.equal(await t.js(`document.querySelector('[data-stufe] input:checked').value`), '20');
  await t.klick('[data-stufe="30"]');
  await t.warteBis(`document.querySelector('[data-wert="hand-mehr"]').textContent === '+13,5'`);
  assert.deepEqual(await probe(), ['45', '+13,5', '+5,4']);
  assert.equal(await t.js(`document.activeElement === document.querySelector('[data-stufe="30"] input')`), true, 'die Wahl behält den Fokus');
  await t.klick('[data-stufe="20"]');
  await t.warteBis(`document.querySelector('[data-wert="hand-mehr"]').textContent === '+9'`);
  assert.doesNotMatch(await t.text('main'), /im System|auf Zettel/);
  assert.match(await t.text('[data-messgroesse="digitale_reife"]'), /nur gesagt/);
  assert.equal(await t.js('document.querySelectorAll("[data-kennzahl] svg").length'), 4);
  assert.match(await t.js('document.querySelector("[data-kennzahl] svg").getAttribute("aria-label")'), /470\.000.*495\.000/);
  assert.match(await t.text('[data-kennzahl="umsatz"]'), /495\.000 €/);
  assert.equal(await t.js('document.querySelectorAll("[data-im-system]").length'), 12);
  await t.klick('[data-im-system="zettel"] [data-aktion="umgestellt"]');
  await t.warteBis(`document.querySelector('[data-wert="digital-anteil"]').textContent === '6 von 12'`);
  // „Material und Leistungen bestellen“ (9 Stunden von Hand) läuft jetzt digital: Die Handarbeit sinkt sofort.
  assert.deepEqual(await probe(), ['36', '+7,2', '+1,8']);
  assert.equal(await t.js('document.querySelectorAll("[data-im-system=\\"ja\\"]").length'), 6);
  assert.equal(await t.js(keinUnsinn), false);

  // Schritt 5: Marktstellung.
  await t.oeffne('/demo#/schritt/5');
  assert.equal(await t.text('[data-wert="kerngebiet-anteil"]'), '45 %');
  assert.equal(await t.js('document.querySelectorAll("[data-leistung]").length'), 6);
  assert.equal(await t.js('document.querySelectorAll("[data-leistung] input:checked").length'), 2);
  await t.tippe('textarea[data-satz]', '<b>Test</b> <img src=x onerror=alert(1)>');
  assert.equal(await t.js('document.querySelector("[data-satz-anzeige] b, [data-satz-anzeige] img")'), null);
  assert.match(await t.text('[data-satz-anzeige]'), /<b>Test<\/b>/);
  assert.equal(await t.js('document.activeElement === document.querySelector("textarea[data-satz]")'), true, 'das Feld behält den Fokus');
  await t.klick('[data-leistung="einzel"] input');
  await t.warteBis(`document.querySelector('[data-wert="kerngebiet-anteil"]').textContent.replace(/\\s/g, ' ') === '65 %'`);
  assert.match(await t.text('[data-messgroesse="kerngebiet"]'), /65 %.*9 von 10 Punkten/);
  // Der Satz bleibt nach dem Neuladen erhalten, ein leerer Satz wird als fehlend benannt.
  await t.oeffne('/demo#/schritt/5');
  assert.match(await t.js('document.querySelector("textarea[data-satz]").value'), /<b>Test<\/b>/);
  await t.tippe('textarea[data-satz]', '   ');
  assert.match(await t.text('[data-satz-anzeige]'), /Noch kein Satz/);
  assert.equal(await t.js(keinUnsinn), false);

  // Alles zusammen wirkt im Cockpit: 37,78 + 0,87 (Verträge 16,9 %) + 1,25 (6 von 12 im System) + 4 (Kerngebiet 65 %).
  await t.oeffne('/demo#/cockpit');
  assert.equal(await t.text('[data-wert="score"]'), '44');
  assert.equal(await t.text('[data-wert="score-belegt"]'), '27');

  // Handy.
  for (const nr of [3, 4, 5]) {
    await t.oeffne(`/demo#/schritt/${nr}`, 390);
    assert.equal(await t.js('document.documentElement.scrollWidth <= innerWidth'), true, `Schritt ${nr} läuft über`);
    assert.ok(await t.js(`Math.min(...[...document.querySelectorAll('main .btn, main summary, main label.wahl')].filter(e => e.getClientRects().length).map(e => e.getBoundingClientRect().height)) >= 44`), `Schritt ${nr}: Tippflächen`);
    assert.ok(await t.js(`[...document.querySelectorAll('main textarea, main input[type=text]')].every(e => parseFloat(getComputedStyle(e).fontSize) >= 16)`), `Schritt ${nr}: Eingabeschrift`);
  }
}
