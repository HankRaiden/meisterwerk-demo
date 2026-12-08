// Tablet hoch (768 bis 834) und kleines Handy: Die Fläche wird genutzt, nichts ist
// unnötig gestreckt, der Knopf zur Demo ist ohne Rollen zu sehen, kein Wort bricht mittendrin.
import assert from 'node:assert/strict';

const kasten = selektor => `(() => { const e = [...document.querySelectorAll(${JSON.stringify(selektor)})].find(x => x.getClientRects().length > 0); if (!e) return null; const r = e.getBoundingClientRect(); return { links: r.left, rechts: r.right, oben: r.top, unten: r.bottom, breite: r.width }; })()`;
const kaesten = selektor => `[...document.querySelectorAll(${JSON.stringify(selektor)})].filter(x => x.getClientRects().length > 0).map(e => { const r = e.getBoundingClientRect(); return { links: Math.round(r.left), oben: Math.round(r.top), breite: Math.round(r.width) }; })`;
// Wörter, die über zwei Zeilen laufen (Trennung nur am Leerzeichen oder am weichen Trennstrich erlaubt).
const ZERRISSEN = selektor => `(() => { const aus = []; for (const e of document.querySelectorAll(${JSON.stringify(selektor)})) { if (!e.getClientRects().length) continue;
  const knoten = [...e.childNodes].find(k => k.nodeType === 3); if (!knoten) continue; const text = knoten.data; const muster = /[^\\s\\u00AD]+/g; let m;
  while ((m = muster.exec(text))) { const b = document.createRange(); b.setStart(knoten, m.index + (text[m.index - 1] === '\\u00AD' && m[0].length > 1 ? 1 : 0)); b.setEnd(knoten, m.index + m[0].length);
    const zeilen = new Set([...b.getClientRects()].filter(r => r.width > 0.5).map(r => Math.round(r.top))); if (zeilen.size > 1) aus.push(m[0]); } } return aus; })()`;

async function gehe(t, route) {
  await t.js(`(() => { const s = document.querySelector('main').firstElementChild; if (s) s.dataset.alt = '1'; location.hash = '#/${route}'; })()`);
  await t.warteBis(`location.hash === '#/${route}' && document.querySelector('main').firstElementChild && !document.querySelector('main').firstElementChild.dataset.alt`);
}

