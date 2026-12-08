// Jede Breite, jeder Bildschirm: nichts rollt seitlich, nichts ragt hinaus;
// am Handy sind Tippflächen groß genug und die Hauptzahl bleibt beim Bedienen sichtbar.
import assert from 'node:assert/strict';
import { UEBERLAUF, TIPPFLAECHEN, ABGESCHNITTEN, KLEINE_SCHRIFT, WORTBRUCH } from './hilfe-messen.mjs';

const BREITEN = [320, 360, 390, 430, 600, 768, 1024, 1180, 1440];

// Beispieltexte in einzeiligen Feldern, die nicht ganz ins Feld passen.
const PLATZHALTER = `(() => { const stift = document.createElement('canvas').getContext('2d'); return [...document.querySelectorAll('input[placeholder]')].filter(f => f.placeholder && f.getClientRects().length > 0 && f.checkVisibility()).map(f => { const s = getComputedStyle(f); stift.font = s.font; const platz = f.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight); const breite = stift.measureText(f.placeholder).width; return breite > platz + 1 ? '„' + f.placeholder + '“ braucht ' + Math.round(breite) + ', hat ' + Math.round(platz) : null; }).filter(Boolean); })()`;
const ROUTEN = ['cockpit', 'schritt/1', 'schritt/2', 'schritt/3', 'schritt/4', 'schritt/5', 'exit-score', 'kaeuferbrille', 'preishebel',
  'aktionsplan', 'fahrplan', 'uebergabemappe', 'meine-zahlen', 'pakete', 'kontakt', 'einordnung',
  'ausfall', 'verlauf', 'unterlagen', 'bankblatt', 'woche', 'sichern', 'woerter', 'notfall', 'danach', 'kurzprofil', 'teamfragen', 'freiheit', 'brief', 'rahmen', 'wunschkaeufer', 'vertragsrechner', 'aushang'];
const SEITEN = ['/', '/impressum', '/datenschutz'];

async function gehe(t, route) {
  await t.js(`(() => { const s = document.querySelector('main').firstElementChild; if (s) s.dataset.alt = '1'; location.hash = '#/${route}'; })()`);
  await t.warteBis(`location.hash === '#/${route}' && document.querySelector('main').firstElementChild && !document.querySelector('main').firstElementChild.dataset.alt`);
}

// finger: Das Gerät wird mit dem Finger bedient (Handy, Tablet hoch und quer).
async function messe(t, ort, breite, verstoesse, finger = breite < 900) {
  // Ist die Seite breiter als das Handy, verkleinert der Browser sie, und das Fenster wächst mit. Dann greift die Messung darunter nicht.
  const fenster = await t.js('innerWidth');
  if (fenster !== breite) verstoesse.push(`${breite} ${ort}: Seite ist ${fenster} breit, der Browser verkleinert sie`);
  for (const v of await t.js(UEBERLAUF)) verstoesse.push(`${breite} ${ort}: ${v}`);
  for (const v of await t.js(PLATZHALTER)) verstoesse.push(`${breite} ${ort}: Beispieltext abgeschnitten ${v}`);
  for (const v of await t.js(ABGESCHNITTEN)) verstoesse.push(`${breite} ${ort}: Wort abgeschnitten ${v}`);
  for (const v of await t.js(KLEINE_SCHRIFT)) verstoesse.push(`${breite} ${ort}: Schrift zu klein ${v}`);
  for (const v of await t.js(WORTBRUCH)) verstoesse.push(`${breite} ${ort}: Wort bricht mitten im Wort ${v}`);
  if (finger) for (const v of await t.js(TIPPFLAECHEN)) verstoesse.push(`${breite} ${ort}: Tippfläche ${v}`);
}

