// Die Funktionen für den Alltag: Ausfall-Test und Notfallblatt, Aufgaben, Verlauf, Unterlagen und mehr.
import assert from 'node:assert/strict';

const waehle = (selektor, wert) => `(() => { const s = document.querySelector(${JSON.stringify(selektor)}); s.value = ${JSON.stringify(wert)}; s.dispatchEvent(new Event('change', { bubbles: true })); })()`;

// Das Cockpit führt zu den Werkzeugen des Alltags und nennt je eine Zahl.
async function cockpitBlock(t) {
  await t.oeffne('/demo#/cockpit');
  await t.klick('[data-aktion="tour-beenden"]');
  assert.deepEqual(await t.js(`[...document.querySelectorAll('[data-alltag] a')].map(a => a.getAttribute('href'))`), ['#/ausfall', '#/aktionsplan', '#/verlauf', '#/unterlagen']);
  assert.match(await t.text('[data-alltag] a[href="#/unterlagen"]'), /9 von 20 Unterlagen/);
  assert.match(await t.text('[data-alltag] a[href="#/ausfall"]'), /6 von 10/);
  assert.match(await t.text('[data-alltag] a[href="#/aktionsplan"]'), /4 von 19 Maßnahmen verteilt, 1 überfällig/);
  assert.match(await t.text('[data-alltag] a[href="#/verlauf"]'), /noch nicht festgehalten/);
  for (const breite of [390, 1280]) {
    await t.oeffne('/demo#/cockpit', breite);
    assert.ok(await t.js(`[...document.querySelectorAll('[data-alltag] a')].every(a => a.getBoundingClientRect().height >= 44)`), `Tippflächen bei ${breite}`);
  }
}

async function ausfallTest(t) {
  await t.oeffne('/demo#/cockpit');
  assert.equal(await t.text('[data-gliederung] a[href="#/ausfall"]'), 'Ausfall-Test');
  await t.ausMenue('ausfall');
  await t.warteBis(`location.hash === '#/ausfall' && !!document.querySelector('[data-notfallblatt]')`);
  assert.equal(await t.js('document.title'), 'Ausfall-Test · Meisterwerk');
  assert.match(await t.text('h1'), /6 von 10/);
  assert.equal(await t.js(`document.querySelectorAll('[data-still]').length`), 6);
  assert.equal(await t.js(`document.querySelectorAll('[data-weiter]').length`), 4);
  assert.match(await t.text('[data-weiter="projekte"]'), /Projektleitung/);

  // Das Notfallblatt nennt je Aufgabe, wer übernimmt, und benennt Lücken als offen.
  assert.equal(await t.js(`document.querySelectorAll('[data-notfallblatt] [data-blatt-zeile]').length`), 10);
  assert.match(await t.text('[data-notfallblatt]'), /Beispiel GmbH/);
  assert.equal(await t.js(`document.querySelectorAll('[data-notfallblatt] [data-blatt-zeile][data-offen]').length`), 6);
  assert.match(await t.text('[data-notfallblatt]'), /ersetzt keine Vollmacht/);
  assert.equal(await t.gibtEs('[data-aktion="drucken"]'), true);

  // Eine zweite Person eintragen: Der Bereich steht nicht mehr still, überall.
  await t.klick('[data-still="angebote"] [data-aktion="zweite-person"]');
  await t.warteBis(`/5 von 10/.test(document.querySelector('h1').textContent)`);
  assert.equal(await t.js(`document.querySelectorAll('[data-notfallblatt] [data-blatt-zeile][data-offen]').length`), 5);

  // Jede Person lässt sich prüfen.
  await t.js(waehle('[data-eingabe="ausfall-wer"]', 'bu'));
  await t.warteBis(`/1 von 10/.test(document.querySelector('h1').textContent)`);
  assert.match(await t.text('[data-still="lohn"]'), /Lohnabrechnung/);
  await t.js(waehle('[data-eingabe="ausfall-wer"]', 'pl'));
  await t.warteBis(`/läuft alles weiter/.test(document.querySelector('h1').textContent)`);
  assert.equal(await t.js(`document.querySelectorAll('[data-still]').length`), 0);

  // Handy: erreichbar über die Reiter unter „Cockpit“, nichts ragt hinaus.
  await t.oeffne('/demo#/ausfall', 390);
  assert.equal(await t.js('document.documentElement.scrollWidth <= innerWidth'), true);
  assert.match(await t.text('.fussleiste [aria-current="true"]'), /Cockpit/);
  assert.deepEqual(await t.js(`[...document.querySelectorAll('.unterleiste a')].map(a => a.getAttribute('href')).slice(0, 2)`), ['#/cockpit', '#/ausfall']);

  // Team und Käufer sehen den Test nicht.
  await t.oeffne('/demo#/cockpit');
  await t.klick('[data-sicht="team"]');
  await t.warteBis(`location.hash === '#/heute'`);
  assert.equal(await t.gibtEs('[data-gliederung] a[href="#/ausfall"]'), false);
  await t.klick('[data-sicht="inhaber"]');
  await t.warteBis(`location.hash === '#/cockpit'`);
}

