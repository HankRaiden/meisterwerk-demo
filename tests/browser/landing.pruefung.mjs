import assert from 'node:assert/strict';

const FORM = '#demo-starten';
const FELD = `${FORM} input[name="email"]`;
const FEHLER = `${FORM} [role="alert"]`;

export async function pruefe(t) {
  await t.setzeZugang(false);
  await t.leereSpeicher();

  // Ohne Zugang führt die Demo zur Landingpage, direkt zum Formular.
  await t.oeffne('/demo#/cockpit', 1280, { bereit: false });
  await t.warteBis(`location.pathname === '/' && location.hash === '#demo-starten'`);
  await t.warteAuf('html[data-bereit]');
  assert.equal(await t.text('h1'), 'Verkaufen Sie Ihr Unternehmen zu einem fairen Preis. Und mit Stolz.');
  assert.match(await t.text('[data-claim]'), /Vom Lebenswerk zum Meisterwerk/);
  await t.warteBis(`document.activeElement === document.querySelector('${FELD}')`);
  // Warum man hier gelandet ist, sagt die Beschriftung des Feldes.
  assert.equal(await t.text(`${FORM} label[for="email-oben"]`), 'Ihre E-Mail-Adresse öffnet die Demo');
  assert.equal(await t.sichtbar(`${FORM} label[for="email-oben"]`), true);
  // Im Kopf steht nur das Nötigste: Titel, Vorspann, Feld, Knopf, Einwilligung.
  assert.deepEqual(await t.js(`[...document.querySelectorAll('.lp-held-text > *')].filter(e => e.getClientRects().length).map(e => e.tagName + (e.className ? '.' + e.className.split(' ')[0] : ''))`), ['P.vorzeile', 'H1', 'P.lp-vorspann', 'FORM.lp-zugang']);
  assert.deepEqual(await t.js(`[...document.querySelectorAll('${FORM} > *')].filter(e => e.getClientRects().length).map(e => e.className.split(' ')[0])`), ['field', 'lp-einwilligung']);
  // Titel, Knopf und Einwilligung stehen am Rechner im ersten Bild.
  const erstesBild = await t.js(`['h1', '${FORM} button[type="submit"]', '${FORM} [data-einwilligung]'].map(s => Math.round(document.querySelector(s).getBoundingClientRect().bottom + scrollY))`);
  assert.ok(erstesBild.every(unten => unten <= 900), `Kopf reicht über das erste Bild: ${erstesBild}`);

  // Vorspann (Wunsch vom 8. Dezember 2026): Jeder der drei Sätze beginnt auf einer eigenen Zeile.
  for (const breite of [1440, 1280, 1024, 768, 390, 360]) {
    await t.oeffne('/', breite);
    const saetze = await t.js(`(() => {
      const p = document.querySelector('.lp-vorspann');
      const links = Math.round(p.getBoundingClientRect().left);
      return [...p.querySelectorAll(':scope > span')].map(s => {
        const r = document.createRange(); r.selectNodeContents(s);
        const teile = [...r.getClientRects()].filter(x => x.width > 0);
        const erste = Math.round(teile[0].top);
        const folge = teile.filter(x => Math.round(x.top) > erste).map(x => Math.round(x.left) - links);
        return { satz: s.textContent.trim(), einzug: folge.length ? Math.min(...folge) : null, linksBuendig: Math.abs(Math.round(teile[0].left) - links) <= 1, oben: Math.round(teile[0].top), zeilen: new Set(teile.map(x => Math.round(x.top))).size };
      });
    })()`);
    assert.deepEqual(saetze.map(s => s.satz), ['Viele Inhaber bekommen kein Angebot oder nur ein niedriges.', 'Der Grund: Ihr Unternehmen ist nicht verkaufsreif.', 'Die Meisterwerk-Formel ändert das, in fünf Schritten.'], `${breite}`);
    assert.ok(saetze.every(s => s.linksBuendig), `${breite}: Ein Satz beginnt mitten in der Zeile`);
    assert.ok(saetze[0].oben < saetze[1].oben && saetze[1].oben < saetze[2].oben, `${breite}: Sätze stehen nicht untereinander`);
    // Am Rechner passt jeder Satz in genau eine Zeile.
    if (breite >= 1280) assert.ok(saetze.every(s => s.zeilen === 1), `${breite}: Zeilen je Satz ${saetze.map(s => s.zeilen)}`);
    // Bricht ein Satz um (Tablet, Handy), rücken seine Folgezeilen ein: Vorn steht nur ein Satzanfang. Das kostet keine Höhe.
    const umbrochen = saetze.filter(s => s.einzug !== null);
    if (breite < 1024) assert.ok(umbrochen.length > 0, `${breite}: Kein Satz bricht um, die Prüfung greift nicht`);
    assert.ok(umbrochen.every(s => s.einzug >= 8), `${breite}: Einzug der Folgezeilen ${umbrochen.map(s => s.einzug)}`);
    assert.equal(await t.js(`document.documentElement.scrollWidth <= innerWidth`), true, `${breite}: seitlich verschiebbar`);
  }
  await t.oeffne('/', 1280);

  // Alle Abschnitte sind da.
  for (const id of ['problem', 'formel', 'bekommen', 'ohne-verkauf', 'pakete', 'einordnung', 'kontakt']) assert.equal(await t.gibtEs(`section#${id}`), true, id);
  assert.equal(await t.js(`document.querySelectorAll('#formel [data-schritt]').length`), 5);
  assert.equal(await t.js(`document.querySelectorAll('#pakete [data-paket]').length`), 3);
  assert.equal(await t.js(`[...document.querySelectorAll('main h2')].length >= 6`), true);
  assert.equal(await t.js(`getComputedStyle(document.querySelector('h1')).fontFamily.includes('Barlow Condensed')`), true);

  // Leer absenden: Meldung am Feld, Fokus im Feld, nichts verlässt die Seite.
  await t.klick(`${FORM} button[type="submit"]`);
  assert.match(await t.text(FEHLER), /Bitte geben Sie Ihre E-Mail-Adresse ein/);
  assert.equal(await t.js(`document.querySelector('${FELD}').getAttribute('aria-invalid')`), 'true');
  assert.equal(await t.js(`document.activeElement === document.querySelector('${FELD}')`), true);
  assert.equal(await t.js(`document.querySelector('${FELD}').getAttribute('aria-describedby').split(' ').includes(document.querySelector('${FEHLER}').id)`), true);

  // Unvollständige Adresse: Meldung beim Verlassen, sie verschwindet beim Weitertippen.
  await t.tippe(FELD, 'chef@firma');
  await t.verlasse(FELD);
  assert.match(await t.text(FEHLER), /unvollständig/);
  await t.tippe(FELD, 'chef@firma.de');
  assert.equal(await t.sichtbar(FEHLER), false);
  assert.equal(await t.js(`document.querySelector('${FELD}').getAttribute('aria-invalid')`), 'false');
  assert.equal(await t.js(`document.querySelector('${FELD}').value`), 'chef@firma.de');

  // Ohne saubere Adresse öffnet sich die Demo nicht: Tippfehler und Beispiel-Adressen bleiben auf der Seite.
  for (const [adresse, meldung] of [['chef@firma..de', /unvollständig/], ['chef@firma,de', /unvollständig/], ['name@firma.de', /eigene E-Mail-Adresse/], ['test@example.com', /eigene E-Mail-Adresse/], ['chef@mailinator.com', /Wegwerf-Adresse/]]) {
    await t.tippe(FELD, adresse);
    await t.klick(`${FORM} button[type="submit"]`);
    await t.warte(250);
    assert.match(await t.text(FEHLER), meldung, adresse);
    assert.equal(await t.js('location.pathname'), '/', adresse);
    assert.equal(await t.js(`localStorage.getItem('mw:zugang')`), null, adresse);
    assert.equal(await t.js(`localStorage.getItem('mw:zugang:offen')`), null, adresse);
    assert.equal(await t.js(`document.activeElement === document.querySelector('${FELD}')`), true, adresse);
  }
  // Auch eine früher gemerkte unsaubere Adresse öffnet die Demo nicht mehr.
  await t.js(`localStorage.setItem('mw:zugang', JSON.stringify({ email: 'test@example.com', zeit: '2026-12-07T10:00:00.000Z' })); true`);
  await t.oeffne('/demo#/cockpit', 1280, { bereit: false });
  await t.warteBis(`location.pathname === '/' && location.hash === '#demo-starten'`);
  await t.warteAuf('html[data-bereit]');
  await t.js(`localStorage.removeItem('mw:zugang'); true`);
  await t.tippe(FELD, 'chef@firma.de');

  // Absenden öffnet die Demo. Die Adresse ist gemerkt.
  await t.klick(`${FORM} button[type="submit"]`);
  await t.warteBis(`location.pathname === '/demo'`, 4000);
  await t.warteAuf('html[data-bereit="ja"]');
  assert.equal(await t.js('location.hash'), '#/cockpit');
  assert.equal(await t.js(`JSON.parse(localStorage.getItem('mw:zugang')).email`), 'chef@firma.de');
  // Ohne eingerichtete Datenbank bleibt die Adresse zum Nachreichen liegen, mit Wortlaut der Einwilligung.
  const offen = await t.js(`JSON.parse(localStorage.getItem('mw:zugang:offen'))`);
  assert.equal(offen.email, 'chef@firma.de');
  assert.equal(offen.geraet, 'computer');
  assert.match(offen.einwilligung, /willigen Sie ein/);
  // Der Übergang ist kurz und verschwindet von selbst; danach beginnt die Tour.
  await t.warteBis(`!document.querySelector('[data-uebergang]')`, 1600);
  await t.warteAuf('[data-tourkarte]');
  assert.equal(await t.js(`sessionStorage.getItem('mw:offen')`), '1');

  // Im selben Tab gibt es den Übergang kein zweites Mal.
  await t.oeffne('/demo#/cockpit');
  assert.equal(await t.gibtEs('[data-uebergang]'), false);

  // Zurück auf der Landingpage: kein Formular mehr, sondern der direkte Weg.
  await t.oeffne('/');
  assert.equal(await t.sichtbar(FORM), false);
  assert.equal(await t.sichtbar('[data-zugang-offen]'), true);
  assert.equal(await t.js(`document.querySelector('[data-zugang-offen] a.btn-primary').getAttribute('href')`), '/demo');
  assert.deepEqual(await t.js(`[...document.querySelectorAll('.lp-held-text > *')].filter(e => e.getClientRects().length).map(e => e.tagName + (e.className ? '.' + e.className.split(' ')[0] : ''))`), ['P.vorzeile', 'H1', 'P.lp-vorspann', 'DIV.lp-zugang-offen']);

  // Mit Bewegung: Der Übergang dauert höchstens 1,2 Sekunden.
  await t.js(`sessionStorage.clear()`);
  await t.bewegung(true);
  await t.oeffne('/demo#/cockpit');
  const beginn = Date.now();
  assert.equal(await t.gibtEs('[data-uebergang]'), true);
  await t.warteBis(`!document.querySelector('[data-uebergang]')`, 1500);
  assert.ok(Date.now() - beginn <= 1400, `Übergang dauerte ${Date.now() - beginn} ms`);
  await t.bewegung(false);

  // Automatische Einträge: Ist das versteckte Feld gefüllt, passiert nichts.
  await t.leereSpeicher();
  await t.oeffne('/');
  await t.tippe(FELD, 'bot@beispiel.de');
  await t.js(`document.querySelector('${FORM} input[name="website"]').value = 'http://spam.example'`);
  await t.klick(`${FORM} button[type="submit"]`);
  await t.warte(400);
  assert.equal(await t.js('location.pathname'), '/');
  assert.equal(await t.js(`localStorage.getItem('mw:zugang')`), null);
  assert.equal(await t.js(`getComputedStyle(document.querySelector('${FORM} input[name="website"]').closest('[data-falle]')).display`), 'none');

  // Gesperrter Speicher: siehe schluss.pruefung.mjs (die Demo öffnet sich trotzdem).

  // Das zweite Formular am Ende der Seite öffnet die Demo genauso.
  await t.leereSpeicher();
  await t.oeffne('/');
  await t.tippe('#demo-starten-unten input[name="email"]', 'zweite@firma.de');
  await t.klick('#demo-starten-unten button[type="submit"]');
  await t.warteBis(`location.pathname === '/demo'`, 4000);
  assert.equal(await t.js(`JSON.parse(localStorage.getItem('mw:zugang')).email`), 'zweite@firma.de');

  // Nichts wird von fremden Servern geladen.
  const fremd = (await t.anfragen()).filter(adresse => !adresse.startsWith(t.basis) && !adresse.startsWith('data:') && !adresse.startsWith('about:'));
  assert.deepEqual(fremd, []);

  // Am Handy: kein Überlauf, Formular und Knopf im ersten Bild, Tippflächen groß genug.
  await t.leereSpeicher();
  for (const breite of [390, 320]) {
    await t.oeffne('/', breite);
    assert.equal(await t.js('document.documentElement.scrollWidth <= innerWidth'), true, `Überlauf bei ${breite}`);
    const knopf = await t.js(`(() => { const r = document.querySelector('${FORM} button[type="submit"]').getBoundingClientRect(); return { unten: r.bottom, hoehe: r.height }; })()`);
    assert.ok(knopf.unten <= 844, `„Demo starten“ liegt bei ${breite} unter dem ersten Bild (${Math.round(knopf.unten)})`);
    assert.equal(await t.sichtbar(`${FORM} label[for="email-oben"]`), true);
    assert.ok(knopf.hoehe >= 44);
    assert.equal(await t.js(`parseFloat(getComputedStyle(document.querySelector('${FELD}')).fontSize) >= 16`), true);
    const klein = await t.js(`[...document.querySelectorAll('a.btn, button, .lp-nav a, .lp-fuss a')].filter(e => e.getClientRects().length && e.getBoundingClientRect().height < 44).map(e => e.textContent.trim())`);
    assert.deepEqual(klein, [], 'Tippflächen unter 44 Pixel');
  }

  // Die Datenbank ist eingerichtet, antwortet aber nicht, und der Besucher klickt doppelt:
  // ein einziger Aufruf, die Demo öffnet sich trotzdem, die Adresse bleibt zum Nachreichen liegen.
  await t.leereSpeicher();
  await t.oeffne('/');
  await t.js(`import('/js/konfig.js').then(m => { m.KONFIG.url = 'https://test.supabase.co'; m.KONFIG.schluessel = 'oeffentlich'; return true; })`);
  await t.js(`(() => { window.__aufrufe = []; window.fetch = (adresse, optionen) => { window.__aufrufe.push(String(adresse)); sessionStorage.setItem('aufrufe', String(window.__aufrufe.length)); return new Promise(() => {}); }; })()`);
  await t.tippe(FELD, 'inhaber@beispielbetrieb.de');
  const geklickt = Date.now();
  await t.js(`(() => { const k = document.querySelector('${FORM} button[type="submit"]'); k.click(); k.click(); })()`);
  assert.equal(await t.js(`document.querySelector('${FORM} button[type="submit"]').getAttribute('aria-busy')`), 'true');
  await t.warteBis(`location.pathname === '/demo'`);
  assert.ok(Date.now() - geklickt < 4000, 'die Demo öffnet sich, ohne auf die Datenbank zu warten');
  assert.equal(await t.js(`sessionStorage.getItem('aufrufe')`), '1', 'der Doppelklick sendet nur einmal');
  assert.match(await t.js(`localStorage.getItem('mw:zugang:offen')`), /inhaber@beispielbetrieb\.de/, 'die Adresse wartet auf das Nachreichen');
  await t.leereSpeicher();

  await t.setzeZugang(true);
  await farbschema(t);
  await kennzahlen(t);
  await fruehesBild(t);
}

