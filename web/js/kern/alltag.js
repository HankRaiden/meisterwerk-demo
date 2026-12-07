// Rechnen für den Alltag des Inhabers. Reine Funktionen: Sie lesen den Stand
// und ändern nichts daran.

import { monatszahl, monatstext } from './fahrplan.js';

// Ausfall-Test: Was steht still, wenn eine Person morgen ausfällt?
// Ein Bereich steht still, wenn ihn außer ihr niemand kann.
export function ausfall(vertretung, personId) {
  const person = vertretung.personen.find(p => p.id === personId);
  if (!person) return null;
  const still = [];
  const weiter = [];
  for (const bereich of vertretung.bereiche) {
    const andere = bereich.koennen.filter(id => id !== personId).map(id => vertretung.personen.find(p => p.id === id)).filter(Boolean);
    if (andere.length) weiter.push({ bereich, uebernimmt: andere });
    else still.push(bereich);
  }
  return { person, gesamt: vertretung.bereiche.length, still, weiter };
}

// Aufgaben verteilen: je Maßnahme, wer sie übernimmt und bis wann.
// Das Beispiel beginnt mit einigen verteilten Maßnahmen, gerechnet ab heute.
export function startAufgaben(beispiel, heute) {
  const jetzt = monatszahl(heute);
  const liste = (beispiel.vertretung && beispiel.vertretung.aufgaben_start) || [];
  if (jetzt === null) return {};
  return Object.fromEntries(liste.map(a => [a.massnahme, { wer: a.wer, bis: monatstext(jetzt + a.in_monaten) }]));
}

export function aufgabenVon(zustand, modus, heute) {
  const gespeichert = zustand.alltag && zustand.alltag.aufgaben ? zustand.alltag.aufgaben[modus] : null;
  if (gespeichert) return gespeichert;
  return modus === 'beispiel' ? startAufgaben(zustand.beispiel, heute) : {};
}

const PLANTEILE = ['tage_30', 'tage_90', 'tage_180', 'spaeter'];

export function aufgabenstand(plan, aufgaben, erledigt, heute) {
  const zeilen = PLANTEILE.flatMap(teil => plan[teil]).map(r => {
    const a = aufgaben[r.massnahme.id] || {};
    const fertig = erledigt.includes(r.massnahme.id);
    const wer = typeof a.wer === 'string' ? a.wer : '';
    const bis = monatszahl(a.bis) === null ? '' : a.bis;
    return { id: r.massnahme.id, titel: r.massnahme.titel, wer, bis, erledigt: fertig, ueberfaellig: !fertig && bis !== '' && bis < heute };
  });
  return {
    gesamt: zeilen.length,
    verteilt: zeilen.filter(x => x.wer !== '').length,
    erledigt: zeilen.filter(x => x.erledigt).length,
    ueberfaellig: zeilen.filter(x => x.ueberfaellig).length,
    zeilen,
  };
}
