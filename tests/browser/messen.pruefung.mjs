import assert from 'node:assert/strict';

const keinUnsinn = `/\\b(null|undefined|NaN|Infinity)\\b/.test(document.querySelector('main').innerText)`;
const stelle = (id, wert) => `(() => { const r = document.querySelector('[data-regler="${id}"]'); r.focus(); r.value = ${wert}; r.dispatchEvent(new Event('input', { bubbles: true })); })()`;

export async function pruefe(t) {
  await t.oeffne('/demo#/exit-score');
  assert.deepEqual([await t.text('[data-wert="score"]'), await t.text('[data-wert="score-belegt"]')], ['38', '27']);
  assert.match(await t.text('h1'), /38.*27/);
  assert.match(await t.text('main'), /Ein Käufer glaubt, was belegt ist\./);
  assert.match(await t.text('[data-wert="stufe"]'), /teilweise strukturiert/);
  assert.equal(await t.js('document.querySelectorAll("[data-messgroesse]").length'), 6);
  assert.equal(await t.js('document.querySelectorAll("[data-kennzeichen=\\"nur-gesagt\\"]").length'), 2);
  assert.match(await t.text('[data-messgroesse="prozess_dokumentation"]'), /33,3 %.*8,3 von 25.*Abläufe-Handbuch/);
  assert.match(await t.text('[data-fussnote]'), /misst Struktur, nicht Wert/);

  // Was-wäre-wenn rechnet getrennt vom echten Stand.
  assert.equal(await t.js('document.querySelectorAll("input[type=range][data-regler]").length'), 6);
  assert.equal(await t.text('[data-wert="score-probe"]'), '38');
  await t.js(stelle('prozess_dokumentation', 100));
  await t.warteBis(`document.querySelector('[data-wert="score-probe"]').textContent === '54'`);   // 37,78 + 16,67
  assert.equal(await t.text('[data-wert="score"]'), '38');
  assert.equal(await t.js('document.activeElement.dataset.regler'), 'prozess_dokumentation', 'der Regler behält den Fokus');
  assert.equal(await t.js('document.querySelector("[data-regler=\\"prozess_dokumentation\\"]").value'), '100');
  assert.match(await t.text('[data-probe-zeile="prozess_dokumentation"]'), /100 %/);
  await t.js(stelle('inhaber_unabhaengigkeit', 10));
  await t.warteBis(`document.querySelector('[data-wert="score-probe"]').textContent === '66'`);   // + 12
  // Der Probestand überlebt das Neuladen und ändert das Cockpit nicht.
  await t.oeffne('/demo#/cockpit');
  assert.equal(await t.text('[data-wert="score"]'), '38');
  await t.oeffne('/demo#/exit-score');
  assert.equal(await t.text('[data-wert="score-probe"]'), '66');
  await t.klick('[data-aktion="zurueck-zum-stand"]');
  await t.warteBis(`document.querySelector('[data-wert="score-probe"]').textContent === '38'`);
  assert.equal(await t.js('document.querySelector("[data-regler=\\"prozess_dokumentation\\"]").value'), '33');
  assert.equal(await t.js(keinUnsinn), false);

  // Käuferbrille.
  await t.oeffne('/demo#/kaeuferbrille');
  assert.deepEqual([await t.text('[data-wert="treffer"]'), await t.text('[data-wert="ungeklaert"]')], ['1', '3']);
  assert.equal(await t.js('document.querySelectorAll("[data-punkt]").length'), 7);
  assert.match(await t.text('main'), /zählen nicht in den Score/);
  // Der abgeleitete Punkt ist nicht umschaltbar und verweist auf Schritt 1.
  assert.equal(await t.js('document.querySelectorAll("[data-punkt=\\"wissen_bei_einer_person\\"] input").length'), 0);
  assert.equal(await t.js('document.querySelector("[data-punkt=\\"wissen_bei_einer_person\\"] a").getAttribute("href")'), '#/schritt/1');
  assert.match(await t.text('[data-punkt="wissen_bei_einer_person"]'), /trifft zu.*7 von 10/);
  await t.klick('[data-punkt="abschluesse_unsauber"] [data-stand="trifft-nicht-zu"]');
  await t.warteBis(`document.querySelector('[data-wert="ungeklaert"]').textContent === '2'`);
  assert.equal(await t.text('[data-wert="treffer"]'), '1');
  await t.klick('[data-punkt="zulassung_an_einer_person"] [data-stand="trifft-zu"]');
  await t.warteBis(`document.querySelector('[data-wert="treffer"]').textContent === '2'`);
  assert.match(await t.text('[data-punkt="zulassung_an_einer_person"]'), /Erste Schritte/);
  await t.klick('[data-punkt="zulassung_an_einer_person"] [data-stand="ungeklaert"]');
  await t.warteBis(`document.querySelector('[data-wert="treffer"]').textContent === '1'`);
  assert.equal(await t.js(keinUnsinn), false);

  // Der Score bleibt von der Käuferbrille unberührt.
  await t.oeffne('/demo#/cockpit');
  assert.equal(await t.text('[data-wert="score"]'), '38');
  assert.match(await t.text('[data-zusatz="treffer"]'), /2 weitere ungeklärt/);

  for (const route of ['exit-score', 'kaeuferbrille']) {
    await t.oeffne(`/demo#/${route}`, 390);
    assert.equal(await t.js('document.documentElement.scrollWidth <= innerWidth'), true, `${route} läuft über`);
    assert.ok(await t.js(`Math.min(...[...document.querySelectorAll('main .btn, main .seg-opt, main input[type=range]')].filter(e => e.getClientRects().length).map(e => e.getBoundingClientRect().height)) >= 44`), `${route}: Tippflächen`);
  }
}
