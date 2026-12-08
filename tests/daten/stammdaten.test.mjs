import test from 'node:test';
import assert from 'node:assert/strict';
import { json, lies } from '../hilfe.mjs';

const formel = json('web/daten/formel.json');
const massnahmen = json('web/daten/massnahmen.json');
const brille = json('web/daten/kaeuferbrille.json');
const schritte = json('web/daten/schritte.json');
const ids = new Set(formel.messgroessen.map(m => m.id));

test('Gewichte ergeben 100, sechs Messgrößen', () => {
  assert.equal(formel.messgroessen.length, 6);
  assert.equal(formel.messgroessen.reduce((s, m) => s + m.gewicht, 0), 100);
  assert.equal(formel.version, '1.0-neutral');
});

test('Fünf Messgrößen behalten Gewicht und Zielwert des offenen Repos', () => {
  const kurz = id => { const m = formel.messgroessen.find(x => x.id === id); return [m.baustein, m.gewicht, m.null_bei, m.voll_bei]; };
  assert.deepEqual(kurz('prozess_dokumentation'), [2, 25, 0, 100]);
  assert.deepEqual(kurz('inhaber_unabhaengigkeit'), [1, 20, 0, 10]);
  assert.deepEqual(kurz('team_kompetenz'), [1, 15, 0, 100]);
  assert.deepEqual(kurz('wiederkehrende_umsaetze'), [3, 15, 0, 50]);
  assert.deepEqual(kurz('digitale_reife'), [4, 15, 0, 100]);
  assert.deepEqual(formel.stufen.map(s => s.bis), [30, 60, 79, 100]);
  assert.deepEqual(formel.plan_kapazitaet_tage, { 30: 15, 90: 45, 180: 90 });
});

test('Kerngebiet ersetzt Reputation', () => {
  const k = formel.messgroessen.find(m => m.id === 'kerngebiet');
  assert.deepEqual([k.baustein, k.gewicht, k.null_bei, k.voll_bei, k.min, k.max, k.einheit], [5, 10, 20, 70, 0, 100, 'prozent']);
  assert.equal(formel.messgroessen.some(m => m.id === 'reputation' || m.mindest_bewertungen), false);
});

test('25 Maßnahmen, jede zeigt auf eine Messgröße', () => {
  assert.equal(massnahmen.length, 25);
  assert.equal(new Set(massnahmen.map(x => x.id)).size, 25);
  for (const x of massnahmen) {
    assert.ok(ids.has(x.messgroesse), x.id);
    assert.ok(x.wirkung > 0 && x.aufwand_tage.length === 2 && x.aufwand_tage[0] <= x.aufwand_tage[1], x.id);
    assert.ok(x.titel && x.beschreibung, x.id);
  }
  assert.deepEqual(massnahmen.filter(x => x.messgroesse === 'kerngebiet').map(x => x.id),
    ['k1_ein_satz', 'k2_kernleistungen_zuerst', 'k3_randgeschaeft_abbauen', 'k4_referenzen_kerngebiet']);
});

test('Übernommene Maßnahmen behalten Wirkung und Aufwand', () => {
  const kurz = id => { const x = massnahmen.find(y => y.id === id); return [x.wirkung, ...x.aufwand_tage]; };
  assert.deepEqual(kurz('p1_top5_checklisten'), [25, 3, 5]);
  assert.deepEqual(kurz('p2_restliche_prozesse'), [55, 8, 14]);
  assert.deepEqual(kurz('i1_stellvertretung'), [3, 2, 4]);
  assert.deepEqual(kurz('t2_kalkulation_uebergeben'), [20, 6, 10]);
  assert.deepEqual(kurz('w3_rahmenvertraege'), [8, 5, 10]);
  assert.deepEqual(kurz('d1_ein_system'), [30, 10, 20]);
  assert.deepEqual(kurz('k1_ein_satz'), [5, 1, 2]);
  assert.deepEqual(kurz('k2_kernleistungen_zuerst'), [10, 4, 8]);
  assert.deepEqual(kurz('k3_randgeschaeft_abbauen'), [10, 3, 6]);
  assert.deepEqual(kurz('k4_referenzen_kerngebiet'), [5, 2, 4]);
});

test('Entlastung des Inhabers: Summe zwischen 12 und 24 Stunden', () => {
  for (const x of massnahmen) assert.ok(typeof x.entlastung_std === 'number' && x.entlastung_std >= 0, x.id);
  const summe = massnahmen.reduce((s, x) => s + x.entlastung_std, 0);
  assert.ok(summe >= 12 && summe <= 24, String(summe));
});

test('Käuferbrille: sieben Punkte, kein Meister', () => {
  assert.equal(brille.length, 7);
  assert.ok(brille.some(p => p.id === 'zulassung_an_einer_person'));
  assert.equal(brille.some(p => p.id === 'inhaber_einziger_meister'), false);
  for (const p of brille) assert.ok(p.name && p.frage && p.warum && p.erste_schritte, p.id);
});

