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

// Aushang fürs Team: die nächsten offenen, verteilten Aufgaben. Wer, was, bis wann.
// Bewusst ohne Punkte und ohne Wirkung: Der Aushang hängt im Betrieb.
export function aushang(stand, personen, anzahl = 6) {
  const rolle = id => { const p = personen.find(x => x.id === id); return p ? p.rolle : ''; };
  const offen = stand.zeilen.filter(z => !z.erledigt);
  const verteilt = offen.filter(z => rolle(z.wer) !== '');
  const sortiert = verteilt.map((z, i) => ({ z, i }))
    .sort((a, b) => (a.z.bis || '9999-99').localeCompare(b.z.bis || '9999-99') || a.i - b.i).map(x => x.z);
  return {
    zeilen: sortiert.slice(0, anzahl).map(z => ({ id: z.id, was: z.titel, wer: rolle(z.wer), bis: z.bis, ueberfaellig: z.ueberfaellig })),
    verteilt: verteilt.length,
    weitere: Math.max(0, verteilt.length - anzahl),
    ohne: offen.length - verteilt.length,
    ueberfaellig: verteilt.filter(z => z.ueberfaellig).length,
  };
}

// Verlauf: festgehaltene Stände, je Monat und Modus höchstens einer.
export function istStand(e) {
  return e !== null && typeof e === 'object' && monatszahl(e.monat) !== null && (e.modus === 'beispiel' || e.modus === 'eigen')
    && [e.gesagt, e.belegt, e.offen].every(Number.isFinite);
}

export function haltFest(verlauf, eintrag) {
  if (!istStand(eintrag)) return verlauf;
  const rest = verlauf.filter(e => !(e.monat === eintrag.monat && e.modus === eintrag.modus));
  const { monat, modus, gesagt, belegt, offen } = eintrag;
  return [...rest, { monat, modus, gesagt, belegt, offen }].sort((a, b) => a.monat.localeCompare(b.monat));
}

// Die Stände eines Modus, älteste zuerst. Das Beispiel bringt frühere Stände mit.
export function verlaufVon(zustand, modus, heute) {
  const eigene = ((zustand.alltag && zustand.alltag.verlauf) || []).filter(e => e.modus === modus).map(e => ({ ...e, beispiel: false }));
  const jetzt = monatszahl(heute);
  const vorher = modus === 'beispiel' && jetzt !== null
    ? (zustand.beispiel.unternehmen.verlauf_vorher || [])
      .map(e => ({ monat: monatstext(jetzt - e.vor_monaten), modus, gesagt: e.gesagt, belegt: e.belegt, offen: e.offen, beispiel: true }))
      .filter(e => !eigene.some(x => x.monat === e.monat))
    : [];
  return [...vorher, ...eigene].sort((a, b) => a.monat.localeCompare(b.monat));
}

export function verlaufsstand(eintraege) {
  if (!eintraege.length) return { seit: null, veraenderung: null };
  return { seit: eintraege[0].monat, veraenderung: eintraege[eintraege.length - 1].belegt - eintraege[0].belegt };
}

// Unterlagen-Check: was griffbereit ist. Das Beispiel beginnt mit einem Teil der Liste.
export function unterlagenVon(zustand, stamm, modus) {
  const gespeichert = zustand.alltag && zustand.alltag.unterlagen ? zustand.alltag.unterlagen[modus] : null;
  if (Array.isArray(gespeichert)) return gespeichert;
  return modus === 'beispiel' ? [...stamm.unterlagen.beispiel_vorhanden] : [];
}

export function unterlagenstand(unterlagen, vorhanden) {
  const gruppen = unterlagen.gruppen.map(g => {
    const liste = g.unterlagen.map(u => ({ ...u, da: vorhanden.includes(u.id) }));
    return { id: g.id, name: g.name, gesamt: liste.length, vorhanden: liste.filter(u => u.da).length, unterlagen: liste };
  });
  return { gesamt: gruppen.reduce((s, g) => s + g.gesamt, 0), vorhanden: gruppen.reduce((s, g) => s + g.vorhanden, 0), gruppen };
}

