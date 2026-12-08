// Seite /bestaetigen: der Link aus der Bestätigungs-Mail. Gesendet wird erst
// nach dem Klick auf den Knopf. Ein Programm, das Links in E-Mails vorab
// öffnet, bestätigt so nichts.
import { verbindung } from './verbindung.js';

// Der Schlüssel steht hinter der Raute. So landet er in keinem Server-Protokoll.
export function schluesselAus({ hash = '', search = '' }) {
  const roh = hash.replace(/^#/, '') || new URLSearchParams(search).get('t') || '';
  const schluessel = roh.toLowerCase();
  return /^[0-9a-f]{64}$/.test(schluessel) ? schluessel : null;
}

function starte() {
  const zustaende = [...document.querySelectorAll('[data-zustand]')];
  const zeige = name => {
    for (const z of zustaende) z.hidden = z.dataset.zustand !== name;
    return document.querySelector(`[data-zustand="${name}"] h1`);
  };
  const schluessel = schluesselAus(location);
  if (!schluessel) { zeige('unbekannt'); return; }

  zeige('frage');
  const knopf = document.querySelector('[data-bestaetigen-knopf]');
  const meldung = document.querySelector('[data-meldung]');
  let laeuft = false;
  knopf.addEventListener('click', async () => {
    if (laeuft) return;
    laeuft = true;
    knopf.setAttribute('aria-busy', 'true');
    meldung.hidden = true;
    const antwort = await verbindung.bestaetige(schluessel);
    laeuft = false;
    knopf.removeAttribute('aria-busy');
    if (!antwort.ok) { meldung.hidden = false; return; }
    const ueberschrift = zeige(antwort.wert === 'bestaetigt' ? 'danke' : 'unbekannt');
    // Der Schlüssel hat seinen Dienst getan und verschwindet aus der Adresszeile.
    history.replaceState(null, '', location.pathname);
    ueberschrift.tabIndex = -1;
    ueberschrift.focus();
  });
}

if (typeof document !== 'undefined') starte();
