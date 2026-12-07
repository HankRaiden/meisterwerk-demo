// Befunde der Schlussprüfung im Browser: falsche oder verlorene Zahlen auf dem
// Hauptweg, veraltete Bildschirme, gesperrter Speicher, Wunschtermin in der Vergangenheit.
// Jeder Abschnitt beginnt frisch und wird einzeln gemeldet.
import assert from 'node:assert/strict';

const stand = t => t.js(`JSON.parse(localStorage.getItem('mw:zustand:v1'))`);
const aendereStand = (t, rumpf) => t.js(`(() => { const z = JSON.parse(localStorage.getItem('mw:zustand:v1')); ${rumpf}; localStorage.setItem('mw:zustand:v1', JSON.stringify(z)); return true; })()`);
const eintraege = t => t.js(`[...document.querySelectorAll('main [data-eintrag]')].map(e => e.dataset.eintrag)`);

async function frisch(t) {
  await t.setzeZugang(true);
  await t.leereSpeicher();
  await t.oeffne('/demo#/cockpit');
  await t.klick('[data-aktion="tour-beenden"]');
}

async function eigeneZahlen(t) {
  await t.oeffne('/demo#/meine-zahlen');
  for (const [frage, wert] of [['prozess_dokumentation', '40'], ['inhaber_unabhaengigkeit', '5'], ['team_kompetenz', '30']]) await t.tippe(`[data-frage="${frage}"]`, wert);
  await t.klick('[data-aktion="weiter"]'); await t.klick('[data-aktion="weiter"]');
  await t.klick('[data-aktion="auswerten"]');
  await t.warteBis(`location.hash === '#/ergebnis'`);
}