export async function pruefe(t) {
  const groesse = (b, h, mobil = true) => t.cdp('Emulation.setDeviceMetricsOverride', { width: b, height: h, deviceScaleFactor: 1, mobile: mobil });

  // ── Landingpage ohne gemerkten Zugang ──
  await t.setzeZugang(false);
  await t.leereSpeicher();
  try {
    // Kleines Handy: Der Knopf zur Demo steht im ersten Bildschirm.
    for (const [b, h] of [[360, 640], [390, 844]]) {
      await t.oeffne('/', b); await groesse(b, h); await t.warte(150);
      const knopf = await t.js(kasten('#demo-starten button[type="submit"]'));
      assert.ok(knopf && knopf.unten <= h, `${b} × ${h}: Knopf endet bei ${knopf && Math.round(knopf.unten)}`);
      // Auch die Einwilligung steht noch im ersten Bildschirm.
      const einwilligung = await t.js(kasten('#demo-starten [data-einwilligung]'));
      assert.ok(einwilligung && einwilligung.unten <= h, `${b} × ${h}: Einwilligung endet bei ${einwilligung && Math.round(einwilligung.unten)}`);
    }
    // Tablet hoch: Die Formel-Figur steht neben dem Text, nicht darunter.
    for (const b of [768, 820]) {
      await t.oeffne('/', b); await groesse(b, 1024); await t.warte(150);
      const figur = await t.js(kasten('.lp-held-figur')), titel = await t.js(kasten('.lp-held h1')), formular = await t.js(kasten('#demo-starten'));
      assert.ok(figur.links >= titel.rechts - 1 && figur.oben < formular.unten, `${b}: Figur neben dem Text (${Math.round(figur.links)} / ${Math.round(titel.rechts)})`);
      assert.ok(figur.breite >= 200, `${b}: Figur ${Math.round(figur.breite)} breit`);
      // Die drei Pakete stehen nebeneinander.
      const pakete = await t.js(kaesten('.lp-paket'));
      assert.equal(new Set(pakete.map(p => p.oben)).size, 1, `${b}: Pakete in einer Reihe`);
      assert.deepEqual(await t.js(ZERRISSEN('.lp-paket h3, .lp-paket .vorzeile, .lp-zahl-wert, .lp-held h1 span, .lp-kz-schritt + span')), [], `${b}: kein Wort zerrissen`);
      // Die Überschrift zum Problem bricht am Satzende.
      const saetze = await t.js(`[...document.querySelectorAll('#problem-titel span')].map(s => Math.round(s.getBoundingClientRect().height / parseFloat(getComputedStyle(s).lineHeight)))`);
      assert.deepEqual(saetze, [1, 1], `${b}: je Satz eine Zeile`);
    }
    // Das Problem ist keine Schrittfolge: keine Nummern. „Was Sie bekommen“ ist eine: mit Nummern.
    assert.equal(await t.js(`getComputedStyle(document.querySelector('#problem .lp-drei > li'), '::before').content`), 'none');
    assert.notEqual(await t.js(`getComputedStyle(document.querySelector('#bekommen .lp-drei > li'), '::before').content`), 'none');
  } finally { await t.setzeZugang(true); }

  // ── Demo ──
  await t.oeffne('/demo#/cockpit');
  await t.klick('[data-aktion="tour-beenden"]');

  // Kein Wort einer Beschriftung bricht mittendrin, auf keinem Gerät.
  for (const b of [390, 820, 1024, 1280]) {
    for (const route of ['cockpit', 'ausfall', 'verlauf']) {
      await t.oeffne(`/demo#/${route}`, b);
      assert.deepEqual(await t.js(ZERRISSEN('.kennzahl-name')), [], `${b}, ${route}: Beschriftung der Kennzahlen`);
    }
  }
  for (const b of [320, 360]) {
    for (const route of ['ausfall', 'verlauf']) {
      await t.oeffne(`/demo#/${route}`, b);
      assert.deepEqual(await t.js(ZERRISSEN('.kennzahl-name')), [], `${b}, ${route}: Beschriftung der Kennzahlen`);
    }
  }

  for (const b of [768, 820]) {
    await t.oeffne('/demo#/cockpit', b); await groesse(b, 1024); await t.warte(100);
    // Vier Kennzahlen in einer Reihe.
    const zahlen = await t.js(kaesten('.kennzahlen > .kennzahl'));
    assert.equal(zahlen.length, 4); assert.equal(new Set(zahlen.map(z => z.oben)).size, 1, `${b}: Kennzahlen in einer Reihe`);
    // Knöpfe sind so breit wie ihr Inhalt es braucht, nicht so breit wie das Tablet.
    const breit = async ort => { for (const k of await t.js(kaesten('main .btn'))) assert.ok(k.breite <= 420, `${b} ${ort}: Knopf ${k.breite} breit`); };
    await breit('#/cockpit');
    for (const route of ['schritt/1', 'fahrplan', 'uebergabemappe', 'aktionsplan']) { await gehe(t, route); await breit(`#/${route}`); }
    // Preishebel: die zwei Eingaben nebeneinander.
    await gehe(t, 'preishebel');
    const felder = await t.js(kaesten('.eingaben > .field'));
    assert.equal(felder.length, 2); assert.equal(felder[0].oben, felder[1].oben, `${b}: Eingaben nebeneinander`);
    // Pakete: drei nebeneinander.
    await gehe(t, 'pakete');
    assert.equal(new Set((await t.js(kaesten('.pakete > li'))).map(p => p.oben)).size, 1, `${b}: Pakete in einer Reihe`);
    assert.deepEqual(await t.js(ZERRISSEN('.pakete h3, .pakete .vorzeile')), [], `${b}: kein Wort zerrissen`);
  }
}
