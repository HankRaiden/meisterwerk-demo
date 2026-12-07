// Leitet aus den Daten der Werkzeuge die Messwerte und einen Punkt der
// Käuferbrille ab. So ändert jede Bedienung im Werkzeug den Score.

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
      'Kennzahlen', `${imSystem} von ${alle.length} Abläufen laufen im System`),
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