export async function pruefe(t) {
  // Die Tour einmal beenden, damit ihre Karte nicht jeden Bildschirm begleitet.
  await t.oeffne('/demo#/cockpit');
  await t.klick('[data-aktion="tour-beenden"]');

  const verstoesse = [];
  for (const breite of BREITEN) {
    await t.oeffne('/demo#/cockpit', breite);
    for (const route of ROUTEN) {
      if (route !== 'cockpit') await gehe(t, route);
      await messe(t, `#/${route}`, breite, verstoesse);
    }
    for (const seite of SEITEN) {
      await t.oeffne(seite, breite, { bereit: seite === '/' });
      await messe(t, seite, breite, verstoesse);
    }
  }
  assert.deepEqual(verstoesse, []);

  // Große Schrift am Handy: Auch dann rollt nichts seitlich, und kein Wort und kein Beispieltext ist abgeschnitten.
  const gross = [];
  await t.oeffne('/demo#/cockpit', 390);
  await t.js(`(() => { const z = JSON.parse(localStorage.getItem('mw:zustand:v1')); z.schrift = 'gross'; localStorage.setItem('mw:zustand:v1', JSON.stringify(z)); return true; })()`);
  for (const breite of [320, 390]) {
    await t.oeffne('/demo#/cockpit', breite);
    assert.equal(await t.js('document.documentElement.dataset.schrift'), 'gross');
    for (const route of ROUTEN) {
      if (route !== 'cockpit') await gehe(t, route);
      await messe(t, `#/${route} (große Schrift)`, breite, gross);
    }
  }
  // Die Breiten dazwischen: Die Leiste unten steht auf jeder Seite, darum genügt hier das Cockpit.
  for (const breite of [360, 375]) {
    await t.oeffne('/demo#/cockpit', breite);
    await messe(t, '#/cockpit (große Schrift)', breite, gross);
  }
  await t.js(`(() => { const z = JSON.parse(localStorage.getItem('mw:zustand:v1')); z.schrift = 'normal'; localStorage.setItem('mw:zustand:v1', JSON.stringify(z)); return true; })()`);
  assert.deepEqual(gross, []);

  // Tablet im Querformat: Seitenleiste wie am Rechner, bedient wird mit dem Finger. Jede Tippfläche ist groß genug.
  const quer = [];
  for (const breite of [1024, 1180]) {
    await t.oeffne('/demo#/cockpit', breite, { beruehrung: true });
    await t.js(`document.querySelectorAll('.leiste details').forEach(d => { d.open = true; })`);
    for (const route of ROUTEN) {
      if (route !== 'cockpit') await gehe(t, route);
      for (const v of await t.js(TIPPFLAECHEN)) quer.push(`${breite} #/${route}: Tippfläche ${v}`);
    }
    for (const seite of SEITEN) {
      await t.oeffne(seite, breite, { bereit: seite === '/', beruehrung: true });
      for (const v of await t.js(TIPPFLAECHEN)) quer.push(`${breite} ${seite}: Tippfläche ${v}`);
    }
  }
  assert.deepEqual([...new Set(quer.map(v => v.replace(/^\d+ \S+: /, '')))].slice(0, 40), []);

  // Exit-Score am Tablet quer: Die Zahl steht in einer Zeile, und Zahl und Balken beginnen in jeder Zeile an derselben Stelle.
  await t.oeffne('/demo#/exit-score', 1024);
  const spalten = await t.js(`(() => { const links = wahl => [...new Set([...document.querySelectorAll(wahl)].map(e => Math.round(e.getBoundingClientRect().left)))];
    return { zahl: links('.mess-wert'), balken: links('.mess-balken'), hoch: [...document.querySelectorAll('.mess-wert')].map(e => Math.round(e.getBoundingClientRect().height)) }; })()`);
  assert.ok(spalten.hoch.length === 6 && spalten.hoch.every(h => h < 34), `Zahl in einer Zeile: ${spalten.hoch}`);
  assert.ok(spalten.zahl.length === 1 && spalten.balken.length === 1, `Spalten im Exit-Score: ${JSON.stringify(spalten)}`);

  // Die große Tippfläche verändert den Abstand im Text nicht: Titel und Zeile darunter bleiben beieinander.
  await t.oeffne('/demo#/cockpit', 390);
  const luecken = await t.js(`[...document.querySelectorAll('.woche-titel')].map(a => { const b = document.createRange(); b.selectNodeContents(a); const zeilen = [...b.getClientRects()]; return Math.round(a.nextElementSibling.getBoundingClientRect().top - Math.max(...zeilen.map(z => z.bottom))); })`);
  assert.ok(luecken.length === 3 && luecken.every(l => l >= 0 && l <= 8), `Abstand unter den Titeln: ${luecken}`);

  // Team und Käufer am Handy.
  const menue = async auf => {
    if (auf) await t.klick('[data-aktion="mehr"]'); else await t.taste('Escape');
    await t.warteBis(`getComputedStyle(document.querySelector('.leiste')).visibility === '${auf ? 'visible' : 'hidden'}'`);
  };
  for (const [sicht, route, weitere] of [['team', 'heute', ['schritt/1', 'schritt/2']], ['kaeufer', 'uebergabemappe', ['schritt/1', 'schritt/2', 'schritt/3', 'schritt/4', 'schritt/5', 'kaeuferbrille']]]) {
    await t.oeffne('/demo#/cockpit', 390);
    await menue(true);
    await t.klick(`[data-sicht="${sicht}"]`);
    await t.warteBis(`location.hash === '#/${route}'`);
    if (await t.js(`document.querySelector('.leiste').hasAttribute('data-offen')`)) await menue(false);
    const liste = [];
    await messe(t, `${sicht} #/${route}`, 390, liste);
    for (const naechste of weitere) { await gehe(t, naechste); await messe(t, `${sicht} #/${naechste}`, 390, liste); }
    assert.deepEqual(liste, []);
    await gehe(t, route);
    await menue(true);
    await t.klick('[data-sicht="inhaber"]');
    await t.warteBis(`location.hash === '#/cockpit'`);
  }

  // Hauptzahl bleibt beim Bedienen sichtbar.
  const imBild = selektor => t.js(`(() => { const r = document.querySelector('${selektor}').getBoundingClientRect(); const kopf = document.querySelector('.kopf').getBoundingClientRect().bottom;
    const fuss = document.querySelector('.fussleiste'); const unten = fuss && fuss.getClientRects().length ? fuss.getBoundingClientRect().top : innerHeight;
    return r.height > 0 && r.top >= kopf - 1 && r.bottom <= unten + 1; })()`);
  for (const breite of [320, 390, 430]) {
    await t.oeffne('/demo#/exit-score', breite);
    // Die Namen der vier Stufen beginnen auf einer Linie, auch wenn einer drei Zeilen braucht.
    const stufen = await t.js(`[...document.querySelectorAll('.skala-stufe span')].map(e => Math.round(e.getBoundingClientRect().top))`);
    assert.ok(stufen.length === 4 && new Set(stufen).size === 1, `Stufen der Skala bei ${breite}: ${stufen}`);
    await t.js(`(() => { const r = [...document.querySelectorAll('[data-regler]')].pop(); r.scrollIntoView({ block: 'center' }); r.focus(); r.value = r.max; r.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    await t.warte(120);
    assert.equal(await imBild('[data-wert="score-probe"]'), true, `Score beim Regler nicht sichtbar (${breite})`);

    await t.oeffne('/demo#/preishebel', breite);
    await t.js(`(() => { const d = document.querySelector('details.annahmen'); d.open = true; const f = [...d.querySelectorAll('input[data-annahme]')].pop(); f.scrollIntoView({ block: 'center' }); f.focus(); })()`);
    await t.warte(120);
    assert.equal(await imBild('[data-preis-im-blick]'), true, `Preis bei den Annahmen nicht sichtbar (${breite})`);
    await t.tippe('#' + await t.js(`[...document.querySelectorAll('input[data-annahme]')].pop().id`), '55');
    assert.ok((await t.text('[data-preis-im-blick]')).includes(await t.text('[data-wert="preis-unten"]')), 'Der Streifen zeigt die Spanne nach der Eingabe');
    assert.equal(await imBild('[data-preis-im-blick]'), true);
  }

  // Handy im Querformat (844 × 390): Kopf und Unterleiste rollen mit, damit dem Inhalt mehr als die halbe Höhe bleibt.
  for (const route of ['aktionsplan', 'notfall', 'cockpit']) {
    await t.oeffne(`/demo#/${route}`, 844);
    await t.cdp('Emulation.setDeviceMetricsOverride', { width: 844, height: 390, deviceScaleFactor: 1, mobile: true });
    await t.warte(120);
    await t.js('window.scrollTo(0, 400)');
    await t.warte(120);
    const quer = await t.js(`(() => { const r = s => document.querySelector(s).getBoundingClientRect(); const oben = Math.max(0, r('.kopf').bottom, r('.unterleiste').bottom);
      return { frei: Math.round(r('.fussleiste').top - oben), hoehe: innerHeight, leisteUnten: Math.round(r('.fussleiste').bottom), breit: document.documentElement.scrollWidth <= innerWidth }; })()`);
    assert.ok(quer.frei >= quer.hoehe * 0.8, `Querformat #/${route}: Dem Inhalt bleiben ${quer.frei} von ${quer.hoehe} Pixel`);
    assert.equal(quer.leisteUnten, quer.hoehe, 'Die Leiste unten bleibt stehen');
    assert.equal(quer.breit, true);
  }
}