test('Fünf Schritte mit festem Wortlaut', () => {
  assert.deepEqual(schritte.map(s => s.satz), ['Es läuft auch mal ohne Sie.', 'Es steht aufgeschrieben.',
    'Das Geld kommt wieder.', 'Es kann wachsen.', 'Jeder weiß, wofür Sie stehen.']);
  assert.deepEqual(schritte.map(s => s.nr), [1, 2, 3, 4, 5]);
  assert.deepEqual(schritte.map(s => s.werkzeug), ['vertretung', 'ablaeufe', 'vertraege', 'kennzahlen', 'marktstellung']);
  assert.deepEqual(schritte.map(s => s.messgroessen), [['inhaber_unabhaengigkeit', 'team_kompetenz'],
    ['prozess_dokumentation'], ['wiederkehrende_umsaetze'], ['digitale_reife'], ['kerngebiet']]);
  for (const s of schritte) assert.ok(s.kaeufer_will && s.testfrage.endsWith('?'), String(s.nr));
});

test('Kein Handwerkswortlaut', () => {
  for (const datei of ['formel', 'massnahmen', 'kaeuferbrille', 'schritte']) {
    const text = lies(`web/daten/${datei}.json`);
    const fund = text.match(/\bBetrieb(e|es|s)?\b|Handwerk|Monteur|Baustelle|Meisterschule|Handwerksrolle/);
    assert.equal(fund, null, `${datei}: ${fund && fund[0]}`);
  }
});

// Die beiden Schritte nach innen sind zwei verschiedene Dinge (ursprüngliche Formel):
// Schritt 2, unten rechts: Standardisierte Prozesse. Wie gearbeitet wird, aufgeschrieben und an einem Ort.
// Schritt 4, unten links: Digitale, skalierbare Systeme. Die Technik erledigt die Routine, der Betrieb kann wachsen.
test('Prozesse und Systeme sind klar getrennt', () => {
  const [p, s] = [2, 4].map(nr => schritte.find(x => x.nr === nr));
  assert.deepEqual([p.kurz, p.feld, s.kurz, s.feld], ['Prozesse', 'unten-rechts', 'Systeme', 'unten-links']);
  const text = x => [x.satz, x.kaeufer_will, x.testfrage, x.werkzeug_name].join(' ');
  // „Alles an einem Ort“ gehört zu den Prozessen.
  assert.match(text(p), /an einem Ort/);
  assert.doesNotMatch(text(s), /an einem Ort|im System|Zettel|nachlesen|finden/i);
  // Systeme heißt: wachsen können, ohne im gleichen Maß mehr Leute.
  assert.match(text(s), /wachsen/);
  assert.match(s.kaeufer_will, /mehr Aufträge/);
  // Ehrlich für einen Handwerksbetrieb: Die Technik spart Schreibarbeit, nicht die Arbeit beim Kunden.
  assert.match(s.kaeufer_will, /Schreibarbeit/);
  assert.doesNotMatch(text(s), /ohne (neue |mehr )?Leute/);
  // Die Testfrage folgt der ursprünglichen Formel: wachsen, ohne dass der Inhaber mehr arbeitet.
  assert.equal(s.testfrage, 'Könnten Sie 20 % mehr Aufträge annehmen, ohne selbst mehr zu arbeiten?');
  assert.equal(s.werkzeug_name, 'Wachstumsprobe');
  // Jeder der beiden Schritte sagt in einem Satz, was er misst, und verweist auf den anderen.
  assert.match(p.abgrenzung, /Schritt 4/);
  assert.match(s.abgrenzung, /Schritt 2/);
  for (const x of schritte.filter(y => ![2, 4].includes(y.nr))) assert.equal(x.abgrenzung, undefined, `Schritt ${x.nr}`);
  const formel = json('web/daten/formel.json');
  assert.deepEqual([2, 4].map(nr => formel.bausteine.find(b => b.nr === nr).name), ['Standardisierte Prozesse', 'Digitale, skalierbare Systeme']);
  const digital = formel.messgroessen.find(m => m.id === 'digitale_reife');
  assert.equal(digital.name, 'Abläufe digital');
  assert.equal(digital.ziel, '100 % der wichtigsten Abläufe digital');
  assert.doesNotMatch(digital.frage, /im System/);
  const d1 = json('web/daten/massnahmen.json').find(m => m.id === 'd1_ein_system');
  assert.doesNotMatch(d1.titel, /Ein System für/, 'die Maßnahme sagt, was digital durchläuft, nicht wo etwas steht');
});

test('Wörterbuch erklärt „skalierbar“ und „standardisiert“', () => {
  const woerter = json('web/daten/woerter.json').woerter;
  const skalierbar = woerter.find(w => w.id === 'skalierbar');
  const standard = woerter.find(w => w.id === 'standardisiert');
  assert.equal(skalierbar.route, 'schritt/4');
  assert.equal(standard.route, 'schritt/2');
  assert.match(skalierbar.satz, /mehr Aufträge.*Schreibarbeit/i);
  assert.match(standard.satz, /an einem Ort/);
});
