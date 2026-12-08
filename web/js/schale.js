// Die Schale um alle Bildschirme: Seitenleiste, Kopfzeile, untere Leiste am
// Handy. Der Bereich [data-app] ist die gezeigte Software; [data-demo] gehört
// zur Demo und bleibt in jeder Sicht gleich.
import { h, leere, fuege } from './dom.js';
import { erlaubt, startroute } from './sichten.js';
import { wortmarke, symbol, knopf } from './bausteine.js';
import { zahl } from './format.js';

const SICHT_NAMEN = [['inhaber', 'Inhaber'], ['team', 'Team'], ['kaeufer', 'Käufer']];

// Gliederung der Software. name kann je Sicht verschieden sein.
// Seitenleiste: ab so vielen Einträgen sind die Gruppen einklappbar.
const KLAPPEN_AB = 12;
const angeheftet = new Set(['formel']);   // vom Besucher aufgeklappt; die Formel ist es am Start
let vonSelbstOffen = null;                // die Gruppe des offenen Bildschirms
let letzteRoute = null;

function gliederung(k) {
  const team = k.zustand.sicht === 'team';
  const schritte = k.stamm.schritte.map(schritt => ({
    route: `schritt/${schritt.nr}`, nr: schritt.nr,
    name: team ? schritt.werkzeug_name : schritt.satz, kurz: team ? schritt.werkzeug_name : schritt.kurz,
  }));
  return [
    { id: 'start', titel: null, eintraege: [{ route: 'cockpit', name: 'Cockpit' }, { route: 'heute', name: 'Heute dran' }] },
    // Am Handy stehen diese Bildschirme als Reiter neben dem Cockpit.
    { id: 'alltag', reiter: 'start', titel: 'Im Alltag', eintraege: [{ route: 'ausfall', name: 'Ausfall-Test' }, { route: 'verlauf', name: 'Verlauf' }, { route: 'woche', name: 'Meine Woche' }] },
    { id: 'formel', titel: team ? 'Im Alltag' : 'Die Formel in fünf Schritten', eintraege: schritte },
    { id: 'reife', titel: 'Verkaufsreife', eintraege: [
      { route: 'exit-score', name: 'Exit-Score' }, { route: 'kaeuferbrille', name: 'Käuferbrille' }, { route: 'preishebel', name: 'Preishebel' },
      { route: 'aktionsplan', name: 'Aktionsplan' }, { route: 'fahrplan', name: 'Fahrplan' }] },
    { id: 'uebergabe', titel: 'Übergabe', eintraege: [{ route: 'uebergabemappe', name: 'Übergabemappe' }, { route: 'unterlagen', name: 'Unterlagen-Check' }, { route: 'bankblatt', name: 'Blatt für die Bank' }, { route: 'kurzprofil', name: 'Kurzprofil' }, { route: 'brief', name: 'Brief an den Nachfolger' }] },
    { id: 'betrieb', titel: 'Für den Betrieb', eintraege: [{ route: 'notfall', name: 'Notfallkoffer' }, { route: 'teamfragen', name: 'Fragebogen fürs Team' }, { route: 'rahmen', name: 'Entscheidungsrahmen' }, { route: 'vertragsrechner', name: 'Vertrags-Rechner' }, { route: 'aushang', name: 'Aushang fürs Team' }] },
    { id: 'ich', titel: 'Für Sie persönlich', eintraege: [{ route: 'danach', name: 'Das Leben danach' }, { route: 'freiheit', name: 'Freiheitszahl' }, { route: 'wunschkaeufer', name: 'Wunschkäufer' }] },
    { id: 'hilfe', titel: 'Hilfe', eintraege: [{ route: 'woerter', name: 'Was heißt das?' }, { route: 'sichern', name: 'Sichern und laden' }] },
  ].map(gruppe => ({ ...gruppe, eintraege: gruppe.eintraege.filter(e => erlaubt(k.zustand.sicht, e.route)) }))
    .filter(gruppe => gruppe.eintraege.length);
}

const reiter = gruppe => (gruppe ? gruppe.reiter || gruppe.id : null);

const DEMO_NAMEN = { pakete: 'Pakete', kontakt: 'Kontakt', einordnung: 'Einordnung', 'meine-zahlen': 'Mit meinen Zahlen rechnen', ergebnis: 'Ihr Ergebnis' };

