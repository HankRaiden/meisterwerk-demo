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
  assert.equal(h1, 'Verkaufen Sie Ihr Unternehmen leichter. Und zu einem besseren Preis.');
  assert.equal(/garantie|garantiert|sicher|höchst|maximal/i.test(h1), false, h1);
  assert.ok(h1.split(' ').length <= 12, 'höchstens zwölf Wörter');
});

test('Der Kopf sagt sofort, was die Demo zeigt und was zu tun ist', () => {
  const held = /<section class="lp-held"[\s\S]*?<\/section>/.exec(html)[0];
  const klar = stueck => stueck.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const vorspann = klar(/class="lp-vorspann"[^>]*>([\s\S]*?)<\/p>/.exec(held)[1]);
  assert.match(vorspann, /fünf Schritten/);
  assert.ok(vorspann.length <= 170, `${vorspann.length} Zeichen`);
  assert.ok(vorspann.split(/(?<=[.!?])\s+/).every(satz => satz.split(' ').length <= 12), 'kurze Sätze');
  const aufruf = klar(/data-aufruf[^>]*>([\s\S]*?)<\/p>/.exec(held)[1]);
  assert.match(aufruf, /Demo/);
  assert.match(aufruf, /E-Mail-Adresse genügt/);
  const nutzen = /data-nutzen[\s\S]*?<\/ul>/.exec(held)[0].match(/<li[^>]*>[\s\S]*?<\/li>/g).map(klar);
  assert.equal(nutzen.length, 3);
  for (const punkt of nutzen) assert.ok(punkt.length <= 40, punkt);
  // Reihenfolge im Kopf: Nutzen, dann der Weg dorthin, dann der Aufruf mit Knopf.
  assert.ok(held.indexOf('<h1') < held.indexOf('lp-vorspann') && held.indexOf('lp-vorspann') < held.indexOf('data-aufruf') && held.indexOf('data-aufruf') < held.indexOf('type="submit"'));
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
  for (const teil of ['keine Garantie', 'noch kein Unternehmen', 'Annahmen', 'keine Unternehmensbewertung', 'Rechts- oder Steuerberatung', 'erfunden']) {
    assert.ok(einordnung.toLowerCase().includes(teil.toLowerCase()), teil);
  }
  assert.ok(text.includes('Auch ohne Verkauf'));
  assert.ok(text.includes('Built to Sell'));
});

test('Keine erfundenen Belege: keine Kundenstimmen, keine Erfolgszahlen', () => {
  assert.equal(/Kundenstimme|Referenz|zufriedene Kunden|\d+\s?% (mehr|höher)|verkaufte Unternehmen/i.test(text), false);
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
  }
});

test('Der Abschnitt zur Demo sagt, was den Besucher erwartet', () => {
  assert.equal(json('web/daten/tour.json').length, 13);
  assert.match(abschnitt('selbst-sehen'), /in 13 kurzen Schritten durch ein Beispielunternehmen/);
  assert.match(abschnitt('kontakt'), /Im ersten Gespräch klären wir, wo Sie stehen und welcher Schritt zuerst kommt\./);
});

test('Beide Formulare zur Demo beschriften das Feld gleich', () => {
  const schilder = [...html.matchAll(/<label for="email-(?:oben|unten)">([^<]*)<\/label>/g)].map(m => m[1]);
  assert.deepEqual(schilder, ['E-Mail-Adresse', 'E-Mail-Adresse']);
});

test('Die drei Pakete sind gerahmt wie in der Demo: mit Passmarken an den Ecken', () => {
  const karten = html.match(/<article class="lp-paket[^"]*"[\s\S]*?<\/article>/g);
  assert.equal(karten.length, 3);
  for (const karte of karten) {
    assert.match(karte, /^<article class="lp-paket blueprint"/);
    assert.deepEqual(['tl', 'tr', 'bl', 'br'].map(ecke => (karte.match(new RegExp(`<i class="corner ${ecke}" aria-hidden="true"></i>`, 'g')) || []).length), [1, 1, 1, 1]);
  }
});
