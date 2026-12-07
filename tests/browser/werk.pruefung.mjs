// Runde 2: Werkzeuge für Inhaber und Betrieb.
import assert from 'node:assert/strict';

// Im Druck erscheint nur das Blatt, nicht die Eingabe daneben.
async function imDruck(t, blatt, versteckt) {
  await t.cdp('Emulation.setEmulatedMedia', { media: 'print' });
  try {
    assert.ok(await t.js(`document.querySelector('${blatt}').getClientRects().length > 0`), `${blatt} wird gedruckt`);
    for (const sel of versteckt) assert.equal(await t.js(`[...document.querySelectorAll('${sel}')].every(e => e.getClientRects().length === 0)`), true, `${sel} bleibt am Bildschirm`);
  } finally { await t.cdp('Emulation.setEmulatedMedia', { media: '' }); }
}

const schmal = async (t, route) => {
  await t.oeffne(`/demo#/${route}`, 390);
  assert.equal(await t.js('document.documentElement.scrollWidth <= innerWidth'), true, `${route}: kein seitliches Scrollen`);
};

async function notfallkoffer(t) {
  await t.leereSpeicher();
  await t.oeffne('/demo#/ausfall');
  await t.klick('main a[href="#/notfall"]');
  await t.warteBis(`location.hash === '#/notfall' && !!document.querySelector('[data-notfall]')`);
  assert.equal(await t.js('document.title'), 'Notfallkoffer · Meisterwerk');
  assert.equal(await t.text('[data-gliederung] a[href="#/notfall"]'), 'Notfallkoffer');
  assert.match(await t.text('main h1'), /4 von 12 Dingen liegen im Notfallkoffer/);
  assert.equal(await t.js(`document.querySelectorAll('[data-notfall] input[type="checkbox"]').length`), 12);
  assert.equal(await t.js(`[...document.querySelectorAll('[data-notfall] input')].every(f => f.labels.length === 1)`), true);
  assert.match(await t.text('[data-wert="notfall-ort"]'), /noch nicht eingetragen/);
  // Abhaken zählt sofort.
  await t.klick('label:has([data-ding="n_bankvollmacht"])');
  await t.warteBis(`/5 von 12/.test(document.querySelector('main h1').textContent)`);
  assert.match(await t.text('[data-notfall-gruppe="vollmachten"] [data-gruppenstand]'), /2 von 3/);
  // Wo der Koffer liegt und wer davon weiß.
  await t.tippe('[data-eingabe="notfall-ort"]', 'Tresor im Büro');
  await t.verlasse('[data-eingabe="notfall-ort"]');
  await t.warteBis(`/Tresor im Büro/.test(document.querySelector('[data-wert="notfall-ort"]').textContent)`);
  await t.tippe('[data-eingabe="notfall-wer"]', 'Kaufmännische Leitung');
  await t.verlasse('[data-eingabe="notfall-wer"]');
  await t.oeffne('/demo#/notfall');
  assert.match(await t.text('main h1'), /5 von 12/);
  assert.equal(await t.js(`document.querySelector('[data-eingabe="notfall-wer"]').value`), 'Kaufmännische Leitung');
  assert.equal(await t.gibtEs('[data-aktion="drucken"]'), true);
  assert.match(await t.text('main'), /kein Rechtsrat/);
  await schmal(t, 'notfall');
  // Das Team sieht den Koffer nicht.
  await t.oeffne('/demo#/cockpit');
  await t.klick('[data-sicht="team"]');
  await t.warteBis(`location.hash === '#/heute'`);
  assert.equal(await t.gibtEs('[data-gliederung] a[href="#/notfall"]'), false);
  await t.klick('[data-sicht="inhaber"]');
  await t.warteBis(`location.hash === '#/cockpit'`);
}

