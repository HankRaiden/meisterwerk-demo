// Ein Zustand für die ganze Demo. Ansichten lesen ihn und melden Änderungen
// über aendere(). Gespeichert wird im Browser des Besuchers; ist der Speicher
// gesperrt oder beschädigt, läuft die Demo mit dem Beispiel weiter.
import { saubereWerk, leereWerk } from './kern/werk.js';
import { STANDARD as PREISHEBEL } from './kern/preishebel.js';
import { STANDARD as FAHRPLAN } from './kern/fahrplan.js';
import { istStand, gueltigeStunden } from './kern/alltag.js';
import { gewaehltesSchema } from './farbschema.js';

export const SCHLUESSEL = 'mw:zustand:v1';
const VERSION = 1;
const MODI = ['beispiel', 'eigen'];
const SICHTEN = ['inhaber', 'team', 'kaeufer'];
const SCHEMATA = ['auto', 'hell', 'dunkel'];

const STAMMDATEIEN = ['formel', 'massnahmen', 'kaeuferbrille', 'schritte', 'pakete', 'tour', 'tour-nutzen', 'unterlagen', 'woerter', 'werk'];
const BEISPIELDATEIEN = ['unternehmen', 'vertretung', 'ablaeufe', 'vertraege', 'kennzahlen', 'marktstellung', 'kaeuferbrille'];

// Lädt alle Datendateien. holen(pfad) verhält sich wie fetch.
export async function ladeStamm(holen = pfad => fetch(pfad)) {
  const lade = async pfad => {
    const antwort = await holen(pfad);
    if (!antwort.ok) throw new Error(`Datei fehlt: ${pfad}`);
    return antwort.json();
  };
  const [stammTeile, beispielTeile] = await Promise.all([
    Promise.all(STAMMDATEIEN.map(name => lade(`daten/${name}.json`))),
    Promise.all(BEISPIELDATEIEN.map(name => lade(`daten/beispiel/${name}.json`))),
  ]);
  const stamm = Object.fromEntries(STAMMDATEIEN.map((name, i) => [name, stammTeile[i]]));
  stamm.beispiel = Object.fromEntries(BEISPIELDATEIEN.map((name, i) => [name, beispielTeile[i]]));
  return stamm;
}

const kopie = x => JSON.parse(JSON.stringify(x));

