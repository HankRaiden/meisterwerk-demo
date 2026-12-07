// Runde 2: Werkzeuge für Inhaber und Betrieb. Gemeinsamer Speicher, je Werkzeug eine Rechnung.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ladeStammFuerTests } from './beispiel.mjs';
import { werkzeugkarte, WERK_IDS, saubereWerk, notfallVon, notfallstand, danachVon, danachstand, kurzprofilVon, kurzprofil, teamfragenVon, teamfragenstand, freiheitVon, freiheitszahl, briefVon, briefstand, rahmenVon, rahmenstand, wunschVon, wunschstand, vertragVon, vertragsluecke } from '../../web/js/kern/werk.js';
import { erlaubt } from '../../web/js/sichten.js';
import { ergebnisFuerKontakt } from '../../web/js/pruefung.js';
import { leiteAb } from '../../web/js/kern/ableitung.js';

const HEUTE = '2026-12';
import { packeStand, leseStand } from '../../web/js/kern/sicherung.js';
import { startzustand, erzeugeSpeicher, SCHLUESSEL } from '../../web/js/zustand.js';

const stamm = ladeStammFuerTests();
const lager = (start = {}) => { const m = new Map(Object.entries(start)); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, w) => { m.set(k, String(w)); }, removeItem: k => { m.delete(k); } }; };
const eigen = z => { z.modus = 'eigen'; z.eigen = { messwerte: {}, kaeuferbrille: {}, wunschtermin: '2029-06', jahresergebnis: 300000, faktor: 4 }; return z; };

test('Werk-Speicher: jeder Stand kennt jedes Werkzeug, je für das Beispiel und für eigene Zahlen', () => {
  const z = startzustand(stamm);
  assert.ok(WERK_IDS.includes('notfall'));
  for (const id of WERK_IDS) assert.deepEqual(z.werk[id], { beispiel: null, eigen: null }, id);
  // Ältere Stände kennen die Werkzeuge nicht; Verformtes und Übergroßes wird verworfen.
  const alt = startzustand(stamm); delete alt.werk;
  assert.deepEqual(erzeugeSpeicher(stamm, lager({ [SCHLUESSEL]: JSON.stringify(alt) })).lies().werk, z.werk);
  const krumm = saubereWerk({ notfall: { beispiel: 'text', eigen: { da: ['x'.repeat(9000)] } }, fremd: { beispiel: {} } });
  assert.deepEqual(krumm.notfall, { beispiel: null, eigen: null });
  assert.equal('fremd' in krumm, false);
  assert.deepEqual(saubereWerk({ notfall: { eigen: { da: ['n_bankvollmacht'] } } }).notfall, { beispiel: null, eigen: { da: ['n_bankvollmacht'] } });
});

test('Werk-Speicher: Zurücksetzen leert das Beispiel, Löschen die eigenen Eingaben; die Datei nimmt alles mit', () => {
  const speicher = erzeugeSpeicher(stamm, lager());
  speicher.aendere(z => { eigen(z); z.werk.notfall.beispiel = { da: [], ort: 'Tresor', wer: '' }; z.werk.notfall.eigen = { da: ['n_schluessel'], ort: '', wer: '' }; });
  const datei = leseStand(JSON.stringify(packeStand(speicher.lies(), '2026-12-07')));
  assert.equal(datei.ok, true);
  assert.deepEqual(datei.zustand.werk.notfall.eigen.da, ['n_schluessel']);
  speicher.setzeBeispielZurueck();
  assert.equal(speicher.lies().werk.notfall.beispiel, null);
  assert.deepEqual(speicher.lies().werk.notfall.eigen.da, ['n_schluessel']);
  speicher.loescheEigeneZahlen();
  assert.equal(speicher.lies().werk.notfall.eigen, null);
  const anderer = erzeugeSpeicher(stamm, lager());
  assert.equal(anderer.uebernimm(datei.zustand), true);
  assert.deepEqual(anderer.lies().werk.notfall.eigen.da, ['n_schluessel']);
});

