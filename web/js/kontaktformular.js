// Kontaktformular: ein Baustein für Landingpage und Demo. Prüft beim
// Verlassen eines Felds und beim Absenden, sendet einmal, bestätigt im selben
// Bildschirm und nennt bei einem Fehler die E-Mail-Adresse als Ausweg.
import { h } from './dom.js';
import { pruefeKontakt } from './pruefung.js';
import { verbindung, geraetetyp } from './verbindung.js';
import { KONTAKT_EMAIL } from './konfig.js';

const FELDER = [
  { name: 'name', titel: 'Name', art: 'text', auto: 'name', pflicht: true },
  { name: 'email', titel: 'E-Mail-Adresse', art: 'email', auto: 'email', pflicht: true, modus: 'email' },
  { name: 'unternehmen', titel: 'Unternehmen', art: 'text', auto: 'organization' },
  { name: 'telefon', titel: 'Telefon', art: 'tel', auto: 'tel', modus: 'tel' },
  { name: 'branche', titel: 'Branche', art: 'text', auto: 'off' },
];
let nummer = 0;

export function kontaktformular({ herkunft, ergebnis = () => null, sende = daten => verbindung.sendeKontakt(daten) }) {
  const kennung = `kontakt-${++nummer}`;
  const eingaben = {};
  const meldungen = {};

  const feld = f => {
    eingaben[f.name] = h('input', { class: 'input', id: `${kennung}-${f.name}`, name: f.name, type: f.art, inputmode: f.modus || null,
      autocomplete: f.auto, autocapitalize: f.art === 'email' ? 'off' : null, spellcheck: f.art === 'email' ? 'false' : null,
      required: f.pflicht ? '' : null, 'aria-describedby': `${kennung}-${f.name}-fehler` });
    meldungen[f.name] = h('p', { class: 'feldfehler', id: `${kennung}-${f.name}-fehler`, role: 'alert', hidden: true, data: { 'fehler-fuer': f.name } });
    eingaben[f.name].addEventListener('blur', () => { if (eingaben[f.name].value.trim() !== '') zeige(f.name); });
    eingaben[f.name].addEventListener('input', () => { if (eingaben[f.name].getAttribute('aria-invalid') === 'true') zeige(f.name); });
    return h('div', { class: 'field' },
      h('label', { for: `${kennung}-${f.name}` }, f.titel, f.pflicht ? null : h('span', { class: 'freiwillig' }, ' (freiwillig)')),
      eingaben[f.name], meldungen[f.name]);
  };

  const falle = h('input', { id: `${kennung}-website`, name: 'website', type: 'text', tabindex: '-1', autocomplete: 'off' });
  const werte = () => ({ ...Object.fromEntries(FELDER.map(f => [f.name, eingaben[f.name].value.trim()])), falle: falle.value });

  function setze(name, text) {
    eingaben[name].setAttribute('aria-invalid', text ? 'true' : 'false');
    meldungen[name].textContent = text || '';
    meldungen[name].hidden = !text;
    if (text) meldungen[name].setAttribute('data-fehler', ''); else meldungen[name].removeAttribute('data-fehler');
  }
  function zeige(name) { setze(name, pruefeKontakt(werte()).fehler[name]); }

  const felder = FELDER.map(feld);
  const mitErgebnis = ergebnis() !== null;
  const haken = mitErgebnis ? h('input', { type: 'checkbox', name: 'ergebnis', id: `${kennung}-ergebnis`, 'aria-describedby': `${kennung}-ergebnis-hilfe` }) : null;
  const knopftext = h('span', null, 'Gespräch anfragen');
  const knopf = h('button', { class: 'btn btn-primary', type: 'submit', data: { aktion: 'senden' } }, knopftext);
  const ausweg = h('p', { class: 'kontakt-ausweg', role: 'alert', hidden: true, data: { ausweg: true } },
    'Das Senden hat nicht geklappt. Ihre Angaben stehen noch im Formular. Schreiben Sie uns bitte direkt: ',
    h('a', { href: `mailto:${KONTAKT_EMAIL}?subject=Meisterwerk%3A%20Gespr%C3%A4ch` }, KONTAKT_EMAIL));

  const formular = h('form', { novalidate: '', 'aria-label': 'Gespräch anfragen' },
    felder[0], felder[1],
    h('div', { class: 'kontakt-zwei' }, felder[2], felder[3]),
    felder[4],
    h('div', { class: 'kontakt-falle', 'aria-hidden': 'true', data: { falle: true } }, h('label', { for: `${kennung}-website` }, 'Website'), falle),
    mitErgebnis ? h('div', { class: 'kontakt-haken' }, haken,
      h('label', { for: `${kennung}-ergebnis` }, 'Mein Ergebnis mitsenden'),
      h('p', { class: 'kontakt-hinweis', id: `${kennung}-ergebnis-hilfe` }, 'Score, Stufe, Ihre sechs Werte, Ihre Antworten zur Käuferbrille und der Wunschtermin. Keine Eurobeträge.')) : null,
    ausweg,
    h('div', { class: 'kontakt-senden' }, knopf,
      h('p', { class: 'kontakt-hinweis' }, 'Wir nutzen Ihre Angaben, um Ihre Anfrage zu beantworten. ', h('a', { href: '/datenschutz' }, 'Datenschutz'))));

  const huelle = h('div', { class: 'kontakt' }, formular);

  function bestaetige() {
    const dank = h('div', { class: 'kontakt-gesendet', role: 'status', tabindex: '-1', data: { gesendet: true } },
      h('h3', null, 'Danke. Ihre Anfrage ist angekommen.'),
      h('p', null, 'Wir melden uns bei Ihnen.'));
    formular.replaceWith(dank);
    dank.focus();
  }

  formular.addEventListener('submit', async ereignis => {
    ereignis.preventDefault();
    if (knopf.getAttribute('aria-busy') === 'true') return;
    const angaben = werte();
    const { fehler } = pruefeKontakt(angaben);
    for (const f of FELDER) setze(f.name, fehler[f.name]);
    const erstes = FELDER.find(f => fehler[f.name]);
    if (erstes) { eingaben[erstes.name].focus(); return; }
    // Automatische Einträge füllen auch das versteckte Feld: nichts senden, nichts verraten.
    if (fehler.falle) { bestaetige(); return; }

    ausweg.hidden = true;
    knopf.setAttribute('aria-busy', 'true');
    knopf.style.setProperty('min-width', `${knopf.offsetWidth}px`);
    knopftext.textContent = 'Wird gesendet …';
    const { falle: _falle, ...daten } = angaben;
    const antwort = await sende({ ...daten, ergebnis: haken && haken.checked ? ergebnis() : null, geraet: geraetetyp(), herkunft });
    if (antwort.ok) { bestaetige(); return; }
    knopf.removeAttribute('aria-busy');
    knopftext.textContent = 'Gespräch anfragen';
    ausweg.hidden = false;
  });

  return huelle;
}
