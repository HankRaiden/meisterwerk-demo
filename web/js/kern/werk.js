// Runde 2: Werkzeuge für Inhaber und Betrieb. Jedes Werkzeug speichert einen
// Wert je Modus (Beispiel, eigene Zahlen). null heißt: Stand des Beispiels
// oder leer. Jede Lese-Funktion säubert, was sie findet; so schadet auch eine
// verformte Datei nicht.
export const WERK_IDS = ['notfall', 'danach'];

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