async function aufgaben(t) {
  await t.oeffne('/demo#/aktionsplan');
  assert.match(await t.text('[data-aufgabenstand]'), /4 von 19 Maßnahmen verteilt/);
  assert.match(await t.text('[data-aufgabenstand]'), /1 überfällig/);
  assert.equal(await t.js(`document.querySelector('[data-aufgabe-wer="d4_kennzahlen"]').value`), 'bu');
  assert.match(await t.text('[data-eintrag="d4_kennzahlen"] [data-aufgabe-stand]'), /überfällig/);

  // Verteilen: wer und bis wann. Der Stand zählt mit und bleibt gespeichert.
  await t.js(waehle('[data-aufgabe-wer="i1_stellvertretung"]', 'kl'));
  await t.warteBis(`/5 von 19/.test(document.querySelector('[data-aufgabenstand]').textContent)`);
  const monat = await t.js(`document.querySelector('[data-aufgabe-bis="i1_stellvertretung"]').options[2].value`);
  await t.js(waehle('[data-aufgabe-bis="i1_stellvertretung"]', monat));
  await t.oeffne('/demo#/aktionsplan');
  assert.equal(await t.js(`document.querySelector('[data-aufgabe-wer="i1_stellvertretung"]').value`), 'kl');
  assert.equal(await t.js(`document.querySelector('[data-aufgabe-bis="i1_stellvertretung"]').value`), monat);
  for (const feld of ['wer', 'bis']) {
    assert.ok(await t.js(`[...document.querySelectorAll('[data-aufgabe-${feld}]')].every(s => s.labels.length === 1 || s.getAttribute('aria-label'))`), `Beschriftung ${feld}`);
  }

  // Das Team sieht seine Aufgaben, ohne Punkte und ohne ein Wort vom Verkauf, und meldet sie erledigt.
  await t.klick('[data-sicht="team"]');
  await t.warteBis(`location.hash === '#/heute'`);
  assert.equal(await t.js(`document.querySelectorAll('[data-heute-aufgabe]').length`), 2);
  assert.match(await t.text('[data-heute-aufgabe="d4_kennzahlen"]'), /Kennzahlen-Übersicht/);
  assert.match(await t.text('[data-heute-aufgabe="d4_kennzahlen"]'), /überfällig/);
  assert.doesNotMatch(await t.text('[data-heute-aufgaben]'), /Punkt|verkauf|käufer|exit|preis/i);
  await t.klick('[data-heute-aufgabe="d4_kennzahlen"] [data-aktion="aufgabe-erledigt"]');
  await t.warteBis(`document.querySelectorAll('[data-heute-aufgabe]').length === 1`);

  // Beim Inhaber ist die Maßnahme abgehakt, und nichts ist mehr überfällig.
  await t.klick('[data-sicht="inhaber"]');
  await t.warteBis(`location.hash === '#/cockpit'`);
  await t.oeffne('/demo#/aktionsplan');
  assert.equal(await t.js(`document.querySelector('input[data-massnahme="d4_kennzahlen"]').checked`), true);
  assert.doesNotMatch(await t.text('[data-aufgabenstand]'), /überfällig/);
  assert.match(await t.text('[data-aufgabenstand]'), /1 erledigt/);
}