async function lebenDanach(t) {
  await t.leereSpeicher();
  await t.oeffne('/demo#/danach');
  await t.warteAuf('[data-danach]');
  assert.equal(await t.js('document.title'), 'Das Leben danach · Meisterwerk');
  assert.equal(await t.text('[data-gliederung] a[href="#/danach"]'), 'Das Leben danach');
  assert.match(await t.text('main h1'), /2 von 5 Fragen sind für Sie geklärt/);
  assert.match(await t.text('main'), /sieht nur der Inhaber/);
  assert.equal(await t.js(`document.querySelectorAll('[data-danach-frage]').length`), 5);
  assert.equal(await t.js(`document.querySelectorAll('[data-danach-frage] [role="radiogroup"]').length`), 5);
  // Offene Fragen nennen einen ersten Schritt, geklärte nicht.
  assert.equal(await t.gibtEs('[data-danach-frage="d_zeit"] [data-schritt-hinweis]'), true);
  assert.equal(await t.gibtEs('[data-danach-frage="d_familie"] [data-schritt-hinweis]'), false);
  await t.klick('[data-danach-frage="d_zeit"] label[data-antwort="ja"]');
  await t.warteBis(`/3 von 5/.test(document.querySelector('main h1').textContent)`);
  assert.equal(await t.gibtEs('[data-danach-frage="d_zeit"] [data-schritt-hinweis]'), false);
  assert.equal(await t.text('[data-wert="danach-geklaert"]'), '3');
  await t.oeffne('/demo#/danach');
  assert.match(await t.text('main h1'), /3 von 5/);
  // Tastatur: Die Auswahl ist eine Gruppe von Optionen mit Namen.
  assert.match(await t.js(`document.querySelector('[data-danach-frage="d_zeit"] [role="radiogroup"]').getAttribute('aria-label')`), /Ich weiß, was ich mit meiner Zeit mache/);
  await schmal(t, 'danach');
  // Weder Blatt für die Bank noch Übergabemappe nennen die Antworten.
  for (const route of ['bankblatt', 'uebergabemappe']) {
    await t.oeffne(`/demo#/${route}`);
    assert.doesNotMatch(await t.text('main'), /Leben danach|mit meiner Zeit/);
  }
  // Käufer und Team sehen die Seite nicht.
  await t.oeffne('/demo#/cockpit');
  await t.klick('[data-sicht="kaeufer"]');
  await t.warteBis(`location.hash === '#/uebergabemappe'`);
  assert.equal(await t.gibtEs('[data-gliederung] a[href="#/danach"]'), false);
  await t.klick('[data-sicht="inhaber"]');
  await t.warteBis(`location.hash === '#/cockpit'`);
}

async function kurzprofil(t) {
  await t.leereSpeicher();
  await t.oeffne('/demo#/kurzprofil');
  await t.warteAuf('[data-kurzprofil]');
  assert.equal(await t.js('document.title'), 'Kurzprofil · Meisterwerk');
  assert.equal(await t.text('[data-gliederung] a[href="#/kurzprofil"]'), 'Kurzprofil');
  assert.doesNotMatch(await t.text('[data-kurzprofil]'), /Beispiel GmbH|€/);
  assert.match(await t.text('[data-kurzprofil]'), /40 bis 50 Mitarbeitende/);
  assert.match(await t.text('[data-kurzprofil]'), /27 von 100 Punkten belegt/);
  assert.equal(await t.js(`[...document.querySelectorAll('[data-profil-felder] input, [data-profil-felder] textarea')].every(f => f.labels.length === 1)`), true);
  // Eine Eingabe steht sofort im Blatt; das Feld behält den Fokus.
  await t.tippe('[data-eingabe="profil-region"]', 'Raum Stuttgart');
  await t.verlasse('[data-eingabe="profil-region"]');
  await t.warteBis(`/Raum Stuttgart/.test(document.querySelector('[data-kurzprofil]').textContent)`);
  // Steht der Name im Text, warnt die Seite.
  assert.equal(await t.js(`document.querySelector('[data-profil-pruefung="name"]').dataset.ok`), 'ja');
  await t.tippe('[data-eingabe="profil-kontakt"]', 'Beispiel GmbH, Herr Mustermann');
  await t.verlasse('[data-eingabe="profil-kontakt"]');
  await t.warteBis(`document.querySelector('[data-profil-pruefung="name"]').dataset.ok === 'nein'`);
  assert.match(await t.text('[data-profil-pruefung="name"]'), /Name|Rechtsform/);
  await t.oeffne('/demo#/kurzprofil');
  assert.equal(await t.js(`document.querySelector('[data-eingabe="profil-region"]').value`), 'Raum Stuttgart');
  assert.equal(await t.gibtEs('[data-aktion="drucken"]'), true);
  await imDruck(t, '[data-kurzprofil]', ['[data-profil-felder]', '[data-profil-pruefungen]', '.seitenkopf', '.knopfzeile']);
  await schmal(t, 'kurzprofil');
}

