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
  for (const teil of ['Holanda Group', 'Felipe Medeiros Holanda', 'Chemnitzer Str. 76G', '12621 Berlin', '+49 30 75670336', 'info@felipe-holanda.com', 'Verantwortlich für den Inhalt']) {
    assert.ok(impressum.includes(teil), teil);
  }
  // Entscheidung vom 8. Dezember 2026 (abends): Die Steuernummer steht im Impressum. Pflicht wäre nur eine USt-IdNr.
  assert.match(impressum, /Steuernummer\s*\d{2}\/\d{3}\/\d{5}/);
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

test('Datenschutz nach der Prüfung vom 8. Dezember 2026', () => {
  const html = seite('datenschutz.html');
  const text = ohneMarkup(html);
  const abschnitt = titel => { const teil = html.split(`<h2>${titel}</h2>`)[1]; assert.ok(teil, `Abschnitt fehlt: ${titel}`); return ohneMarkup(teil.split('<h2>')[0]); };
  // Vercel: Im Tarif „Hobby“ gibt es keinen Vertrag zur Auftragsverarbeitung. Die Erklärung behauptet keinen.
  assert.equal(/Auftragsverarbeit|Art\. 28|Standardvertragsklauseln/.test(abschnitt('Aufruf der Seiten')), false);
  assert.match(abschnitt('Aufruf der Seiten'), /Art\. 45 DSGVO/);
  assert.match(abschnitt('Aufruf der Seiten'), /so lange .* nötig/);
  // Zugang: Die Kopplung steht offen da, mit dem Weg ohne Einwilligung und dem Fall der fremden Adresse.
  const zugang = abschnitt('Zugang zur Demo mit Ihrer E-Mail-Adresse');
  for (const teil of ['nur mit dieser Einwilligung', 'ohne Einwilligung', 'jemand anderes', 'Felipe Medeiros Holanda', '§ 7 Abs. 2 Nr. 2 UWG']) assert.ok(zugang.includes(teil), teil);
  // Supabase: Vertrag, weitere Dienstleister, Verbindungsdaten.
  const ort = abschnitt('Wo die Angaben liegen');
  for (const teil of ['Art. 28 DSGVO', 'Amazon Web Services', 'Cloudflare', 'IP-Adresse', 'Standardvertragsklauseln']) assert.ok(ort.includes(teil), teil);
  // Jede Verarbeitung nennt ihre Rechtsgrundlage, auch die Zählung und die Post.
  assert.match(abschnitt('Zählung der Demo-Starts'), /Art\. 6 Abs\. 1 Buchstabe f DSGVO/);
  assert.match(abschnitt('Wenn Sie mir schreiben oder anrufen'), /Art\. 6 Abs\. 1 Buchstabe [bf] DSGVO/);
  assert.match(abschnitt('Wenn Sie mir schreiben oder anrufen'), /E-Mail-Anbieter in Deutschland/);
  // Das Widerspruchsrecht steht getrennt von den anderen Rechten (Art. 21 Abs. 4 DSGVO).
  assert.match(abschnitt('Ihr Widerspruchsrecht'), /Art\. 21 DSGVO/);
  assert.match(abschnitt('Ihr Widerspruchsrecht'), /Werbung/);
  assert.equal(/Art\. 21/.test(abschnitt('Ihre Rechte')), false);
  assert.match(abschnitt('Wer verantwortlich ist'), /Datenschutzbeauftragten/);
  // Was im Browser liegt, ist vollständig genannt.
  for (const teil of ['Schriftgröße', 'Hell oder Dunkel', 'Sicht', '§ 25 Abs. 2 Nr. 2 TDDDG']) assert.ok(abschnitt('Was auf Ihrem Gerät gespeichert wird').includes(teil), teil);
  // Keine Zusage, die sich nicht halten lässt.
  assert.equal(/kann von außen niemand|keiner Person zuordnen/.test(text), false);
});

test('Was wir tun und was nicht: Umsetzungspartner, keine Käufersuche, keine Vertragsprüfung', () => {
  const stellen = { 'index.html': ohneMarkup(seite('index.html')), 'einordnung.js': lies('web/js/ansichten/einordnung.js'), 'kontakt.js': lies('web/js/ansichten/kontakt.js') };
  for (const [name, t] of Object.entries(stellen)) {
    assert.equal(/Wir bauen die Software/.test(t), false, name);
    assert.match(t, /Wir stellen die Software bereit\. Mit ihr und der Meisterwerk-Formel machen wir Ihr Unternehmen verkaufsfertig\./, name);
  }
  for (const name of ['index.html', 'einordnung.js']) {
    const t = stellen[name];
    assert.match(t, /Wir sind Ihr Umsetzungspartner/, name);
    assert.match(t, /Das Ziel: Ihr Unternehmen wird für Käufer attraktiver/, name);
    assert.match(t, /Wir suchen keinen Käufer\./, name);
    assert.match(t, /prüfen keine Verträge mit Käufern oder Banken/, name);
    assert.equal(/garantier|sicher einen Käufer finden|versprechen/i.test(t.split('Wir sind Ihr Umsetzungspartner')[1].slice(0, 500)), false, name);
  }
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

test('Bestätigungsseite: drei Zustände in einfachen Worten, ohne Werbung, nicht für Suchmaschinen', () => {
  const roh = seite('bestaetigen.html');
  assert.match(roh, /<meta name="robots" content="noindex">/);
  assert.match(roh, /<title>E-Mail-Adresse bestätigen · Meisterwerk<\/title>/);
  assert.match(roh, /<script type="module" src="\/js\/bestaetigen\.js"><\/script>/);
  const text = ohneMarkup(roh);
  for (const teil of ['Bitte bestätigen Sie Ihre E-Mail-Adresse.', 'E-Mail-Adresse bestätigen', 'Danke. Ihre E-Mail-Adresse ist bestätigt.', 'Dieser Link gilt nicht.',
    'Das hat gerade nicht geklappt.', 'jederzeit widerrufen', 'Diese Seite braucht JavaScript.']) assert.ok(text.includes(teil), teil);
  // Jeder Zustand ist zu Beginn verborgen; das Skript zeigt genau einen.
  assert.equal((roh.match(/<section data-zustand="(frage|danke|unbekannt)" hidden>/g) || []).length, 3);
  assert.equal(/Angebot|Paket|Exit-Score|kostenlos|garantier/i.test(text), false);
  assert.equal(lies('web/sitemap.xml').includes('bestaetigen'), false);
});

test('Datenschutz nennt die Bestätigungs-Mail', () => {
  const datenschutz = ohneMarkup(seite('datenschutz.html'));
  for (const teil of ['eine E-Mail mit der Bitte, Ihre Adresse zu bestätigen', 'Diese E-Mail enthält keine Werbung', 'Erst nach Ihrer Bestätigung schreibe ich Ihnen',
    'den Zeitpunkt Ihrer Bestätigung', 'So kann ich Ihre Einwilligung belegen', 'Ohne Ihre Bestätigung schreibe ich Ihnen nicht']) assert.ok(datenschutz.includes(teil), teil);
});
