// Exit-Score: sechs Messgrößen, gewichtet, zusammen 0 bis 100 Punkte.
// Rechnet wie meisterwerk/score.py im offenen Repo; tests/kern/paritaet.test.mjs
// vergleicht beide.

// Diese Status zählen in den Gesamtscore. Nur "belegt" zählt in den belegten Score.
export const ZAEHLT = ['belegt', 'eigenangabe'];

const istZahl = x => typeof x === 'number' && Number.isFinite(x);

// Kaufmännisch runden, wie kaufm_runden() in Python.
export function kaufmRunden(x) {
  return Math.floor(x + 0.5);
}

// Punkte einer Messgröße: linear zwischen null_bei und voll_bei, begrenzt
// auf 0 bis gewicht. Ein unbekannter Wert zählt 0.
export function punkte(m, wert, anzahlBewertungen) {
  if (!istZahl(wert)) return 0;
  let anteil = (wert - m.null_bei) / (m.voll_bei - m.null_bei);
  anteil = Math.max(0, Math.min(1, anteil));
  if (m.mindest_bewertungen) {
    const anzahl = istZahl(anzahlBewertungen) ? anzahlBewertungen : 0;
    anteil *= Math.min(anzahl, m.mindest_bewertungen) / m.mindest_bewertungen;
  }
  return anteil * m.gewicht;
}

export function stufe(score, formel) {
  for (const s of formel.stufen) if (score <= s.bis) return s.name;
  return formel.stufen[formel.stufen.length - 1].name;
}

// Rechnet den Befund durch.
//   score         zählt belegte Werte und Eigenangaben
//   score_belegt  zählt nur belegte Werte
//   luecken       Kennungen der Messgrößen ohne Wert
export function berechne(befund, formel) {
  const messwerte = (befund && befund.messwerte) || {};
  const zeilen = [];
  const luecken = [];
  let summe = 0;
  let summeBelegt = 0;

  for (const m of formel.messgroessen) {
    const eintrag = messwerte[m.id] || {};
    let wert = istZahl(eintrag.wert) ? eintrag.wert : null;
    let status = eintrag.status || 'unbekannt';
    if (wert === null || !ZAEHLT.includes(status)) {
      wert = null;
      status = 'unbekannt';
      luecken.push(m.id);
    }
    const anzahl = eintrag.anzahl_bewertungen ?? null;
    const p = punkte(m, wert, anzahl);
    summe += p;
    if (status === 'belegt') summeBelegt += p;

    const zeile = {
      id: m.id, name: m.name, baustein: m.baustein, gewicht: m.gewicht, einheit: m.einheit,
      wert, status, punkte: p, fehlende_punkte: m.gewicht - p,
      belege: eintrag.belege || [], notiz: eintrag.notiz || '',
    };
    if ('mindest_bewertungen' in m) zeile.anzahl_bewertungen = anzahl;
    zeilen.push(zeile);
  }

  const score = kaufmRunden(summe);
  const scoreBelegt = kaufmRunden(summeBelegt);
  return {
    score, score_belegt: scoreBelegt,
    stufe: stufe(score, formel), stufe_belegt: stufe(scoreBelegt, formel),
    luecken, messgroessen: zeilen,
  };
}