async function verlauf(t) {
  await t.oeffne('/demo#/cockpit');
  await t.ausMenue('verlauf');
  await t.warteBis(`location.hash === '#/verlauf' && !!document.querySelector('[data-verlauf]')`);
  assert.equal(await t.js('document.title'), 'Verlauf · Meisterwerk');
  assert.equal(await t.js(`document.querySelectorAll('[data-verlauf-zeile]').length`), 3);
  assert.equal(await t.js(`document.querySelectorAll('[data-verlauf-zeile] [data-kennzeichen="beispiel"]').length`), 3);
  const belegt = Number(await t.text('[data-wert="verlauf-belegt"]'));
  const gesagt = Number(await t.text('[data-wert="verlauf-gesagt"]'));
  assert.ok(belegt > 0 && gesagt >= belegt);

  // Festhalten: eine Zeile mehr, mit dem Stand von heute und der Veränderung zum Vormonat.
  assert.match(await t.text('[data-aktion="stand-festhalten"]'), /festhalten/);
  await t.klick('[data-aktion="stand-festhalten"]');
  await t.warteBis(`document.querySelectorAll('[data-verlauf-zeile]').length === 4`);
  const zeile = await t.text('[data-verlauf-zeile]:last-child');
  assert.match(zeile, new RegExp(`${belegt} belegt`));
  assert.match(zeile, new RegExp(`${gesagt} gesagt`));
  assert.match(zeile, /\+\d/);
  assert.match(await t.text('h1'), /Seit September 2026: \+\d+ belegte Punkte/);
  assert.match(await t.text('[data-wert="verlauf-anzahl"]'), /4/);

  // Derselbe Monat wird erneuert, nicht verdoppelt. Der Stand bleibt nach dem Neuladen.
  assert.match(await t.text('[data-aktion="stand-festhalten"]'), /erneuern/);
  await t.klick('[data-aktion="stand-festhalten"]');
  await t.oeffne('/demo#/verlauf');
  assert.equal(await t.js(`document.querySelectorAll('[data-verlauf-zeile]').length`), 4);

  // Ein eigener Stand lässt sich entfernen, die Stände des Beispiels nicht.
  assert.equal(await t.js(`document.querySelectorAll('[data-aktion="stand-entfernen"]').length`), 1);
  await t.klick('[data-aktion="stand-entfernen"]');
  await t.warteBis(`document.querySelectorAll('[data-verlauf-zeile]').length === 3`);

  await t.oeffne('/demo#/verlauf', 390);
  assert.equal(await t.js('document.documentElement.scrollWidth <= innerWidth'), true);
  // „von 100“ bleibt zusammen und ragt nicht aus seiner Kachel.
  await t.warteAuf('.kennzahl-einheit');
  assert.equal(await t.js(`[...document.querySelectorAll('.kennzahl-einheit')].filter(e => /^von\\s\\d+$/.test(e.textContent)).every(e => e.getBoundingClientRect().height < 2 * parseFloat(getComputedStyle(e).fontSize) && e.getBoundingClientRect().right <= e.closest('.kennzahl').getBoundingClientRect().right)`), true, '„von 100“ bricht um');
  assert.deepEqual(await t.js(`[...document.querySelectorAll('.unterleiste a')].map(a => a.getAttribute('href'))`), ['#/cockpit', '#/ausfall', '#/verlauf', '#/woche']);
}