test('Notfallkoffer: zwölf Dinge in vier Gruppen, in einfachen Worten', () => {
  const d = stamm.werk.notfall;
  assert.deepEqual(d.gruppen.map(g => g.dinge.length), [3, 3, 3, 3]);
  const dinge = d.gruppen.flatMap(g => g.dinge);
  assert.equal(new Set(dinge.map(x => x.id)).size, 12);
  for (const x of dinge) {
    assert.match(x.id, /^n_[a-z_]+$/);
    assert.ok(x.name.length >= 8 && x.name.length <= 62, x.name);
    assert.ok(x.warum.length >= 20 && x.warum.length <= 130 && x.warum.endsWith('.'), x.name);
    assert.doesNotMatch(`${x.name} ${x.warum}`, /garantiert|rechtssicher|Verkauf|Käufer/);
  }
  assert.ok(d.beispiel.da.every(id => dinge.some(x => x.id === id)));
});

test('Notfallkoffer: Stand im Beispiel, mit eigenen Zahlen leer; bereit erst mit allem und einem Ort', () => {
  const z = startzustand(stamm);
  let stand = notfallstand(stamm.werk.notfall, notfallVon(z, stamm, 'beispiel'));
  assert.deepEqual([stand.vorhanden, stand.gesamt, stand.bereit], [4, 12, false]);
  assert.deepEqual(stand.gruppen.map(g => g.vorhanden), [1, 1, 2, 0]);
  assert.equal(stand.ort, ''); assert.equal(stand.wer, '');
  stand = notfallstand(stamm.werk.notfall, notfallVon(eigen(startzustand(stamm)), stamm, 'eigen'));
  assert.deepEqual([stand.vorhanden, stand.gesamt], [0, 12]);
  const alle = stamm.werk.notfall.gruppen.flatMap(g => g.dinge.map(x => x.id));
  z.werk.notfall.beispiel = { da: alle, ort: ' Tresor im Büro ', wer: 'Ehefrau und Kaufmännische Leitung' };
  stand = notfallstand(stamm.werk.notfall, notfallVon(z, stamm, 'beispiel'));
  assert.deepEqual([stand.vorhanden, stand.bereit, stand.ort], [12, true, 'Tresor im Büro']);
  // Fremde Kennungen, doppelte Einträge und zu lange Texte kommen nicht durch.
  z.werk.notfall.beispiel = { da: ['n_schluessel', 'n_schluessel', 'gibt_es_nicht', 7], ort: 'x'.repeat(200), wer: 5 };
  const wert = notfallVon(z, stamm, 'beispiel');
  assert.deepEqual(wert.da, ['n_schluessel']);
  assert.equal(wert.ort.length, 80); assert.equal(wert.wer, '');
});

test('Das Leben danach: fünf Fragen an den Inhaber, jede mit einem ersten Schritt', () => {
  const d = stamm.werk.danach;
  assert.equal(d.fragen.length, 5);
  assert.equal(new Set(d.fragen.map(f => f.id)).size, 5);
  for (const f of d.fragen) {
    assert.match(f.id, /^d_[a-z]+$/);
    assert.ok(f.satz.length <= 60 && f.satz.endsWith('.'), f.satz);
    assert.ok(f.frage.length <= 110 && f.frage.endsWith('?'), f.frage);
    assert.ok(f.hinweis.length >= 30 && f.hinweis.length <= 140 && f.hinweis.endsWith('.'), f.hinweis);
    assert.doesNotMatch(`${f.satz} ${f.frage} ${f.hinweis}`, /garantiert|müssen Sie|scheitern/);
  }
});

test('Das Leben danach: geklärt zählt nur ein Ja; ohne Antwort bleibt die Frage offen', () => {
  const z = startzustand(stamm);
  let stand = danachstand(stamm.werk.danach, danachVon(z, stamm, 'beispiel'));
  assert.deepEqual([stand.geklaert, stand.teil, stand.offen, stand.beantwortet, stand.gesamt], [2, 1, 2, 5, 5]);
  assert.deepEqual(stand.fragen.map(f => f.antwort), ['nein', 'ja', 'teil', 'nein', 'ja']);
  stand = danachstand(stamm.werk.danach, danachVon(eigen(startzustand(stamm)), stamm, 'eigen'));
  assert.deepEqual([stand.geklaert, stand.teil, stand.offen, stand.beantwortet], [0, 0, 5, 0]);
  z.werk.danach.beispiel = { d_zeit: 'ja', d_familie: 'vielleicht', fremd: 'ja', d_geld: 7 };
  assert.deepEqual(danachVon(z, stamm, 'beispiel'), { d_zeit: 'ja', d_familie: null, d_geld: null, d_loslassen: null, d_rat: null });
});