async function teamfragen(t) {
  await t.leereSpeicher();
  await t.oeffne('/demo#/teamfragen');
  await t.warteAuf('[data-teamfragen]');
  assert.equal(await t.js('document.title'), 'Fragebogen fürs Team · Meisterwerk');
  assert.equal(await t.text('[data-gliederung] a[href="#/teamfragen"]'), 'Fragebogen fürs Team');
  assert.match(await t.text('main h1'), /Am häufigsten geht es um Preise und Angebote/);
  // Das Blatt zum Austeilen: vier Fragen, kein Wort vom Verkauf.
  assert.equal(await t.js(`document.querySelectorAll('[data-fragebogen] [data-blattfrage]').length`), 4);
  assert.doesNotMatch(await t.text('[data-fragebogen]'), /verkauf|käufer|exit|preis|übergabe/i);
  await imDruck(t, '[data-fragebogen]', ['[data-strichliste]', '[data-auswertung]', '.seitenkopf']);
  // Strichliste: plus und minus mit großen Tasten, die Auswertung folgt sofort.
  assert.equal(await t.text('[data-grund="material"] [data-anzahl]'), '5');
  for (let i = 0; i < 3; i++) {
    await t.js(`document.querySelector('[data-grund="material"] [data-aktion="strich-mehr"]').focus()`);
    await t.klick('[data-grund="material"] [data-aktion="strich-mehr"]');
  }
  await t.warteBis(`document.querySelector('[data-grund="material"] [data-anzahl]').textContent === '8'`);
  assert.match(await t.text('main h1'), /Material und Bestellungen/);
  assert.equal(await t.js(`document.activeElement.dataset.aktion`), 'strich-mehr', 'der Fokus bleibt auf der Taste');
  assert.equal(await t.js(`!!document.querySelector('main').closest('[inert]') || document.querySelector('.leiste').hasAttribute('data-offen')`), false, 'die Taste öffnet nicht das Menü');
  assert.match(await t.js(`document.querySelector('[data-grund="material"] [data-aktion="strich-mehr"]').getAttribute('aria-label')`), /Material und Bestellungen: eine Nennung mehr/);
  assert.equal(await t.js(`document.querySelector('[data-auswertung] [data-zeile]').dataset.zeile`), 'material');
  assert.match(await t.text('[data-auswertung] [data-tipp]'), /bestellen darf/);
  await t.klick('[data-grund="material"] [data-aktion="strich-weniger"]');
  await t.warteBis(`document.querySelector('[data-grund="material"] [data-anzahl]').textContent === '7'`);
  await t.oeffne('/demo#/teamfragen');
  assert.equal(await t.text('[data-grund="material"] [data-anzahl]'), '7');
  await schmal(t, 'teamfragen');
  assert.ok(await t.js(`Math.min(...[...document.querySelectorAll('[data-strichliste] button')].map(b => Math.min(b.getBoundingClientRect().width, b.getBoundingClientRect().height))) >= 44`), 'Tasten mindestens 44 Pixel');
}