// Die fünf Ziele der unteren Leiste am Handy, je Sicht.
function fussziele(k) {
  const sicht = k.zustand.sicht;
  if (sicht === 'team') return [
    { route: 'heute', name: 'Heute', symbol: 'heute', gruppe: 'start' },
    { route: 'schritt/1', name: 'Vertretung', symbol: 'personen', nur: 'schritt/1' },
    { route: 'schritt/2', name: 'Abläufe', symbol: 'liste', nur: 'schritt/2' }];
  if (sicht === 'kaeufer') return [
    { route: 'uebergabemappe', name: 'Mappe', symbol: 'mappe', gruppe: 'uebergabe' },
    { route: 'schritt/1', name: 'Formel', symbol: 'formel', gruppe: 'formel' },
    { route: 'kaeuferbrille', name: 'Käuferbrille', symbol: 'brille', gruppe: 'reife' }];
  return [
    { route: 'cockpit', name: 'Cockpit', symbol: 'cockpit', gruppe: 'start' },
    { route: 'schritt/1', name: 'Formel', symbol: 'formel', gruppe: 'formel' },
    { route: 'exit-score', name: 'Verkaufsreife', symbol: 'reife', gruppe: 'reife' },
    { route: 'uebergabemappe', name: 'Übergabe', symbol: 'mappe', gruppe: 'uebergabe' }];
}

function findeOrt(k) {
  for (const gruppe of gliederung(k)) {
    const eintrag = gruppe.eintraege.find(e => e.route === k.route);
    if (eintrag) return { gruppe, eintrag };
  }
  return { gruppe: null, eintrag: null };
}

