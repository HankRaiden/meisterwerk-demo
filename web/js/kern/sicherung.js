// Stand sichern und laden: Der ganze Stand als Datei, damit der Inhaber ihn
// mitnehmen kann. Die Datei wird beim Laden geprüft wie der Speicher selbst.
import { istGueltigerStand } from '../zustand.js';

const ART = 'meisterwerk-stand';
const FASSUNG = 1;

export const dateiname = tag => `${ART}-${tag}.json`;

export function packeStand(zustand, tag) {
  return { art: ART, fassung: FASSUNG, erstellt: tag, zustand };
}

// Liefert { ok: true, zustand, erstellt } oder { ok: false, grund }.
export function leseStand(text) {
  let paket = null;
  try { paket = JSON.parse(text); } catch { return { ok: false, grund: 'unlesbar' }; }
  if (!paket || typeof paket !== 'object' || Array.isArray(paket) || paket.art !== ART) return { ok: false, grund: 'fremd' };
  if (typeof paket.fassung !== 'number' || paket.fassung > FASSUNG) return { ok: false, grund: 'neuer' };
  if (!istGueltigerStand(paket.zustand)) return { ok: false, grund: 'beschaedigt' };
  return { ok: true, zustand: paket.zustand, erstellt: /^\d{4}-\d{2}-\d{2}$/.test(paket.erstellt) ? paket.erstellt : null };
}

// Was in einem Stand steckt, in Zahlen. Für den Satz vor dem Sichern und vor dem Laden.
export function inhaltVon(zustand) {
  const alltag = zustand.alltag || {};
  const karten = alltag.aufgaben || {};
  const unterlagen = alltag.unterlagen || {};
  const anzahl = x => (x && typeof x === 'object' ? Object.keys(x).length : 0);
  return {
    eigeneZahlen: !!zustand.eigen,
    erledigt: zustand.erledigt.beispiel.length + zustand.erledigt.eigen.length,
    aufgaben: anzahl(karten.beispiel) + anzahl(karten.eigen),
    staende: Array.isArray(alltag.verlauf) ? alltag.verlauf.length : 0,
    unterlagen: (Array.isArray(unterlagen.beispiel) ? unterlagen.beispiel.length : 0) + (Array.isArray(unterlagen.eigen) ? unterlagen.eigen.length : 0),
  };
}