test('Kurzprofil: eine Seite ohne Namen, ohne Ort und ohne Euro', () => {
  const z = startzustand(stamm);
  const lage = leiteAb(stamm, z, HEUTE);
  const p = kurzprofil(stamm, z, lage, kurzprofilVon(z, stamm, 'beispiel'));
  assert.deepEqual(p.zeilen.map(x => x.id), ['branche', 'region', 'groesse', 'satz', 'termin', 'stand', 'unterlagen', 'kontakt']);
  const wert = id => p.zeilen.find(x => x.id === id).wert;
  assert.equal(wert('groesse'), '40 bis 50 Mitarbeitende');
  assert.equal(wert('satz'), z.beispiel.marktstellung.satz, 'der Satz aus Schritt 5');
  assert.equal(wert('termin'), '2029');
  assert.equal(wert('stand'), '27 von 100 Punkten belegt');
  assert.equal(wert('unterlagen'), '9 von 20 liegen bereit');
  assert.equal(wert('kontakt'), '');
  const alles = p.zeilen.map(x => `${x.name} ${x.wert}`).join(' ');
  assert.doesNotMatch(alles, /Beispiel GmbH|€|Euro/);
  assert.equal(p.monat, HEUTE);
  assert.deepEqual(p.pruefungen.map(x => [x.id, x.ok]), [['name', true], ['satz', true], ['kontakt', false], ['stand', false]]);
});

test('Kurzprofil: warnt, wenn der Name oder eine Rechtsform im Text steht; mit eigenen Zahlen beginnt es leer', () => {
  const z = startzustand(stamm);
  z.werk.kurzprofil.beispiel = { branche: 'Anlagenbau, bekannt als beispiel gmbh', region: 'Süddeutschland', groesse: '45', satz: '', kontakt: 'Steuerberater' };
  let p = kurzprofil(stamm, z, leiteAb(stamm, z, HEUTE), kurzprofilVon(z, stamm, 'beispiel'));
  assert.deepEqual(p.pruefungen.slice(0, 3).map(x => x.ok), [false, true, true]);
  const e = eigen(startzustand(stamm));
  p = kurzprofil(stamm, e, leiteAb(stamm, e, HEUTE), kurzprofilVon(e, stamm, 'eigen'));
  assert.deepEqual(p.zeilen.filter(x => ['branche', 'region', 'groesse', 'satz', 'kontakt'].includes(x.id)).map(x => x.wert), ['', '', '', '', '']);
  assert.deepEqual(p.pruefungen.slice(0, 2).map(x => x.ok), [true, false]);
  e.werk.kurzprofil.eigen = { branche: 'Elektro Müller KG', region: 'x'.repeat(300), satz: 7 };
  const wert = kurzprofilVon(e, stamm, 'eigen');
  assert.equal(wert.region.length, 80); assert.equal(wert.satz, '');
  p = kurzprofil(stamm, e, leiteAb(stamm, e, HEUTE), wert);
  assert.equal(p.pruefungen[0].ok, false, 'Rechtsform verrät meist den Namen');
});

test('Fragebogen fürs Team: vier Fragen ohne ein Wort vom Verkauf, sechs Gründe mit je einem Tipp', () => {
  const d = stamm.werk.teamfragen;
  assert.equal(d.fragen.length, 4);
  for (const f of d.fragen) {
    assert.ok(f.length <= 90 && f.endsWith('?'), f);
    assert.doesNotMatch(f, /verkauf|käufer|exit|preis|übergabe/i);
  }
  assert.equal(d.gruende.length, 6);
  assert.equal(new Set(d.gruende.map(g => g.id)).size, 6);
  for (const g of d.gruende) {
    assert.ok(g.name.length <= 44, g.name);
    assert.ok(g.tipp.length >= 30 && g.tipp.length <= 110 && g.tipp.endsWith('.'), g.tipp);
    assert.ok(g.ort.length <= 30 && typeof g.route === 'string');
  }
});