const ABSCHNITTE = {
  // Das Cockpit führt zu „Mit meinen Zahlen rechnen“ (auch am Handy, wo das Menü zu ist).
  async cockpitFuehrtZuEigenenZahlen(t) {
    assert.equal(await t.sichtbar('main a[href="#/meine-zahlen"]'), true);
    await t.oeffne('/demo#/cockpit', 390);
    assert.equal(await t.sichtbar('main a[href="#/meine-zahlen"]'), true);
  },

  // Nach einer abgehakten Maßnahme nennt auch der Schritt den Beleg ohne Widerspruch.
  async schrittNenntErledigtes(t) {
    await t.oeffne('/demo#/aktionsplan');
    await t.klick('main input[data-massnahme="i1_stellvertretung"]');
    await t.oeffne('/demo#/schritt/1');
    assert.match(await t.text('main [data-messgroesse="inhaber_unabhaengigkeit"]'), /7 Arbeitstage/);
    assert.match(await t.text('main [data-messgroesse="inhaber_unabhaengigkeit"]'), /dazu erledigt: Stellvertretung und Vollmachten regeln/);
  },

  // Preishebel: Was der Plan zurückholt, wird nie negativ, auch wenn schon viel abgehakt ist.
  async preishebelNieNegativ(t) {
    await t.oeffne('/demo#/aktionsplan');
    for (let n = 0; n < 6; n++) { await t.klick('main input[data-massnahme]:not(:checked)'); await t.warte(40); }
    await t.oeffne('/demo#/preishebel');
    const zurueck = await t.js(`(document.querySelector('[data-zurueck]') || { textContent: '' }).textContent`);
    assert.equal(/[-−–]\s?\d/.test(zurueck), false, `negativer Betrag: ${zurueck}`);
  },

  // Eigene Zahlen: Was der Besucher danach in den Werkzeugen einträgt, übersteht ein zweites Auswerten.
  async zweitesAuswertenBehaeltEingaben(t) {
    await eigeneZahlen(t);
    await t.oeffne('/demo#/preishebel');
    await t.tippe('#feld-ergebnis', '500000'); await t.tippe('#feld-faktor', '5');
    assert.equal((await stand(t)).eigen.jahresergebnis, 500000);
    await t.oeffne('/demo#/meine-zahlen');
    assert.equal(await t.js(`document.querySelector('[data-frage="prozess_dokumentation"]').value`), '40', 'der Entwurf beginnt mit den gespeicherten Zahlen');
    await t.tippe('[data-frage="prozess_dokumentation"]', '45');
    await t.klick('[data-aktion="weiter"]'); await t.klick('[data-aktion="weiter"]');
    await t.klick('[data-aktion="auswerten"]');
    await t.warteBis(`location.hash === '#/ergebnis'`);
    const danach = (await stand(t)).eigen;
    assert.deepEqual([danach.messwerte.prozess_dokumentation, danach.jahresergebnis, danach.faktor], [45, 500000, 5]);
  },

  // Eigene Zahlen mit abgehakter Maßnahme: Die Überschrift widerspricht der Kachel nicht.
  async ueberschriftPasstZurKachel(t) {
    await eigeneZahlen(t);
    await t.oeffne('/demo#/aktionsplan');
    await t.klick('main input[data-massnahme]:not(:checked)');
    for (const route of ['ergebnis', 'exit-score']) {
      await t.oeffne(`/demo#/${route}`);
      await t.warte(700);
      const belegt = await t.text('[data-wert="score-belegt"]');
      assert.notEqual(belegt, '0');
      assert.ok((await t.text('main h1')).includes(`Belegt sind davon ${belegt}`), `${route}: ${await t.text('main h1')}`);
    }
    await t.oeffne('/demo#/cockpit');
    assert.equal(/Belegt ist davon noch nichts/.test(await t.text('[data-lage]')), false);
  },

  // Wechsel der Grundlage bei offenem Bildschirm: Die Liste zeigt den Plan, der zur Überschrift gehört.
  async offenerBildschirmFolgtDerGrundlage(t) {
    await t.oeffne('/demo#/aktionsplan');
    const beispielPlan = await eintraege(t);
    await eigeneZahlen(t);
    await t.oeffne('/demo#/aktionsplan');
    const eigenerPlan = await eintraege(t);
    assert.notDeepEqual(eigenerPlan, beispielPlan);
    await t.klick('[data-aktion="beispiel-zeigen"]');
    await t.warte(150);
    assert.deepEqual(await eintraege(t), beispielPlan, 'nach „Beispiel zeigen“');
    await t.klick('[data-aktion="eigene-zeigen"]');
    await t.warte(150);
    assert.deepEqual(await eintraege(t), eigenerPlan, 'nach „Meine Zahlen zeigen“');
    await t.klick('[data-aktion="meine-zahlen-loeschen"]');
    await t.warte(150);
    assert.deepEqual(await eintraege(t), beispielPlan, 'nach „Meine Zahlen löschen“');
  },

  // Ein beschädigter gespeicherter Stand hält die Demo nicht auf.
  async beschaedigterStandHaeltNichtAuf(t) {
    await aendereStand(t, `delete z.beispiel.vertretung.bereiche[0].koennen`);
    await t.oeffne('/demo#/cockpit');
    await t.warteBis(`(document.querySelector('[data-wert="score"]') || { textContent: '' }).textContent === '38'`);
    assert.equal(await t.text('[data-wert="score-belegt"]'), '27');
  },

  // Wunschtermin in der Vergangenheit: keine negativen Monate, kein Plan für vergangene Jahre.
  async vergangenerTerminWirdBenannt(t) {
    await aendereStand(t, `z.beispiel.wunschtermin = '2020-01'`);
    await t.oeffne('/demo#/cockpit');
    assert.equal(await t.text('[data-wert="monate"]'), '–');
    assert.match(await t.text('[data-zusatz="monate"]'), /liegt in der Vergangenheit/);
    await t.oeffne('/demo#/fahrplan');
    assert.match(await t.text('main h1'), /Januar 2020 liegt in der Vergangenheit/);
    assert.match(await t.text('[data-bitte-termin]'), /neuen Termin/);
    assert.equal(await t.gibtEs('.strahl-teil'), false);
  },

  // Gesperrter Speicher (In-App-Browser): Die Adresse wird gesendet, die Demo öffnet sich trotzdem.
  async gesperrterSpeicherOeffnetDieDemo(t) {
    const sperre = (await t.cdp('Page.addScriptToEvaluateOnNewDocument', { source: `Storage.prototype.setItem = () => { throw new Error('gesperrt'); };
      window.__gesendet = []; const echt = window.fetch.bind(window); window.fetch = (adresse, optionen) => { if (!String(adresse).includes('supabase')) return echt(adresse, optionen);
        window.__gesendet.push(JSON.parse(optionen.body)); return new Promise(fertig => setTimeout(() => fertig(new Response(null, { status: 204 })), 500)); };` })).result.identifier;
    try {
      await t.setzeZugang(false); await t.leereSpeicher();
      await t.oeffne('/');
      await t.js(`import('/js/konfig.js').then(m => { m.KONFIG.url = 'https://test.supabase.co'; m.KONFIG.schluessel = 'oeffentlich'; return true; })`);
      await t.tippe('#email-oben', 'chef@firma.de');
      await t.klick('#demo-starten button[type="submit"]');
      await t.warteBis(`window.__gesendet.length > 0`, 1500);
      assert.equal((await t.js('window.__gesendet'))[0].p_email, 'chef@firma.de', 'die Adresse geht hinaus, bevor die Seite wechselt');
      await t.warteBis(`location.pathname === '/demo' && location.search === '?ohne-speicher=1'`, 4000);
      await t.warteAuf('[data-lage]');
      assert.match(await t.text('[data-lage]'), /27 von 100 Punkten belegt/);
    } finally {
      await t.cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier: sperre });
    }
  },

  // Schutz: Mit arbeitendem Speicher öffnet der Vermerk in der Adresse nichts.
  async vermerkUmgehtDasFormularNicht(t) {
    await t.setzeZugang(false); await t.leereSpeicher();
    await t.oeffne('/demo?ohne-speicher=1', 1280, { bereit: false });
    await t.warteBis(`location.pathname === '/' && location.hash === '#demo-starten'`);
  },
};

export async function pruefe(t) {
  const fehlschlaege = [];
  for (const [name, abschnitt] of Object.entries(ABSCHNITTE)) {
    try {
      if (!['gesperrterSpeicherOeffnetDieDemo', 'vermerkUmgehtDasFormularNicht'].includes(name)) await frisch(t);
      await abschnitt(t);
    } catch (fehler) { fehlschlaege.push(`${name}: ${String(fehler.message).split('\n').slice(0, 4).join(' ')}`); }
    t.leereFehler();
  }
  await t.setzeZugang(true);
  if (process.env.SCHLUSS_BERICHT) console.log(`        ${Object.keys(ABSCHNITTE).length - fehlschlaege.length} von ${Object.keys(ABSCHNITTE).length} Abschnitten bestanden`);
  assert.equal(fehlschlaege.length, 0, `\n${fehlschlaege.join('\n')}`);
}
