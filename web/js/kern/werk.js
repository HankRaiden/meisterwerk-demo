// Runde 2: Werkzeuge für Inhaber und Betrieb. Jedes Werkzeug speichert einen
// Wert je Modus (Beispiel, eigene Zahlen). null heißt: Stand des Beispiels
// oder leer. Jede Lese-Funktion säubert, was sie findet; so schadet auch eine
// verformte Datei nicht.
import { bankblatt } from './alltag.js';

export const WERK_IDS = ['notfall', 'danach', 'kurzprofil', 'teamfragen', 'freiheit', 'brief', 'rahmen', 'wunschkaeufer', 'vertragsrechner'];

const GRENZE = 6000;   // Zeichen je Wert, als JSON gemessen
const istObjekt = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const brauchbar = x => (istObjekt(x) && JSON.stringify(x).length <= GRENZE ? x : null);
const text = (x, laenge) => (typeof x === 'string' ? x.trim().slice(0, laenge) : '');

export function saubereWerk(roh) {
  const quelle = istObjekt(roh) ? roh : {};
  return Object.fromEntries(WERK_IDS.map(id => {
    const w = istObjekt(quelle[id]) ? quelle[id] : {};
    return [id, { beispiel: brauchbar(w.beispiel), eigen: brauchbar(w.eigen) }];
  }));
}

export function leereWerk(werk, modus) { for (const id of WERK_IDS) werk[id][modus] = null; }

// Der gespeicherte Wert, sonst im Beispiel dessen Vorgabe, sonst nichts.
function roh(zustand, stamm, modus, id) {
  const w = zustand.werk && zustand.werk[id] ? zustand.werk[id][modus] : null;
  if (istObjekt(w)) return w;
  return modus === 'beispiel' && istObjekt(stamm.werk[id].beispiel) ? stamm.werk[id].beispiel : {};
}

// Notfallkoffer: was bereitliegt, wo der Koffer liegt und wer davon weiß.
export function notfallVon(zustand, stamm, modus) {
  const w = roh(zustand, stamm, modus, 'notfall');
  const bekannt = stamm.werk.notfall.gruppen.flatMap(g => g.dinge.map(x => x.id));
  const da = [...new Set(Array.isArray(w.da) ? w.da : [])].filter(id => bekannt.includes(id));
  return { da, ort: text(w.ort, 80), wer: text(w.wer, 80) };
}

export function notfallstand(daten, wert) {
  const gruppen = daten.gruppen.map(g => {
    const dinge = g.dinge.map(x => ({ ...x, da: wert.da.includes(x.id) }));
    return { id: g.id, name: g.name, gesamt: dinge.length, vorhanden: dinge.filter(x => x.da).length, dinge };
  });
  const gesamt = gruppen.reduce((s, g) => s + g.gesamt, 0);
  const vorhanden = gruppen.reduce((s, g) => s + g.vorhanden, 0);
  return { gesamt, vorhanden, gruppen, ort: wert.ort, wer: wert.wer, bereit: vorhanden === gesamt && wert.ort !== '' && wert.wer !== '' };
}

// Das Leben danach: fünf Fragen an den Inhaber selbst. Antworten: ja, teil, nein.
const ANTWORTEN = ['ja', 'teil', 'nein'];

export function danachVon(zustand, stamm, modus) {
  const w = roh(zustand, stamm, modus, 'danach');
  return Object.fromEntries(stamm.werk.danach.fragen.map(f => [f.id, ANTWORTEN.includes(w[f.id]) ? w[f.id] : null]));
}

export function danachstand(daten, wert) {
  const fragen = daten.fragen.map(f => ({ ...f, antwort: wert[f.id] }));
  const geklaert = fragen.filter(f => f.antwort === 'ja').length;
  const teil = fragen.filter(f => f.antwort === 'teil').length;
  return { gesamt: fragen.length, geklaert, teil, offen: fragen.length - geklaert - teil, beantwortet: fragen.filter(f => f.antwort !== null).length, fragen };
}

// Kurzprofil ohne Namen: eine Seite für die erste Ansprache. Keine Euro, kein Name, kein Ort.
export function kurzprofilVon(zustand, stamm, modus) {
  const w = roh(zustand, stamm, modus, 'kurzprofil');
  return { branche: text(w.branche, 80), region: text(w.region, 80), groesse: text(w.groesse, 80), satz: text(w.satz, 200), kontakt: text(w.kontakt, 80) };
}

