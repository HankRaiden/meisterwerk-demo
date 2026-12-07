// Start der Demo: lädt die Daten, verbindet Speicher, Router, Schale und
// Ansichten. Nach jeder Änderung wird die Lage neu gerechnet und die offene
// Ansicht aufgefrischt, damit sich Score, Euro und Stunden überall zugleich bewegen.
import { ladeStamm, erzeugeSpeicher } from './zustand.js';
import { leiteAb } from './kern/ableitung.js';
import { erlaubt, startroute } from './sichten.js';
import { erzeugeRouter } from './router.js';
import { zeichneSchale, aktualisiereSchale, erzeugeMelder } from './schale.js';
import { h, leere, fuege } from './dom.js';
import { erzeugeTour } from './tour.js';
import { hatZugang } from './zugang.js';
import { spieleUebergang } from './uebergang.js';
import { verbindung, geraetetyp } from './verbindung.js';
import { cockpit } from './ansichten/cockpit.js';
import { schritt } from './ansichten/schritt.js';
import { exitScore } from './ansichten/exit-score.js';
import { kaeuferbrille } from './ansichten/kaeuferbrille.js';
import { aktionsplan } from './ansichten/aktionsplan.js';
import { preishebel } from './ansichten/preishebel.js';
import { fahrplan } from './ansichten/fahrplan.js';
import { uebergabemappe } from './ansichten/uebergabemappe.js';
import { eigeneZahlen } from './ansichten/eigene-zahlen.js';
import { ergebnis } from './ansichten/ergebnis.js';
import { teamStart } from './ansichten/team-start.js';
import { pakete } from './ansichten/pakete.js';
import { einordnung } from './ansichten/einordnung.js';

const NOCH_OFFEN = ['kontakt'];
const platzhalter = { titel: () => 'Folgt', zeichne(el) { fuege(el, h('div', { class: 'seite' }, h('h1', null, 'Dieser Bildschirm folgt.'))); } };

const ANSICHTEN = { cockpit, schritt, 'exit-score': exitScore, kaeuferbrille, aktionsplan, preishebel, fahrplan, uebergabemappe, 'meine-zahlen': eigeneZahlen, ergebnis, heute: teamStart, pakete, einordnung, ...Object.fromEntries(NOCH_OFFEN.map(name => [name, platzhalter])) };

const heute = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };

function wendeSchemaAn(wahl) {
  const dunkel = wahl === 'dunkel' || (wahl === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.schema = dunkel ? 'dunkel' : 'hell';
}

async function starte() {
  let ablage;
  try { ablage = window.localStorage; } catch { /* gesperrt */ }
  // Die Demo öffnet sich erst mit E-Mail-Adresse (Landingpage).
  if (!hatZugang(ablage)) { window.location.replace('/#demo-starten'); return; }
  // Erstes Öffnen im Tab: kurzer Übergang, und der Start wird gezählt. Die Meldung blockiert nie.
  if (spieleUebergang()) verbindung.meldeStart({ geraet: geraetetyp() });

  const wurzel = document.querySelector('[data-schale]');
  let stamm;
  try {
    stamm = await ladeStamm();
  } catch (fehler) {
    console.error(fehler);
    wurzel.querySelector('[data-ladetext]').textContent = 'Die Demo konnte nicht geladen werden. Bitte laden Sie die Seite neu.';
    document.documentElement.dataset.bereit = 'fehler';
    return;
  }

  const speicher = erzeugeSpeicher(stamm, ablage);
  let lage = leiteAb(stamm, speicher.lies(), heute());

  let router;
  let offen = null;          // { ansicht, route }
  const k = {
    stamm, speicher,
    get zustand() { return speicher.lies(); },
    get lage() { return lage; },
    route: null, parameter: null,
    geheZu: route => router.geheZu(route),
    melde: () => {},
    befehle: {},
  };

  const tour = erzeugeTour(stamm.tour, { wurzel, speicher, geheZu: route => router.geheZu(route), route: () => k.route, melde: text => k.melde(text) });
  k.befehle.tourStarten = () => tour.starte();

  wendeSchemaAn(k.zustand.schema);
  zeichneSchale(wurzel, k);
  k.melde = erzeugeMelder(wurzel);
  const haupt = wurzel.querySelector('main');

  function zeichne(ziel, erstesMal) {
    const ansicht = ANSICHTEN[ziel.schluessel];
    k.route = ziel.route; k.parameter = ziel.parameter;
    offen = { ansicht, route: ziel.route };
    leere(haupt);
    ansicht.zeichne(haupt, k);
    document.title = `${ansicht.titel(k)} · Meisterwerk`;
    aktualisiereSchale(wurzel, k);
    if (!erstesMal) {
      window.scrollTo(0, 0);
      const titel = haupt.querySelector('h1');
      if (titel) { titel.setAttribute('tabindex', '-1'); titel.focus({ preventScroll: true }); }
    }
    tour.zeige();
  }

  let erstesMal = true;
  router = erzeugeRouter({
    ansichten: ANSICHTEN,
    erlaubt: route => erlaubt(k.zustand.sicht, route),
    startroute: () => startroute(k.zustand.sicht),
    beiWechsel: ziel => { zeichne(ziel, erstesMal); erstesMal = false; },
  });

  speicher.abonniere(() => {
    lage = leiteAb(stamm, speicher.lies(), heute());
    wendeSchemaAn(k.zustand.schema);
    // Nach einem Wechsel der Sicht kann der offene Bildschirm gesperrt sein.
    if (!erlaubt(k.zustand.sicht, k.route)) { router.pruefe(); return; }
    if (offen.ansicht.aktualisiere) offen.ansicht.aktualisiere(haupt, k);
    else { leere(haupt); offen.ansicht.zeichne(haupt, k); }
    document.title = `${offen.ansicht.titel(k)} · Meisterwerk`;
    aktualisiereSchale(wurzel, k);
    tour.zeige();
  });

  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    wendeSchemaAn(k.zustand.schema); aktualisiereSchale(wurzel, k);
  });

  router.starte();
  // Beim ersten Öffnen des Cockpits startet die Tour von selbst.
  if (!k.zustand.tour.gesehen && k.route === 'cockpit') tour.starte();
  document.documentElement.dataset.bereit = 'ja';
}

starte();