export function zeichneSchale(el, k) {
  leere(el);
  el.removeAttribute('data-laden');

  const leiste = h('aside', { class: 'leiste', id: 'leiste', 'aria-label': 'Navigation' },
    h('div', { class: 'leiste-kopf' }, wortmarke('/'),
      h('button', { type: 'button', class: 'btn btn-ghost btn-icon leiste-zu', data: { aktion: 'leiste-zu' }, 'aria-label': 'Menü schließen' }, symbol('schliessen'))),
    h('div', { class: 'leiste-sicht', data: { demo: true } },
      h('span', { class: 'leiste-titel', id: 'sicht-titel' }, 'Wer schaut?'),
      h('div', { class: 'seg sicht-schalter', role: 'radiogroup', 'aria-labelledby': 'sicht-titel' },
        SICHT_NAMEN.map(([wert, name]) => h('label', { class: 'seg-opt', data: { sicht: wert } },
          h('input', { type: 'radio', name: 'sicht', value: wert, onchange: () => {
            k.sichtGewechselt = true; k.speicher.aendere(z => { z.sicht = wert; }); schliesse(); k.geheZu(startroute(wert));
          } }), name)))),
    h('div', { data: { app: true }, class: 'leiste-app' },
      h('div', { class: 'leiste-firma', data: { firma: true } }),
      h('nav', { 'aria-label': 'Software', data: { gliederung: true } })),
    h('div', { class: 'leiste-demo', data: { demo: true } },
      h('span', { class: 'leiste-titel' }, 'Demo'),
      h('nav', { 'aria-label': 'Demo', class: 'leiste-liste' },
        h('a', { href: '#/pakete', data: { route: 'pakete' } }, 'Pakete'),
        h('a', { href: '#/kontakt', data: { route: 'kontakt' } }, 'Kontakt'),
        h('button', { type: 'button', data: { aktion: 'tour-starten' }, hidden: true }, 'Demo-Tour starten'),
        h('button', { type: 'button', data: { aktion: 'demo-zuruecksetzen' } }, 'Demo zurücksetzen')),
      h('p', { class: 'leiste-hinweis', data: { 'demo-hinweis': true } }, 'Das Beispielunternehmen ist erfunden. Ihre Eingaben bleiben in diesem Browser.'),
      h('nav', { 'aria-label': 'Rechtliches', class: 'leiste-recht' },
        h('a', { href: '#/einordnung', data: { route: 'einordnung' } }, 'Einordnung'),
        h('a', { href: '/impressum' }, 'Impressum'), h('a', { href: '/datenschutz' }, 'Datenschutz'))));

  const kopf = h('header', { class: 'kopf' },
    h('div', { class: 'kopf-marke' }, wortmarke('/')),
    h('nav', { class: 'krumen', 'aria-label': 'Sie sind hier', data: { app: true, krumen: true } }),
    h('div', { class: 'kopf-rechts', data: { demo: true } },
      h('a', { class: 'btn btn-secondary btn-icon kopf-frage', href: '#/woerter', 'aria-label': 'Was heißt das? Wörter erklärt', title: 'Was heißt das? Wörter erklärt', data: { 'woerter-knopf': true } },
        h('span', { 'aria-hidden': 'true' }, '?')),
      h('button', { type: 'button', class: 'btn btn-secondary btn-icon schrift-knopf', data: { aktion: 'schrift' }, 'aria-pressed': 'false' },
        h('span', { 'aria-hidden': 'true' }, 'A', h('span', { class: 'schrift-plus' }, '+'))),
      h('button', { type: 'button', class: 'btn btn-secondary btn-icon', data: { aktion: 'schema' } }),
      h('a', { class: 'btn btn-kontur', href: '#/kontakt' }, 'Kontakt')));

  const buehne = h('div', { class: 'buehne' }, kopf,
    h('nav', { class: 'unterleiste', 'aria-label': 'Bereich', data: { app: true, unterleiste: true } }),
    h('main', { id: 'inhalt', data: { app: true }, tabindex: '-1' }));

  const fuss = h('nav', { class: 'fussleiste', 'aria-label': 'Hauptbereiche', data: { app: true, fussleiste: true } });
  const schleier = h('div', { class: 'schleier', data: { aktion: 'leiste-zu' }, hidden: true });
  const meldung = h('div', { class: 'meldung', role: 'status', 'aria-live': 'polite', data: { meldung: true } });

  fuege(el, leiste, schleier, buehne, fuss, meldung);

  // Nach einem Wechsel der Sicht bleibt der Fokus im Schalter, bis er ihn verlässt (haupt.js).
  leiste.querySelector('.sicht-schalter').addEventListener('focusout', () => { k.sichtGewechselt = false; });

  // Menü am Handy: öffnet die Seitenleiste als Schublade.
  let zurueckZu = null;
  const hinterDemMenue = () => [buehne, fuss, el.querySelector('[data-tourkarte]')].filter(Boolean);
  function schliesse() {
    if (!leiste.hasAttribute('data-offen')) return;
    leiste.removeAttribute('data-offen'); schleier.hidden = true; for (const teil of hinterDemMenue()) teil.inert = false;
    // Für Vorleseprogramme: Das Menü ist zu und wieder die gewöhnliche Navigation.
    leiste.removeAttribute('role'); leiste.removeAttribute('aria-modal');
    for (const knopf of el.querySelectorAll('[data-aktion="mehr"]')) knopf.setAttribute('aria-expanded', 'false');
    if (zurueckZu && zurueckZu.isConnected) zurueckZu.focus();
    zurueckZu = null;
  }
  const oeffne = ausloeser => {
    zurueckZu = ausloeser; leiste.setAttribute('data-offen', ''); schleier.hidden = false; for (const teil of hinterDemMenue()) teil.inert = true;
    leiste.setAttribute('role', 'dialog'); leiste.setAttribute('aria-modal', 'true');
    for (const knopf of el.querySelectorAll('[data-aktion="mehr"]')) knopf.setAttribute('aria-expanded', 'true');
    leiste.querySelector('.leiste-zu').focus();
  };

  // Auf- und Zuklappen einer Gruppe merken. Der Klick kommt, bevor der Browser umschaltet.
  el.querySelector('[data-gliederung]').addEventListener('click', ereignis => {
    const kopf = ereignis.target.closest('summary');
    if (!kopf) return;
    const gruppe = kopf.parentElement.dataset.gruppe;
    if (kopf.parentElement.open) { angeheftet.delete(gruppe); if (vonSelbstOffen === gruppe) vonSelbstOffen = null; } else angeheftet.add(gruppe);
  });

  el.addEventListener('click', ereignis => {
    const ziel = ereignis.target.closest('[data-aktion]');
    if (ziel) {
      const aktion = ziel.dataset.aktion;
      if (aktion === 'mehr') oeffne(ziel);
      if (aktion === 'leiste-zu') schliesse();
      if (aktion === 'schrift') {
        const gross = k.zustand.schrift !== 'gross';
        k.speicher.aendere(z => { z.schrift = gross ? 'gross' : 'normal'; });
        k.melde(gross ? 'Große Schrift ist eingeschaltet.' : 'Normale Schrift ist eingeschaltet.');
      }
      if (aktion === 'schema') k.speicher.aendere(z => { z.schema = document.documentElement.dataset.schema === 'dunkel' ? 'hell' : 'dunkel'; });
      if (aktion === 'demo-zuruecksetzen') { k.speicher.setzeBeispielZurueck(); schliesse(); k.melde('Die Demo ist zurückgesetzt.'); }
      if (aktion === 'tour-starten' && k.befehle.tourStarten) { schliesse(); k.befehle.tourStarten(); }
      // Die drei Knöpfe am Unternehmen werden neu gezeichnet. Der Fokus geht auf den Knopf, der an ihre Stelle tritt.
      const fokusAuf = auswahl => { const ziel = el.querySelector(`[data-firma] ${auswahl}`); if (ziel) ziel.focus(); };
      if (aktion === 'beispiel-zeigen') { k.speicher.aendere(z => { z.modus = 'beispiel'; }); fokusAuf('[data-aktion="eigene-zeigen"]'); }
      if (aktion === 'eigene-zeigen') { k.speicher.aendere(z => { if (z.eigen) z.modus = 'eigen'; }); fokusAuf('[data-aktion="beispiel-zeigen"]'); }
      if (aktion === 'meine-zahlen-loeschen') { k.speicher.loescheEigeneZahlen(); k.melde('Ihre Zahlen sind von diesem Gerät gelöscht.'); fokusAuf('a[href="#/meine-zahlen"]'); }
    }
    if (ereignis.target.closest('.leiste a')) schliesse();
  });
  document.addEventListener('keydown', ereignis => { if (ereignis.key === 'Escape') schliesse(); });

  aktualisiereSchale(el, k);
}