const RECHTSFORM = [/\b(gmbh|ohg|gbr)\b/i, /(^|[^A-Za-zÄÖÜäöüß])(AG|KG|UG|e\.\s?K\.?)(?![A-Za-zÄÖÜäöüß])/];

export function kurzprofil(stamm, zustand, lage, wert) {
  const eigen = lage.modus === 'eigen';
  const blatt = bankblatt(stamm, zustand, lage);
  const name = eigen ? '' : zustand.beispiel.unternehmen.name;
  const satz = wert.satz || (eigen ? '' : zustand.beispiel.marktstellung.satz);
  const zeilen = [
    { id: 'branche', name: 'Branche', wert: wert.branche },
    { id: 'region', name: 'Region', wert: wert.region },
    { id: 'groesse', name: 'Größe', wert: wert.groesse },
    { id: 'satz', name: 'Wofür das Unternehmen steht', wert: satz },
    { id: 'termin', name: 'Übergabe gewünscht', wert: lage.wunschtermin ? lage.wunschtermin.slice(0, 4) : '' },
    { id: 'stand', name: 'Stand der Vorbereitung', wert: `${blatt.belegt} von 100 Punkten belegt` },
    { id: 'unterlagen', name: 'Unterlagen für die Prüfung', wert: `${blatt.unterlagen.vorhanden} von ${blatt.unterlagen.gesamt} liegen bereit` },
    { id: 'kontakt', name: 'Kontakt über', wert: wert.kontakt },
  ];
  const frei = [wert.branche, wert.region, wert.groesse, satz, wert.kontakt].join(' \n ');
  const verraet = (name !== '' && frei.toLowerCase().includes(name.toLowerCase())) || RECHTSFORM.some(r => r.test(frei));
  const pruefungen = [
    { id: 'name', ok: !verraet, text: verraet ? 'Im Text steht der Name oder eine Rechtsform. Damit ist das Profil nicht mehr anonym.' : 'Kein Name und keine Rechtsform im Text.' },
    { id: 'satz', ok: satz !== '', text: satz !== '' ? 'Ein Satz sagt, wofür das Unternehmen steht.' : 'Es fehlt der Satz, wofür das Unternehmen steht.' },
    { id: 'kontakt', ok: wert.kontakt !== '', text: wert.kontakt !== '' ? 'Ein Kontakt ist genannt.' : 'Es fehlt, über wen ein Interessent Sie erreicht. Meist ist das ein Berater, nicht Sie selbst.' },
    { id: 'stand', ok: blatt.belegt >= 50, text: blatt.belegt >= 50 ? 'Mehr als die Hälfte der Punkte ist belegt.' : `Heute sind ${blatt.belegt} von 100 Punkten belegt. Ein Interessent fragt nach Belegen.` },
  ];
  return { monat: lage.heute, zeilen, pruefungen };
}

// Fragebogen fürs Team: Strichliste, wofür das Team den Chef fragen musste.
export function teamfragenVon(zustand, stamm, modus) {
  const w = roh(zustand, stamm, modus, 'teamfragen');
  const ganz = x => (typeof x === 'number' && Number.isFinite(x) ? Math.min(99, Math.max(0, Math.floor(x))) : 0);
  return Object.fromEntries(stamm.werk.teamfragen.gruende.map(g => [g.id, ganz(w[g.id])]));
}

export function teamfragenstand(daten, wert) {
  const gesamt = daten.gruende.reduce((s, g) => s + wert[g.id], 0);
  const zeilen = daten.gruende.map((g, i) => ({ ...g, anzahl: wert[g.id], anteil: gesamt ? Math.round(100 * wert[g.id] / gesamt) : 0, i }))
    .sort((a, b) => b.anzahl - a.anzahl || a.i - b.i).map(({ i, ...rest }) => rest);
  return { gesamt, zeilen, spitze: gesamt ? zeilen[0] : null };
}

// Freiheitszahl: Was muss nach dem Verkauf übrig bleiben? Einfache Rechnung,
// ohne Steuern, Zinsen und Teuerung. Die Zahlen verlassen den Browser nie.
const GELD_MAX = 999999999;
const geld = x => (typeof x === 'number' && Number.isFinite(x) && x >= 0 && x <= GELD_MAX ? x : null);