// Sechs Kennzahlen in fünf Schritten: Schritt 1 steht einmal da und trägt seine zwei Kennzahlen.
async function kennzahlen(t) {
  const lage = () => t.js(`(() => { const r = e => { const x = e.getBoundingClientRect(); return { l: Math.round(x.left), r: Math.round(x.right), o: Math.round(x.top), u: Math.round(x.bottom) }; };
    const li = [...document.querySelectorAll('.lp-kennzahlen > li')]; const paar = [...li[0].querySelectorAll('.lp-kz-paar > span')];
    return { namen: li.map(e => e.querySelector('.lp-kz-schritt').textContent), li: li.map(r), paar: paar.map(r), liste: r(document.querySelector('.lp-kennzahlen')) }; })()`);
  for (const breite of [1280, 820]) {
    await t.oeffne('/', breite);
    const m = await lage();
    assert.deepEqual(m.namen, ['Schritt 1', 'Schritt 2', 'Schritt 3', 'Schritt 4', 'Schritt 5']);
    assert.equal(m.paar.length, 2);
    assert.ok(m.paar[0].o === m.paar[1].o && m.paar[1].l > m.paar[0].r, `Die zwei Kennzahlen von Schritt 1 stehen bei ${breite} nicht nebeneinander`);
    // Die zweite Kennzahl steht in der Flucht der zweiten Spalte, und keine Zelle bleibt leer.
    const zweiteSpalte = breite === 1280 ? m.li[3].l : m.li[2].l;
    assert.equal(m.paar[1].l, zweiteSpalte, `Flucht bei ${breite}`);
    assert.equal(m.li[4].r, m.liste.r, `Letzte Zeile ist bei ${breite} nicht voll`);
    if (breite === 1280) assert.ok(m.li[1].o === m.li[0].o && m.li[2].o === m.li[3].o && m.li[3].o === m.li[4].o, 'Reihen: 1 und 2, dann 3, 4, 5');
  }
  await t.oeffne('/', 390);
  const m = await lage();
  assert.ok(m.paar[1].o >= m.paar[0].u && m.paar[1].l === m.paar[0].l, 'Am Handy stehen die zwei Kennzahlen untereinander');
  assert.ok(m.li.every((z, i) => i === 0 || z.o >= m.li[i - 1].u), 'Am Handy steht jeder Schritt in einer eigenen Zeile');
}