test('Fragebogen fürs Team: die Strichliste nennt den häufigsten Grund zuerst', () => {
  const z = startzustand(stamm);
  let stand = teamfragenstand(stamm.werk.teamfragen, teamfragenVon(z, stamm, 'beispiel'));
  assert.equal(stand.gesamt, 23);
  assert.deepEqual(stand.zeilen.map(x => [x.id, x.anzahl]), [['preise', 7], ['material', 5], ['kunden', 4], ['reklamation', 3], ['personal', 2], ['technik', 2]]);
  assert.equal(stand.spitze.id, 'preise');
  assert.equal(stand.zeilen[0].anteil, 30);
  stand = teamfragenstand(stamm.werk.teamfragen, teamfragenVon(eigen(startzustand(stamm)), stamm, 'eigen'));
  assert.deepEqual([stand.gesamt, stand.spitze], [0, null]);
  assert.deepEqual(stand.zeilen.map(x => x.anteil), [0, 0, 0, 0, 0, 0]);
  // Nur ganze Zahlen von 0 bis 99; Fremdes fällt weg. Bei Gleichstand bleibt die Reihenfolge der Liste.
  z.werk.teamfragen.beispiel = { preise: 3.7, material: -2, kunden: 250, reklamation: '5', technik: 3, fremd: 9 };
  assert.deepEqual(teamfragenVon(z, stamm, 'beispiel'), { preise: 3, material: 0, kunden: 99, reklamation: 0, personal: 0, technik: 3 });
  stand = teamfragenstand(stamm.werk.teamfragen, { preise: 3, material: 0, kunden: 0, reklamation: 0, personal: 0, technik: 3 });
  assert.deepEqual(stand.zeilen.slice(0, 2).map(x => x.id), ['preise', 'technik']);
});

test('Freiheitszahl: einfache Rechnung mit offenem Rechenweg, verglichen mit der Spanne des Preishebels', () => {
  const z = startzustand(stamm);
  const lage = leiteAb(stamm, z, HEUTE);
  const f = freiheitszahl(freiheitVon(z, stamm, 'beispiel'), lage.preis);
  assert.deepEqual([f.vollstaendig, f.luecke, f.summe, f.zahl], [true, 3800, 1140000, 890000]);
  assert.deepEqual([f.vergleich.unten, f.vergleich.oben, f.vergleich.lage], [lage.preis.preisUnten, lage.preis.preisOben, 'darunter']);
  const mit = teil => freiheitszahl({ bedarf: 6000, einkommen: 2200, jahre: 25, ruecklagen: 250000, umschlag: null, ...teil }, { preisUnten: 800000, preisOben: 1000000 });
  assert.equal(mit({}).vergleich.lage, 'darin');
  assert.equal(mit({ ruecklagen: 0 }).vergleich.lage, 'darueber');
  assert.deepEqual([mit({ einkommen: 7000 }).luecke, mit({ einkommen: 7000 }).zahl], [0, 0], 'das Einkommen deckt den Bedarf');
  assert.equal(mit({ ruecklagen: 5000000 }).zahl, 0, 'nie unter null');
  assert.equal(mit({ einkommen: null, ruecklagen: null }).zahl, 6000 * 12 * 25, 'leere Felder zählen als null Euro');
  assert.deepEqual([mit({ bedarf: null }).vollstaendig, mit({ bedarf: null }).zahl, mit({ jahre: null }).vollstaendig], [false, null, false]);
  assert.equal(freiheitszahl(freiheitVon(z, stamm, 'beispiel'), null).vergleich, null, 'ohne Preishebel kein Vergleich');
});