async function freiheit(t) {
  await t.leereSpeicher();
  await t.oeffne('/demo#/danach');
  // Von der Frage nach dem Geld führt ein Weg zur Freiheitszahl.
  await t.klick('[data-danach-frage="d_geld"] a[href="#/freiheit"]');
  await t.warteBis(`location.hash === '#/freiheit' && !!document.querySelector('[data-freiheit]')`);
  assert.equal(await t.js('document.title'), 'Freiheitszahl · Meisterwerk');
  assert.equal(await t.text('[data-gliederung] a[href="#/freiheit"]'), 'Freiheitszahl');
  assert.match(await t.text('main h1'), /Ihre Freiheitszahl: 890\.000 €/);
  assert.match(await t.text('main'), /sieht nur der Inhaber/);
  assert.equal(await t.js(`[...document.querySelectorAll('[data-freiheit] input')].every(f => f.labels.length === 1)`), true);
  assert.equal(await t.js(`document.querySelector('[data-eingabe="freiheit-bedarf"]').value`), '6.000');
  assert.match(await t.text('[data-rechenweg]'), /3\.800 € × 12 Monate × 25 Jahre = 1\.140\.000 €/);
  assert.match(await t.text('[data-vergleich]'), /liegt darunter/);
  assert.match(await t.text('main'), /Steuerberater/);
  // Tippen rechnet sofort; das Feld behält Fokus und Eingabe.
  await t.tippe('[data-eingabe="freiheit-bedarf"]', '7000');
  await t.warteBis(`/1\.190\.000\\s€/.test(document.querySelector('main h1').textContent)`);
  assert.equal(await t.js(`document.activeElement.dataset.eingabe`), 'freiheit-bedarf');
  assert.equal(await t.js(`document.querySelector('[data-eingabe="freiheit-bedarf"]').value`), '7000');
  // Unsinn wird am Feld gemeldet und nicht gerechnet.
  await t.tippe('[data-eingabe="freiheit-jahre"]', '200');
  await t.verlasse('[data-eingabe="freiheit-jahre"]');
  assert.equal(await t.js(`document.querySelector('[data-eingabe="freiheit-jahre"]').getAttribute('aria-invalid')`), 'true');
  assert.match(await t.text('main h1'), /Wie viel brauchen Sie/);
  await t.tippe('[data-eingabe="freiheit-jahre"]', '25');
  await t.verlasse('[data-eingabe="freiheit-jahre"]');
  await t.warteBis(`/1\.190\.000\\s€/.test(document.querySelector('main h1').textContent)`);
  // Der Umschlag: Die Zahl verschwindet, bis man ihn öffnet.
  assert.equal(await t.gibtEs('[data-aktion="umschlag-oeffnen"]'), false);
  await t.tippe('[data-eingabe="umschlag-betrag"]', '1.500.000');
  await t.klick('[data-aktion="umschlag-legen"]');
  await t.warteAuf('[data-aktion="umschlag-oeffnen"]');
  assert.doesNotMatch(await t.text('[data-umschlag]'), /1\.500\.000/);
  assert.match(await t.text('[data-umschlag]'), /Im Umschlag liegt Ihre Zahl vom [A-ZÄ][a-zä]+ 20\d\d/);
  await t.klick('[data-aktion="umschlag-oeffnen"]');
  await t.warteBis(`/1\.500\.000\\s€/.test(document.querySelector('[data-umschlag]').textContent)`);
  await t.oeffne('/demo#/freiheit');
  assert.doesNotMatch(await t.text('[data-umschlag]'), /1\.500\.000/, 'nach dem Neuladen ist der Umschlag wieder zu');
  assert.equal(await t.gibtEs('[data-aktion="umschlag-oeffnen"]'), true);
  await t.klick('[data-aktion="umschlag-neu"]');
  await t.warteAuf('[data-eingabe="umschlag-betrag"]');
  await schmal(t, 'freiheit');
  // Keine andere Seite nennt die Zahl.
  for (const route of ['bankblatt', 'kurzprofil', 'uebergabemappe', 'cockpit']) {
    await t.oeffne(`/demo#/${route}`);
    assert.doesNotMatch(await t.text('main'), /1\.190\.000|Freiheitszahl/, route);
  }
}