export function aktualisiereSchale(el, k) {
  const z = k.zustand;
  const gruppen = gliederung(k);
  const ort = findeOrt(k);

  for (const feld of el.querySelectorAll('input[name="sicht"]')) feld.checked = feld.value === z.sicht;

  // Firmenzeile und Einstieg in die eigenen Zahlen.
  const firma = leere(el.querySelector('[data-firma]'));
  const u = k.stamm.beispiel.unternehmen;
  const eigen = k.lage.modus === 'eigen';
  fuege(firma, 
    h('strong', null, eigen ? 'Ihr Unternehmen' : u.name),
    h('span', null, eigen ? 'mit Ihren Zahlen gerechnet' : `${zahl(u.mitarbeitende)} Mitarbeitende · Beispiel`));
  if (erlaubt(z.sicht, 'meine-zahlen')) {
    fuege(firma, z.eigen
      ? [knopf(eigen ? 'Beispiel zeigen' : 'Meine Zahlen zeigen', { data: { aktion: eigen ? 'beispiel-zeigen' : 'eigene-zeigen' }, class: 'btn-klein' }),
        h('p', { class: 'leiste-eigen' },
          h('a', { href: '#/ergebnis' }, 'Ihr Ergebnis'), h('a', { href: '#/meine-zahlen' }, 'Zahlen ändern'),
          h('button', { type: 'button', class: 'textknopf', data: { aktion: 'meine-zahlen-loeschen' } }, 'Meine Zahlen löschen'))]
      : h('a', { class: 'btn btn-secondary btn-klein', href: '#/meine-zahlen' }, 'Mit meinen Zahlen rechnen'));
  }

  // Gliederung der Software.
  // Bei vielen Einträgen (Inhaber) sind die Gruppen einklappbar: Offen ist, was der
  // Besucher aufgeklappt hat, und die Gruppe des offenen Bildschirms.
  const nav = leere(el.querySelector('[data-gliederung]'));
  const klappbar = gruppen.reduce((n, g) => n + g.eintraege.length, 0) > KLAPPEN_AB;
  if (k.route !== letzteRoute) { letzteRoute = k.route; vonSelbstOffen = ort.gruppe ? ort.gruppe.id : null; }
  for (const gruppe of gruppen) {
    const liste = h('ul', { class: 'leiste-liste' }, gruppe.eintraege.map(e => h('li', null,
      h('a', { href: `#/${e.route}`, 'aria-current': e.route === k.route ? 'page' : null, data: { schritt: e.nr || null } },
        e.nr ? h('span', { class: 'leiste-nr', 'aria-hidden': 'true' }, e.nr) : null, h('span', null, e.name)))));
    if (klappbar && gruppe.titel) {
      const klappe = h('details', { class: 'leiste-gruppe', data: { gruppe: gruppe.id } },
        h('summary', null, h('span', null, gruppe.titel), h('span', { class: 'leiste-anzahl', 'aria-hidden': 'true' }, String(gruppe.eintraege.length))), liste);
      klappe.open = angeheftet.has(gruppe.id) || vonSelbstOffen === gruppe.id;
      fuege(nav, klappe);
    } else {
      if (gruppe.titel) fuege(nav, h('span', { class: 'leiste-titel' }, gruppe.titel));
      fuege(nav, liste);
    }
  }
  for (const a of el.querySelectorAll('.leiste-demo a[data-route]')) {
    if (a.dataset.route === k.route) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  }
  el.querySelector('[data-aktion="tour-starten"]').hidden = !k.befehle.tourStarten;

  // Brotkrumen.
  const krumen = leere(el.querySelector('[data-krumen]'));
  const name = ort.eintrag ? (ort.eintrag.nr && z.sicht !== 'team' ? `Schritt ${ort.eintrag.nr}` : ort.eintrag.name) : (DEMO_NAMEN[k.route] || '');
  const oben = ort.gruppe && ort.gruppe.titel ? ort.gruppe.titel : (ort.eintrag ? null : 'Demo');
  if (oben) fuege(krumen, h('span', { class: 'krumen-gruppe' }, oben), h('span', { class: 'krumen-trenner', 'aria-hidden': 'true' }, '/'));
  fuege(krumen, h('span', { class: 'krumen-ort', 'aria-current': 'page' }, name));

  // Unterleiste am Handy: Geschwister des offenen Bildschirms.
  const unter = leere(el.querySelector('[data-unterleiste]'));
  const zusammen = ort.gruppe ? gruppen.filter(g => reiter(g) === reiter(ort.gruppe)).flatMap(g => g.eintraege) : [];
  const geschwister = zusammen.length > 1 ? zusammen : [];
  unter.hidden = !geschwister.length;
  for (const e of geschwister) {
    fuege(unter, h('a', { href: `#/${e.route}`, 'aria-current': e.route === k.route ? 'page' : null },
      e.nr ? `${e.nr} · ${e.kurz}` : e.name));
  }
  const offen = unter.querySelector('[aria-current]');
  if (offen && typeof offen.scrollIntoView === 'function') offen.scrollIntoView({ block: 'nearest', inline: 'center' });

  // Untere Leiste am Handy.
  const fuss = leere(el.querySelector('[data-fussleiste]'));
  for (const ziel of fussziele(k)) {
    const aktiv = ziel.nur ? ziel.nur === k.route : (reiter(ort.gruppe) === ziel.gruppe);
    fuege(fuss, h('a', { href: `#/${ziel.route}`, 'aria-current': aktiv ? 'true' : null }, symbol(ziel.symbol), h('span', null, ziel.name)));
  }
  fuege(fuss, h('button', { type: 'button', data: { aktion: 'mehr' }, 'aria-controls': 'leiste', 'aria-expanded': el.querySelector('#leiste').hasAttribute('data-offen') ? 'true' : 'false',
    'aria-current': !ort.eintrag ? 'true' : null }, symbol('mehr'), h('span', null, 'Mehr')));

  // „Was heißt das?“ nur dort, wo die Wörter erlaubt sind.
  el.querySelector('[data-woerter-knopf]').hidden = !erlaubt(z.sicht, 'woerter');

  // Große Schrift.
  const gross = z.schrift === 'gross';
  const schrift = el.querySelector('[data-aktion="schrift"]');
  schrift.setAttribute('aria-pressed', gross ? 'true' : 'false');
  schrift.setAttribute('aria-label', gross ? 'Große Schrift ausschalten' : 'Große Schrift einschalten');
  schrift.setAttribute('title', gross ? 'Große Schrift ausschalten' : 'Große Schrift einschalten');

  // Hell/Dunkel.
  const dunkel = document.documentElement.dataset.schema === 'dunkel';
  const schalter = leere(el.querySelector('[data-aktion="schema"]'));
  fuege(schalter, symbol(dunkel ? 'sonne' : 'mond'));
  schalter.setAttribute('aria-label', dunkel ? 'Helles Farbschema einschalten' : 'Dunkles Farbschema einschalten');
}

// Kurze Rückmeldung am unteren Rand, auch für Vorleseprogramme.
export function erzeugeMelder(el) {
  let uhr = null;
  return text => {
    const feld = el.querySelector('[data-meldung]');
    if (!feld) return;
    feld.textContent = text;
    feld.setAttribute('data-sichtbar', '');
    clearTimeout(uhr);
    uhr = setTimeout(() => { feld.removeAttribute('data-sichtbar'); feld.textContent = ''; }, 4500);
  };
}