test('Freiheitszahl: mit eigenen Zahlen leer; nur brauchbare Zahlen bleiben; der Umschlag merkt sich Betrag und Monat', () => {
  const e = eigen(startzustand(stamm));
  assert.deepEqual(freiheitVon(e, stamm, 'eigen'), { bedarf: null, einkommen: null, jahre: null, ruecklagen: null, umschlag: null });
  e.werk.freiheit.eigen = { bedarf: -5, einkommen: '2000', jahre: 25.7, ruecklagen: 1e12, umschlag: { betrag: 1500000, monat: '2026-12' } };
  assert.deepEqual(freiheitVon(e, stamm, 'eigen'), { bedarf: null, einkommen: null, jahre: 25, ruecklagen: null, umschlag: { betrag: 1500000, monat: '2026-12' } });
  for (const krumm of [{ betrag: 0, monat: '2026-12' }, { betrag: 5, monat: 'gestern' }, 'x', { betrag: '9' }]) {
    e.werk.freiheit.eigen = { umschlag: krumm };
    assert.equal(freiheitVon(e, stamm, 'eigen').umschlag, null);
  }
  for (const jahre of [0, 61, -3]) { e.werk.freiheit.eigen = { jahre }; assert.equal(freiheitVon(e, stamm, 'eigen').jahre, null, String(jahre)); }
});

test('Persönliches bleibt im Browser: Die Kontaktanfrage nimmt nichts aus den Werkzeugen mit', () => {
  const e = eigen(startzustand(stamm));
  e.werk.freiheit.eigen = { bedarf: 7123, einkommen: 2345, jahre: 25, ruecklagen: 456789, umschlag: { betrag: 1987654, monat: '2026-12' } };
  e.werk.danach.eigen = { d_zeit: 'nein' };
  const text = JSON.stringify(ergebnisFuerKontakt(e, leiteAb(stamm, e, HEUTE), stamm));
  assert.doesNotMatch(text, /7123|2345|456789|1987654|d_zeit|werk|umschlag/);
});

test('Die Werkzeuge der zweiten Runde sieht nur der Inhaber', () => {
  for (const route of ['notfall', 'danach', 'kurzprofil', 'teamfragen', 'freiheit', 'brief', 'rahmen', 'wunschkaeufer', 'vertragsrechner', 'aushang']) {
    assert.equal(erlaubt('inhaber', route), true, route);
    assert.equal(erlaubt('team', route), false, route);
    assert.equal(erlaubt('kaeufer', route), false, route);
  }
});

test('Brief an den Nachfolger: fünf Absätze mit je einer Frage; im Beispiel sind drei geschrieben', () => {
  const d = stamm.werk.brief;
  assert.equal(d.absaetze.length, 5);
  assert.equal(new Set(d.absaetze.map(a => a.id)).size, 5);
  for (const a of d.absaetze) {
    assert.ok(a.titel.length <= 44, a.titel);
    assert.ok(a.frage.endsWith('?') && a.frage.length <= 110, a.frage);
  }
  const z = startzustand(stamm);
  const wert = briefVon(z, stamm, 'beispiel');
  assert.deepEqual(Object.keys(wert), d.absaetze.map(a => a.id));
  const stand = briefstand(d, wert);
  assert.deepEqual([stand.gesamt, stand.geschrieben, stand.fertig], [5, 3, false]);
  assert.deepEqual(stand.absaetze.map(a => a.text !== ''), [true, true, true, false, false]);
  for (const a of stand.absaetze) {
    assert.ok(a.text.length <= 600);
    assert.doesNotMatch(a.text, /Beispiel GmbH|€|Euro|garant/i);
  }
});

test('Brief an den Nachfolger: mit eigenen Zahlen leer; Text wird gekürzt, Fremdes fällt weg', () => {
  const e = eigen(startzustand(stamm));
  assert.equal(briefstand(stamm.werk.brief, briefVon(e, stamm, 'eigen')).geschrieben, 0);
  e.werk.brief.eigen = { b_stolz: '  ' + 'a'.repeat(700) + '  ', b_kunden: 7, b_team: '   ', fremd: 'x' };
  const wert = briefVon(e, stamm, 'eigen');
  assert.equal(wert.b_stolz.length, 600);
  assert.deepEqual([wert.b_kunden, wert.b_team, 'fremd' in wert], ['', '', false]);
  assert.equal(briefstand(stamm.werk.brief, wert).geschrieben, 1);
  const voll = Object.fromEntries(stamm.werk.brief.absaetze.map(a => [a.id, 'x']));
  assert.equal(briefstand(stamm.werk.brief, voll).fertig, true);
});

