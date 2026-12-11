// Demo-Tour, Fassung 1 (Aufruf mit ?tour=1): dreizehn Schritte in der Reihenfolge der Spec.
import assert from 'node:assert/strict';
import { json } from '../hilfe.mjs';

const tour = json('web/daten/tour.json');
const KARTE = '[data-tourkarte]';

export async function pruefe(t) {
  const karteDa = () => t.js(`(() => { const e = document.querySelector('${KARTE}'); return !!e && !e.hidden && e.getClientRects().length > 0; })()`);
  const zaehler = n => t.warteBis(`(document.querySelector('${KARTE}')?.textContent || '').includes('Demo-Tour · ${n} von 13')`);
  const sicht = () => t.js(`document.querySelector('input[name="sicht"]:checked').value`);
  const tourStand = () => t.js(`JSON.parse(localStorage.getItem('mw:zustand:v1')).tour`);

  async function pruefeSchritt(n) {
    const s = tour[n - 1];
    await zaehler(n);
    await t.warteBis(`location.hash === '#/${s.route}'`);
    await t.warteAuf(`main [data-tour="${s.ziel}"][data-tour-aktiv]`);
    assert.equal(await t.js(`(() => { const r = document.querySelector('main [data-tour="${s.ziel}"]').getBoundingClientRect(); return r.width > 0 && r.height > 0; })()`), true, `Ziel von Schritt ${n} ist nicht sichtbar`);
    assert.equal(await t.js(`document.querySelectorAll('[data-tour-aktiv]').length`), 1, `Schritt ${n}: genau ein Ziel markiert`);
    assert.ok((await t.text(KARTE)).includes(s.titel), `Schritt ${n}: Titel in der Karte`);
    assert.ok((await t.text(KARTE)).includes(s.text), `Schritt ${n}: Text in der Karte`);
    assert.equal(await sicht(), s.sicht || 'inhaber', `Schritt ${n}: Sicht`);
  }

  // Direktaufruf eines anderen Bildschirms: Die Tour drängt sich nicht auf.
  await t.oeffne('/demo?tour=1#/aktionsplan');
  assert.equal(await karteDa(), false);
  assert.equal(await t.js('location.hash'), '#/aktionsplan');
  assert.equal(await t.sichtbar('[data-aktion="tour-starten"]'), true);

  // Erstes Öffnen des Cockpits: Die Tour startet von selbst.
  await t.oeffne('/demo?tour=1#/cockpit');
  await t.warteAuf(KARTE);
  await pruefeSchritt(1);
  assert.equal(await t.sichtbar('[data-aktion="tour-zurueck"]'), false, 'im ersten Schritt gibt es kein Zurück');
  for (let i = 2; i <= 13; i++) {
    await t.klick('[data-aktion="tour-weiter"]');
    await pruefeSchritt(i);
    // Der Fokus bleibt in der Karte, damit die Tour mit der Tastatur weiterläuft.
    await t.warteBis(`document.activeElement?.dataset.aktion === '${i < 13 ? 'tour-weiter' : 'tour-beenden'}'`);
  }
  assert.equal(await t.js('location.hash'), '#/meine-zahlen');
  assert.equal(await t.sichtbar('[data-aktion="tour-weiter"]'), false, 'im letzten Schritt gibt es kein Weiter');
  assert.deepEqual(await tourStand(), { gesehen: true, schritt: 13 });

  // Zurück führt einen Schritt zurück.
  await t.klick('[data-aktion="tour-zurueck"]');
  await pruefeSchritt(12);
  await t.klick('[data-aktion="tour-weiter"]');
  await pruefeSchritt(13);

  // Neuladen mitten in der Tour: Die Karte ist wieder da, die Adresse bleibt.
  await t.oeffne('/demo?tour=1#/aktionsplan');
  assert.equal(await karteDa(), true);
  await zaehler(13);
  assert.equal(await t.js('location.hash'), '#/aktionsplan');
  assert.equal(await t.js(`document.querySelectorAll('[data-tour-aktiv]').length`), 0, 'auf einem anderen Bildschirm ist nichts markiert');

  // Escape beendet die Tour, wenn der Fokus in der Karte liegt.
  await t.klick('[data-aktion="tour-zurueck"]');
  await pruefeSchritt(12);
  await t.warteBis(`document.activeElement?.dataset.aktion === 'tour-weiter'`);
  await t.taste('Escape');
  await t.warteBis(`!document.querySelector('${KARTE}') || document.querySelector('${KARTE}').hidden`);
  assert.deepEqual(await tourStand(), { gesehen: true, schritt: null });
  assert.equal(await t.js(`document.querySelectorAll('[data-tour-aktiv]').length`), 0);
  assert.equal(await t.js(`document.querySelector('main').contains(document.activeElement)`), true, 'der Fokus geht zurück in den Inhalt');
  assert.match(await t.text('[data-meldung]'), /Tour beendet/);

  // Einmal gesehen, startet sie nicht noch einmal von selbst.
  await t.oeffne('/demo?tour=1#/cockpit');
  assert.equal(await karteDa(), false);

  // Neu starten über das Menü. Beenden in der Team-Sicht führt zurück zum Inhaber.
  await t.klick('[data-aktion="tour-starten"]');
  await pruefeSchritt(1);
  await t.js(`(() => { const s = JSON.parse(localStorage.getItem('mw:zustand:v1')); s.tour.schritt = 10; localStorage.setItem('mw:zustand:v1', JSON.stringify(s)); })()`);
  await t.oeffne('/demo?tour=1#/fahrplan');
  await pruefeSchritt(10);
  await t.klick('[data-aktion="tour-weiter"]');
  await pruefeSchritt(11);
  await t.klick('[data-aktion="tour-beenden"]');
  await t.warteBis(`location.hash === '#/cockpit'`);
  assert.equal(await sicht(), 'inhaber');
  assert.equal(await karteDa(), false);

  // Am Handy liegt die Karte über der unteren Leiste und verdeckt den Anfang des Ziels nicht.
  await t.leereSpeicher();
  await t.oeffne('/demo?tour=1#/cockpit', 390);
  await t.warteAuf(KARTE);
  for (let i = 1; i <= 13; i++) {
    if (i > 1) await t.klick('[data-aktion="tour-weiter"]');
    await pruefeSchritt(i);
    await t.warteBis(`document.activeElement?.dataset.aktion === '${i < 13 ? 'tour-weiter' : 'tour-beenden'}'`);
    // Erst messen, wenn die Karte eingefahren ist: Während der Bewegung liegt sie bis zu zehn Pixel tiefer.
    await t.warteBis(`document.querySelector('${KARTE}').getAnimations().every(a => a.playState === 'finished')`);
    const lage = await t.js(`(() => {
      const karte = document.querySelector('${KARTE}').getBoundingClientRect();
      const ziel = document.querySelector('main [data-tour="${tour[i - 1].ziel}"]').getBoundingClientRect();
      const fuss = document.querySelector('.fussleiste').getBoundingClientRect();
      const unter = document.querySelector('.unterleiste');
      const kopfUnten = Math.max(document.querySelector('.kopf').getBoundingClientRect().bottom, unter.getClientRects().length ? unter.getBoundingClientRect().bottom : 0);
      return { karteOben: karte.top, karteUnten: karte.bottom, karteLinks: karte.left, karteRechts: karte.right, zielOben: ziel.top, fussOben: fuss.top, kopfUnten,
        breite: innerWidth, ueberlauf: document.documentElement.scrollWidth > innerWidth };
    })()`);
    assert.equal(lage.ueberlauf, false, `Schritt ${i} läuft am Handy über`);
    assert.ok(lage.karteUnten <= lage.fussOben + 1, `Schritt ${i}: Karte liegt über der unteren Leiste`);
    assert.ok(lage.karteLinks >= 0 && lage.karteRechts <= lage.breite, `Schritt ${i}: Karte passt in die Breite`);
    assert.ok(lage.zielOben >= lage.kopfUnten - 1 && lage.zielOben <= lage.karteOben - 60, `Schritt ${i}: Ziel beginnt bei ${Math.round(lage.zielOben)}, Karte bei ${Math.round(lage.karteOben)}`);
    assert.ok(lage.karteOben >= 844 * 0.45, `Schritt ${i}: Karte nimmt mehr als die halbe Höhe (${Math.round(lage.karteOben)})`);
  }
}