// Kennung für den Stand der Beispieldaten. Ändern sich die Daten, wird ein
// gespeichertes Beispiel ersetzt, statt mit alter Form weiterzurechnen.
export function beispielMarke(stamm) {
  const text = JSON.stringify(stamm.beispiel);
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

const frischesBeispiel = stamm => ({ ...kopie(stamm.beispiel), wunschtermin: null });
const frischeAnnahmen = () => ({ preishebel: { ...PREISHEBEL }, fahrplan: { ...FAHRPLAN } });
// Alltag des Inhabers: verteilte Aufgaben je Modus. null heißt: Stand des Beispiels.
const frischerAlltag = () => ({ aufgaben: { beispiel: null, eigen: null }, verlauf: [], unterlagen: { beispiel: null, eigen: [] }, woche: { eigen: null } });

export function startzustand(stamm) {
  return {
    version: VERSION,
    modus: 'beispiel',
    sicht: 'inhaber',
    schema: 'auto',
    schrift: 'normal',
    beispiel: frischesBeispiel(stamm),
    beispielMarke: beispielMarke(stamm),
    eigen: null,
    entwurf: null,
    erledigt: { beispiel: [], eigen: [] },
    annahmen: frischeAnnahmen(),
    wasWaereWenn: null,
    mappeErstellt: false,
    tour: { gesehen: false, schritt: null },
    alltag: frischerAlltag(),
    werk: saubereWerk(null),
  };
}

const istObjekt = x => x !== null && typeof x === 'object' && !Array.isArray(x);

// Ein gelesener Stand gilt nur, wenn seine Form stimmt. Sonst Startzustand.
function gueltig(z) {
  if (!istObjekt(z) || z.version !== VERSION) return false;
  if (!MODI.includes(z.modus) || !SICHTEN.includes(z.sicht) || !SCHEMATA.includes(z.schema)) return false;
  if (z.modus === 'eigen' && !istObjekt(z.eigen)) return false;
  if (z.eigen !== null && !(istObjekt(z.eigen) && istObjekt(z.eigen.messwerte) && istObjekt(z.eigen.kaeuferbrille))) return false;
  if (!istObjekt(z.erledigt) || !Array.isArray(z.erledigt.beispiel) || !Array.isArray(z.erledigt.eigen)) return false;
  if (!istObjekt(z.annahmen) || !istObjekt(z.annahmen.preishebel) || !istObjekt(z.annahmen.fahrplan)) return false;
  if (!istObjekt(z.tour)) return false;
  if (z.wasWaereWenn !== null && !istObjekt(z.wasWaereWenn)) return false;
  const b = z.beispiel;
  if (!istObjekt(b) || !istObjekt(b.unternehmen) || !istObjekt(b.kaeuferbrille) || !istObjekt(b.kennzahlen)) return false;
  const listen = [b.vertretung && b.vertretung.personen, b.vertretung && b.vertretung.bereiche, b.vertretung && b.vertretung.urlaubstests,
    b.ablaeufe && b.ablaeufe.ablaeufe, b.vertraege && b.vertraege.vertraege, b.vertraege && b.vertraege.kunden,
    b.vertraege && b.vertraege.vorschlaege, b.marktstellung && b.marktstellung.leistungsarten];
  return listen.every(Array.isArray);
}

// Ältere Stände kennen den Alltag noch nicht. Fehlendes und Verformtes wird leer ergänzt.
function ergaenzeAlltag(z) {
  const a = istObjekt(z.alltag) ? z.alltag : {};
  const aufgaben = istObjekt(a.aufgaben) ? a.aufgaben : {};
  const karte = x => (istObjekt(x) ? x : null);
  const unterlagen = istObjekt(a.unterlagen) ? a.unterlagen : {};
  const liste = x => (Array.isArray(x) ? x.filter(id => typeof id === 'string') : null);
  z.alltag = { ...a, aufgaben: { beispiel: karte(aufgaben.beispiel), eigen: karte(aufgaben.eigen) },
    verlauf: (Array.isArray(a.verlauf) ? a.verlauf : []).filter(istStand),
    unterlagen: { beispiel: liste(unterlagen.beispiel), eigen: liste(unterlagen.eigen) || [] },
    woche: { eigen: istObjekt(a.woche) && gueltigeStunden(a.woche.eigen) ? a.woche.eigen : null } };
}

export const istGueltigerStand = z => gueltig(z);

// Macht einen gelesenen Stand benutzbar: ergänzt, was ältere Stände nicht kennen,
// und beginnt das Beispiel frisch, wenn sich dessen Daten geändert haben.
function bereite(zustand, stamm) {
  ergaenzeAlltag(zustand);
  zustand.werk = saubereWerk(zustand.werk);
  zustand.schrift = zustand.schrift === 'gross' ? 'gross' : 'normal';
  if (zustand.beispielMarke !== beispielMarke(stamm)) {
    zustand.beispiel = frischesBeispiel(stamm);
    zustand.beispielMarke = beispielMarke(stamm);
    zustand.erledigt.beispiel = [];
    zustand.mappeErstellt = false;
    zustand.alltag.aufgaben.beispiel = null;
    zustand.alltag.verlauf = zustand.alltag.verlauf.filter(e => e.modus !== 'beispiel');
    zustand.alltag.unterlagen.beispiel = null;
    leereWerk(zustand.werk, 'beispiel');
  }
  return zustand;
}

export function erzeugeSpeicher(stamm, ablage) {
  let zustand = null;
  try {
    const roh = ablage.getItem(SCHLUESSEL);
    const gelesen = roh ? JSON.parse(roh) : null;
    if (gueltig(gelesen)) zustand = bereite(gelesen, stamm);
  } catch { /* gesperrt oder beschädigt: Startzustand */ }
  if (!zustand) {
    zustand = startzustand(stamm);
    // Wer auf der Landingpage Hell oder Dunkel gewählt hat, sieht die Demo genauso.
    zustand.schema = gewaehltesSchema(ablage) || zustand.schema;
  }

  const abonnenten = new Set();
  // Zählt hoch, wenn die Grundlage wechselt (zurückgesetzt, gelöscht). Offene Bildschirme zeichnen dann neu.
  let fassung = 0;

  function sichern() {
    try { ablage.setItem(SCHLUESSEL, JSON.stringify(zustand)); } catch { /* gilt dann nur für diesen Lauf */ }
    for (const fn of [...abonnenten]) {
      try { fn(zustand); } catch (fehler) { if (typeof console !== 'undefined') console.error(fehler); }
    }
  }

  return {
    lies: () => zustand,
    aendere(fn) { fn(zustand); sichern(); },
    abonniere(fn) { abonnenten.add(fn); return () => abonnenten.delete(fn); },
    fassung: () => fassung,
    // Letzter Ausweg, wenn mit dem gespeicherten Stand nicht zu rechnen ist.
    beginneNeu() { zustand = startzustand(stamm); fassung++; sichern(); },
    // Leert alles, was der Besucher am Beispiel verändert hat. Eigene Zahlen bleiben.
    setzeBeispielZurueck() {
      zustand.beispiel = frischesBeispiel(stamm);
      zustand.erledigt.beispiel = [];
      zustand.annahmen = frischeAnnahmen();
      zustand.wasWaereWenn = null;
      zustand.mappeErstellt = false;
      zustand.alltag.aufgaben.beispiel = null;
      zustand.alltag.verlauf = zustand.alltag.verlauf.filter(e => e.modus !== 'beispiel');
      zustand.alltag.unterlagen.beispiel = null;
      leereWerk(zustand.werk, 'beispiel');
      zustand.sicht = 'inhaber';
      fassung++;
      sichern();
    },
    // Ersetzt den Stand durch einen aus einer Datei. Schema, Schriftgröße und Tour gehören zum Gerät und bleiben.
    uebernimm(neu) {
      if (!gueltig(neu)) return false;
      const { schema, tour, schrift } = zustand;
      zustand = bereite(JSON.parse(JSON.stringify(neu)), stamm);
      zustand.schema = schema;
      zustand.schrift = schrift;
      zustand.tour = tour;
      zustand.sicht = 'inhaber';
      fassung++;
      sichern();
      return true;
    },
    loescheEigeneZahlen() {
      zustand.eigen = null;
      zustand.entwurf = null;
      zustand.erledigt.eigen = [];
      zustand.alltag.aufgaben.eigen = null;
      zustand.alltag.verlauf = zustand.alltag.verlauf.filter(e => e.modus !== 'eigen');
      zustand.alltag.unterlagen.eigen = [];
      zustand.alltag.woche.eigen = null;
      leereWerk(zustand.werk, 'eigen');
      zustand.modus = 'beispiel';
      fassung++;
      sichern();
    },
  };
}