test('Entscheidungsrahmen: sechs Entscheidungen ohne ein Wort vom Verkauf; im Beispiel sind zwei geregelt', () => {
  const d = stamm.werk.rahmen;
  assert.equal(d.entscheidungen.length, 6);
  assert.equal(new Set(d.entscheidungen.map(e => e.id)).size, 6);
  assert.ok(d.entscheidungen.filter(e => e.betrag).length >= 3);
  for (const e of d.entscheidungen) {
    assert.ok(e.name.length <= 30, e.name);
    assert.doesNotMatch(e.name, /verkauf|käufer|exit|preis|übergabe/i);
  }
  const stand = rahmenstand(d, rahmenVon(startzustand(stamm), stamm, 'beispiel'));
  assert.deepEqual([stand.gesamt, stand.geregelt], [6, 2]);
  assert.deepEqual(stand.zeilen.map(z => z.id), d.entscheidungen.map(e => e.id));
  const bestellung = stand.zeilen.find(z => z.id === 'r_bestellung');
  assert.deepEqual([bestellung.wer, bestellung.betrag, bestellung.geregelt, bestellung.fehlt], ['Projektleitung', 2000, true, null]);
  assert.equal(rahmenstand(d, rahmenVon(eigen(startzustand(stamm)), stamm, 'eigen')).geregelt, 0);
});

test('Entscheidungsrahmen: mit Betrag gilt eine Regel erst, wenn Person und Betrag stehen', () => {
  const d = stamm.werk.rahmen;
  const z = startzustand(stamm);
  z.werk.rahmen.beispiel = {
    r_angebot: { wer: '  Serviceleitung  ' }, r_bestellung: { betrag: 500 }, r_kulanz: { wer: 'x'.repeat(60), betrag: 300.4 },
    r_urlaub: { wer: 'Serviceleitung', betrag: 900 }, r_einsatz: { wer: 7, betrag: -1 }, r_stunden: 'quatsch', fremd: { wer: 'a' },
  };
  const wert = rahmenVon(z, stamm, 'beispiel');
  assert.deepEqual(Object.keys(wert), d.entscheidungen.map(e => e.id));
  assert.deepEqual(wert.r_angebot, { wer: 'Serviceleitung', betrag: null });
  assert.deepEqual([wert.r_kulanz.wer.length, wert.r_kulanz.betrag], [40, 300]);
  assert.deepEqual(wert.r_urlaub, { wer: 'Serviceleitung', betrag: null }, 'ohne Betragsfeld kein Betrag');
  assert.deepEqual([wert.r_einsatz, wert.r_stunden], [{ wer: '', betrag: null }, { wer: '', betrag: null }]);
  const stand = rahmenstand(d, wert);
  const zeile = id => stand.zeilen.find(x => x.id === id);
  assert.deepEqual([zeile('r_angebot').geregelt, zeile('r_angebot').fehlt], [false, 'betrag']);
  assert.deepEqual([zeile('r_bestellung').geregelt, zeile('r_bestellung').fehlt], [false, 'wer']);
  assert.deepEqual([zeile('r_kulanz').geregelt, zeile('r_urlaub').geregelt, zeile('r_einsatz').geregelt], [true, true, false]);
  assert.equal(zeile('r_einsatz').fehlt, null, 'leer ist nicht halb');
  assert.equal(stand.geregelt, 2);
  z.werk.rahmen.beispiel = { r_angebot: { wer: 'a', betrag: 10000000 } };
  assert.equal(rahmenVon(z, stamm, 'beispiel').r_angebot.betrag, null);
});

test('Wunschkäufer: drei Fragen, jede Antwort mit einer Folge und einem Weg; keine Zahlenregeln, keine Zusagen', () => {
  const d = stamm.werk.wunschkaeufer;
  assert.equal(d.fragen.length, 3);
  for (const f of d.fragen) {
    assert.ok(f.frage.endsWith('?') && f.kurz.length <= 24, f.frage);
    assert.ok(f.antworten.length >= 3 && f.antworten.length <= 4);
    assert.equal(new Set(f.antworten.map(a => a.id)).size, f.antworten.length);
    for (const a of f.antworten) {
      assert.ok(a.name.length <= 40, a.name);
      assert.ok(a.folge.endsWith('.') && a.folge.length <= 150, a.folge);
      assert.doesNotMatch(a.folge, /\d|€|garant|sicher|immer/i, a.folge);
      assert.equal(erlaubt('inhaber', a.route), true, a.route);
      assert.ok(a.ort.length <= 30);
    }
  }
});

