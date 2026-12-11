// Demo-Tour, Fassung 2: nach Nutzen geordnet. Überschrift und Nutzen stehen
// immer da; die Erklärung „Was Sie hier sehen“ ist nur auf großen Bildschirmen
// offen. Auf Handy, Tablet und im Querformat klappt man sie per Tipp auf.
import assert from 'node:assert/strict';
import { json } from '../hilfe.mjs';

const tour = json('web/daten/tour-nutzen.json');
const eins = json('web/daten/tour.json');
const KARTE = '[data-tourkarte]';

export async function pruefe(t) {
  const zaehler = n => t.warteBis(`(document.querySelector('${KARTE}')?.textContent || '').includes('Demo-Tour · ${n} von 13')`);
  const sicht = () => t.js(`document.querySelector('input[name="sicht"]:checked').value`);
  const mehrOffen = () => t.js(`document.querySelector('${KARTE} .tour-mehr').open`);
  const eingefahren = () => t.warteBis(`document.querySelector('${KARTE}').getAnimations().every(a => a.playState === 'finished')`);
  const masse = () => t.js(`(() => {
    const karte = document.querySelector('${KARTE}');
    const px = sel => parseFloat(getComputedStyle(karte.querySelector(sel)).fontSize);
    const hoch = sel => [...karte.querySelectorAll(sel)].filter(e => e.getClientRects().length).map(e => e.getBoundingClientRect().height);
    const r = karte.getBoundingClientRect();
    return { titel: px('.tour-titel'), nutzen: px('.tour-nutzen'), mehr: px('.tour-mehr summary'), zaehler: px('.tour-zaehler'),
      knoepfe: [...hoch('.tour-knopf'), ...hoch('.tour-mehr summary')], oben: r.top, hoehe: r.height, links: r.left, rechts: r.right,
      rollt: karte.scrollHeight > karte.clientHeight + 1, breite: innerWidth, hoeheBild: innerHeight,
      ueberlauf: document.documentElement.scrollWidth > innerWidth };
  })()`);

  async function pruefeSchritt(n) {
    const s = tour[n - 1];
    await zaehler(n);
    await t.warteBis(`location.hash === '#/${s.route}'`);
    await t.warteAuf(`main [data-tour="${s.ziel}"][data-tour-aktiv]`);
    assert.equal(await t.js(`document.querySelectorAll('[data-tour-aktiv]').length`), 1, `Schritt ${n}: genau ein Ziel markiert`);
    const text = await t.text(KARTE);
    for (const teil of [s.titel, s.nutzen, s.text, 'Was Sie hier sehen']) assert.ok(text.includes(teil), `Schritt ${n}: „${teil.slice(0, 40)}“ fehlt in der Karte`);
    assert.equal(await t.sichtbar(`${KARTE} .tour-nutzen`), true, `Schritt ${n}: Nutzen sichtbar`);
    assert.equal(await sicht(), s.sicht || 'inhaber', `Schritt ${n}: Sicht`);
  }

  // Großer Bildschirm: Fassung 2 ist Standard, die Erklärung ist offen.
  await t.oeffne('/demo#/cockpit');
  await t.warteAuf(KARTE);
  assert.equal(await t.js(`document.querySelector('${KARTE}').dataset.fassung`), '2');
  for (let i = 1; i <= 13; i++) {
    if (i > 1) await t.klick('[data-aktion="tour-weiter"]');
    await pruefeSchritt(i);
    await t.warteBis(`document.activeElement?.dataset.aktion === '${i < 13 ? 'tour-weiter' : 'tour-beenden'}'`);
    assert.equal(await mehrOffen(), true, `Schritt ${i}: Am großen Bildschirm ist die Erklärung offen`);
  }
  let m = await masse();
  assert.ok(m.titel >= 24 && m.nutzen >= 17 && m.mehr >= 16 && m.zaehler >= 14, `Schrift am großen Bildschirm: ${JSON.stringify(m)}`);
  assert.ok(m.knoepfe.every(h => h >= 44), `Knöpfe: ${m.knoepfe}`);

  // Gemerkt wird keine Tour-Fassung: weder im Speicher noch für die Sitzung (mw:fassung ist die Fassung der App).
  assert.equal(await t.js(`[...Object.keys(localStorage), ...Object.keys(sessionStorage)].some(k => /tour/i.test(k))`), false);

  // Handy hochkant: Erklärung zu, Karte klein, Schrift groß genug, nichts rollt.
  await t.leereSpeicher();
  await t.oeffne('/demo#/cockpit', 390);
  await t.warteAuf(KARTE);
  for (let i = 1; i <= 13; i++) {
    if (i > 1) await t.klick('[data-aktion="tour-weiter"]');
    await pruefeSchritt(i);
    await t.warteBis(`document.activeElement?.dataset.aktion === '${i < 13 ? 'tour-weiter' : 'tour-beenden'}'`);
    await eingefahren();
    assert.equal(await mehrOffen(), false, `Schritt ${i}: Am Handy ist die Erklärung zu`);
    m = await masse();
    assert.equal(m.ueberlauf, false, `Schritt ${i} läuft am Handy über`);
    assert.equal(m.rollt, false, `Schritt ${i}: Die Karte rollt`);
    assert.ok(m.links >= 0 && m.rechts <= m.breite, `Schritt ${i}: Karte passt in die Breite`);
    assert.ok(m.oben >= 844 * 0.5, `Schritt ${i}: Karte nimmt mehr als die halbe Höhe (${Math.round(m.oben)})`);
    const zielOben = await t.js(`document.querySelector('main [data-tour="${tour[i - 1].ziel}"]').getBoundingClientRect().top`);
    assert.ok(zielOben <= m.oben - 60, `Schritt ${i}: Ziel beginnt bei ${Math.round(zielOben)}, Karte bei ${Math.round(m.oben)}`);
  }
  assert.ok(m.titel >= 22 && m.nutzen >= 16 && m.mehr >= 16 && m.zaehler >= 14, `Schrift am Handy: ${JSON.stringify(m)}`);
  assert.ok(m.knoepfe.every(h => h >= 44), `Knöpfe am Handy: ${m.knoepfe}`);

  // Ein Tipp öffnet die Erklärung; der nächste Schritt beginnt wieder zu.
  await t.klick('[data-aktion="tour-zurueck"]');
  await pruefeSchritt(12);
  await t.klick(`${KARTE} .tour-mehr summary`);
  assert.equal(await mehrOffen(), true);
  assert.equal(await t.sichtbar(`${KARTE} .tour-mehr .tour-satz`), true);
  await t.klick('[data-aktion="tour-weiter"]');
  await pruefeSchritt(13);
  assert.equal(await mehrOffen(), false);

  // Große Schrift: Die Karte wächst mit und passt trotzdem.
  await t.js(`(() => { const s = JSON.parse(localStorage.getItem('mw:zustand:v1')); s.schrift = 'gross'; s.tour.schritt = 1; localStorage.setItem('mw:zustand:v1', JSON.stringify(s)); })()`);
  const normal = m.titel;
  await t.oeffne('/demo#/cockpit', 390);
  await pruefeSchritt(1);
  await eingefahren();
  m = await masse();
  assert.ok(await t.js(`document.documentElement.dataset.schrift === 'gross'`));
  assert.ok(m.titel * (await t.js(`parseFloat(getComputedStyle(document.querySelector('${KARTE}')).zoom) || 1`)) >= normal * 1.1, 'Die Überschrift wächst mit');
  assert.equal(m.rollt, false);
  assert.ok(m.oben >= 844 * 0.45, `Große Schrift: Karte beginnt bei ${Math.round(m.oben)}`);
  await t.js(`(() => { const s = JSON.parse(localStorage.getItem('mw:zustand:v1')); s.schrift = 'normal'; localStorage.setItem('mw:zustand:v1', JSON.stringify(s)); })()`);

  // Handy quer und Tablet quer: Erklärung zu, die Karte rollt nicht und lässt oben Platz.
  for (const [breite, hoehe, anteil] of [[844, 390, 0.62], [1024, 768, 0.5]]) {
    await t.leereSpeicher();
    await t.oeffne('/demo#/cockpit', breite, { beruehrung: true });
    await t.cdp('Emulation.setDeviceMetricsOverride', { width: breite, height: hoehe, deviceScaleFactor: 1, mobile: true });
    await t.warteAuf(KARTE);
    for (let i = 1; i <= 13; i++) {
      if (i > 1) await t.klick('[data-aktion="tour-weiter"]');
      await pruefeSchritt(i);
      await eingefahren();
      await t.warteBis(`document.querySelector('${KARTE} .tour-mehr').open === false`);
      m = await masse();
      assert.equal(m.rollt, false, `${breite}×${hoehe}, Schritt ${i}: Die Karte rollt`);
      assert.equal(m.ueberlauf, false, `${breite}×${hoehe}, Schritt ${i}: läuft über`);
      assert.ok(m.hoehe <= hoehe * anteil, `${breite}×${hoehe}, Schritt ${i}: Karte ist ${Math.round(m.hoehe)} hoch`);
      assert.ok(m.knoepfe.every(h => h >= 44), `${breite}×${hoehe}: Knöpfe ${m.knoepfe}`);
      // Der Anfang der gezeigten Stelle steht frei zwischen Kopf und Karte (sofern die Karte seitlich darüber liegt).
      const lage = `(() => { const z = document.querySelector('main [data-tour="${tour[i - 1].ziel}"]').getBoundingClientRect(); const ziel = z.top;
        const k = document.querySelector('${KARTE}').getBoundingClientRect(); const karte = k.left < z.right && k.right > z.left ? k.top : innerHeight;
        const unter = document.querySelector('.unterleiste'); const kopf = document.querySelector('.kopf');
        const kopfUnten = Math.max(kopf && kopf.getClientRects().length ? kopf.getBoundingClientRect().bottom : 0, unter && unter.getClientRects().length ? unter.getBoundingClientRect().bottom : 0);
        return { ziel: Math.round(ziel), karte: Math.round(karte), kopfUnten: Math.round(kopfUnten) }; })()`;
      await t.warteBis(`(() => { const l = ${lage}; return l.ziel >= l.kopfUnten - 1 && l.ziel <= l.karte - 40; })()`, 2500)
        .catch(async () => assert.fail(`${breite}×${hoehe}, Schritt ${i}: Ziel liegt nicht frei ${JSON.stringify(await t.js(lage))}`));
    }
  }

  // Zum Vergleich: ?tour=1 zeigt Fassung 1 wie bisher, ohne Nutzen und ohne Klappe.
  await t.leereSpeicher();
  await t.oeffne('/demo?tour=1#/cockpit');
  await t.warteAuf(KARTE);
  await zaehler(1);
  assert.equal(await t.js(`document.querySelector('${KARTE}').dataset.fassung`), '1');
  assert.ok((await t.text(KARTE)).includes(eins[0].titel));
  assert.equal(await t.sichtbar(`${KARTE} .tour-nutzen`), false);
  assert.equal(await t.sichtbar(`${KARTE} .tour-mehr`), false);
  assert.equal(await t.sichtbar(`${KARTE} .tour-satz`), true);
}