// Hell und Dunkel: ein Knopf im Kopf. Die Wahl bleibt und gilt auch in der Demo.
async function farbschema(t) {
  const SCHALTER = '.lp-kopf button[data-schema-schalter]';
  const schema = () => t.js(`document.documentElement.dataset.schema`);
  const name = () => t.js(`document.querySelector('${SCHALTER}').getAttribute('aria-label')`);
  const zeichen = () => t.js(`[...document.querySelectorAll('${SCHALTER} svg')].filter(e => e.checkVisibility()).map(e => e.dataset.symbol)`);
  const grund = () => t.js(`getComputedStyle(document.body).backgroundColor`);
  const gemerkt = () => t.js(`JSON.parse(localStorage.getItem('mw:zustand:v1')).schema`);

  // Der Knopf steht rechts im Kopf, vor „Demo starten“, auf jedem Gerät, und ist groß genug.
  await t.leereSpeicher();
  for (const breite of [1280, 820, 390, 320]) {
    await t.oeffne('/', breite);
    assert.equal(await t.sichtbar(SCHALTER), true, `Knopf fehlt bei ${breite}`);
    const m = await t.js(`(() => { const r = s => document.querySelector(s).getBoundingClientRect(); const k = r('${SCHALTER}'), s = r('[data-kopf-start]'), z = r('.lp-kopf-zeile'), marke = r('.lp-kopf .marke');
      return { breit: k.width, hoch: k.height, vorStart: k.right <= s.left, abstand: Math.round(s.left - k.right), inZeile: k.top >= z.top && k.bottom <= z.bottom, nachMarke: k.left >= marke.right + 8, randRechts: Math.round(innerWidth - s.right), randLinks: Math.round(marke.left), startBreite: Math.round(s.width), startHoehe: Math.round(s.height) }; })()`);
    assert.ok(m.breit >= 44 && m.hoch >= 44, `Knopf bei ${breite}: ${m.breit}×${m.hoch}`);
    assert.ok(m.vorStart && m.inZeile && m.nachMarke, `Lage bei ${breite}: ${JSON.stringify(m)}`);
    assert.ok(m.randRechts >= 12 && m.randRechts === m.randLinks, `Ränder bei ${breite}: links ${m.randLinks}, rechts ${m.randRechts}`);
    assert.ok(m.abstand >= 8 && m.abstand <= 16, `Abstand zu „Demo starten“ bei ${breite}: ${m.abstand}`);
    assert.ok(m.startHoehe <= 48, `„Demo starten“ bricht bei ${breite} um (${m.startHoehe})`);
    assert.equal(await t.js('document.documentElement.scrollWidth <= innerWidth'), true, `Überlauf bei ${breite}`);
  }

  // Ein Tipp schaltet um: Farbe, Symbol und Name des Knopfs.
  await t.oeffne('/');
  assert.equal(await schema(), 'hell');
  assert.equal(await name(), 'Dunkles Farbschema einschalten');
  assert.deepEqual(await zeichen(), ['mond']);
  const hell = await grund();
  await t.klick(SCHALTER);
  assert.equal(await schema(), 'dunkel');
  assert.equal(await name(), 'Helles Farbschema einschalten');
  assert.deepEqual(await zeichen(), ['sonne']);
  await t.warteBis(`getComputedStyle(document.body).backgroundColor !== ${JSON.stringify(hell)}`, 1500);   // blendet weich um

  // Die Wahl bleibt beim nächsten Besuch und gilt in der Demo, im Impressum und im Datenschutz.
  await t.oeffne('/');
  assert.equal(await schema(), 'dunkel');
  assert.deepEqual(await zeichen(), ['sonne']);
  for (const seite of ['/impressum', '/datenschutz']) { await t.oeffne(seite, 1280, { bereit: false }); assert.equal(await schema(), 'dunkel', seite); }
  await t.oeffne('/demo#/cockpit');
  assert.equal(await schema(), 'dunkel');
  await t.klick('[data-aktion="tour-beenden"]');
  assert.equal(await gemerkt(), 'dunkel');

  // Wer in der Demo umschaltet, sieht das auch auf der Landingpage. Und umgekehrt.
  await t.klick('[data-aktion="schema"]');
  assert.equal(await gemerkt(), 'hell');
  await t.oeffne('/');
  assert.equal(await schema(), 'hell');
  assert.equal(await name(), 'Dunkles Farbschema einschalten');
  await t.klick(SCHALTER);
  assert.equal(await gemerkt(), 'dunkel');
  await t.oeffne('/demo#/cockpit');
  assert.equal(await schema(), 'dunkel');

  // Ohne Wahl gilt das Gerät. Die eigene Wahl geht vor.
  await t.leereSpeicher();
  await t.geraetDunkel(true);
  await t.oeffne('/');
  assert.equal(await schema(), 'dunkel');
  assert.equal(await name(), 'Helles Farbschema einschalten');
  await t.klick(SCHALTER);
  await t.oeffne('/');
  assert.equal(await schema(), 'hell');
  await t.geraetDunkel(false);
  await t.leereSpeicher();
}

