// Die Formel in der Demo: Jeder Schritt zeigt, wo er in der Formel liegt (Mitte, intern, extern).
import assert from 'node:assert/strict';

const HELD = '.lp-held-figur';
const aktiv = `(document.querySelector('${HELD}').dataset.aktiv || '')`;
const satz = `document.querySelector('[data-figur-satz]').textContent`;

// Die Grafik im Kopf der Landingpage: baut sich auf, geht die fünf Schritte einmal durch und antwortet auf Zeiger und Tastatur.
async function figur(t) {
  await t.bewegung(true);
  await t.oeffne('/', 1280);
  assert.ok(await t.js(`document.querySelector('${HELD} .formel-figur').getBoundingClientRect().width`) >= 400, 'Grafik am Desktop mindestens 400 breit');
  const hoeheRuhe = await t.js(`document.querySelector('${HELD}').getBoundingClientRect().height`);
  // Aufbau: Am Ende stehen alle fünf Teile an ihrem Platz.
  await t.warteBis(`[...document.querySelectorAll('${HELD} .ff-teil')].every(e => e.getAnimations().every(a => a.playState === 'finished'))`, 6000);
  assert.deepEqual(await t.js(`[...document.querySelectorAll('${HELD} .ff-teil')].map(e => [getComputedStyle(e).opacity, getComputedStyle(e).transform.replace('matrix(1, 0, 0, 1, 0, 0)', 'none')])`), Array(5).fill(['1', 'none']));
  // Ablauf: Schritt 1 bis 5, je mit Satz, Ort und Lage an den Achsen.
  await t.warteBis(`${aktiv} === '1'`, 6000);
  assert.equal(await t.js(satz), 'Es läuft auch mal ohne Sie.');
  assert.match(await t.text('[data-figur-ort]'), /Schritt 1 von 5 · Mitte/i);
  assert.equal(await t.js(`document.querySelector('[data-figur-knopf]').getAttribute('aria-label')`), 'Ablauf anhalten');
  await t.warteBis(`${aktiv} === '2'`, 4000);
  assert.deepEqual(await t.js(`[document.querySelector('${HELD}').dataset.zeile, document.querySelector('${HELD}').dataset.spalte]`), ['unten', 'rechts']);
  assert.equal(await t.js(`document.querySelectorAll('${HELD} .ff-teil[data-an]').length`), 1);
  assert.equal(await t.js(`document.querySelectorAll('.ff-punkte [data-an]').length`), 2, 'zwei von fünf Punkten gefüllt');
  // Anhalten hält an.
  await t.klick('[data-figur-knopf]');
  await t.warte(2200);
  assert.equal(await t.js(aktiv), '2');
  assert.equal(await t.js(`document.querySelector('[data-figur-knopf]').getAttribute('aria-label')`), 'Ablauf fortsetzen');
  await t.klick('[data-figur-knopf]');
  await t.warteBis(`${aktiv} === '5'`, 9000);
  assert.deepEqual(await t.js(`[document.querySelector('${HELD}').dataset.zeile, document.querySelector('${HELD}').dataset.spalte]`), ['oben', 'links']);
  // Danach Ruhe: der Ausgangssatz, kein Feld hervorgehoben, der Knopf bietet die Wiederholung an.
  await t.warteBis(`${aktiv} === ''`, 4000);
  assert.equal(await t.js(satz), 'Fünf Schritte. Es beginnt in der Mitte.');
  assert.equal(await t.js(`document.querySelector('[data-figur-knopf]').getAttribute('aria-label')`), 'Die fünf Schritte noch einmal zeigen');
  await t.warte(2200);
  assert.equal(await t.js(aktiv), '', 'der Ablauf läuft nur einmal');
  assert.equal(await t.js(`document.querySelector('${HELD}').getBoundingClientRect().height`), hoeheRuhe, 'die Grafik springt nicht in der Höhe');

  // Tastatur: Jedes Feld ist erreichbar, zeigt seinen Satz und führt zu seinem Schritt.
  await t.js(`document.querySelector('${HELD} .ff-teil[data-schritt="3"]').focus()`);
  await t.warteBis(`${aktiv} === '3'`);
  assert.equal(await t.js(satz), 'Das Geld kommt wieder.');
  assert.match(await t.text('[data-figur-ort]'), /Schritt 3 von 5 · Extern/i);
  assert.notEqual(await t.js(`getComputedStyle(document.querySelector('${HELD} .ff-teil[data-schritt="3"]')).outlineStyle`), 'none');
  await t.js(`document.activeElement.blur()`);
  await t.warteBis(`${aktiv} === ''`);
  // Ein echter Klick mit der Maus mitten auf das Feld.
  const ziel = await t.js(`(() => { const r = document.querySelector('${HELD} .ff-teil[data-schritt="4"] .ff-form').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  for (const type of ['mousePressed', 'mouseReleased']) await t.cdp('Input.dispatchMouseEvent', { type, x: ziel.x, y: ziel.y, button: 'left', clickCount: 1 });
  await t.warteBis(`location.hash === '#schritt-4'`);
  assert.ok(await t.js(`(() => { const r = document.getElementById('schritt-4').getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight / 2; })()`), 'Schritt 4 steht im Blick');

  // Wer Bewegung reduziert hat, bekommt das fertige Bild und keinen selbst startenden Ablauf.
  await t.bewegung(false);
  await t.oeffne('/', 1280);
  await t.warte(3600);
  assert.equal(await t.js(aktiv), '');
  assert.deepEqual(await t.js(`[...document.querySelectorAll('${HELD} .ff-teil')].map(e => getComputedStyle(e).opacity)`), Array(5).fill('1'));
  assert.equal(await t.js(`document.querySelector('[data-figur-knopf]').hidden`), false);
  await t.bewegung(true);

  // Handy: Der Kopf ist kurz, die Grafik beginnt schon im ersten Bildschirm und baut sich von selbst auf.
  await t.oeffne('/', 390);
  await t.warteBis(`!document.querySelector('${HELD}').hasAttribute('data-wartet')`);
  // Beim Aufbau ragt kein Feld seitlich aus dem Bildschirm, auch nicht für einen Augenblick.
  let rechts = 0;
  for (let i = 0; i < 30; i++) { rechts = Math.max(rechts, await t.js(`Math.max(...[...document.querySelectorAll('${HELD} .ff-teil')].map(e => e.getBoundingClientRect().right))`)); await t.warte(80); }
  assert.ok(rechts <= 390, `ein Feld ragt beim Aufbau bis ${Math.round(rechts)} von 390`);
  assert.equal(await t.js('document.documentElement.scrollWidth <= innerWidth'), true);
  // Kleiner Bildschirm: Die Grafik liegt unter dem Formular. Sie baut sich erst auf, wenn sie in den Blick kommt.
  await t.cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 520, deviceScaleFactor: 1, mobile: true });
  await t.cdp('Page.reload');
  await t.warte(400);
  await t.warteAuf('html[data-bereit]');
  assert.equal(await t.js(`document.querySelector('${HELD}').hasAttribute('data-wartet')`), true);
  await t.js(`document.querySelector('${HELD}').scrollIntoView({ block: 'center' })`);
  await t.warteBis(`!document.querySelector('${HELD}').hasAttribute('data-wartet')`);
  await t.warteBis(`${aktiv} === '1'`, 7000);
  assert.equal(await t.js('document.documentElement.scrollWidth <= innerWidth'), true);
  assert.ok(await t.js(`(() => { const k = document.querySelector('[data-figur-knopf]').getBoundingClientRect(); return k.width >= 44 && k.height >= 44; })()`), 'Knopf mindestens 44 groß');
  // Tablet hoch: Die Zeile unter der Grafik bleibt ganz lesbar, nichts wird abgeschnitten.
  await t.oeffne('/', 768);
  await t.warteBis(`${aktiv} === '2'`, 9000);
  assert.ok(await t.js(`(() => { const o = document.querySelector('[data-figur-ort]'); return o.scrollWidth <= o.clientWidth; })()`), 'Ort am Tablet abgeschnitten');
  assert.ok(await t.js(`document.querySelector('${HELD} .formel-figur').getBoundingClientRect().width`) >= 290, 'Grafik am Tablet mindestens 290 breit');
  await t.bewegung(false);
  for (const breite of [320, 768]) { await t.oeffne('/', breite); assert.equal(await t.js('document.documentElement.scrollWidth <= innerWidth'), true, `Überlauf bei ${breite}`); }
}

export async function pruefe(t) {
  await figur(t);
  // Landingpage: Die Achsen Wert, Extern und Intern stehen im Header in der Grafik, gut lesbar und in der Textfarbe.
  for (const [breite, mindestens] of [[1280, 13], [768, 11], [390, 13]]) {
    await t.oeffne('/', breite);
    const achsen = await t.js(`(() => { const svg = document.querySelector('.lp-held .formel-figur'); const m = svg.getBoundingClientRect().width / 440;
      return [...svg.querySelectorAll('.ff-achse')].map(e => ({ text: e.textContent, px: parseFloat(getComputedStyle(e).fontSize) * m, farbe: getComputedStyle(e).fill })); })()`);
    assert.deepEqual(achsen.map(a => a.text).sort(), ['Extern', 'Intern', 'Wert']);
    assert.ok(Math.min(...achsen.map(a => a.px)) >= mindestens, `Achsen lesbar bei ${breite}: ${achsen.map(a => a.px.toFixed(1))}`);
    assert.equal(achsen[0].farbe, await t.js(`getComputedStyle(document.querySelector('.lp-held h1')).color`), 'Achsen in der Textfarbe');
    assert.equal(await t.js(`document.querySelectorAll('.lp-held .formel-figur .ff-spitze').length`), 2);
  }
  await t.oeffne('/demo#/cockpit');
  await t.klick('[data-aktion="tour-beenden"]');
  assert.deepEqual(await t.js(`[...document.querySelectorAll('.schrittzeile [data-wirkung]')].map(e => e.textContent)`), ['Mitte', 'Intern', 'Extern', 'Intern', 'Extern']);
  for (const [nr, wirkung, feld] of [[1, 'Mitte', 'mitte'], [2, 'Intern', 'unten-rechts'], [3, 'Extern', 'oben-rechts'], [4, 'Intern', 'unten-links'], [5, 'Extern', 'oben-links']]) {
    for (const breite of [1280, 390]) {
      await t.oeffne(`/demo#/schritt/${nr}`, breite);
      assert.match(await t.text('.seitenkopf .vorzeile'), new RegExp(`Schritt ${nr} von 5 · ${wirkung}`, 'i'));
      assert.equal(await t.js(`document.querySelector('[data-lageplan] [data-aktiv]').dataset.feld`), feld, `Schritt ${nr}`);
      assert.equal(await t.js(`document.querySelectorAll('[data-lageplan] [data-feld]').length`), 5);
      assert.match(await t.js(`document.querySelector('[data-lageplan]').getAttribute('aria-label')`), new RegExp(wirkung === 'Mitte' ? 'Mitte der Formel' : (feld.startsWith('oben') ? 'oben' : 'unten')));
      const k = await t.js(`(() => { const r = document.querySelector('[data-lageplan]').getBoundingClientRect(); return { rechts: r.right, breite: r.width }; })()`);
      assert.ok(k.breite >= 56 && k.rechts <= breite, `Lageplan sichtbar bei ${breite}`);
    }
  }
  await t.oeffne('/demo#/schritt/1');
  // Das Team sieht die Werkzeuge, nicht die Formel.
  await t.klick('[data-sicht="team"]');
  await t.warteBis(`location.hash === '#/heute'`);
  await t.js(`location.hash = '#/schritt/1'`);
  await t.warteBis(`location.hash === '#/schritt/1' && !!document.querySelector('main h1')`);
  assert.equal(await t.js(`!!document.querySelector('[data-lageplan]')`), false);
}