test('Wunschkäufer: im Beispiel vollständig, mit eigenen Zahlen leer; Unbekanntes fällt weg', () => {
  const d = stamm.werk.wunschkaeufer;
  const z = startzustand(stamm);
  assert.deepEqual(wunschVon(z, stamm, 'beispiel'), { w_wer: 'firma', w_wichtig: 'team', w_bleiben: 'halb', nicht: '' });
  let stand = wunschstand(d, wunschVon(z, stamm, 'beispiel'));
  assert.deepEqual([stand.gesamt, stand.beantwortet, stand.vollstaendig], [3, 3, true]);
  assert.deepEqual(stand.fragen.map(f => f.antwort.id), ['firma', 'team', 'halb']);
  assert.deepEqual(stand.folgen.map(f => f.frage), ['w_wer', 'w_wichtig', 'w_bleiben']);
  assert.ok(stand.folgen.every(f => f.text && f.route && f.ort));
  stand = wunschstand(d, wunschVon(eigen(startzustand(stamm)), stamm, 'eigen'));
  assert.deepEqual([stand.beantwortet, stand.vollstaendig, stand.folgen, stand.fragen.map(f => f.antwort)], [0, false, [], [null, null, null]]);
  z.werk.wunschkaeufer.beispiel = { w_wer: 'mars', w_wichtig: 'name', w_bleiben: 7, nicht: '  ' + 'n'.repeat(300), fremd: 1 };
  const wert = wunschVon(z, stamm, 'beispiel');
  assert.deepEqual([wert.w_wer, wert.w_wichtig, wert.w_bleiben, wert.nicht.length, 'fremd' in wert], [null, 'name', null, 200, false]);
  assert.equal(wunschstand(d, wert).beantwortet, 1);
});

test('Vertrags-Rechner: das Ziel kommt aus der Formel; im Beispiel fehlen 16 Verträge', () => {
  const voll = JSON.stringify(stamm.formel).match(/"id":"wiederkehrende_umsaetze".*?"voll_bei":(\d+)/);
  assert.equal(stamm.werk.vertragsrechner.ziel, Number(voll[1]));
  const z = startzustand(stamm);
  const wert = vertragVon(z, stamm, 'beispiel');
  assert.deepEqual(wert, { umsatz: 6200000, anteil: 14, ziel: 50, vertragswert: 145000 });
  assert.equal(wert.umsatz, z.beispiel.unternehmen.jahresumsatz);
  const r = vertragsluecke(wert, '2026-12', '2029-06');
  assert.deepEqual([r.vollstaendig, r.heuteEuro, r.zielEuro, r.luecke, r.vertraege, r.erreicht], [true, 868000, 3100000, 2232000, 16, false]);
  assert.deepEqual(r.takt, { monate: 30, proJahr: 7 });
  assert.equal(vertragsluecke(wert, '2026-12', null).takt, null);
  assert.equal(vertragsluecke(wert, '2026-12', '2026-10').takt, null, 'der Termin liegt zurück');
  assert.deepEqual(vertragsluecke(wert, '2026-12', '2027-03').takt, { monate: 3, proJahr: 16 }, 'nie mehr im Jahr als insgesamt fehlen');
});