async function unterlagen(t) {
  await t.oeffne('/demo#/cockpit');
  assert.equal(await t.text('[data-gliederung] a[href="#/unterlagen"]'), 'Unterlagen-Check');
  await t.ausMenue('unterlagen');
  await t.warteBis(`location.hash === '#/unterlagen' && !!document.querySelector('[data-unterlagen]')`);
  assert.equal(await t.js('document.title'), 'Unterlagen-Check · Meisterwerk');
  assert.match(await t.text('h1'), /9 von 20 Unterlagen/);
  assert.equal(await t.js(`document.querySelectorAll('input[data-unterlage]').length`), 20);
  assert.ok(await t.js(`[...document.querySelectorAll('input[data-unterlage]')].every(f => f.labels.length === 1)`));
  assert.equal(await t.js(`document.querySelectorAll('input[data-unterlage]:checked').length`), 9);
  assert.match(await t.text('[data-unterlagen-gruppe="zahlen"] [data-gruppenstand]'), /3 von 4/);
  assert.match(await t.text('[data-wert="unterlagen-anteil"]'), /^45\s%$/);
  // Was bereitliegt, ist abgehakt, aber nicht durchgestrichen: Die Unterlage ist da, nicht erledigt.
  assert.equal(await t.js(`getComputedStyle(document.querySelector('input[data-unterlage="bwa"]').closest('label').querySelector('.wahl-text')).textDecorationLine`), 'none');

  // Abhaken zählt sofort mit, je Gruppe und gesamt, und bleibt gespeichert.
  await t.klick('label:has(input[data-unterlage="steuer"])');
  await t.warteBis(`/10 von 20/.test(document.querySelector('h1').textContent)`);
  assert.match(await t.text('[data-unterlagen-gruppe="zahlen"] [data-gruppenstand]'), /4 von 4/);
  assert.match(await t.text('[data-wert="unterlagen-fehlen"]'), /10/);
  await t.oeffne('/demo#/unterlagen');
  assert.equal(await t.js(`document.querySelector('input[data-unterlage="steuer"]').checked`), true);
  await t.klick('label:has(input[data-unterlage="steuer"])');
  await t.warteBis(`/9 von 20/.test(document.querySelector('h1').textContent)`);
  assert.match(await t.text('main'), /kein Rechtsrat/);
  assert.equal(await t.gibtEs('[data-aktion="drucken"]'), true);

  await t.oeffne('/demo#/unterlagen', 390);
  assert.equal(await t.js('document.documentElement.scrollWidth <= innerWidth'), true);
  assert.match(await t.text('.fussleiste [aria-current="true"]'), /Übergabe/);

  // Der Käufer sieht die Liste nicht.
  await t.oeffne('/demo#/cockpit');
  await t.klick('[data-sicht="kaeufer"]');
  await t.warteBis(`location.hash === '#/uebergabemappe'`);
  assert.equal(await t.gibtEs('[data-gliederung] a[href="#/unterlagen"]'), false);
  await t.klick('[data-sicht="inhaber"]');
  await t.warteBis(`location.hash === '#/cockpit'`);
}

async function bankblatt(t) {
  await t.oeffne('/demo#/cockpit');
  assert.equal(await t.text('[data-gliederung] a[href="#/bankblatt"]'), 'Blatt für die Bank');
  await t.ausMenue('bankblatt');
  await t.warteBis(`location.hash === '#/bankblatt' && !!document.querySelector('[data-bankblatt]')`);
  assert.equal(await t.js('document.title'), 'Blatt für die Bank · Meisterwerk');
  const blatt = await t.text('[data-bankblatt]');
  assert.match(blatt, /Beispiel GmbH · Dezember 2026/);
  assert.match(blatt, /\d+ von 100 Punkten sind belegt/);
  assert.equal(await t.js(`document.querySelectorAll('[data-bankblatt] [data-blatt-schritt]').length`), 5);
  assert.match(await t.text('[data-blatt-schritt="5"]'), /Positionierung/);
  assert.match(blatt, /Wissen bei einer Person/);
  assert.equal(await t.js(`document.querySelectorAll('[data-bankblatt] [data-blatt-massnahme]').length`), 3);
  assert.match(blatt, /Juni 2029/);
  assert.match(blatt, /von 20 liegen bereit/);
  assert.match(blatt, /Keine Bewertung/);
  assert.doesNotMatch(blatt, /€|Euro/);
  assert.equal(await t.gibtEs('[data-aktion="drucken"]'), true);
  // Das Blatt steht als Blatt da: schwarzer Rand, nichts ragt hinaus, auch am Handy.
  for (const breite of [390, 768, 1280]) {
    await t.oeffne('/demo#/bankblatt', breite);
    assert.equal(await t.js('document.documentElement.scrollWidth <= innerWidth'), true, `Überlauf bei ${breite}`);
    assert.ok(await t.js(`(() => { const b = document.querySelector('[data-bankblatt]').getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth; })()`));
  }
  await t.oeffne('/demo#/cockpit');
  await t.klick('[data-sicht="kaeufer"]');
  await t.warteBis(`location.hash === '#/uebergabemappe'`);
  assert.equal(await t.gibtEs('[data-gliederung] a[href="#/bankblatt"]'), false);
  await t.klick('[data-sicht="inhaber"]');
  await t.warteBis(`location.hash === '#/cockpit'`);
}

