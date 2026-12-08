// Landingpage: Der Inhalt steht im HTML. Dieses Skript kümmert sich nur um
// den Zugang zur Demo: E-Mail-Adresse prüfen, merken, senden, Demo öffnen.
import { emailMangel, EMAIL_MELDUNG, hatZugang, merkeZugang, merkeOffen, vergissOffen, reicheNach, OHNE_SPEICHER } from './zugang.js';
import { verbindung, geraetetyp } from './verbindung.js';
import { kontaktformular } from './kontaktformular.js';
import { leere, fuege } from './dom.js';
import { belebeFormel } from './formelbild.js';
import { merkeSchema } from './farbschema.js';

const WARTEN_HOECHSTENS = 1200;   // So lange wartet der Klick höchstens auf die Datenbank.

let ablage = null;
try { ablage = window.localStorage; } catch { /* gesperrt */ }

function zeigeFehler(formular, text) {
  const feld = formular.querySelector('input[name="email"]');
  const hinweis = formular.querySelector('[role="alert"]');
  feld.setAttribute('aria-invalid', text ? 'true' : 'false');
  hinweis.textContent = text;
  hinweis.hidden = !text;
}

function pruefe(formular, beimSenden) {
  const wert = formular.querySelector('input[name="email"]').value.trim();
  // Ein leeres Feld mahnt erst beim Absenden. Alles andere sagt gleich, was fehlt.
  const mangel = emailMangel(wert);
  const text = mangel === null || (mangel === 'leer' && !beimSenden) ? '' : EMAIL_MELDUNG[mangel];
  zeigeFehler(formular, text);
  return mangel === null;
}

async function sende(formular) {
  const feld = formular.querySelector('input[name="email"]');
  if (!pruefe(formular, true)) { feld.focus(); return; }
  // Automatische Einträge füllen auch das versteckte Feld. Dann passiert nichts.
  if (formular.querySelector('input[name="website"]').value !== '') return;
  const knopf = formular.querySelector('button[type="submit"]');
  if (knopf.getAttribute('aria-busy') === 'true') return;

  const email = feld.value.trim().toLowerCase();
  const eintrag = {
    email, geraet: geraetetyp(),
    einwilligung: formular.querySelector('[data-einwilligung]').textContent.replace(/\s+/g, ' ').trim(),
  };
  // Manche Browser (in Apps, im privaten Modus) speichern nichts. Die Adresse geht
  // trotzdem hinaus, und die Demo öffnet sich für diesen einen Besuch.
  const gemerkt = merkeZugang(ablage, email);
  if (gemerkt) merkeOffen(ablage, eintrag);

  knopf.setAttribute('aria-busy', 'true');
  knopf.style.setProperty('min-width', `${knopf.offsetWidth}px`);
  knopf.querySelector('[data-knopftext]').textContent = 'Demo öffnet sich …';

  // Die Demo öffnet sich auch, wenn die Datenbank nicht antwortet. Die Adresse
  // bleibt dann liegen und wird beim nächsten Laden nachgereicht.
  const antwort = await Promise.race([
    verbindung.sendeZugang(eintrag),
    new Promise(fertig => setTimeout(() => fertig({ ok: false, grund: 'netz' }), WARTEN_HOECHSTENS)),
  ]);
  if (antwort.ok || antwort.grund === 'abgelehnt') vergissOffen(ablage);
  window.location.assign(gemerkt ? '/demo' : `/demo?${OHNE_SPEICHER}`);
}

function richteFormularEin(formular) {
  const feld = formular.querySelector('input[name="email"]');
  formular.addEventListener('submit', ereignis => { ereignis.preventDefault(); sende(formular); });
  feld.addEventListener('blur', () => pruefe(formular, false));
  feld.addEventListener('input', () => { if (feld.getAttribute('aria-invalid') === 'true') pruefe(formular, false); });
}

// Wer schon Zugang hat, bekommt den direkten Weg statt des Formulars.
function zeigeStand() {
  const offen = hatZugang(ablage);
  // Das frühe Skript hat nur grob geschaut; hier gilt die gründliche Prüfung.
  if (offen) document.documentElement.dataset.zugang = 'offen'; else delete document.documentElement.dataset.zugang;
  for (const formular of document.querySelectorAll('form[data-zugang]')) formular.hidden = offen;
  for (const block of document.querySelectorAll('[data-zugang-offen]')) block.hidden = !offen;
  const kopf = document.querySelector('[data-kopf-start]');
  if (kopf) { kopf.textContent = offen ? 'Demo öffnen' : 'Demo starten'; kopf.setAttribute('href', offen ? '/demo' : '#demo-starten'); }
  return offen;
}

// Der Sprung zum Formular setzt den Fokus ins Feld.
function folgeAnker(vonAussen) {
  const formular = /^#demo-starten(-unten)?$/.test(window.location.hash) ? document.querySelector(window.location.hash) : null;
  if (!formular || formular.hidden) return;
  const hinweis = formular.querySelector('[data-zugang-hinweis]');
  if (hinweis && vonAussen) hinweis.hidden = false;
  formular.querySelector('input[name="email"]').focus();
}

for (const formular of document.querySelectorAll('form[data-zugang]')) richteFormularEin(formular);
zeigeStand();
// Erst nach dem Laden: Der Browser springt selbst zum Anker und nähme den Fokus sonst wieder weg.
const nachDemLaden = () => window.requestAnimationFrame(() => folgeAnker(true));
if (document.readyState === 'complete') nachDemLaden(); else window.addEventListener('load', nachDemLaden, { once: true });
window.addEventListener('hashchange', () => folgeAnker(false));
window.addEventListener('pageshow', ereignis => { if (ereignis.persisted) zeigeStand(); });
reicheNach(ablage, verbindung.sendeZugang);

// Das Kontaktformular ersetzt den Ausweg, der ohne Skript im HTML steht.
const platz = document.querySelector('[data-kontaktformular]');
if (platz) fuege(leere(platz), kontaktformular({ herkunft: 'landingpage' }));
belebeFormel(document.querySelector('.lp-held-figur'));
// Hell und Dunkel: Der Knopf im Kopf schaltet um. Die Wahl bleibt und gilt auch in der Demo.
const schalter = document.querySelector('[data-schema-schalter]');
if (schalter) {
  const wurzel = document.documentElement;
  const benenne = () => {
    const text = wurzel.dataset.schema === 'dunkel' ? 'Helles Farbschema einschalten' : 'Dunkles Farbschema einschalten';
    schalter.setAttribute('aria-label', text);
    schalter.setAttribute('title', text);
  };
  schalter.addEventListener('click', () => {
    const wahl = wurzel.dataset.schema === 'dunkel' ? 'hell' : 'dunkel';
    wurzel.dataset.schema = wahl;
    merkeSchema(ablage, wahl);
    benenne();
  });
  benenne();
  schalter.dataset.bereit = 'ja';
}

document.documentElement.dataset.bereit = 'ja';
