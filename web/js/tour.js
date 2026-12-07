// Demo-Tour: dreizehn Schritte durch die Software. Der Stand liegt im Zustand
// (tour.gesehen, tour.schritt) und übersteht damit ein Neuladen. Die Karte
// bleibt stehen, auch wenn der Besucher selbst woandershin geht.
import { h, fuege } from './dom.js';

export function erzeugeTour(schritte, { wurzel, speicher, geheZu, route, melde }) {
  const anzahl = schritte.length;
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
      beenden: knopf('Beenden', 'tour-beenden', 'leise'),
      zurueck: knopf('Zurück', 'tour-zurueck', 'leise'),
      weiter: knopf('Weiter', 'tour-weiter', 'haupt'),
    };
    karte = h('section', { class: 'tourkarte', 'aria-label': 'Demo-Tour', hidden: true, data: { tourkarte: true, demo: true } },
      h('span', { class: 'tour-balken', 'aria-hidden': 'true' }, teile.balken),
      h('div', { class: 'tour-inhalt', 'aria-live': 'polite' }, teile.zaehler, teile.titel, teile.text),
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
    fuege(wurzel, karte);
  }

  // Rückt den Anfang des Ziels unter die Kopfzeile, falls er nicht im oberen Teil des Bildes liegt.
  function rueckeInsBild(ziel) {
    const unten = element => (element && element.getClientRects().length ? element.getBoundingClientRect().bottom : 0);
    const frei = Math.max(unten(wurzel.querySelector('.kopf')), unten(wurzel.querySelector('.unterleiste'))) + 16;
    const oben = ziel.getBoundingClientRect().top;
    if (oben >= frei && oben <= window.innerHeight * 0.4) return;
    const ruhig = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollBy({ top: oben - frei, behavior: ruhig ? 'auto' : 'smooth' });
  }

  // Nach jedem Zeichnen: Karte füllen, Ziel markieren.
  function zeige() {
    const schritt = offener();
    for (const alt of wurzel.querySelectorAll('[data-tour-aktiv]')) alt.removeAttribute('data-tour-aktiv');
    document.documentElement.toggleAttribute('data-tour-laeuft', !!schritt);
    if (!schritt) { if (karte) { karte.hidden = true; delete karte.dataset.schritt; } fuehrt = false; return; }
    if (!karte) baue();
    if (karte.dataset.schritt !== String(schritt.nr)) {
      karte.dataset.schritt = String(schritt.nr);
      teile.zaehler.textContent = `Demo-Tour · ${schritt.nr} von ${anzahl}`;
      teile.titel.textContent = schritt.titel;
      teile.text.textContent = schritt.text;
      teile.balken.style.setProperty('--tour-anteil', String(schritt.nr / anzahl));
      const letzter = schritt.nr === anzahl;
      teile.zurueck.hidden = schritt.nr === 1;
      teile.weiter.hidden = letzter;
      teile.beenden.textContent = letzter ? 'Tour beenden' : 'Beenden';
      teile.beenden.classList.toggle('tour-knopf-haupt', letzter);
      teile.beenden.classList.toggle('tour-knopf-leise', !letzter);
    }
    karte.hidden = false;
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
