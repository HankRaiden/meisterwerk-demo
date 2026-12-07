// Die Meisterwerk-Formel als Zeichnung: vier Felder um eine Mitte.
// Oben wirkt nach außen (extern), unten nach innen (intern), nach rechts
// steigt der Wert für einen Käufer. Die Landingpage zeichnet dieselben
// Formen fest ins HTML; ein Test hält beide gleich.
import { h, s } from './dom.js';

const SEITE = 136, RUND = 46, LINKS = 48, RECHTS = 300;
export const FELDER = {
  'oben-links': { x: LINKS, y: LINKS }, 'oben-rechts': { x: RECHTS, y: LINKS },
  'unten-links': { x: LINKS, y: RECHTS }, 'unten-rechts': { x: RECHTS, y: RECHTS },
  mitte: { x: 186, y: 186, seite: 112 },
};
// Blattform: zwei gegenüberliegende Ecken spitz, zwei rund.
const blattA = ({ x, y }) => `M${x} ${y}H${x + SEITE - RUND}A${RUND} ${RUND} 0 0 1 ${x + SEITE} ${y + RUND}V${y + SEITE}H${x + RUND}A${RUND} ${RUND} 0 0 1 ${x} ${y + SEITE - RUND}Z`;
const blattB = ({ x, y }) => `M${x + RUND} ${y}H${x + SEITE}V${y + SEITE - RUND}A${RUND} ${RUND} 0 0 1 ${x + SEITE - RUND} ${y + SEITE}H${x}V${y + RUND}A${RUND} ${RUND} 0 0 1 ${x + RUND} ${y}Z`;
export const FELD_PFADE = {
  'oben-links': blattA(FELDER['oben-links']), 'oben-rechts': blattB(FELDER['oben-rechts']),
  'unten-links': blattB(FELDER['unten-links']), 'unten-rechts': blattA(FELDER['unten-rechts']),
};

const ORT = { 'oben-links': 'oben links', 'oben-rechts': 'oben rechts', 'unten-links': 'unten links', 'unten-rechts': 'unten rechts' };

export function lageText(schritt) {
  if (schritt.feld === 'mitte') return 'In der Mitte der Formel. Um sie herum liegen die vier anderen Schritte.';
  return `Lage in der Formel: ${ORT[schritt.feld]}. Wirkt nach ${schritt.wirkung === 'Extern' ? 'außen' : 'innen'}.`;
}

// Kleiner Lageplan: zeigt, wo ein Schritt in der Formel liegt.
export function lageplan(schritte, aktivNr) {
  const aktiv = schritte.find(x => x.nr === aktivNr);
  const felder = schritte.map(x => {
    const eig = { class: 'lageplan-feld', data: { feld: x.feld, aktiv: x.nr === aktivNr } };
    return x.feld === 'mitte'
      ? s('rect', { ...eig, x: FELDER.mitte.x, y: FELDER.mitte.y, width: FELDER.mitte.seite, height: FELDER.mitte.seite })
      : s('path', { ...eig, d: FELD_PFADE[x.feld] });
  });
  return h('figure', { class: 'lageplan', role: 'img', 'aria-label': lageText(aktiv), data: { lageplan: true } },
    s('svg', { viewBox: '40 40 404 404', 'aria-hidden': 'true', focusable: 'false' }, felder),
    h('figcaption', { 'aria-hidden': 'true' }, aktiv.wirkung));
}
