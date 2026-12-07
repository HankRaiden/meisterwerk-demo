// Übergabemappe: der belegte Stand des Beispielunternehmens in sieben
// Abschnitten. In der Mappe steht nur, was belegt ist; alles andere erscheint
// als "noch nicht belegt" oder als offener Punkt.
import { leiteAb, letzterUrlaubstest } from './ableitung.js';
import { zahl, euro, prozent, datum, monat, tage } from '../format.js';

const OFFEN = 'noch nicht belegt';
const zeile = (name, wert, extra = {}) => ({ name, wert, zusatz: '', beleg: '', offen: false, ...extra });
const wertText = m => (m.einheit === 'arbeitstage' ? tage(m.wert) : prozent(m.wert, Number.isInteger(Math.round(m.wert * 10) / 10) ? 0 : 1));

export function mappe(stamm, zustand, lage) {
  // Die Mappe zeigt immer das Beispielunternehmen.
  const l = lage.modus === 'beispiel' ? lage : leiteAb(stamm, { ...zustand, modus: 'beispiel' }, lage.heute);
  const b = zustand.beispiel;
  const u = b.unternehmen;
  const mess = id => l.ergebnis.messgroessen.find(m => m.id === id);
  const belegt = id => mess(id).status === 'belegt';

  const unternehmen = [
    zeile('Unternehmen', u.name, { zusatz: u.beschreibung || '' }),
    zeile('Mitarbeitende', zahl(u.mitarbeitende)),
    zeile('Jahresumsatz', euro(u.jahresumsatz)),
    zeile('Wofür das Unternehmen steht', b.marktstellung.satz || OFFEN, { offen: !b.marktstellung.satz }),
  ];

  const schritte = stamm.schritte.flatMap(s => s.messgroessen.map(id => {
    const m = mess(id);
    const ort = `Schritt ${s.nr} · ${s.satz}`;
    if (m.status !== 'belegt' || m.wert === null) return zeile(m.name, OFFEN, { zusatz: ort, offen: true });
    const beleg = m.belege[0];
    return zeile(m.name, wertText(m), { zusatz: ort, beleg: beleg ? `${beleg.datei}: ${beleg.fundstelle}` : '' });
  }));

  const alle = b.ablaeufe.ablaeufe;
  const fertig = alle.filter(a => a.stand === 'aufgeschrieben');
  const rest = alle.length - fertig.length;
  const ablaeufe = fertig.map(a => zeile(a.name, `zuständig: ${a.zustaendig}`, { zusatz: `nächste Prüfung ${monat(a.pruefung)}` }));
  if (!fertig.length) ablaeufe.push(zeile('Abläufe-Handbuch', OFFEN, { zusatz: 'Noch ist kein Ablauf aufgeschrieben.', offen: true }));
  else if (rest > 0) ablaeufe.push(zeile('Noch offen', rest === 1 ? '1 weiterer Ablauf ist noch nicht aufgeschrieben.' : `${zahl(rest)} weitere Abläufe sind noch nicht aufgeschrieben.`, { offen: true }));

  const kuerzel = id => (b.vertretung.personen.find(p => p.id === id) || { kuerzel: id }).kuerzel;
  const test = letzterUrlaubstest(b);
  const vertretung = b.vertretung.bereiche.map(bereich => zeile(bereich.name, bereich.koennen.map(kuerzel).join(', ') || 'niemand',
    bereich.koennen.length <= 1 ? { zusatz: 'nur eine Person', offen: true } : {}));
  vertretung.push(test
    ? zeile('Urlaubstest', `${zahl(test.stoerungsfreie_tage)} von ${zahl(test.geplante_tage)} Arbeitstagen ohne Störung`, { zusatz: `${datum(test.von)} bis ${datum(test.bis)}` })
    : zeile('Urlaubstest', OFFEN, { zusatz: 'Noch ist kein Urlaubstest ausgewertet.', offen: true }));

  const liste = b.vertraege.vertraege;
  const summe = liste.reduce((s, v) => s + v.jahreswert, 0);
  const vertraege = liste.map(v => zeile(`${v.kunde} · ${v.art}`, `${euro(v.jahreswert)} im Jahr`,
    { zusatz: `läuft bis ${datum(v.laufzeit_bis)}${v.verlaengert_automatisch ? ', verlängert sich automatisch' : ''}` }));
  if (liste.length) vertraege.push(zeile('Summe', `${euro(summe)} im Jahr`, { zusatz: u.jahresumsatz > 0 ? `${prozent((summe / u.jahresumsatz) * 100, 1)} des Jahresumsatzes` : '' }));
  else vertraege.push(zeile('Verträge', OFFEN, { zusatz: 'Noch ist kein laufender Vertrag erfasst.', offen: true }));

  const k = b.kennzahlen;
  const letzter = list => (Array.isArray(list) && list.length ? list[list.length - 1] : null);
  const stand = `Stand ${monat(letzter(k.monate))}`;
  const kennzahlBelegt = belegt('digitale_reife');
  const kennzahlen = kennzahlBelegt ? [
    ['Umsatz im Monat', k.umsatz, euro], ['Auftragseingang im Monat', k.auftragseingang, euro],
    ['Offene Rechnungen', k.offene_rechnungen, euro], ['Auslastung', k.auslastung, n => prozent(n)],
  ].filter(([, werte]) => letzter(werte) !== null).map(([name, werte, format]) => zeile(name, format(letzter(werte)), { zusatz: stand }))
    : [zeile('Kennzahlen', OFFEN, { zusatz: 'Die Kennzahlen kommen noch nicht durchgehend aus dem System.', offen: true })];
  if (!kennzahlen.length) kennzahlen.push(zeile('Kennzahlen', OFFEN, { offen: true }));

  const offenePunkte = [
    ...l.brille.treffer.map(p => zeile(p.name, 'trifft zu', { zusatz: p.erste_schritte, offen: true })),
    ...l.brille.ungeklaert.map(p => zeile(p.name, 'ungeklärt', { zusatz: p.frage, offen: true })),
  ];
  const sauber = offenePunkte.length === 0;
  if (sauber) offenePunkte.push(zeile('Käuferbrille', 'Kein Ausschlussgrund trifft zu, keiner ist ungeklärt.'));

  const abschnitte = [
    { id: 'unternehmen', titel: 'Das Unternehmen in Kürze', belegt: true, zeilen: unternehmen },
    { id: 'schritte', titel: 'Die fünf Schritte mit belegtem Stand', belegt: stamm.formel.messgroessen.every(m => belegt(m.id)), zeilen: schritte },
    { id: 'ablaeufe', titel: 'Abläufe-Handbuch', belegt: fertig.length > 0, zeilen: ablaeufe },
    { id: 'vertretung', titel: 'Vertretungsregeln', belegt: test !== null, zeilen: vertretung },
    { id: 'vertraege', titel: 'Vertragsübersicht', belegt: liste.length > 0, zeilen: vertraege },
    { id: 'kennzahlen', titel: 'Kennzahlen', belegt: kennzahlBelegt, zeilen: kennzahlen },
    { id: 'offene_punkte', titel: 'Offene Punkte', belegt: sauber, zeilen: offenePunkte },
  ];
  return { abschnitte, belegtAnzahl: abschnitte.filter(a => a.belegt).length, gesamt: abschnitte.length };
}