async function meineWoche(t) {
  await t.leereSpeicher();
  await t.oeffne('/demo#/cockpit');
  // Vom Cockpit aus: Der Rahmen „Auch ohne Verkauf“ führt zur Woche.
  assert.equal(await t.gibtEs('[data-ohne-verkauf] a[href="#/woche"]'), true);
  assert.equal(await t.text('[data-gliederung] a[href="#/woche"]'), 'Meine Woche');
  await t.ausMenue('woche');
  await t.warteBis(`location.hash === '#/woche' && !!document.querySelector('[data-stundenplan]')`);
  assert.equal(await t.js('document.title'), 'Meine Woche · Meisterwerk');
  assert.match(await t.text('h1'), /16,5 Stunden pro Woche zurück/);
  assert.match(await t.text('[data-wert="woche-heute"]'), /^52$/);
  assert.match(await t.text('[data-wert="woche-plan"]'), /^35,5$/);
  assert.match(await t.text('[data-wert="woche-jahr"]'), /^760$/);
  assert.equal(await t.js(`document.querySelectorAll('[data-stunden-zeile]').length`), 13);
  assert.match(await t.text('[data-stunden-zeile="i1_stellvertretung"]'), /2 Std\. pro Woche/);
  assert.match(await t.text('[data-stunden-zeile="p1_top5_checklisten"]'), /Projektleitung, bis Januar 2027/);
  assert.equal(await t.gibtEs('[data-eingabe="woche-stunden"]'), false);
  assert.match(await t.text('main'), /Annahmen, keine Messung/);

  // Eine erledigte Maßnahme zählt sofort als zurückgewonnen.
  // Der Knopf sagt, was er tut, und sieht aus wie ein Knopf (mit Rand), nicht wie ein Status.
  assert.equal(await t.text('[data-stunden-zeile="i1_stellvertretung"] [data-aktion="stunden-erledigt"]'), 'Abhaken');
  assert.notEqual(await t.js(`getComputedStyle(document.querySelector('[data-aktion="stunden-erledigt"]')).borderTopColor`), 'rgba(0, 0, 0, 0)');
  await t.js(`document.querySelector('[data-stunden-zeile="i1_stellvertretung"] [data-aktion="stunden-erledigt"]').focus()`);
  await t.klick('[data-stunden-zeile="i1_stellvertretung"] [data-aktion="stunden-erledigt"]');
  await t.warteBis(`document.querySelector('[data-wert="woche-heute"]').textContent === '50'`);
  assert.match(await t.text('[data-stunden-zeile="i1_stellvertretung"]'), /zurückgewonnen/);
  assert.match(await t.text('[data-zusatz="woche-heute"]'), /52/);
  assert.equal(await t.js(`document.activeElement?.closest('[data-stunden-zeile]')?.dataset.stundenZeile`), 'i1_stellvertretung');

  // Am Handy: Reiter neben dem Cockpit, nichts läuft über.
  await t.oeffne('/demo#/woche', 390);
  assert.equal(await t.js('document.documentElement.scrollWidth <= innerWidth'), true);
  assert.match(await t.text('.unterleiste [aria-current="page"]'), /Meine Woche/);
  assert.match(await t.text('.fussleiste [aria-current="true"]'), /Cockpit/);
  // Die Einheiten bleiben in ihrer Kachel und stehen in einer Zeile neben der Zahl.
  assert.ok(await t.js(`[...document.querySelectorAll('.kennzahl')].every(k => { const r = k.getBoundingClientRect(); const e = k.querySelector('.kennzahl-einheit').getBoundingClientRect(); return e.right <= r.right && e.height < 30; })`), 'Einheit ragt aus der Kachel');

  // Mit eigenen Zahlen: Die eigenen Stunden trägt der Inhaber selbst ein.
  await t.js(`(() => { const z = JSON.parse(localStorage.getItem('mw:zustand:v1')); z.modus = 'eigen';
    z.eigen = { messwerte: { prozess_dokumentation: 50 }, kaeuferbrille: {}, wunschtermin: null, jahresergebnis: null, faktor: null };
    localStorage.setItem('mw:zustand:v1', JSON.stringify(z)); })()`);
  await t.oeffne('/demo#/woche');
  assert.equal(await t.js(`document.querySelector('[data-eingabe="woche-stunden"]').labels.length`), 1);
  assert.equal(await t.text('[data-wert="woche-heute"]'), '–');
  assert.doesNotMatch(await t.text('main'), /\b(null|undefined|NaN)\b/);
  await t.tippe('[data-eingabe="woche-stunden"]', '60');
  await t.verlasse('[data-eingabe="woche-stunden"]');
  await t.warteBis(`document.querySelector('[data-wert="woche-heute"]').textContent === '60'`);
  assert.match(await t.text('[data-wert="woche-plan"]'), /^\d+(,5)?$/);
  // Unsinn wird gemeldet, nicht gerechnet.
  await t.js(`(() => { const f = document.querySelector('[data-eingabe="woche-stunden"]'); f.value = ''; })()`);
  await t.tippe('[data-eingabe="woche-stunden"]', '400');
  await t.verlasse('[data-eingabe="woche-stunden"]');
  await t.warteBis(`!document.querySelector('[data-woche-fehler]').hidden`);
  assert.match(await t.text('[data-woche-fehler]'), /zwischen 1 und 100/);
  assert.equal(await t.text('[data-wert="woche-heute"]'), '60');
  await t.leereSpeicher();
}