async function brief(t) {
  await t.leereSpeicher();
  await t.oeffne('/demo#/brief');
  await t.warteAuf('[data-brief]');
  assert.equal(await t.js('document.title'), 'Brief an den Nachfolger · Meisterwerk');
  assert.equal(await t.text('[data-gliederung] a[href="#/brief"]'), 'Brief an den Nachfolger');
  assert.match(await t.text('main h1'), /3 von 5 Absätzen/);
  assert.equal(await t.js(`document.querySelectorAll('[data-brief] [data-brief-absatz]').length`), 3);
  assert.equal(await t.js(`[...document.querySelectorAll('[data-brief-felder] textarea')].length`), 5);
  assert.equal(await t.js(`[...document.querySelectorAll('[data-brief-felder] textarea')].every(f => f.labels.length === 1 && f.maxLength === 600)`), true);
  // Schreiben steht sofort im Brief; das Feld behält Fokus und Text.
  await t.tippe('[data-eingabe="brief-b_fehler"]', 'Ich hätte früher Aufgaben abgegeben.');
  await t.warteBis(`/4 von 5 Absätzen/.test(document.querySelector('main h1').textContent)`);
  assert.match(await t.text('[data-brief]'), /Ich hätte früher Aufgaben abgegeben\./);
  assert.equal(await t.js(`document.activeElement.dataset.eingabe`), 'brief-b_fehler');
  assert.match(await t.text('[data-feld="b_fehler"] [data-zeichen]'), /36 von 600/);
  assert.equal(await t.gibtEs('[data-aktion="drucken"]'), true);
  await imDruck(t, '[data-brief]', ['[data-brief-felder]', '.seitenkopf', '.knopfzeile', '.merksatz']);
  await t.oeffne('/demo#/brief');
  assert.equal(await t.js(`document.querySelector('[data-eingabe="brief-b_fehler"]').value`), 'Ich hätte früher Aufgaben abgegeben.');
  await schmal(t, 'brief');
}

async function rahmen(t) {
  await t.leereSpeicher();
  // Der Tipp im Fragebogen führt hierher.
  await t.oeffne('/demo#/teamfragen');
  await t.klick('[data-auswertung] [data-tipp] a[href="#/rahmen"]');
  await t.warteBis(`location.hash === '#/rahmen' && !!document.querySelector('[data-rahmen]')`);
  assert.equal(await t.js('document.title'), 'Entscheidungsrahmen · Meisterwerk');
  assert.equal(await t.text('[data-gliederung] a[href="#/rahmen"]'), 'Entscheidungsrahmen');
  assert.match(await t.text('main h1'), /2 von 6 Entscheidungen trifft Ihr Team ohne Sie/);
  assert.equal(await t.js(`document.querySelectorAll('[data-rahmen] [data-rahmen-zeile]').length`), 6);
  assert.doesNotMatch(await t.text('[data-rahmen]'), /verkauf|käufer|exit|preis|übergabe/i);
  assert.match(await t.text('[data-rahmen-zeile="r_bestellung"]'), /Projektleitung/);
  assert.match(await t.text('[data-rahmen-zeile="r_bestellung"]'), /bis 2\.000/);
  assert.match(await t.text('[data-rahmen-zeile="r_angebot"]'), /Chef/);
  assert.equal(await t.js(`[...document.querySelectorAll('[data-rahmen-felder] input')].every(f => f.labels.length === 1)`), true);
  assert.equal(await t.js(`document.querySelector('[data-eingabe="rahmen-betrag-r_bestellung"]').value`), '2.000');
  // Erst Person und Betrag zusammen machen eine Regel.
  await t.tippe('[data-eingabe="rahmen-wer-r_angebot"]', 'Serviceleitung');
  await t.warteBis(`/Betrag/.test(document.querySelector('[data-entscheidung="r_angebot"] [data-rahmen-hinweis]').textContent)`);
  assert.match(await t.text('main h1'), /2 von 6/);
  await t.tippe('[data-eingabe="rahmen-betrag-r_angebot"]', '5000');
  await t.warteBis(`/3 von 6/.test(document.querySelector('main h1').textContent)`);
  assert.equal(await t.js(`document.activeElement.dataset.eingabe`), 'rahmen-betrag-r_angebot');
  assert.match(await t.text('[data-rahmen-zeile="r_angebot"]'), /Serviceleitung/);
  assert.match(await t.text('[data-rahmen-zeile="r_angebot"]'), /bis 5\.000/);
  assert.equal(await t.text('[data-entscheidung="r_angebot"] [data-rahmen-hinweis]'), '');
  await imDruck(t, '[data-rahmen]', ['[data-rahmen-felder]', '.seitenkopf', '.knopfzeile']);
  await t.oeffne('/demo#/rahmen');
  assert.match(await t.text('main h1'), /3 von 6/);
  assert.equal(await t.js(`document.querySelector('[data-eingabe="rahmen-wer-r_angebot"]').value`), 'Serviceleitung');
  await schmal(t, 'rahmen');
}