export function freiheitVon(zustand, stamm, modus) {
  const w = roh(zustand, stamm, modus, 'freiheit');
  const jahre = typeof w.jahre === 'number' && Number.isFinite(w.jahre) && Math.floor(w.jahre) >= 1 && Math.floor(w.jahre) <= 60 ? Math.floor(w.jahre) : null;
  const u = w.umschlag;
  const umschlag = istObjekt(u) && geld(u.betrag) !== null && u.betrag > 0 && typeof u.monat === 'string' && /^\d{4}-\d{2}$/.test(u.monat)
    ? { betrag: u.betrag, monat: u.monat } : null;
  return { bedarf: geld(w.bedarf), einkommen: geld(w.einkommen), jahre, ruecklagen: geld(w.ruecklagen), umschlag };
}

export function freiheitszahl(wert, preis) {
  if (wert.bedarf === null || wert.bedarf <= 0 || wert.jahre === null) return { vollstaendig: false, luecke: null, summe: null, zahl: null, vergleich: null };
  const luecke = Math.max(0, wert.bedarf - (wert.einkommen || 0));
  const summe = luecke * 12 * wert.jahre;
  const zahl = Math.max(0, summe - (wert.ruecklagen || 0));
  const vergleich = preis ? { unten: preis.preisUnten, oben: preis.preisOben, lage: zahl < preis.preisUnten ? 'darunter' : zahl <= preis.preisOben ? 'darin' : 'darueber' } : null;
  return { vollstaendig: true, luecke, summe, zahl, vergleich };
}

// Brief an den Nachfolger: fünf Absätze, die nur der Inhaber schreiben kann.
export function briefVon(zustand, stamm, modus) {
  const w = roh(zustand, stamm, modus, 'brief');
  return Object.fromEntries(stamm.werk.brief.absaetze.map(a => [a.id, text(w[a.id], 600)]));
}

export function briefstand(daten, wert) {
  const absaetze = daten.absaetze.map(a => ({ ...a, text: wert[a.id] || '' }));
  const geschrieben = absaetze.filter(a => a.text !== '').length;
  return { gesamt: absaetze.length, geschrieben, absaetze, fertig: geschrieben === absaetze.length };
}

// Entscheidungsrahmen: Wer darf was entscheiden, ohne den Inhaber zu fragen?
export const RAHMEN_BETRAG_MAX = 9999999;

export function rahmenVon(zustand, stamm, modus) {
  const w = roh(zustand, stamm, modus, 'rahmen');
  return Object.fromEntries(stamm.werk.rahmen.entscheidungen.map(e => {
    const x = istObjekt(w[e.id]) ? w[e.id] : {};
    const betrag = e.betrag && typeof x.betrag === 'number' && Number.isFinite(x.betrag) && Math.floor(x.betrag) >= 1 && x.betrag <= RAHMEN_BETRAG_MAX ? Math.floor(x.betrag) : null;
    return [e.id, { wer: text(x.wer, 40), betrag }];
  }));
}

export function rahmenstand(daten, wert) {
  const zeilen = daten.entscheidungen.map(e => {
    const { wer, betrag } = wert[e.id];
    const geregelt = wer !== '' && (!e.betrag || betrag !== null);
    const fehlt = !e.betrag || geregelt ? null : wer !== '' ? 'betrag' : betrag !== null ? 'wer' : null;
    return { ...e, wer, betrag, geregelt, fehlt };
  });
  return { gesamt: zeilen.length, geregelt: zeilen.filter(z => z.geregelt).length, zeilen };
}

// Wunschkäufer: drei Fragen an den Inhaber und was aus den Antworten folgt.
export function wunschVon(zustand, stamm, modus) {
  const w = roh(zustand, stamm, modus, 'wunschkaeufer');
  const wert = Object.fromEntries(stamm.werk.wunschkaeufer.fragen.map(f => [f.id, f.antworten.some(a => a.id === w[f.id]) ? w[f.id] : null]));
  return { ...wert, nicht: text(w.nicht, 200) };
}