async function sichern(t) {
  await t.leereSpeicher();
  await t.oeffne('/demo#/aktionsplan');
  await t.klick('label:has(input[data-massnahme="k1_ein_satz"])');
  await t.ausMenue('sichern');
  await t.warteBis(`location.hash === '#/sichern' && !!document.querySelector('[data-sicherung]')`);
  assert.equal(await t.js('document.title'), 'Sichern und laden · Meisterwerk');
  assert.match(await t.text('[data-sicherung-inhalt]'), /1 erledigte Maßnahme/);
  assert.match(await t.text('main'), /nur in diesem Browser/);
  // Nur was da ist, steht in der Liste: keine Zeilen mit einer Null.
  assert.doesNotMatch(await t.text('[data-sicherung-inhalt]'), /(^|\D)0 /);

  // Sichern: Der Klick erzeugt eine Datei mit dem Stand. Die Prüfung fängt sie ab, statt sie herunterzuladen.
  await t.cdp('Page.setDownloadBehavior', { behavior: 'deny' });
  await t.js(`(() => { window.__datei = null; const alt = URL.createObjectURL; URL.createObjectURL = b => { window.__datei = b; return alt.call(URL, b); }; })()`);
  await t.klick('[data-aktion="stand-sichern"]');
  await t.warteBis('!!window.__datei');
  const text = await t.js('window.__datei.text()');
  const paket = JSON.parse(text);
  assert.equal(paket.art, 'meisterwerk-stand');
  assert.deepEqual(paket.zustand.erledigt.beispiel, ['k1_ein_satz']);
  assert.match(await t.js(`document.querySelector('[data-sicherung-link]').getAttribute('download')`), /^meisterwerk-stand-\d{4}-\d{2}-\d{2}\.json$/);
  assert.match(await t.text('[data-meldung]'), /gesichert/);

  // Laden: erst zeigen, was in der Datei steckt, dann nach einem zweiten Klick ersetzen.
  const lade = inhalt => t.js(`(() => { const f = document.querySelector('[data-eingabe="stand-datei"]'); const dt = new DataTransfer();
    dt.items.add(new File([${JSON.stringify(inhalt)}], 'stand.json', { type: 'application/json' })); f.files = dt.files;
    f.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  assert.equal(await t.js(`document.querySelector('[data-eingabe="stand-datei"]').labels.length`), 1);
  await lade('das ist kein Stand');
  await t.warteBis(`!document.querySelector('[data-sicherung-fehler]').hidden`);
  assert.match(await t.text('[data-sicherung-fehler]'), /keine Meisterwerk-Datei|nicht lesen/);
  assert.equal(await t.gibtEs('[data-aktion="stand-laden"]'), false);

  paket.zustand.erledigt.beispiel = ['k1_ein_satz', 'i1_stellvertretung', 'p1_top5_checklisten'];
  paket.erstellt = '2026-11-30';
  await lade(JSON.stringify(paket));
  await t.warteAuf('[data-aktion="stand-laden"]');
  assert.match(await t.text('[data-sicherung-fund]'), /30\.11\.2026/);
  assert.match(await t.text('[data-sicherung-fund]'), /3 erledigte Maßnahmen/);
  assert.match(await t.text('[data-sicherung-fund]'), /ersetzt/);
  // Noch ist nichts ersetzt.
  assert.match(await t.text('[data-sicherung-inhalt]'), /1 erledigte Maßnahme/);
  await t.klick('[data-aktion="stand-laden"]');
  await t.warteBis(`/3 erledigte Maßnahmen/.test(document.querySelector('[data-sicherung-inhalt]').textContent)`);
  assert.match(await t.text('[data-meldung]'), /geladen/);
  await t.oeffne('/demo#/aktionsplan');
  assert.equal(await t.js(`document.querySelector('input[data-massnahme="i1_stellvertretung"]').checked`), true);

  // Abbrechen lässt alles, wie es ist. Am Handy läuft nichts über; Team und Käufer sehen die Seite nicht.
  await t.oeffne('/demo#/sichern', 390);
  paket.zustand.erledigt.beispiel = [];
  await lade(JSON.stringify(paket));
  await t.klick('[data-aktion="stand-verwerfen"]');
  assert.equal(await t.gibtEs('[data-sicherung-fund]'), false);
  assert.match(await t.text('[data-sicherung-inhalt]'), /3 erledigte Maßnahmen/);
  assert.equal(await t.js('document.documentElement.scrollWidth <= innerWidth'), true);
  await t.oeffne('/demo#/cockpit');
  await t.klick('[data-sicht="team"]');
  await t.warteBis(`location.hash === '#/heute'`);
  assert.equal(await t.gibtEs('[data-gliederung] a[href="#/sichern"]'), false);
  await t.klick('[data-sicht="inhaber"]');
  await t.warteBis(`location.hash === '#/cockpit'`);
  await t.leereSpeicher();
}

async function kalender(t) {
  await t.leereSpeicher();
  await t.oeffne('/demo#/fahrplan');
  assert.match(await t.text('[data-kalender]'), /7 Termine/);
  assert.match(await t.text('[data-kalender]'), /4 aus dem Fahrplan/);
  assert.match(await t.text('[data-kalender]'), /3 Aufgaben/);
  assert.match(await t.text('[data-kalender]'), /eine Woche vorher/);
  assert.equal(await t.js(`document.querySelector('[data-eingabe="kalender-diskret"]').checked`), true);
  assert.equal(await t.js(`document.querySelector('[data-eingabe="kalender-diskret"]').labels.length`), 1);
  await t.cdp('Page.setDownloadBehavior', { behavior: 'deny' });
  const fange = `(() => { window.__datei = null; const alt = URL.createObjectURL; URL.createObjectURL = b => { window.__datei = b; return alt.call(URL, b); }; })()`;
  await t.js(fange);
  await t.klick('[data-aktion="kalender"]');
  await t.warteBis('!!window.__datei');
  let text = await t.js('window.__datei.text()');
  assert.equal(await t.js('window.__datei.type'), 'text/calendar;charset=utf-8');
  assert.equal(text.match(/BEGIN:VEVENT/g).length, 7);
  assert.doesNotMatch(text, /Verkauf/);
  assert.equal(await t.js(`document.querySelector('[data-kalender-link]').getAttribute('download')`), 'meisterwerk-termine.ics');
  assert.match(await t.text('[data-meldung]'), /7 Termine/);
  // Ohne Haken stehen die Termine mit vollem Namen in der Datei.
  await t.klick('label:has([data-eingabe="kalender-diskret"])');
  await t.js('window.__datei = null');
  await t.klick('[data-aktion="kalender"]');
  await t.warteBis('!!window.__datei');
  text = await t.js('window.__datei.text()');
  assert.match(text.replace(/\r\n /g, ''), /SUMMARY:Meisterwerk: Verkaufsprozess beginnt/);
  await t.oeffne('/demo#/fahrplan', 390);
  assert.equal(await t.js('document.documentElement.scrollWidth <= innerWidth'), true);
  assert.ok(await t.js(`(() => { const k = document.querySelector('[data-aktion="kalender"]').getBoundingClientRect(); return k.height >= 44; })()`));
}

async function woerter(t) {
  await t.leereSpeicher();
  await t.oeffne('/demo#/exit-score');
  // Der Knopf im Kopf führt von jeder Seite zu den Wörtern.
  assert.match(await t.js(`document.querySelector('.kopf a[href="#/woerter"]').getAttribute('aria-label')`), /Was heißt das/);
  await t.klick('.kopf a[href="#/woerter"]');
  await t.warteBis(`location.hash === '#/woerter' && !!document.querySelector('[data-woerter]')`);
  assert.equal(await t.js('document.title'), 'Was heißt das? · Meisterwerk');
  assert.equal(await t.text('[data-gliederung] a[href="#/woerter"]'), 'Was heißt das?');
  const anzahl = await t.js(`document.querySelectorAll('[data-wort]').length`);
  assert.ok(anzahl >= 16);
  assert.match(await t.text('[data-woerter-stand]'), new RegExp(`${anzahl} Wörter`));
  assert.equal(await t.js(`document.querySelector('[data-eingabe="wort-suche"]').labels.length`), 1);
  // Suchen filtert beim Tippen und sagt, wie viele Wörter bleiben.
  await t.tippe('[data-eingabe="wort-suche"]', 'abschlag');
  await t.warteBis(`document.querySelectorAll('[data-wort]').length < ${anzahl}`);
  assert.equal(await t.js(`document.querySelector('[data-wort]').dataset.wort`), 'abschlag');
  assert.match(await t.text('[data-woerter-stand]'), /Wort|Wörter/);
  assert.equal(await t.js(`document.activeElement.dataset.eingabe`), 'wort-suche', 'das Suchfeld behält den Fokus');
  // Jedes Wort sagt, wo es in der Demo steht.
  assert.match(await t.text('[data-wort="abschlag"] a'), /Preishebel/);
  assert.ok(await t.js(`(() => { const [a, b] = document.querySelector('[data-wort="abschlag"] a').children; return b.getBoundingClientRect().left - a.getBoundingClientRect().right >= 4; })()`), 'Abstand zwischen Frage und Ort');
  await t.klick('[data-wort="abschlag"] a');
  await t.warteBis(`location.hash === '#/preishebel'`);
  // Nichts gefunden: ein klarer Satz und der Weg zum Kontakt.
  await t.oeffne('/demo#/woerter');
  await t.tippe('[data-eingabe="wort-suche"]', 'xyzq');
  await t.warteBis(`document.querySelectorAll('[data-wort]').length === 0`);
  assert.match(await t.text('[data-woerter-leer]'), /Kein Wort gefunden/);
  assert.equal(await t.gibtEs('[data-woerter-leer] a[href="#/kontakt"]'), true);
  await t.klick('[data-aktion="suche-leeren"]');
  await t.warteBis(`document.querySelectorAll('[data-wort]').length === ${anzahl}`);

  await t.oeffne('/demo#/woerter', 390);
  assert.equal(await t.js('document.documentElement.scrollWidth <= innerWidth'), true);
  assert.ok(await t.js(`parseFloat(getComputedStyle(document.querySelector('[data-eingabe="wort-suche"]')).fontSize)`) >= 16);
  // Das Team sieht die Wörter nicht: Dort steht kein Wort vom Verkauf.
  await t.oeffne('/demo#/cockpit');
  await t.klick('[data-sicht="team"]');
  await t.warteBis(`location.hash === '#/heute'`);
  assert.equal(await t.sichtbar('.kopf a[href="#/woerter"]'), false);
  assert.equal(await t.gibtEs('[data-gliederung] a[href="#/woerter"]'), false);
  await t.klick('[data-sicht="inhaber"]');
  await t.warteBis(`location.hash === '#/cockpit'`);
}

export async function pruefe(t) {
  await cockpitBlock(t);
  await ausfallTest(t);
  await aufgaben(t);
  await verlauf(t);
  await unterlagen(t);
  await bankblatt(t);
  await meineWoche(t);
  await sichern(t);
  await kalender(t);
  await woerter(t);
}