async function wunschkaeufer(t) {
  await t.leereSpeicher();
  await t.oeffne('/demo#/wunschkaeufer');
  await t.warteAuf('[data-steckbrief]');
  assert.equal(await t.js('document.title'), 'Wunschkäufer · Meisterwerk');
  assert.equal(await t.text('[data-gliederung] a[href="#/wunschkaeufer"]'), 'Wunschkäufer');
  assert.match(await t.text('main h1'), /Ihr Steckbrief ist vollständig/);
  assert.match(await t.text('main'), /sieht nur der Inhaber/);
  assert.equal(await t.js(`document.querySelectorAll('[data-wunsch-felder] fieldset[data-wunsch-frage]').length`), 3);
  assert.equal(await t.js(`[...document.querySelectorAll('[data-wunsch-felder] input, [data-wunsch-felder] textarea')].every(f => f.labels.length === 1)`), true);
  assert.match(await t.text('[data-steckbrief]'), /Ein anderes Unternehmen/);
  assert.equal(await t.js(`document.querySelectorAll('[data-steckbrief] [data-folge]').length`), 3);
  // Eine andere Antwort ändert Steckbrief und Folge; die Auswahl bleibt bedienbar.
  await t.js(`document.querySelector('[data-wunsch-frage="w_wer"] input[value="team"]').focus()`);
  await t.klick('[data-wunsch-frage="w_wer"] input[value="team"]');
  await t.warteBis(`/Jemand aus dem Team/.test(document.querySelector('[data-steckbrief]').textContent)`);
  assert.equal(await t.js(`document.activeElement.value`), 'team', 'der Fokus bleibt in der Auswahl');
  assert.equal(await t.gibtEs('[data-folge="w_wer"] a[href="#/rahmen"]'), true);
  await t.tippe('[data-eingabe="wunsch-nicht"]', 'Kein Wettbewerber aus der Region');
  await t.warteBis(`/Kein Wettbewerber aus der Region/.test(document.querySelector('[data-steckbrief]').textContent)`);
  assert.equal(await t.gibtEs('[data-aktion="drucken"]'), true);
  await imDruck(t, '[data-steckbrief]', ['[data-wunsch-felder]', '.seitenkopf', '.knopfzeile', '.merksatz', '[data-steckbrief] a']);
  await t.oeffne('/demo#/wunschkaeufer');
  assert.equal(await t.js(`document.querySelector('[data-wunsch-frage="w_wer"] input:checked').value`), 'team');
  await schmal(t, 'wunschkaeufer');
  // Mit eigenen Zahlen beginnt die Seite leer und sagt, was zu tun ist.
  await t.leereSpeicher();
}

