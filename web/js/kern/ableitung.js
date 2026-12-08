// Leitet aus den Daten der Werkzeuge die Messwerte und einen Punkt der
// Käuferbrille ab. So ändert jede Bedienung im Werkzeug den Score.
import { berechne, kaufmRunden, punkte, stufe } from './score.js';
import { rangfolge } from './massnahmen.js';
import { auswerten } from './kaeuferbrille.js';
import { aktionsplan } from './plan.js';
import { preishebel } from './preishebel.js';
import { fahrplan, monatszahl, monatstext } from './fahrplan.js';

const istInhaber = (beispiel, id) => beispiel.vertretung.personen.some(p => p.id === id && p.inhaber);

// Aufgabenbereiche, die nur eine einzige Person beherrscht.
export function schluesselwissen(beispiel) {
  return beispiel.vertretung.bereiche.filter(b => b.koennen.length === 1).length;
}

// Ein Bereich läuft ohne Inhaber, wenn ihn mindestens eine andere Person kann.
export function laeuftOhneInhaber(beispiel, bereich) {
  return bereich.koennen.some(id => !istInhaber(beispiel, id));
}

// Der jüngste ausgewertete Urlaubstest, oder null.
export function letzterUrlaubstest(beispiel) {
  const fertig = beispiel.vertretung.urlaubstests.filter(t => t.status === 'ausgewertet' && Number.isFinite(t.stoerungsfreie_tage));
  if (!fertig.length) return null;
  return fertig.reduce((a, b) => (b.bis > a.bis ? b : a));
}

const anteil = (teil, ganzes) => (ganzes > 0 ? (teil / ganzes) * 100 : null);
const euro = n => new Intl.NumberFormat('de-DE').format(n);

function eintrag(wert, status, datei, fundstelle) {
  if (wert === null) return { wert: null, status: 'unbekannt', belege: [], notiz: '' };
  return { wert, status, belege: status === 'belegt' ? [{ datei, fundstelle }] : [], notiz: '' };
}

// Messwerte im Format des Befunds: { <id>: { wert, status, belege, notiz } }.
export function messwerteAusBeispiel(beispiel) {
  const { unternehmen, vertretung, ablaeufe, vertraege, marktstellung } = beispiel;
  const status = id => (unternehmen.status && unternehmen.status[id]) || 'belegt';

  const alle = ablaeufe.ablaeufe;
  const aufgeschrieben = alle.filter(a => a.stand === 'aufgeschrieben').length;
  const imSystem = alle.filter(a => a.im_system === 'ja').length;

  const bereiche = vertretung.bereiche;
  const ohne = bereiche.filter(b => laeuftOhneInhaber(beispiel, b)).length;

  const test = letzterUrlaubstest(beispiel);

  const vertragssumme = vertraege.vertraege.reduce((s, v) => s + v.jahreswert, 0);
  const kernumsatz = marktstellung.leistungsarten.filter(l => l.kern).reduce((s, l) => s + l.umsatz, 0);
  const leistungsumsatz = marktstellung.leistungsarten.reduce((s, l) => s + l.umsatz, 0);

  return {
    prozess_dokumentation: eintrag(anteil(aufgeschrieben, alle.length), status('prozess_dokumentation'),
      'Abläufe-Handbuch', `${aufgeschrieben} von ${alle.length} Abläufen aufgeschrieben`),
    inhaber_unabhaengigkeit: eintrag(test ? test.stoerungsfreie_tage : null, status('inhaber_unabhaengigkeit'),
      'Urlaubstest', test ? `${test.stoerungsfreie_tage} Arbeitstage ohne Störung` : ''),
    team_kompetenz: eintrag(anteil(ohne, bereiche.length), status('team_kompetenz'),
      'Vertretung', `${ohne} von ${bereiche.length} Aufgabenbereichen laufen ohne den Inhaber`),
    wiederkehrende_umsaetze: eintrag(anteil(vertragssumme, unternehmen.jahresumsatz), status('wiederkehrende_umsaetze'),
      'Verträge', `${euro(vertragssumme)} von ${euro(unternehmen.jahresumsatz)} Euro Jahresumsatz aus Verträgen`),
    digitale_reife: eintrag(anteil(imSystem, alle.length), status('digitale_reife'),
      'Wachstumsprobe', `${imSystem} von ${alle.length} Abläufen laufen digital`),
    kerngebiet: eintrag(anteil(kernumsatz, leistungsumsatz), status('kerngebiet'),
      'Marktstellung', `${euro(kernumsatz)} von ${euro(leistungsumsatz)} Euro Umsatz im Kerngebiet`),
  };
}