// Wer schon Zugang hat, sieht den direkten Weg von Anfang an, nicht erst wenn landing.js gelaufen ist.
// Sonst rutscht am Handy alles unter dem Formular 180 Pixel nach oben. Hier läuft landing.js gar nicht:
// Was zu sehen ist, entscheiden allein das frühe Skript und das Stylesheet.
async function fruehesBild(t) {
  const sicht = `(() => { const da = e => e.getClientRects().length > 0; return { formulare: [...document.querySelectorAll('form[data-zugang]')].map(da), direkt: [...document.querySelectorAll('[data-zugang-offen]')].map(da) }; })()`;
  await t.cdp('Network.setBlockedURLs', { urls: ['*/js/landing.js'] });
  try {
    await t.setzeZugang(true);
    await t.oeffne('/', 390, { bereit: false });
    await t.warteAuf('[data-zugang-offen]');
    assert.deepEqual(await t.js(sicht), { formulare: [false, false], direkt: [true, true] }, 'mit Zugang: direkter Weg statt Formular');
    await t.setzeZugang(false); await t.leereSpeicher();
    await t.oeffne('/', 390, { bereit: false });
    await t.warteAuf('form[data-zugang]');
    assert.deepEqual(await t.js(sicht), { formulare: [true, true], direkt: [false, false] }, 'ohne Zugang: Formular');
  } finally {
    await t.cdp('Network.setBlockedURLs', { urls: [] });
    await t.setzeZugang(true);
    t.leereFehler();
  }
}