async function vertragsrechner(t) {
  await t.leereSpeicher();
  // Vom Werkzeug in Schritt 3 führt ein Weg zum Rechner.
  await t.oeffne('/demo#/schritt/3');
  await t.klick('a[href="#/vertragsrechner"]');
  await t.warteBis(`location.hash === '#/vertragsrechner' && !!document.querySelector('[data-vertragsrechner]')`);
  assert.equal(await t.js('document.title'), 'Vertrags-Rechner · Meisterwerk');
  assert.equal(await t.text('[data-gliederung] a[href="#/vertragsrechner"]'), 'Vertrags-Rechner');
  assert.match(await t.text('main h1'), /16 Verträge/);
  assert.match(await t.text('[data-rechenweg]'), /2\.232\.000/);
  assert.match(await t.text('[data-takt]'), /rund 7 neue Verträge im Jahr/);
  assert.equal(await t.js(`[...document.querySelectorAll('[data-vertragsrechner] input')].every(f => f.labels.length === 1)`), true);
  assert.equal(await t.js(`document.querySelector('[data-eingabe="vertrag-anteil"]').value`), '14');
  await t.tippe('[data-eingabe="vertrag-wert"]', '200.000');
  await t.warteBis(`/12 Verträge/.test(document.querySelector('main h1').textContent)`);
  assert.equal(await t.js(`document.activeElement.dataset.eingabe`), 'vertrag-wert');
  await t.tippe('[data-eingabe="vertrag-anteil"]', '150');
  await t.verlasse('[data-eingabe="vertrag-anteil"]');
  assert.equal(await t.js(`document.querySelector('[data-eingabe="vertrag-anteil"]').getAttribute('aria-invalid')`), 'true');
  assert.match(await t.text('main h1'), /Wie viele Verträge fehlen/);
  await t.tippe('[data-eingabe="vertrag-anteil"]', '60');
  await t.verlasse('[data-eingabe="vertrag-anteil"]');
  await t.warteBis(`/Ziel ist erreicht/.test(document.querySelector('main h1').textContent)`);
  assert.equal(await t.gibtEs('[data-vertragsrechner] a[href="#/schritt/3"]'), true);
  await t.oeffne('/demo#/vertragsrechner');
  assert.equal(await t.js(`document.querySelector('[data-eingabe="vertrag-anteil"]').value`), '60');
  await schmal(t, 'vertragsrechner');
  // Der Käufer sieht Schritt 3, aber keinen Weg zum Rechner.
  await t.oeffne('/demo#/schritt/3', 1280);
  await t.klick('[data-sicht="kaeufer"]');
  await t.warteBis(`document.querySelector('[data-sicht="kaeufer"] input').checked`);
  await t.oeffne('/demo#/schritt/3', 1280);
  await t.warteAuf('[data-wert="vertragsanteil"]');
  assert.equal(await t.js(`document.querySelector('[data-sicht="kaeufer"] input').checked`), true, 'die Käufer-Sicht ist an');
  assert.equal(await t.gibtEs('a[href="#/vertragsrechner"]'), false, 'kein Weg zum Rechner für den Käufer');
  await t.leereSpeicher();
}