// Käuferbrille des Beispiels. Ein Punkt wird abgeleitet: Wissen bei einer
// Person trifft zu, solange ein Aufgabenbereich nur eine Person hat.
export function brilleAusBeispiel(beispiel) {
  const anzahl = schluesselwissen(beispiel);
  return {
    ...beispiel.kaeuferbrille,
    wissen_bei_einer_person: {
      zutreffend: anzahl > 0,
      status: 'belegt',
      notiz: anzahl > 0 ? `${anzahl} von ${beispiel.vertretung.bereiche.length} Aufgabenbereichen beherrscht nur eine Person.` : 'Jeden Aufgabenbereich beherrschen mindestens zwei Personen.',
      belege: [{ datei: 'Vertretung', fundstelle: `${anzahl} Aufgabenbereiche mit nur einer Person` }],
    },
  };
}

// ---------------------------------------------------------------------------
// Demo-Schicht über dem Rechenkern: Erledigtes, eigene Zahlen, Gesamtlage.
// ---------------------------------------------------------------------------

// Eine erledigte Maßnahme hebt den Messwert um ihre Wirkung. Die gegenüber dem
// Basiswert gewonnenen Punkte zählen als belegt, weil die erledigte Maßnahme
// ihren Beleg im System hinterlässt. Der Basisanteil zählt nur als belegt,
// wenn sein Status "belegt" ist. Die Basis bleibt unverändert.
// Der Beleg einer Messgröße als Text. Der Beleg stützt den Ausgangswert; was
// erledigte Maßnahmen dazu beigetragen haben, steht dahinter, damit Wert und
// Beleg sich nicht widersprechen.
export function belegText(zeile) {
  const beleg = zeile.belege && zeile.belege[0];
  const basis = beleg ? `${beleg.datei}: ${beleg.fundstelle}` : '';
  const dazu = zeile.erledigt && zeile.erledigt.length ? `dazu erledigt: ${zeile.erledigt.join(', ')}` : '';
  return [basis, dazu].filter(Boolean).join(' · ');
}

export function mitErledigtem(ergebnis, formel, katalog, erledigtIds) {
  const erledigt = new Set(erledigtIds || []);
  const formelNachId = Object.fromEntries(formel.messgroessen.map(m => [m.id, m]));
  let summe = 0;
  let summeBelegt = 0;

  const zeilen = ergebnis.messgroessen.map(zeile => {
    const m = formelNachId[zeile.id];
    let wert = zeile.wert;
    const erledigtes = [];
    if (wert !== null) {
      for (const x of katalog) {
        if (x.messgroesse === zeile.id && erledigt.has(x.id)) { wert = Math.min(m.max, wert + x.wirkung); erledigtes.push(x.titel); }
      }
    }
    const neuePunkte = punkte(m, wert, zeile.anzahl_bewertungen);
    const belegt = (zeile.status === 'belegt' ? zeile.punkte : 0) + (neuePunkte - zeile.punkte);
    summe += neuePunkte;
    summeBelegt += belegt;
    return { ...zeile, wert, wert_basis: zeile.wert, erledigt: erledigtes, punkte: neuePunkte, punkte_belegt: belegt, fehlende_punkte: m.gewicht - neuePunkte };
  });

  const score = kaufmRunden(summe);
  const scoreBelegt = kaufmRunden(summeBelegt);
  return { ...ergebnis, score, score_belegt: scoreBelegt, stufe: stufe(score, formel), stufe_belegt: stufe(scoreBelegt, formel), messgroessen: zeilen };
}

// Befund aus den eigenen Zahlen des Besuchers: Alles ist Eigenangabe.
export function befundAusEigenen(eigen, formel, brilleKatalog) {
  const zahl = x => (typeof x === 'number' && Number.isFinite(x) ? x : null);
  const messwerte = {};
  for (const m of formel.messgroessen) {
    const wert = zahl(eigen.messwerte && eigen.messwerte[m.id]);
    messwerte[m.id] = { wert, status: wert === null ? 'unbekannt' : 'eigenangabe', belege: [], notiz: '' };
  }
  const kaeuferbrille = {};
  for (const p of brilleKatalog) {
    const antwort = eigen.kaeuferbrille ? eigen.kaeuferbrille[p.id] : null;
    const zutreffend = antwort === true || antwort === false ? antwort : null;
    kaeuferbrille[p.id] = { zutreffend, status: zutreffend === null ? 'unbekannt' : 'eigenangabe', belege: [], notiz: '' };
  }
  return { messwerte, kaeuferbrille };
}

