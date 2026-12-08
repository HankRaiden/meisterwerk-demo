import assert from 'node:assert/strict';

const keinUnsinn = `/\\b(null|undefined|NaN|Infinity)\\b/.test(document.body.innerText)`;
const glatt = async (t, selektor) => (await t.text(selektor)).replace(/\s/g, ' ');
const wert = selektor => `document.querySelector(${JSON.stringify(selektor)}).value`;
const waehle = (name, w) => `(() => { const f = document.querySelector('[data-eingabe="${name}"]'); f.focus(); f.value = ${JSON.stringify(w)}; f.dispatchEvent(new Event('change', { bubbles: true })); })()`;

export async function pruefe(t) {
  // Ohne eigene Zahlen: Das Ergebnis führt zum Formular.
  await t.oeffne('/demo#/ergebnis');
  assert.match(await t.text('main'), /Noch keine eigenen Zahlen/);
  await t.klick('main a[href="#/meine-zahlen"]');

  // Blatt 1: sechs Fragen der Formel.
  await t.warteAuf('[data-blatt="1"]');
  assert.match(await t.text('main'), /Ihre Zahlen bleiben auf diesem Gerät\./);
  assert.equal(await t.js('document.querySelectorAll("[data-frage]").length'), 6);
  assert.equal(await t.js('[...document.querySelectorAll("[data-frage]")].every(f => f.inputMode === "decimal" && f.labels.length === 1)'), true);
  // Ohne jede Antwort geht es nicht weiter; der Hinweis nennt den Grund.
  await t.klick('[data-aktion="weiter"]');
  assert.match(await t.text('[data-blatt-fehler]'), /mindestens eine/);
  assert.equal(await t.gibtEs('[data-blatt="1"]'), true);
  assert.equal(await t.js('document.activeElement.dataset.frage'), 'prozess_dokumentation');

  for (const [id, w] of [['prozess_dokumentation', '50'], ['inhaber_unabhaengigkeit', '5'], ['team_kompetenz', '12,5']]) await t.tippe(`[data-frage="${id}"]`, w);
  assert.equal(await t.text('[data-wert="score-vorschau"]'), '24');          // 12,5 + 10 + 1,875
  assert.equal(await t.gibtEs('[data-blatt-fehler]'), false);
  // Regler und Feld laufen zusammen.
  assert.equal(await t.js(wert('[data-regler-frage="prozess_dokumentation"]')), '50');
  await t.js(`(() => { const r = document.querySelector('[data-regler-frage="digitale_reife"]'); r.value = 40; r.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  assert.equal(await t.js(wert('[data-frage="digitale_reife"]')), '40');
  await t.tippe('[data-frage="digitale_reife"]', '');
  // Unsinn: Meldung am Feld, erst beim Verlassen. Zu große Werte werden begrenzt.
  await t.tippe('[data-frage="kerngebiet"]', 'viel');
  assert.equal(await t.js('document.querySelector("[data-frage=\\"kerngebiet\\"]").getAttribute("aria-invalid")'), null);
  await t.verlasse('[data-frage="kerngebiet"]');
  assert.equal(await t.js('document.querySelector("[data-frage=\\"kerngebiet\\"]").getAttribute("aria-invalid")'), 'true');
  assert.match(await t.text('[data-frage-feld="kerngebiet"] .feldfehler'), /Zahl von 0 bis 100/);
  await t.tippe('[data-frage="kerngebiet"]', '');
  assert.equal(await t.js('document.querySelector("[data-frage=\\"kerngebiet\\"]").getAttribute("aria-invalid")'), 'false');
  await t.tippe('[data-frage="wiederkehrende_umsaetze"]', '250');
  await t.verlasse('[data-frage="wiederkehrende_umsaetze"]');
  assert.equal(await t.js(wert('[data-frage="wiederkehrende_umsaetze"]')), '100');
  await t.tippe('[data-frage="wiederkehrende_umsaetze"]', '');
  assert.equal(await t.text('[data-wert="score-vorschau"]'), '24');

  // Der Entwurf überlebt das Neuladen.
  await t.oeffne('/demo#/cockpit');
  assert.equal(await t.text('[data-wert="score"]'), '38', 'bis zum Auswerten rechnet alles mit dem Beispiel');
  await t.oeffne('/demo#/meine-zahlen');
  assert.equal(await t.js(wert('[data-frage="team_kompetenz"]')), '12,5');

  // Blatt 2: sieben Fragen der Käuferbrille, überspringbar.
  await t.klick('[data-aktion="weiter"]');
  await t.warteAuf('[data-blatt="2"]');
  assert.equal(await t.js('document.querySelectorAll("[data-punkt]").length'), 7);
  assert.equal(await t.js('document.querySelectorAll("[data-antwort=\\"weiss-nicht\\"] input:checked").length'), 7);
  assert.equal(await t.js('document.activeElement.tagName'), 'H2');
  await t.klick('[data-punkt="klumpenrisiko_kunde"] [data-antwort="ja"]');
  await t.klick('[data-punkt="abschluesse_unsauber"] [data-antwort="nein"]');
  await t.klick('[data-aktion="zurueck"]');
  await t.warteAuf('[data-blatt="1"]');
  assert.equal(await t.js(wert('[data-frage="prozess_dokumentation"]')), '50');
  await t.klick('[data-aktion="weiter"]');
  await t.warteAuf('[data-blatt="2"]');
  assert.equal(await t.js('document.querySelector("[data-punkt=\\"klumpenrisiko_kunde\\"] [data-antwort=\\"ja\\"] input").checked'), true);

  // Blatt 3: alles freiwillig.
  await t.klick('[data-aktion="weiter"]');
  await t.warteAuf('[data-blatt="3"]');
  assert.match(await t.text('[data-blatt="3"]'), /freiwillig/);
  await t.klick('[data-aktion="auswerten"]');
  await t.warteBis(`location.hash === '#/ergebnis'`);

  // Ergebnis auf einer Seite.
  assert.equal(await t.text('[data-wert="score"]'), '24');
  assert.equal(await t.text('[data-wert="score-belegt"]'), '0');
  assert.match(await t.text('[data-belegt-erklaerung]'), /Ein Käufer glaubt, was belegt ist/);
  assert.equal(await t.js('document.querySelectorAll("main [data-schritt]").length'), 5);
  assert.equal(await t.js('document.querySelectorAll("[data-hebel]").length'), 3);
  assert.match(await t.text('[data-brille]'), /Ein Kunde ist zu groß/);
  assert.match(await t.text('[data-brille]'), /5 .*ungeklärt/);
  assert.match(await t.text('[data-luecken]'), /3 .*ohne Antwort/);
  assert.equal(await t.gibtEs('[data-ergebnis-fahrplan]'), false);
  assert.equal(await t.gibtEs('[data-ergebnis-preis]'), false);
  assert.equal(await t.gibtEs('[data-aktion="drucken"]'), true);
  assert.equal(await t.gibtEs('main a[href="#/kontakt"]'), true);
  assert.equal(await t.js(keinUnsinn), false);

  // Danach rechnen die Bildschirme mit den eigenen Zahlen.
  await t.oeffne('/demo#/cockpit');
  assert.equal(await t.text('[data-wert="score"]'), '24');
  assert.equal(await t.gibtEs('[data-wert="stunden"]') && await t.sichtbar('[data-wert="stunden"]'), false, 'kein Stundenzähler mit eigenen Zahlen');
  assert.match(await t.text('[data-firma]'), /Ihr Unternehmen/);
  await t.oeffne('/demo#/preishebel');
  assert.equal(await t.gibtEs('[data-bitte-angaben]'), true);
  await t.oeffne('/demo#/kaeuferbrille');
  assert.deepEqual([await t.text('[data-wert="treffer"]'), await t.text('[data-wert="ungeklaert"]')], ['1', '5']);
  await t.oeffne('/demo#/schritt/2');
  assert.match(await t.text('[data-werkzeug]'), /Beispiel/);
  assert.equal(await t.js(keinUnsinn), false);

  // Wunschtermin, Jahresergebnis und Faktor nachtragen.
  await t.oeffne('/demo#/meine-zahlen');
  await t.klick('[data-aktion="weiter"]'); await t.klick('[data-aktion="weiter"]');
  await t.warteAuf('[data-blatt="3"]');
  await t.js(waehle('wunschtermin-monat', '06')); await t.js(waehle('wunschtermin-jahr', String(new Date().getFullYear() + 4)));
  await t.tippe('[data-eingabe="jahresergebnis"]', '300.000');
  await t.tippe('[data-eingabe="faktor"]', '4');
  await t.klick('[data-aktion="auswerten"]');
  await t.warteBis(`location.hash === '#/ergebnis'`);
  assert.match(await t.text('[data-ergebnis-fahrplan]'), /Spätester Beginn/);
  assert.match(await glatt(t, '[data-ergebnis-preis]'), /1\.200\.000 €/);
  assert.match(await t.text('[data-ergebnis-preis]'), /keine Unternehmensbewertung/);

  // Schalter zurück zum Beispiel und wieder hin.
  await t.klick('[data-aktion="beispiel-zeigen"]');
  // Die Tastatur behält ihren Platz: Der Fokus steht auf dem Knopf, der an derselben Stelle erscheint.
  assert.equal(await t.js('document.activeElement.dataset.aktion'), 'eigene-zeigen');
  await t.oeffne('/demo#/cockpit');
  assert.equal(await t.text('[data-wert="score"]'), '38');
  await t.oeffne('/demo#/ergebnis');
  assert.equal(await t.text('[data-wert="score"]'), '24', 'das Ergebnis zeigt immer die eigenen Zahlen');
  await t.klick('[data-aktion="eigene-zeigen"]');
  assert.equal(await t.js('document.activeElement.dataset.aktion'), 'beispiel-zeigen');

  // Team und Käufer sehen immer das Beispiel.
  await t.klick('[data-sicht="kaeufer"]');
  await t.warteAuf('[data-mappe-dokument]');
  assert.match(await t.text('[data-mappe-dokument]'), /Beispiel GmbH/);
  await t.klick('[data-sicht="inhaber"]');

  // Löschen entfernt die Zahlen von diesem Gerät.
  // Auch auf dem ersten Blatt der Eingabe: Was gerade getippt ist, verschwindet mit.
  await t.oeffne('/demo#/meine-zahlen');
  await t.tippe('[data-frage="prozess_dokumentation"]', '77');
  assert.equal(await t.js(wert('[data-frage="prozess_dokumentation"]')), '77');
  await t.klick('[data-aktion="meine-zahlen-loeschen"]');
  assert.equal(await t.js(wert('[data-frage="prozess_dokumentation"]')), '', 'getippte Werte bleiben nach dem Löschen nicht stehen');
  assert.equal(await t.js(`document.activeElement.matches('.leiste a.btn[href="#/meine-zahlen"]')`), true, 'nach dem Löschen steht der Fokus auf „Mit meinen Zahlen rechnen“');
  assert.equal(await t.js(`/"eigen":null/.test(localStorage.getItem('mw:zustand:v1')) && !/300000/.test(localStorage.getItem('mw:zustand:v1'))`), true);
  await t.oeffne('/demo#/cockpit');
  assert.equal(await t.text('[data-wert="score"]'), '38');
  await t.oeffne('/demo#/meine-zahlen');
  assert.equal(await t.js(wert('[data-frage="prozess_dokumentation"]')), '');
  assert.ok((await t.anfragen()).every(u => u.startsWith('http://127.0.0.1') || u.startsWith('about:')), 'die Zahlen verlassen den Browser nicht');

  // Am Handy: kein Überlauf, große Tippflächen, lesbare Eingaben.
  for (const blatt of [1, 2, 3]) {
    await t.oeffne('/demo#/meine-zahlen', 390);
    if (blatt === 1) await t.tippe('[data-frage="prozess_dokumentation"]', '50');
    while (Number(await t.js('document.querySelector("[data-blatt]").dataset.blatt')) < blatt) await t.klick('[data-aktion="weiter"]');
    await t.warteAuf(`[data-blatt="${blatt}"]`);
    assert.equal(await t.js('document.documentElement.scrollWidth <= innerWidth'), true, `Blatt ${blatt} läuft über`);
    assert.ok(await t.js(`Math.min(...[...document.querySelectorAll('main .btn, main .seg-opt, main input.input, main select.input, main input[type=range]')].filter(e => e.getClientRects().length).map(e => e.getBoundingClientRect().height)) >= 44`), `Blatt ${blatt}: Tippflächen`);
    assert.ok(await t.js(`[...document.querySelectorAll('main input.input, main select.input')].every(e => parseFloat(getComputedStyle(e).fontSize) >= 16)`), `Blatt ${blatt}: Eingabeschrift`);
  }
}
