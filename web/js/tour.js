// Demo-Tour: dreizehn Schritte durch die Software. Der Stand liegt im Zustand
// (tour.gesehen, tour.schritt) und übersteht damit ein Neuladen. Die Karte
// bleibt stehen, auch wenn der Besucher selbst woandershin geht.
// Fassung 2 (Schritte mit „nutzen“): Überschrift und Nutzen stehen immer da,
// die Erklärung „Was Sie hier sehen“ ist nur auf großen Bildschirmen offen.
import { h, fuege } from './dom.js';

export function erzeugeTour(schritte, { wurzel, speicher, geheZu, route, melde, fassung = 1 }) {
  const anzahl = schritte.length;
  const gross = typeof window.matchMedia === 'function' ? window.matchMedia('(min-width: 900px) and (min-height: 800px)') : null;
  let karte = null;
  let teile = null;
  let fuehrt = false;   // Die Tour hat gerade selbst den Bildschirm gewechselt.

  const offener = () => {
    const nr = speicher.lies().tour.schritt;
    return Number.isInteger(nr) && nr >= 1 && nr <= anzahl ? schritte[nr - 1] : null;
  };

  function gehe(nr) {
    const schritt = schritte[nr - 1];
    speicher.aendere(z => { z.tour = { gesehen: true, schritt: nr }; z.sicht = schritt.sicht || 'inhaber'; });
    fuehrt = true;
    geheZu(schritt.route);
  }

  function beende() {
    const schritt = offener();
    if (!schritt) return;
    speicher.aendere(z => { z.tour = { gesehen: true, schritt: null }; if (schritt.sicht) z.sicht = 'inhaber'; });
    const haupt = wurzel.querySelector('main');
    const titel = haupt.querySelector('h1');
    if (titel) titel.setAttribute('tabindex', '-1');
    (titel || haupt).focus({ preventScroll: true });
    melde('Tour beendet. Sie starten sie im Menü neu.');
  }

  function baue() {
    const knopf = (text, aktion, art) => h('button', { type: 'button', class: `tour-knopf tour-knopf-${art}`, data: { aktion } }, text);
    teile = {
      balken: h('span'),
      zaehler: h('p', { class: 'tour-zaehler' }),
      titel: h('h2', { class: 'tour-titel' }),
      text: h('p', { class: 'tour-satz' }),
      nutzen: h('p', { class: 'tour-nutzen', hidden: true }),
      mehrText: h('p', { class: 'tour-satz' }),
      beenden: knopf('Beenden', 'tour-beenden', 'leise'),
      zurueck: knopf('Zurück', 'tour-zurueck', 'leise'),
      weiter: knopf('Weiter', 'tour-weiter', 'haupt'),
    };
    teile.mehr = h('details', { class: 'tour-mehr', hidden: true }, h('summary', null, 'Was Sie hier sehen'), teile.mehrText);
    karte = h('section', { class: 'tourkarte', 'aria-label': 'Demo-Tour', hidden: true, data: { tourkarte: true, demo: true, fassung: String(fassung) } },
      h('span', { class: 'tour-balken', 'aria-hidden': 'true' }, teile.balken),
      h('div', { class: 'tour-inhalt', 'aria-live': 'polite' }, teile.zaehler, teile.titel, teile.nutzen, teile.text, teile.mehr),
      h('div', { class: 'tour-knoepfe' }, teile.beenden, teile.zurueck, teile.weiter));
    karte.addEventListener('click', ereignis => {
      const ziel = ereignis.target.closest('[data-aktion]');
      const schritt = offener();
      if (!ziel || !schritt) return;
      if (ziel.dataset.aktion === 'tour-weiter' && schritt.nr < anzahl) gehe(schritt.nr + 1);
      if (ziel.dataset.aktion === 'tour-zurueck' && schritt.nr > 1) gehe(schritt.nr - 1);
      if (ziel.dataset.aktion === 'tour-beenden') beende();
    });
    karte.addEventListener('keydown', ereignis => { if (ereignis.key === 'Escape') { ereignis.stopPropagation(); beende(); } });
    // Dreht jemand das Gerät, passt sich die Erklärung an.
    if (gross) gross.addEventListener('change', () => { if (!teile.mehr.hidden) teile.mehr.open = gross.matches; });
    teile.mehr.addEventListener('toggle', merkeHoehe);
    // Nach dem Drehen liegt das Ziel womöglich hinter der Karte: neu ausrichten.
    // Nur beim Drehen, nicht bei jeder Größenänderung (die Adressleiste am Handy ändert sie ständig).
    const quer = typeof window.matchMedia === 'function' ? window.matchMedia('(orientation: landscape)') : null;
    if (quer) quer.addEventListener('change', () => requestAnimationFrame(() => {
      const ziel = karte.hidden ? null : wurzel.querySelector('main [data-tour-aktiv]');
      if (ziel) rueckeInsBild(ziel);
    }));
    fuege(wurzel, karte);
  }

  // Rückt den Anfang des Ziels unter die Kopfzeile, falls er nicht im oberen Teil
  // des Bildes liegt oder zu nah über der Karte (Handy quer: wenig Höhe).
  function rueckeInsBild(ziel) {
    // Nur Leisten, die oben haften, verdecken etwas. Am Handy quer scrollen sie mit weg.
    const haftet = element => element && element.getClientRects().length && ['sticky', 'fixed'].includes(getComputedStyle(element).position);
    const unten = element => (haftet(element) ? element.getBoundingClientRect().bottom : 0);
    const frei = Math.max(0, unten(wurzel.querySelector('.kopf')), unten(wurzel.querySelector('.unterleiste'))) + 16;
    const z = ziel.getBoundingClientRect();
    const oben = z.top;
    // Die Karte zählt nur, wenn sie seitlich über dem Ziel liegt (am großen Bildschirm steht sie rechts).
    const k = karte && !karte.hidden ? karte.getBoundingClientRect() : null;
    const karteOben = k && k.left < z.right && k.right > z.left ? k.top : window.innerHeight;
    if (oben >= frei && oben <= Math.min(window.innerHeight * 0.4, karteOben - 60)) return;
    const ruhig = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollBy({ top: oben - frei, behavior: ruhig ? 'auto' : 'smooth' });
  }

  // Unter der Seite bleibt so viel Platz, dass auch das letzte Ziel über die Karte rücken kann.
  function merkeHoehe() {
    if (karte && !karte.hidden) document.documentElement.style.setProperty('--tourkarte-hoehe', `${Math.ceil(karte.getBoundingClientRect().height)}px`);
  }

  // Nach jedem Zeichnen: Karte füllen, Ziel markieren.
  function zeige() {
    const schritt = offener();
    for (const alt of wurzel.querySelectorAll('[data-tour-aktiv]')) alt.removeAttribute('data-tour-aktiv');
    document.documentElement.toggleAttribute('data-tour-laeuft', !!schritt);
    document.documentElement.dataset.tourFassung = String(fassung);
    if (!schritt) { if (karte) { karte.hidden = true; delete karte.dataset.schritt; } fuehrt = false; return; }
    if (!karte) baue();
    if (karte.dataset.schritt !== String(schritt.nr)) {
      karte.dataset.schritt = String(schritt.nr);
      teile.zaehler.textContent = `Demo-Tour · ${schritt.nr} von ${anzahl}`;
      teile.titel.textContent = schritt.titel;
      const nachNutzen = typeof schritt.nutzen === 'string';
      teile.nutzen.hidden = !nachNutzen;
      teile.mehr.hidden = !nachNutzen;
      teile.text.hidden = nachNutzen;
      teile.nutzen.textContent = nachNutzen ? schritt.nutzen : '';
      teile.text.textContent = nachNutzen ? '' : schritt.text;
      teile.mehrText.textContent = nachNutzen ? schritt.text : '';
      teile.mehr.open = nachNutzen && !!gross && gross.matches;
      teile.balken.style.setProperty('--tour-anteil', String(schritt.nr / anzahl));
      const letzter = schritt.nr === anzahl;
      teile.zurueck.hidden = schritt.nr === 1;
      teile.weiter.hidden = letzter;
      teile.beenden.textContent = letzter ? 'Tour beenden' : 'Beenden';
      teile.beenden.classList.toggle('tour-knopf-haupt', letzter);
      teile.beenden.classList.toggle('tour-knopf-leise', !letzter);
    }
    karte.hidden = false;
    merkeHoehe();
    const ziel = route() === schritt.route ? wurzel.querySelector(`main [data-tour="${schritt.ziel}"]`) : null;
    if (ziel) ziel.setAttribute('data-tour-aktiv', '');
    if (fuehrt) {
      fuehrt = false;
      if (ziel) rueckeInsBild(ziel);
      (schritt.nr === anzahl ? teile.beenden : teile.weiter).focus({ preventScroll: true });
    }
  }

  return {
    starte: () => gehe(1),
    weiter: () => { const s = offener(); if (s && s.nr < anzahl) gehe(s.nr + 1); },
    zurueck: () => { const s = offener(); if (s && s.nr > 1) gehe(s.nr - 1); },
    beende,
    zeige,
  };
}