// Rechnet aus Stammdaten und Zustand die ganze Lage. heute als "JJJJ-MM".
// rang und plan kommen aus der Basis, damit abgehakte Maßnahmen an ihrem
// Platz bleiben; ergebnis, preis und stunden enthalten das Erledigte.
export function leiteAb(stamm, zustand, heute) {
  const { formel, massnahmen: katalog, kaeuferbrille: brilleKatalog, schritte } = stamm;
  // Team- und Käufer-Sicht zeigen immer das Beispielunternehmen.
  const eigen = zustand.modus === 'eigen' && zustand.eigen && zustand.sicht !== 'team' && zustand.sicht !== 'kaeufer';
  const modus = eigen ? 'eigen' : 'beispiel';
  const beispiel = zustand.beispiel;

  const befund = eigen
    ? befundAusEigenen(zustand.eigen, formel, brilleKatalog)
    : { messwerte: messwerteAusBeispiel(beispiel), kaeuferbrille: brilleAusBeispiel(beispiel) };

  const ergebnisBasis = berechne(befund, formel);
  const brille = auswerten(befund, brilleKatalog);
  const rang = rangfolge(ergebnisBasis, formel, katalog);
  const plan = aktionsplan(rang, brille, ergebnisBasis, formel);
  const erledigt = (zustand.erledigt && zustand.erledigt[modus]) || [];
  const ergebnis = mitErledigtem(ergebnisBasis, formel, katalog, erledigt);

  const quelle = eigen ? zustand.eigen : beispiel.unternehmen;
  const annahmen = zustand.annahmen || {};
  const preisMit = scoreBelegt => preishebel({ jahresergebnis: quelle.jahresergebnis, faktor: quelle.faktor, scoreBelegt,
    treffer: brille.treffer, ungeklaert: brille.ungeklaert }, annahmen.preishebel);
  const preis = preisMit(ergebnis.score_belegt);

  // Was der Plan beim belegten Score bringt: alle eingeplanten Maßnahmen,
  // vorsichtig mit halber, sonst mit voller Wirkung (wie die Spanne im Plan).
  // Gerechnet wird vom heutigen belegten Stand aus (mit dem schon Abgehakten) und
  // nur mit dem, was noch offen ist. So wird der Betrag nie negativ.
  const belegtJetzt = ergebnis.messgroessen.reduce((s, m) => s + m.punkte_belegt, 0);
  const gewinn = [...plan.tage_30, ...plan.tage_90, ...plan.tage_180]
    .filter(r => !erledigt.includes(r.massnahme.id)).reduce((s, r) => s + r.punktgewinn, 0);
  const nachPlan = {
    belegtVorsichtig: Math.min(100, kaufmRunden(belegtJetzt + gewinn / 2)),
    belegtVoll: Math.min(100, kaufmRunden(belegtJetzt + gewinn)),
  };
  nachPlan.preisVorsichtig = preisMit(nachPlan.belegtVorsichtig);
  nachPlan.preisVoll = preisMit(nachPlan.belegtVoll);

  let wunschtermin = eigen ? zustand.eigen.wunschtermin : beispiel.wunschtermin;
  // Im Beispiel gilt ohne Angabe der Termin des Szenarios. Ein geleertes Feld ('') heißt: kein Termin.
  if (!eigen && (wunschtermin === null || wunschtermin === undefined)) {
    const jetzt = monatszahl(heute);
    wunschtermin = jetzt === null ? null : monatstext(jetzt + beispiel.unternehmen.wunschtermin_monate);
  }
  if (monatszahl(wunschtermin) === null) wunschtermin = null;
  // Ein Termin vor heute lässt sich nicht planen. Er bleibt stehen, damit die Seite ihn nennen kann.
  const terminVergangen = wunschtermin !== null && monatszahl(heute) !== null && monatszahl(wunschtermin) < monatszahl(heute);

  let stunden = null;
  if (!eigen) {
    const basis = beispiel.unternehmen.inhaber_stunden;
    const entlastung = katalog.filter(x => erledigt.includes(x.id)).reduce((s, x) => s + (x.entlastung_std || 0), 0);
    stunden = { basis, jetzt: Math.max(0, basis - entlastung) };
  }

  const zeile = id => ergebnis.messgroessen.find(m => m.id === id);
  const lageSchritte = schritte.map(s => {
    const zeilen = s.messgroessen.map(zeile);
    return {
      nr: s.nr,
      punkte: zeilen.reduce((sum, z) => sum + z.punkte, 0),
      punkte_belegt: zeilen.reduce((sum, z) => sum + z.punkte_belegt, 0),
      gewicht: zeilen.reduce((sum, z) => sum + z.gewicht, 0),
    };
  });

  return { modus, heute, befund, ergebnisBasis, ergebnis, brille, rang, plan, erledigt, preis, nachPlan,
    wunschtermin, terminVergangen, fahrplan: terminVergangen ? null : fahrplan(wunschtermin, heute, annahmen.fahrplan), stunden, schritte: lageSchritte };
}
