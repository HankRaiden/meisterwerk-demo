// Landingpage: sagt den Nutzen, zeigt die Formel, die Pakete ohne Preise und
// die ehrliche Einordnung. Der Inhalt steht im HTML, damit er ohne Skript lesbar ist.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lies, json, gibtEs } from '../hilfe.mjs';

const html = gibtEs('web/index.html') ? lies('web/index.html') : '';
const text = html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');
const abschnitt = id => { const m = new RegExp(`<section[^>]*id="${id}"[\\s\\S]*?</section>`).exec(html); return m ? m[0].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ') : ''; };

test('Claim und Name', () => {
  assert.match(html, /<html lang="de">/);
  assert.match(html, /<title>[^<]*Meisterwerk[^<]*<\/title>/);
  assert.match(html, /data-claim[^>]*>\s*Vom Lebenswerk zum Meisterwerk/);
  assert.equal((html.match(/<h1/g) || []).length, 1);
});

test('Die Kopfzeile sagt den Nutzen in einfachen Worten, ohne etwas zuzusagen', () => {
  const h1 = /<h1[^>]*>([\s\S]*?)<\/h1>/.exec(html)[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  assert.equal(h1, 'Verkaufen Sie Ihr Unternehmen zu einem fairen Preis. Und mit Stolz.');
  assert.equal(/garantie|garantiert|sicher|höchst|maximal/i.test(h1), false, h1);
  assert.ok(h1.split(' ').length <= 12, 'höchstens zwölf Wörter');
});

test('Der Kopf sagt sofort, was die Demo zeigt und was zu tun ist', () => {
  const held = /<section class="lp-held"[\s\S]*?<\/section>/.exec(html)[0];
  const klar = stueck => stueck.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const vorspann = klar(/class="lp-vorspann"[^>]*>([\s\S]*?)<\/p>/.exec(held)[1]);
  // Problem, Ursache, Lösung: in dieser Reihenfolge und in einfachen Worten.
  for (const teil of ['kein Angebot', 'nicht verkaufsreif', 'Meisterwerk-Formel', 'fünf Schritten']) assert.ok(vorspann.includes(teil), teil);
  assert.ok(vorspann.indexOf('kein Angebot') < vorspann.indexOf('nicht verkaufsreif') && vorspann.indexOf('nicht verkaufsreif') < vorspann.indexOf('Meisterwerk-Formel'));
  assert.ok(vorspann.length <= 190, `${vorspann.length} Zeichen`);
  assert.ok(vorspann.split(/(?<=[.!?])\s+/).every(satz => satz.split(' ').length <= 12), 'kurze Sätze');
  // Jeder Satz steht in einem eigenen Teil, damit er auf einer neuen Zeile beginnt.
  const teile = [.../class="lp-vorspann"[^>]*>([\s\S]*?)<\/p>/.exec(held)[1].matchAll(/<span>([^<]*)<\/span>/g)].map(m => m[1].trim());
  assert.deepEqual(teile, vorspann.split(/(?<=[.!?])\s+/));
  // Entscheidung vom 8. Dezember 2026: Im Kopf steht nur das Nötigste. Titel, Vorspann, ein Feld, ein Knopf, die Einwilligung.
  const spalte = held.slice(held.indexOf('lp-held-text'), held.indexOf('lp-held-figur')).replace(/<noscript>[\s\S]*?<\/noscript>/, '');
  for (const weg of ['data-methode', 'data-aufruf', 'data-nutzen', 'lp-zweitweg', 'data-zugang-hinweis', '<ul', 'Built to Sell']) assert.equal(spalte.includes(weg), false, weg);
  assert.equal(klar(/<label for="email-oben">([\s\S]*?)<\/label>/.exec(spalte)[1]), 'Ihre E-Mail-Adresse öffnet die Demo');
  assert.equal(klar(/data-einwilligung[^>]*>([\s\S]*?)<\/p>/.exec(spalte)[1]),
    'Mit dem Klick willigen Sie ein, dass wir Sie per E-Mail zur Demo und zu Meisterwerk ansprechen dürfen. Sie können das jederzeit widerrufen. Datenschutz');
  // Sichtbar sind für einen neuen Besucher höchstens sechs Textstücke.
  const sichtbar = spalte.replace(/<div class="lp-falle"[\s\S]*?<\/div>/, '').replace(/<div class="lp-zugang-offen"[\s\S]*?<\/div>/, '').replace(/<p class="feldfehler"[^>]*><\/p>/, '');
  const woerter = klar(sichtbar.slice(sichtbar.indexOf('>') + 1)).split(' ').length;
  assert.ok(woerter <= 75, `${woerter} Wörter im Kopf`);
  // Reihenfolge im Kopf: Titel, Vorspann, Feld, Knopf, Einwilligung.
  const stelle = teil => held.indexOf(teil);
  assert.ok(stelle('<h1') < stelle('lp-vorspann') && stelle('lp-vorspann') < stelle('for="email-oben"') && stelle('for="email-oben"') < stelle('type="submit"') && stelle('type="submit"') < stelle('data-einwilligung'));
  // Die Methode bleibt genannt, weiter unten in ihrem eigenen Abschnitt.
  const methode = /<section[^>]*id="methode"[\s\S]*?<\/section>/.exec(html)[0];
  assert.match(methode, /Built to Sell/); assert.match(methode, /John Warrillow/);
});

test('Die Formel steht in fünf Schritten da, im Wortlaut der Demo', () => {
  const formel = abschnitt('formel');
  for (const s of json('web/daten/schritte.json')) {
    assert.ok(formel.includes(s.satz), s.satz);
    assert.ok(formel.includes(s.kaeufer_will), `Schritt ${s.nr}: Käufersicht`);
  }
});

test('Drei Pakete im Wortlaut der Demo, ohne Preise', () => {
  const pakete = abschnitt('pakete');
  const daten = json('web/daten/pakete.json');
  for (const p of daten.pakete) {
    assert.ok(pakete.includes(p.name), p.name);
    assert.ok(pakete.includes(p.fuer_wen), `${p.name}: für wen`);
    assert.ok(pakete.includes(p.nutzensatz), `${p.name}: Nutzen`);
  }
  for (const satz of daten.schluss) assert.ok(pakete.includes(satz), satz);
  assert.equal(/€|EUR|Euro|ab \d|pro Monat|Preis ab/i.test(pakete), false);
});

test('Die Landingpage ordnet ehrlich ein', () => {
  const einordnung = abschnitt('einordnung');
  for (const teil of ['keine Garantie', 'Mit Meisterwerk selbst', 'noch kein Unternehmen', 'Annahmen', 'keine Unternehmensbewertung', 'Rechts- oder Steuerberatung', 'erfunden']) {
    assert.ok(einordnung.toLowerCase().includes(teil.toLowerCase()), teil);
  }
  assert.ok(text.includes('Auch ohne Verkauf'));
  assert.ok(text.includes('Built to Sell'));
});

test('Keine erfundenen Belege: keine Kundenstimmen, Zahlen nur mit Quelle im Abschnitt zur Methode', () => {
  const ohneMethode = html.replace(/<section[^>]*id="methode"[\s\S]*?<\/section>/, ' ').replace(/<[^>]+>/g, ' ');
  assert.equal(/Kundenstimme|Referenz|zufriedene Kunden|\d+\s?% (mehr|höher)|verkaufte Unternehmen/i.test(ohneMethode), false);
  // Was der Auftraggeber aus dem Gedächtnis nannte, ist so nicht belegt und steht nirgends.
  assert.equal(/70\.000|70\s?% (höher|mehr)|Verkaufswahrscheinlichkeit|nachweisbar|nachweislich/i.test(text), false);
});

test('Roter Faden: Problem, Lösung, Methode, Ergebnis, Pakete, Einordnung, Demo, Kontakt', () => {
  const folge = ['problem', 'formel', 'methode', 'bekommen', 'ohne-verkauf', 'pakete', 'einordnung', 'selbst-sehen', 'kontakt'];
  const orte = folge.map(id => html.indexOf(`<section class="lp-abschnitt`) >= 0 ? html.search(new RegExp(`<section[^>]*id="${id}"`)) : -1);
  assert.ok(orte.every(o => o > 0), `fehlt: ${folge.filter((_, i) => orte[i] < 0)}`);
  assert.deepEqual([...orte].sort((a, b) => a - b), orte);
  const nummern = [...html.matchAll(/<p class="vorzeile"><span class="ziffern">(\d\d)<\/span>/g)].map(m => m[1]);
  assert.deepEqual(nummern, ['01', '02', '03', '04', '05', '06', '07', '08', '09']);
  assert.match(html, /<nav class="lp-nav"[\s\S]*?href="#methode"[\s\S]*?<\/nav>/);
});

test('Das Problem steht in einfachen Worten da: kein Angebot, niedriger Preis, auch Banken', () => {
  const problem = abschnitt('problem');
  for (const teil of ['kein Angebot', 'niedriges', 'Banken', 'nicht verkaufsreif', '569.000', '545.000', 'KfW']) assert.ok(problem.includes(teil), teil);
  assert.match(html, /href="https:\/\/www\.kfw\.de\/[^"]+Pressemitteilungen-Details_876352\.html"/);
});

test('Die Methode nennt Herkunft, Kennzahlen und Zahlen so, wie die Quellen sie tragen', () => {
  const methode = abschnitt('methode');
  for (const teil of ['Built to Sell', 'John Warrillow', 'in Software übertragen', 'Mehr als 80.000', '71 %', 'Kaufangebote', 'keine Verkaufspreise',
    'Angaben des Anbieters', 'nicht unabhängig geprüft', 'nicht für den Exit-Score von Meisterwerk', '6.955']) assert.ok(methode.includes(teil), teil);
  const formel = json('web/daten/formel.json');
  for (const m of formel.messgroessen) assert.ok(methode.includes(m.ziel), m.ziel);
  assert.equal((methode.match(/Schritt \d/g) || []).length, 5, 'jeder Schritt einmal');
  const stueck = /<section[^>]*id="methode"[\s\S]*?<\/section>/.exec(html)[0];
  assert.match(stueck, /href="https:\/\/valuebuilder\.com\/"/);
  assert.match(stueck, /href="https:\/\/www\.gierschgroup\.com\/News\/HowtoIncreasetheValueofyourBusinessby71"/);
  for (const [verweis] of stueck.matchAll(/<a [^>]*href="https:[^>]*>/g)) assert.match(verweis, /rel="noopener noreferrer"/);
});

test('Zugang mit E-Mail: Formular, Einwilligung, Falle', () => {
  const formulare = html.match(/<form[^>]*data-zugang[\s\S]*?<\/form>/g) || [];
  assert.equal(formulare.length, 2, 'oben und am Ende');
  assert.match(html, /<form[^>]*id="demo-starten"/);
  for (const f of formulare) {
    assert.match(f, /<input[^>]*type="email"[^>]*name="email"|<input[^>]*name="email"[^>]*type="email"/);
    assert.match(f, /autocomplete="email"/);
    assert.match(f, /<label[^>]*for="/);
    assert.match(f, /name="website"/, 'verstecktes Feld gegen automatische Einträge');
    assert.match(f, /data-einwilligung/);
    assert.match(f, /href="\/datenschutz"/);
    assert.match(f, />\s*Demo starten\s*</);
    assert.match(f, /role="alert"/);
    assert.equal(/\bdisabled\b/.test(f), false, 'der Knopf ist nie gesperrt');
  }
  const einwilligung = /data-einwilligung[^>]*>([\s\S]*?)<\/p>/.exec(formulare[0])[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  assert.match(einwilligung, /willigen Sie ein/);
  assert.match(einwilligung, /per E-Mail/);
  assert.match(einwilligung, /widerrufen/);
});

test('Kopf der Seite: Beschreibung, Vorschau, kein eingebettetes Skript', () => {
  assert.match(html, /<meta name="description" content="[^"]{80,170}">/);
  assert.match(html, /<meta property="og:title" content="[^"]*Meisterwerk[^"]*">/);
  // LinkedIn braucht die volle Adresse.
  assert.match(html, /<meta property="og:image" content="https:\/\/lebenswerk-meisterwerk\.vercel\.app\/bilder\/vorschau\.png">/);
  assert.match(html, /<meta property="og:url" content="https:\/\/lebenswerk-meisterwerk\.vercel\.app\/">/);
  assert.match(html, /<meta property="og:description" content="[^"]*erfunden[^"]*">/);
  assert.match(html, /<meta property="og:description" content="Verkaufen Sie Ihr Unternehmen zu einem fairen Preis\. Und mit Stolz\./);
  assert.ok(gibtEs('web/bilder/vorschau.png'));
  assert.equal(/<script(?![^>]*\bsrc=)[^>]*>|<style|\sstyle=|\son[a-z]+=/i.test(html), false);
  assert.match(html, /<link rel="canonical" href="https:\/\/lebenswerk-meisterwerk\.vercel\.app\/">/);
});

test('Bilder haben Maße und einen Text', () => {
  const bilder = html.match(/<img[^>]*>/g) || [];
  assert.ok(bilder.length >= 2);
  for (const b of bilder) {
    assert.match(b, /\swidth="\d+"/, b); assert.match(b, /\sheight="\d+"/, b); assert.match(b, /\salt="/, b);
    const quelle = /\ssrc="([^"]+)"/.exec(b)[1];
    assert.ok(gibtEs(`web${quelle}`), quelle);
  }
  for (const [, quelle] of html.matchAll(/\ssrcset="([^"\s]+)"/g)) assert.ok(gibtEs(`web${quelle}`), quelle);
  assert.ok((html.match(/\ssrcset=/g) || []).length >= 2, 'eigene Bilder für das Handy');
});

test('Die Rechtsseiten führen zurück zur Startseite', () => {
  for (const seite of ['impressum.html', 'datenschutz.html']) assert.match(lies(`web/${seite}`), /href="\/"/, seite);
});

test('Keine Legende ohne Balken, auf die sie sich bezieht', () => {
  assert.equal(/lp-legende/.test(html), false);
});

// Aus der Copywriting-Prüfung (docs/pruefung): Nutzen statt Funktionsnamen, ein Wortlaut an zwei Orten.
test('„Ein Befund“ sagt den Nutzen, nicht die Namen der Funktionen', () => {
  const befund = /<h3[^>]*>Ein Befund<\/h3>\s*<p>([\s\S]*?)<\/p>/.exec(html)[1];
  assert.equal(/Exit-Score|Preishebel|Aktionsplan|Fahrplan/.test(befund), false, befund);
  for (const teil of ['mit den Augen eines Käufers', 'wo Sie stehen', 'beim Preis', 'was zuerst zu tun ist']) assert.ok(befund.includes(teil), teil);
});

test('Die Einordnung sagt dasselbe auf der Landingpage und in der Demo, in einfachen Worten', () => {
  const demo = lies('web/js/ansichten/einordnung.js');
  for (const quelle of [html, demo]) {
    assert.ok(quelle.includes('Käufer achten aber auf genau diese fünf Punkte. Wer sie belegen kann, steht besser da als ein vergleichbares Unternehmen, das es nicht kann.'));
    assert.equal(/mit höherer Wahrscheinlichkeit attraktiver/.test(quelle), false);
    assert.ok(quelle.includes('Mit Meisterwerk selbst wurde noch kein Unternehmen vorbereitet und dann verkauft. Die Methode dahinter ist erprobt, die Software ist neu.'));
  }
});

test('Der Abschnitt zur Demo sagt, was den Besucher erwartet', () => {
  assert.equal(json('web/daten/tour.json').length, 13);
  assert.match(abschnitt('selbst-sehen'), /in 13 kurzen Schritten durch ein Beispielunternehmen/);
  assert.match(abschnitt('kontakt'), /Im ersten Gespräch klären wir, wo Sie stehen und welcher Schritt zuerst kommt\./);
});

test('Die Formulare zur Demo beschriften das Feld: oben mit dem Grund, unten knapp', () => {
  // Oben ersetzt die Beschriftung jeden weiteren Satz im Kopf. Unten steht das Formular unter seiner eigenen Überschrift.
  const schilder = [...html.matchAll(/<label for="email-(?:oben|unten)">([^<]*)<\/label>/g)].map(m => m[1]);
  assert.deepEqual(schilder, ['Ihre E-Mail-Adresse öffnet die Demo', 'E-Mail-Adresse']);
});

test('Die drei Pakete sind gerahmt wie in der Demo: mit Passmarken an den Ecken', () => {
  const karten = html.match(/<article class="lp-paket[^"]*"[\s\S]*?<\/article>/g);
  assert.equal(karten.length, 3);
  for (const karte of karten) {
    assert.match(karte, /^<article class="lp-paket blueprint"/);
    assert.deepEqual(['tl', 'tr', 'bl', 'br'].map(ecke => (karte.match(new RegExp(`<i class="corner ${ecke}" aria-hidden="true"></i>`, 'g')) || []).length), [1, 1, 1, 1]);
  }
});

// Vorgabe des Auftraggebers (7. Dezember 2026): je Feld der Formel-Grafik genau ein Wort.
test('Die Formel-Grafik nennt je Schritt ein einziges Wort, dasselbe wie die Demo', () => {
  const figur = /<svg class="formel-figur"[\s\S]*?<\/svg>/.exec(html)[0];
  const namen = [...figur.matchAll(/<text class="ff-name"[^>]*>([^<]*)<\/text>/g)].map(m => m[1]);
  const schritte = json('web/daten/schritte.json');
  for (const name of namen) assert.match(name, /^\S+$/, name);
  for (const s of schritte) assert.match(s.kurz, /^\S+$/, `Schritt ${s.nr}: ${s.kurz}`);
  // Anordnung wie im ursprünglichen Konzept (Vorgabe vom 7. Dezember 2026): oben wirkt nach außen, unten nach innen,
  // nach rechts steigt der Wert. Oben links Positionierung (5), oben rechts Verträge (3),
  // unten links Systeme (4), unten rechts Abläufe (2), in der Mitte die Unabhängigkeit (1).
  assert.deepEqual(namen, [5, 3, 4, 2, 1].map(nr => schritte.find(s => s.nr === nr).kurz));
  const mitte = feld => { const m = new RegExp(`<g class="ff-feld ff-${feld}"[\\s\\S]*?<text class="ff-name" x="([\\d.]+)" y="([\\d.]+)"`).exec(figur); return [Number(m[1]), Number(m[2])]; };
  const [ol, or, ul, ur] = [1, 2, 3, 4].map(mitte);
  assert.ok(ol[0] < or[0] && ul[0] < ur[0] && ol[1] < ul[1] && or[1] < ur[1], 'oben links, oben rechts, unten links, unten rechts');
  const achsen = [...figur.matchAll(/<text class="ff-achse[^"]*"[^>]*>([^<]*)<\/text>/g)].map(m => m[1]);
  assert.deepEqual(achsen.sort(), ['Extern', 'Intern', 'Wert']);
  assert.match(html, /data-figur-legende[^>]*>[^<]*nach innen[^<]*nach außen[^<]*Wert/);
  assert.equal(schritte.find(s => s.nr === 1).kurz, 'Unabhängigkeit');
});

// Vorgabe des Auftraggebers (7. Dezember 2026): Landingpage und Demo sprechen in der Wir-Form.
test('Landingpage und Demo sprechen in der Wir-Form, nicht in der Ich-Form', () => {
  assert.equal(/(^|[^A-Za-zÄÖÜäöüß])(ich|mir|mich)(?![A-Za-zÄÖÜäöüß])/i.test(text), false, 'Landingpage');
  for (const datei of ['web/js/kontaktformular.js', 'web/js/ansichten/einordnung.js', 'web/js/ansichten/kontakt.js', 'web/js/ansichten/pakete.js']) {
    const worte = [...lies(datei).matchAll(/'((?:[^'\\]|\\.)*)'/g)].map(m => m[1]).filter(w => / /.test(w)).join(' ');
    assert.equal(/(^|[^A-Za-zÄÖÜäöüß])(Ich|mir|mich)(?![A-Za-zÄÖÜäöüß])/.test(worte), false, datei);
  }
  assert.match(html, /willigen Sie ein, dass wir Sie per E-Mail zur Demo und zu Meisterwerk ansprechen dürfen\./);
  // Ein Name schafft Vertrauen: Der Ansprechpartner bleibt genannt.
  assert.match(abschnitt('kontakt'), /Ihr Ansprechpartner ist Felipe Medeiros Holanda\./);
});

// Auftrag vom 7. Dezember 2026: Die Grafik im Kopf erklärt die fünf Schritte selbst, Feld für Feld.
test('Jedes Feld der Formel-Grafik führt zu seinem Schritt und trägt dessen Satz und Wirkung', () => {
  const figur = /<svg class="formel-figur"[\s\S]*?<\/svg>/.exec(html)[0];
  const schritte = json('web/daten/schritte.json');
  assert.match(figur, /^<svg class="formel-figur" viewBox="0 0 440 440" role="group" aria-labelledby="figur-titel figur-text">/);
  for (const s of schritte) {
    const teil = new RegExp(`<a class="ff-teil[^"]*" href="#schritt-${s.nr}" data-schritt="${s.nr}" data-wirkung="([^"]*)" data-satz="([^"]*)" aria-label="([^"]*)">\\s*<g class="ff-(feld[^"]*|mitte)"( data-feld="([^"]*)")?>`).exec(figur);
    assert.ok(teil, `Schritt ${s.nr}`);
    assert.deepEqual([teil[1], teil[2]], [s.wirkung, s.satz], `Schritt ${s.nr}`);
    assert.equal(teil[3], `Schritt ${s.nr}, ${s.wirkung}: ${s.kurz}. ${s.satz}`);
    if (s.feld !== 'mitte') assert.equal(teil[6], s.feld);
    assert.match(html, new RegExp(`<li id="schritt-${s.nr}" data-schritt="${s.nr}">`), `Anker für Schritt ${s.nr}`);
    assert.match(figur, new RegExp(`<text class="ff-nr"[^>]*>${s.nr}</text>`), `Nummer ${s.nr}`);
  }
  // Ohne Skript steht unter der Grafik ein ruhiger Satz; der Knopf erscheint erst mit Skript.
  assert.match(html, /<span class="ff-ort" data-figur-ort>Die Formel<\/span>/);
  assert.match(html, /<strong class="ff-satz" data-figur-satz>Fünf Schritte\. Es beginnt in der Mitte\.<\/strong>/);
  assert.match(html, /<button class="ff-knopf" type="button" data-figur-knopf hidden aria-label="Die fünf Schritte noch einmal zeigen">/);
  assert.doesNotMatch(figur, / style="/, 'keine Inline-Stile, die Sicherheitsrichtlinie verbietet sie');
});

test('Der Abschnitt zur Demo nennt drei Fragen des Inhabers und nur Werkzeuge, die es in der Demo gibt', () => {
  const a = abschnitt('selbst-sehen');
  for (const frage of ['Was sieht ein Käufer?', 'Läuft es ohne Sie?', 'Was wollen Sie selbst?']) assert.ok(a.includes(frage), frage);
  const schale = lies('web/js/schale.js');
  for (const name of ['Kurzprofil', 'Übergabemappe', 'Notfallkoffer', 'Aushang', 'Wunschkäufer', 'Brief an']) {
    assert.ok(a.includes(name), `Landingpage: ${name}`);
    assert.ok(schale.includes(name), `Demo: ${name}`);
  }
  assert.equal(/garant|bestimmt|€|Euro/i.test(a), false);
  assert.match(a, /Diese Seiten sehen nur Sie\./);
});

test('Sechs Kennzahlen: Jeder Schritt steht einmal da, Schritt 1 trägt zwei Kennzahlen', () => {
  const block = /<ul class="lp-kennzahlen">([\s\S]*?)<\/ul>/.exec(html)[1];
  const schritte = [...block.matchAll(/class="lp-kz-schritt">([^<]+)</g)].map(m => m[1]);
  assert.deepEqual(schritte, ['Schritt 1', 'Schritt 2', 'Schritt 3', 'Schritt 4', 'Schritt 5']);
  assert.equal((block.match(/<li/g) || []).length, 5);
  const kennzahlen = [...block.matchAll(/<span>([^<]+)<\/span>/g)].map(m => m[1]);
  assert.deepEqual(kennzahlen, ['10 Arbeitstage Abwesenheit ohne Störung', '100 % der Aufgabenbereiche ohne Inhaber', '100 % der wichtigsten Abläufe aufgeschrieben',
    '50 % des Umsatzes aus Verträgen', '100 % der wichtigsten Abläufe digital', '70 % des Umsatzes im Kerngebiet']);
  assert.match(html, /Sechs Kennzahlen machen die Methode messbar\./);
});

test('Landingpage trennt Prozesse und Systeme in zwei Fragen', () => {
  const html = lies('web/index.html');
  assert.doesNotMatch(html, /Es steht im System|Abläufe im System|Zahlen an einem Ort finden/);
  const block = html.match(/<div class="lp-unterschied"[\s\S]*?<\/div>\s*<\/div>/);
  assert.ok(block, 'Block mit dem Unterschied fehlt');
  const text = block[0].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  assert.match(text, /Schritt 2 · Standardisierte Prozesse/);
  assert.match(text, /Schritt 4 · Digitale, skalierbare Systeme/);
  assert.match(text, /an einem Ort/);
  assert.match(text, /mehr Aufträge/);
  assert.match(text, /ohne mehr Mitarbeiter/);
  // Der Block steht im Abschnitt zur Formel, nach den fünf Schritten.
  assert.ok(html.indexOf('class="lp-unterschied"') > html.indexOf('id="schritt-5"'));
  assert.ok(html.indexOf('class="lp-unterschied"') < html.indexOf('id="methode"') || html.indexOf('id="methode"') === -1);
});
