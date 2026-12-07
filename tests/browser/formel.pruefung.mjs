// Die Formel in der Demo: Jeder Schritt zeigt, wo er in der Formel liegt (Mitte, intern, extern).
import assert from 'node:assert/strict';

export async function pruefe(t) {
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