test('Vertrags-Rechner: erreicht, unvollständig und unbrauchbare Zahlen', () => {
  const mit = teil => vertragsluecke({ umsatz: 1000000, anteil: 20, ziel: 50, vertragswert: 40000, ...teil }, '2026-12', null);
  assert.deepEqual([mit({}).luecke, mit({}).vertraege], [300000, 8]);
  assert.deepEqual([mit({ anteil: 50 }).erreicht, mit({ anteil: 65 }).luecke, mit({ anteil: 65 }).vertraege], [true, 0, 0]);
  assert.deepEqual([mit({ vertragswert: null }).vollstaendig, mit({ vertragswert: null }).luecke, mit({ vertragswert: null }).vertraege], [false, 300000, null]);
  assert.deepEqual([mit({ umsatz: null }).luecke, mit({ anteil: null }).luecke, mit({ umsatz: null }).vollstaendig], [null, null, false]);
  assert.equal(mit({ vertragswert: 300001 }).vertraege, 1, 'aufgerundet, mindestens einer');
  const e = eigen(startzustand(stamm));
  assert.deepEqual(vertragVon(e, stamm, 'eigen'), { umsatz: null, anteil: null, ziel: 50, vertragswert: null });
  e.werk.vertragsrechner.eigen = { umsatz: 0, anteil: 101, ziel: 0, vertragswert: -4 };
  assert.deepEqual(vertragVon(e, stamm, 'eigen'), { umsatz: null, anteil: null, ziel: 50, vertragswert: null });
  e.werk.vertragsrechner.eigen = { umsatz: 800000.6, anteil: 12.5, ziel: 40, vertragswert: 9000 };
  assert.deepEqual(vertragVon(e, stamm, 'eigen'), { umsatz: 800000, anteil: 12.5, ziel: 40, vertragswert: 9000 });
});

test('Karte im Cockpit: je Werkzeug ein Satz zum Stand, ohne Betrag', () => {
  const z = startzustand(stamm);
  const karte = werkzeugkarte(stamm, z, 'beispiel');
  assert.deepEqual(karte.map(x => x.route), ['notfall', 'rahmen', 'vertragsrechner', 'brief']);
  assert.deepEqual(karte.map(x => x.name), ['Notfallkoffer', 'Entscheidungsrahmen', 'Vertrags-Rechner', 'Brief an den Nachfolger']);
  // Was nur den Inhaber angeht (Freiheitszahl, Leben danach, Wunschkäufer), steht nicht auf dem ersten Bildschirm.
  assert.equal(karte.some(x => ['freiheit', 'danach', 'wunschkaeufer'].includes(x.route)), false);
  const koffer = notfallstand(stamm.werk.notfall, notfallVon(z, stamm, 'beispiel'));
  assert.equal(karte[0].text, `${koffer.vorhanden} von ${koffer.gesamt} Dingen liegen bereit.`);
  assert.equal(karte[1].text, '2 von 6 Entscheidungen trifft Ihr Team ohne Sie.');
  assert.equal(karte[2].text, '16 Verträge fehlen bis zum Ziel.');
  assert.equal(karte[3].text, '3 von 5 Absätzen sind geschrieben.');
  assert.equal(karte.some(x => /€|\d{4}/.test(x.text)), false, 'kein Betrag auf dem Cockpit');
  // Mit eigenen Zahlen beginnt jedes Werkzeug leer; Einzahl stimmt.
  const leer = werkzeugkarte(stamm, z, 'eigen');
  assert.equal(leer[0].text, `0 von ${koffer.gesamt} Dingen liegen bereit.`);
  assert.equal(leer[1].text, '0 von 6 Entscheidungen trifft Ihr Team ohne Sie.');
  assert.equal(leer[2].text, 'Noch nicht gerechnet.');
  assert.equal(leer[3].text, '0 von 5 Absätzen sind geschrieben.');
  z.werk.brief.eigen = { b_stolz: 'Der Betrieb läuft.' };
  z.werk.notfall.eigen = { da: [stamm.werk.notfall.gruppen[0].dinge[0].id], ort: '', wer: '' };
  z.werk.vertragsrechner.eigen = { umsatz: 1000000, anteil: 49, ziel: 50, vertragswert: 20000 };
  const eins = werkzeugkarte(stamm, z, 'eigen');
  assert.equal(eins[2].text, '1 Vertrag fehlt bis zum Ziel.');
  z.werk.vertragsrechner.eigen.anteil = 60;
  assert.equal(werkzeugkarte(stamm, z, 'eigen')[2].text, 'Das Ziel ist erreicht.');
  assert.equal(eins[3].text, '1 von 5 Absätzen ist geschrieben.');
  assert.equal(eins[0].text, `1 von ${koffer.gesamt} Dingen liegt bereit.`);
});
