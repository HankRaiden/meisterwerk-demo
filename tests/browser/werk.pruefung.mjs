// Runde 2: Werkzeuge für Inhaber und Betrieb.
import assert from 'node:assert/strict';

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
  await schmal(t, 'kurzprofil');
}

export async function pruefe(t) {
  await notfallkoffer(t);
  await lebenDanach(t);
  await kurzprofil(t);
}