// Blatt für die Bank: der Stand auf einer Seite. Keine Euro, keine Prognose.
export function bankblatt(stamm, zustand, lage) {
  const eigen = lage.modus === 'eigen';
  const personen = zustand.beispiel.vertretung.personen;
  const aufgaben = aufgabenVon(zustand, lage.modus, lage.heute);
  const offen = PLANTEILE.flatMap(teil => lage.plan[teil]).filter(r => !lage.erledigt.includes(r.massnahme.id)).slice(0, 3);
  const verlauf = verlaufVon(zustand, lage.modus, lage.heute);
  const unterlagen = unterlagenstand(stamm.unterlagen, unterlagenVon(zustand, stamm, lage.modus));
  return {
    name: eigen ? 'Ihr Unternehmen' : zustand.beispiel.unternehmen.name,
    monat: lage.heute,
    gesagt: lage.ergebnis.score,
    belegt: lage.ergebnis.score_belegt,
    schritte: stamm.schritte.map(s => {
      const stand = lage.schritte.find(x => x.nr === s.nr);
      return { nr: s.nr, kurz: s.kurz, wirkung: s.wirkung, belegt: stand.punkte_belegt, max: stand.gewicht };
    }),
    ausschluss: { offen: lage.brille.treffer.map(p => p.name), ungeklaert: lage.brille.ungeklaert.length },
    massnahmen: offen.map(r => {
      const a = aufgaben[r.massnahme.id] || {};
      const person = personen.find(p => p.id === a.wer);
      return { id: r.massnahme.id, titel: r.massnahme.titel, wer: person ? (person.inhaber ? 'Inhaber' : person.rolle) : '', bis: monatszahl(a.bis) === null ? '' : a.bis };
    }),
    wunschtermin: lage.wunschtermin,
    beginn: lage.fahrplan ? lage.fahrplan.beginnSpaetestens : null,
    unterlagen: { vorhanden: unterlagen.vorhanden, gesamt: unterlagen.gesamt },
    verlauf: verlauf.length > 1 ? verlaufsstand(verlauf) : null,
  };
}

// Meine Woche: Stunden, die das Tagesgeschäft den Inhaber bindet, und was der
// Plan davon zurückgibt. Die Stunden je Maßnahme sind Annahmen des Katalogs.
export const ARBEITSWOCHEN = 46;
export const gueltigeStunden = n => typeof n === 'number' && Number.isFinite(n) && n >= 1 && n <= 100;

export function wochenstand(stamm, zustand, lage) {
  const eigen = lage.modus === 'eigen';
  const roh = eigen ? (zustand.alltag && zustand.alltag.woche ? zustand.alltag.woche.eigen : null) : zustand.beispiel.unternehmen.inhaber_stunden;
  const basis = gueltigeStunden(roh) ? roh : null;
  const personen = zustand.beispiel.vertretung.personen;
  const aufgaben = aufgabenVon(zustand, lage.modus, lage.heute);
  const zeilen = PLANTEILE.flatMap(teil => lage.plan[teil]).filter(r => (r.massnahme.entlastung_std || 0) > 0).map(r => {
    const a = aufgaben[r.massnahme.id] || {};
    const person = personen.find(p => p.id === a.wer);
    return { id: r.massnahme.id, titel: r.massnahme.titel, stunden: r.massnahme.entlastung_std, erledigt: lage.erledigt.includes(r.massnahme.id),
      wer: person ? (person.inhaber ? 'Inhaber' : person.rolle) : '', bis: monatszahl(a.bis) === null ? '' : a.bis };
  }).sort((a, b) => b.stunden - a.stunden);
  const zurueck = zeilen.reduce((s, x) => s + x.stunden, 0);
  const erreicht = zeilen.filter(x => x.erledigt).reduce((s, x) => s + x.stunden, 0);
  return { basis, jetzt: basis === null ? null : Math.max(0, basis - erreicht), nachPlan: basis === null ? null : Math.max(0, basis - zurueck),
    zurueck, erreicht, proJahr: Math.round(zurueck * ARBEITSWOCHEN / 10) * 10, zeilen };
}
