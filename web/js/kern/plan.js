// Aktionsplan: Ausschlussgründe zuerst, dann klären, dann Maßnahmen nach Rang,
// verteilt auf 30, 90 und 180 Tage. Rechnet wie meisterwerk/plan.py.
import { kaufmRunden } from './score.js';

export function aktionsplan(rang, brille, ergebnis, formel) {
  const kap = formel.plan_kapazitaet_tage;
  const grenzen = [['tage_30', kap['30']], ['tage_90', kap['90']], ['tage_180', kap['180']]];

  const plan = {
    sofort: [...brille.treffer], klaeren: [],
    tage_30: [], tage_90: [], tage_180: [], spaeter: [],
    prognose_score: ergebnis.score, prognose_vorsichtig: ergebnis.score, hinweis: '',
  };

  const fragen = Object.fromEntries(formel.messgroessen.map(m => [m.id, m.frage]));
  for (const m of ergebnis.messgroessen) {
    if (ergebnis.luecken.includes(m.id)) plan.klaeren.push({ art: 'messgroesse', id: m.id, name: m.name, frage: fragen[m.id] });
  }
  for (const punkt of brille.ungeklaert) {
    plan.klaeren.push({ art: 'kaeuferbrille', id: punkt.id, name: punkt.name, frage: punkt.frage });
  }

  // Maßnahmen der Reihe nach einplanen, bis die Kapazität des Abschnitts voll ist.
  let summeAufwand = 0;
  const punkteHeute = ergebnis.messgroessen.reduce((s, m) => s + m.punkte, 0);
  let gewinn = 0;
  for (const r of rang) {
    summeAufwand += r.aufwand_mitte;
    const abschnitt = grenzen.find(([, grenze]) => summeAufwand <= grenze);
    if (abschnitt) {
      plan[abschnitt[0]].push(r);
      gewinn += r.punktgewinn;
    } else {
      plan.spaeter.push(r);
    }
  }
  // Zwei Werte statt einem: Die Wirkung der Maßnahmen ist ein Erfahrungswert.
  // Die vorsichtige Prognose rechnet mit der halben Wirkung, die obere mit der vollen.
  plan.prognose_score = Math.min(100, kaufmRunden(punkteHeute + gewinn));
  plan.prognose_vorsichtig = Math.min(100, kaufmRunden(punkteHeute + gewinn / 2));

  if (!rang.length) {
    plan.hinweis = ergebnis.luecken.length
      ? 'Für die bekannten Messgrößen gibt es keine offenen Maßnahmen. Zuerst die Lücken klären, dann neu rechnen.'
      : 'Alle sechs Messgrößen sind am Ziel. Es gibt keine offenen Maßnahmen. Jetzt zählt, den Stand zu halten und zu belegen.';
  }
  return plan;
}
