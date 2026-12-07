// Texte: Pakete ohne Preise, keine Garantiesprache, vollständiges Impressum,
// eine Datenschutzerklärung, die sagt, was die Demo tut, und Verweise mit Ziel.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lies, json, gibtEs, dateien } from '../hilfe.mjs';

const pakete = json('web/daten/pakete.json');
const seite = name => (gibtEs(`web/${name}`) ? lies(`web/${name}`) : '');
const ohneMarkup = html => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

test('Drei Pakete ohne Preise', () => {
  assert.deepEqual(pakete.pakete.map(p => p.name), ['Befund', 'Aufbau', 'Übergabe']);
  assert.deepEqual(pakete.pakete.map(p => p.nr), [1, 2, 3]);
  assert.deepEqual(pakete.pakete.map(p => p.untertitel), ['Klarheit', 'Vorbereitung', 'Verkaufsreife']);
  assert.equal(/€|EUR|Euro|ab \d|pro Monat/i.test(JSON.stringify(pakete)), false);
  assert.equal(pakete.fundament.length, 4);
  assert.ok(pakete.kopf.length > 20);
  for (const p of pakete.pakete) { assert.ok(p.fuer_wen && p.nutzensatz && p.sie_bekommen.length >= 2, p.name); }
  assert.ok(pakete.schluss.some(s => s.includes('Auch ohne Verkauf')));
  assert.ok(pakete.schluss.some(s => s.includes('Kein Paket garantiert')));
});

test('Die Paketseite zeigt keine Preise und führt zum Kontakt', () => {
  const code = lies('web/js/ansichten/pakete.js');
  assert.equal(/€|Euro|euro\(/.test(code), false);
  assert.match(code, /#\/kontakt/);
  assert.match(code, /Gespräch anfragen/);
});

test('Keine Garantiesprache in Daten, Ansichten und Seiten', () => {
  const erlaubt = /keine Garantie|Kein Paket garantiert|garantiert (weder|keinen|nicht)/gi;
  const verboten = /garantie|garantiert|sicher verkaufen|höchstpreis|bestpreis|maximaler preis/i;
  for (const datei of dateien('web', ['.json', '.js', '.html'])) {
    const text = lies(datei).replace(erlaubt, '');
    const fund = verboten.exec(text);
    assert.equal(fund, null, `${datei}: „${fund && text.slice(Math.max(0, fund.index - 40), fund.index + 40)}“`);
  }
});

test('Impressum vollständig', () => {
  const impressum = ohneMarkup(seite('impressum.html'));
  for (const teil of ['Holanda Group', 'Felipe Medeiros Holanda', 'Chemnitzer Str. 76G', '12621 Berlin', '+49 30 75670336', 'info@felipe-holanda.com', '33/438/01218']) {
    assert.ok(impressum.includes(teil), teil);
  }
});

test('Datenschutz nennt, was die Demo tut', () => {
  const datenschutz = ohneMarkup(seite('datenschutz.html'));
  for (const teil of ['Vercel', 'Supabase', 'Kontaktformular', 'zwölf Monate', 'keine Cookies', 'Stand: Dezember 2026',
    'E-Mail-Adresse', 'Einwilligung', 'widerrufen', 'Art. 6 Abs. 1', 'Auftragsverarbeit', 'Beschwerde', 'auf Ihrem Gerät', 'Felipe Medeiros Holanda']) {
    assert.ok(datenschutz.includes(teil), teil);
  }
  // Vom Inhaber am 7. Dezember 2026 freigegeben: kein Entwurfshinweis mehr.
  assert.equal(/data-entwurf|Entwurf/.test(seite('datenschutz.html')), false);
  assert.equal(/\.entwurf/.test(lies('web/css/text.css')), false);
});

test('Rechtsseiten kommen ohne eingebettete Skripte und Stile aus', () => {
  for (const name of ['impressum.html', 'datenschutz.html']) {
    const html = seite(name);
    assert.ok(html.length > 500, name);
    assert.equal(/<script(?![^>]*\bsrc=)[^>]*>|<style|\sstyle=|\son[a-z]+=/i.test(html), false, name);
    assert.match(html, /<html lang="de">/);
    assert.match(html, /href="\/demo"/);
    assert.equal((html.match(/<h1/g) || []).length, 1, name);
  }
});

test('Einordnung sagt den Stand', () => {
  const code = lies('web/js/ansichten/einordnung.js');
  for (const teil of ['keine Garantie', 'noch kein Unternehmen', 'keine Unternehmensbewertung', 'Built to Sell', 'John Warrillow', 'erfunden', 'Rechts- oder Steuerberatung']) {
    assert.ok(code.toLowerCase().includes(teil.toLowerCase()), teil);
  }
});

test('Jeder interne Verweis hat ein Ziel', () => {
  for (const datei of dateien('web', ['.html'])) {
    const html = lies(datei);
    for (const [, ziel] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
      if (/^(https?:|mailto:|tel:|#)/.test(ziel)) continue;
      const pfad = ziel.split('#')[0].split('?')[0];
      const kandidaten = pfad === '/' ? ['web/index.html'] : [`web${pfad}`, `web${pfad}.html`];
      assert.ok(kandidaten.some(gibtEs), `${datei}: ${ziel}`);
    }
  }
});