export function wunschstand(daten, wert) {
  const fragen = daten.fragen.map(f => ({ id: f.id, frage: f.frage, kurz: f.kurz, antwort: f.antworten.find(a => a.id === wert[f.id]) || null }));
  const offen = fragen.filter(f => f.antwort === null).length;
  const folgen = fragen.filter(f => f.antwort).map(f => ({ frage: f.id, text: f.antwort.folge, route: f.antwort.route, ort: f.antwort.ort }));
  return { gesamt: fragen.length, beantwortet: fragen.length - offen, vollstaendig: offen === 0, fragen, folgen, nicht: wert.nicht || '' };
}

// Vertrags-Rechner: Wie viele laufende Verträge fehlen bis zum Ziel der Formel?
const zahlIn = (x, min, max) => (typeof x === 'number' && Number.isFinite(x) && x >= min && x <= max ? x : null);

export function vertragVon(zustand, stamm, modus) {
  const w = roh(zustand, stamm, modus, 'vertragsrechner');
  const ganz = x => (x === null ? null : Math.floor(x));
  return {
    umsatz: ganz(zahlIn(w.umsatz, 1, GELD_MAX)),
    anteil: zahlIn(w.anteil, 0, 100),
    ziel: zahlIn(w.ziel, 1, 100) ?? stamm.werk.vertragsrechner.ziel,
    vertragswert: ganz(zahlIn(w.vertragswert, 1, GELD_MAX)),
  };
}

const monateZwischen = (von, bis) => {
  const [j1, m1] = von.split('-').map(Number), [j2, m2] = bis.split('-').map(Number);
  return (j2 - j1) * 12 + (m2 - m1);
};

export function vertragsluecke(wert, heute, wunschtermin) {
  if (wert.umsatz === null || wert.anteil === null) return { vollstaendig: false, heuteEuro: null, zielEuro: null, luecke: null, vertraege: null, erreicht: false, takt: null };
  const heuteEuro = Math.round(wert.umsatz * wert.anteil / 100);
  const zielEuro = Math.round(wert.umsatz * wert.ziel / 100);
  const luecke = Math.max(0, zielEuro - heuteEuro);
  const vertraege = wert.vertragswert === null ? null : Math.ceil(luecke / wert.vertragswert);
  const monate = wunschtermin ? monateZwischen(heute, wunschtermin) : 0;
  const takt = vertraege && monate > 0 ? { monate, proJahr: Math.min(vertraege, Math.ceil(vertraege * 12 / monate)) } : null;
  return { vollstaendig: vertraege !== null, heuteEuro, zielEuro, luecke, vertraege, erreicht: luecke === 0, takt };
}

// Karte im Cockpit: je Werkzeug ein Satz zum Stand, ohne Beträge. Was nur den Inhaber
// angeht (Freiheitszahl, Leben danach, Wunschkäufer), gehört nicht auf den ersten Bildschirm.
export function werkzeugkarte(stamm, zustand, modus) {
  const koffer = notfallstand(stamm.werk.notfall, notfallVon(zustand, stamm, modus));
  const rahmen = rahmenstand(stamm.werk.rahmen, rahmenVon(zustand, stamm, modus));
  const v = vertragsluecke(vertragVon(zustand, stamm, modus), null, null);
  const brief = briefstand(stamm.werk.brief, briefVon(zustand, stamm, modus));
  return [
    { route: 'notfall', name: 'Notfallkoffer', text: `${koffer.vorhanden} von ${koffer.gesamt} Dingen ${koffer.vorhanden === 1 ? 'liegt' : 'liegen'} bereit.` },
    { route: 'rahmen', name: 'Entscheidungsrahmen', text: `${rahmen.geregelt} von ${rahmen.gesamt} Entscheidungen trifft Ihr Team ohne Sie.` },
    { route: 'vertragsrechner', name: 'Vertrags-Rechner', text: !v.vollstaendig ? 'Noch nicht gerechnet.' : v.erreicht ? 'Das Ziel ist erreicht.' : v.vertraege === 1 ? '1 Vertrag fehlt bis zum Ziel.' : `${v.vertraege} Verträge fehlen bis zum Ziel.` },
    { route: 'brief', name: 'Brief an den Nachfolger', text: `${brief.geschrieben} von ${brief.gesamt} Absätzen ${brief.geschrieben === 1 ? 'ist' : 'sind'} geschrieben.` },
  ];
}