async function aushang(t) {
  await t.leereSpeicher();
  await t.oeffne('/demo#/aushang');
  await t.warteAuf('[data-aushang]');
  assert.equal(await t.js('document.title'), 'Aushang fürs Team · Meisterwerk');
  assert.equal(await t.text('[data-gliederung] a[href="#/aushang"]'), 'Aushang fürs Team');
  assert.match(await t.text('main h1'), /4 Aufgaben hängen am Brett/);
  assert.equal(await t.js(`document.querySelectorAll('[data-aushang] [data-aushang-zeile]').length`), 4);
  assert.match(await t.text('[data-aushang-zeile="d4_kennzahlen"]'), /Kennzahlen-Übersicht auf einer Seite/);
  assert.match(await t.text('[data-aushang-zeile="d4_kennzahlen"]'), /Buchhaltung/);
  assert.doesNotMatch(await t.text('[data-aushang]'), /verkauf|käufer|exit|übergabe|nachfolg|punkt|score/i);
  assert.match(await t.text('[data-aushang-hinweis]'), /15 Aufgaben .* noch niemanden/);
  assert.equal(await t.gibtEs('[data-aktion="drucken"]'), true);
  await imDruck(t, '[data-aushang]', ['.seitenkopf', '.knopfzeile', '[data-aushang-hinweis]']);
  // Eine neu verteilte Aufgabe steht danach am Brett.
  await t.klick('[data-aushang-hinweis] a[href="#/aktionsplan"]');
  await t.warteAuf('[data-aufgabe-wer="i1_stellvertretung"]');
  assert.equal(await t.gibtEs('main a[href="#/aushang"]'), true, 'der Aktionsplan führt zum Aushang');
  await t.js(`(() => { const f = document.querySelector('[data-aufgabe-wer="i1_stellvertretung"]'); f.value = 'kl'; f.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await t.oeffne('/demo#/aushang');
  await t.warteAuf('[data-aushang-zeile="i1_stellvertretung"]');
  assert.match(await t.text('main h1'), /5 Aufgaben hängen am Brett/);
  await schmal(t, 'aushang');
  await t.leereSpeicher();
}

// Das Cockpit führt zu den Werkzeugen: je Werkzeug ein Stand, kein Betrag.
async function cockpitkarte(t) {
  await t.leereSpeicher();
  await t.oeffne('/demo#/cockpit');
  await t.warteAuf('[data-werkzeuge] a');
  const karte = '[data-werkzeuge]';
  assert.deepEqual(await t.js(`[...document.querySelectorAll('${karte} a')].map(a => a.getAttribute('href'))`), ['#/notfall', '#/rahmen', '#/vertragsrechner', '#/brief']);
  const text = await t.text(karte);
  assert.match(text, /Notfallkoffer\s*\d+ von \d+ Dingen liegen bereit\./);
  assert.match(text, /Entscheidungsrahmen\s*2 von 6 Entscheidungen trifft Ihr Team ohne Sie\./);
  assert.match(text, /Vertrags-Rechner\s*16 Verträge fehlen bis zum Ziel\./);
  assert.match(text, /Brief an den Nachfolger\s*3 von 5 Absätzen sind geschrieben\./);
  // Auf dem Cockpit steht kein Betrag; die Freiheitszahl kommt dort nicht vor.
  assert.equal(/€/.test(text), false, text);
  // Der Stand folgt den Eingaben.
  await t.klick(`${karte} a[href="#/brief"]`);
  await t.warteAuf('[data-brief]');
  await t.tippe('[data-eingabe="brief-b_fehler"]', 'Ich hätte früher Aufgaben abgegeben.');
  await t.warteBis(`/4 von 5 Absätzen/.test(document.querySelector('main h1').textContent)`);
  await t.ausMenue('cockpit');
  await t.warteAuf(karte);
  assert.match(await t.text(karte), /4 von 5 Absätzen sind geschrieben\./);
  // Auf dem Handy passt die Karte ohne seitliches Scrollen.
  await t.oeffne('/demo#/cockpit', 390);
  await t.warteAuf(karte);
  assert.equal(await t.js('document.documentElement.scrollWidth <= window.innerWidth'), true);
  // Auf schmalen Geräten kommt zuerst, was diese Woche ansteht, dann die Werkzeuge.
  const oben = sel => t.js(`Math.round(document.querySelector('${sel}').getBoundingClientRect().top + scrollY)`);
  assert.ok(await oben('[data-woche]') < await oben(karte), 'Diese Woche steht vor den Werkzeugen');
  assert.ok(await oben('[data-alltag]') < await oben(karte), 'Im Alltag steht vor den Werkzeugen');
  assert.ok(await oben(karte) < await oben('[data-ohne-verkauf]'), 'die Werkzeuge stehen vor dem Schluss');
  assert.equal(await t.text('#werkzeuge-titel'), 'Ihre Werkzeuge');
  assert.ok(await t.js(`Math.min(...[...document.querySelectorAll('${karte} a')].map(a => a.getBoundingClientRect().height)) >= 44`));
}

export async function pruefe(t) {
  await notfallkoffer(t);
  await lebenDanach(t);
  await kurzprofil(t);
  await teamfragen(t);
  await freiheit(t);
  await brief(t);
  await rahmen(t);
  await wunschkaeufer(t);
  await vertragsrechner(t);
  await aushang(t);
  await cockpitkarte(t);
}
