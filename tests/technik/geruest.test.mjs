import test from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { json, lies, dateien, gibtEs } from '../hilfe.mjs';

test('vercel.json liefert nur web/ und setzt die Richtlinie', () => {
  const v = json('vercel.json');
  assert.equal(v.outputDirectory, 'web');
  assert.equal(v.buildCommand, null);
  const alle = v.headers.find(h => h.source === '/(.*)').headers;
  const kopfzeile = name => alle.find(h => h.key === name).value;
  const csp = kopfzeile('Content-Security-Policy');
  for (const teil of ["default-src 'self'", "script-src 'self'", "style-src 'self'", "font-src 'self'",
    "form-action 'none'", "frame-ancestors 'none'", "base-uri 'self'", "object-src 'none'"]) assert.ok(csp.includes(teil), teil);
  assert.equal(csp.includes("'unsafe-inline'"), false);
  assert.equal(csp.includes("'unsafe-eval'"), false);
  assert.equal(kopfzeile('X-Content-Type-Options'), 'nosniff');
});

test('package.json ohne Abhängigkeiten', () => {
  const p = json('package.json');
  assert.equal(p.dependencies, undefined);
  assert.equal(p.devDependencies, undefined);
});

test('Schriften liegen lokal', () => {
  const css = dateien('web/css', ['.css']);
  assert.ok(css.includes('web/css/industry.css') && css.includes('web/css/fonts.css'));
  let anzahl = 0;
  for (const datei of css) {
    for (const [, ziel] of lies(datei).matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g)) {
      if (ziel.startsWith('data:')) continue;
      assert.equal(/^(https?:)?\/\//.test(ziel), false, `${datei}: ${ziel}`);
      assert.ok(gibtEs(join(dirname(datei), ziel)), `${datei}: ${ziel}`);
      anzahl++;
    }
  }
  assert.ok(anzahl >= 10, 'zehn Schriftdateien erwartet');
});

test('.gitignore hält Geheimes und Arbeitsordner draußen', () => {
  const g = lies('.gitignore');
  for (const zeile of ['.env*', '.vercel/', '.superpowers/', 'node_modules/']) assert.ok(g.includes(zeile), zeile);
});

test('Ansichten hängen Kinder nur über fuege() oder h() an, nie über append()', () => {
  // el.append(null) schreibt das Wort "null" in die Seite.
  for (const datei of dateien('web/js', ['.js'])) {
    if (datei.endsWith('dom.js')) continue;
    assert.equal(/\.append\(/.test(lies(datei)), false, datei);
  }
});

test('Kein Bildschirm verwendet den Namen einer Aktion der Schale (sonst öffnet ein Knopf im Inhalt zum Beispiel das Menü)', () => {
  const schale = lies('web/js/schale.js');
  const reserviert = [...schale.matchAll(/aktion === '([a-z-]+)'/g)].map(m => m[1]);
  assert.ok(reserviert.includes('mehr') && reserviert.includes('schrift'));
  for (const datei of dateien('web/js/ansichten', ['.js'])) {
    const namen = [...lies(datei).matchAll(/aktion: (?:[^,}]*\? )?'([a-z-]+)'(?: : '([a-z-]+)')?/g)].flatMap(m => [m[1], m[2]].filter(Boolean));
    for (const name of namen) {
      // Diese beiden Knöpfe im Inhalt meinen wirklich die Aktion der Schale.
      if (['demo-zuruecksetzen', 'meine-zahlen-loeschen', 'tour-starten', 'beispiel-zeigen', 'eigene-zeigen'].includes(name)) continue;
      assert.equal(reserviert.includes(name), false, `${datei}: data-aktion="${name}" gehört der Schale`);
    }
  }
});

const ADRESSE = 'https://lebenswerk-meisterwerk.vercel.app';

test('Eine Adresse: Die Nebenadressen leiten auf lebenswerk-meisterwerk.vercel.app weiter', () => {
  const v = json('vercel.json');
  for (const gast of ['meisterwerk-demo-mu.vercel.app', 'meisterwerk-demo-turkeytrader.vercel.app']) {
    const regel = (v.redirects || []).find(r => (r.has || []).some(h => h.type === 'host' && h.value === gast));
    assert.ok(regel, gast);
    assert.equal(regel.source, '/:pfad*');
    assert.equal(regel.destination, `${ADRESSE}/:pfad*`);
    assert.equal(regel.permanent, true);
  }
  assert.match(lies('web/index.html'), new RegExp(`<link rel="canonical" href="${ADRESSE}/">`));
});

test('Suchmaschinen finden die Landingpage: robots.txt und Sitemap nennen die eine Adresse', () => {
  const robots = lies('web/robots.txt');
  assert.match(robots, /^User-agent: \*$/m);
  assert.match(robots, /^Allow: \/$/m);
  assert.equal(/Disallow: \/\S/.test(robots), false, 'Die Demo ist über ihre Kopfzeile ausgenommen; gesperrt würde die Suchmaschine das nicht lesen');
  assert.match(robots, new RegExp(`^Sitemap: ${ADRESSE}/sitemap\\.xml$`, 'm'));
  const karte = lies('web/sitemap.xml');
  assert.deepEqual([...karte.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]), [`${ADRESSE}/`], 'nur die Landingpage; Demo, Impressum und Datenschutz sind ausgenommen');
});

test('Falsche Adresse: eine eigene Seite mit Weg zurück, nicht im Suchindex', () => {
  const seite = lies('web/404.html');
  assert.match(seite, /<html lang="de">/);
  assert.match(seite, /<meta name="robots" content="noindex">/);
  assert.match(seite, /<h1>Diese Seite gibt es nicht\.<\/h1>/);
  assert.match(seite, /href="\/"[^>]*>Zur Startseite</);
  assert.match(seite, /\/js\/schema-frueh\.js/);
  assert.equal(/style=|<style|onclick=/.test(seite), false, 'nichts, was die Richtlinie sperrt');
  assert.equal(/\b(ich|mir|mich)\b/i.test(seite.replace(/<[^>]+>/g, ' ')), false);
});
