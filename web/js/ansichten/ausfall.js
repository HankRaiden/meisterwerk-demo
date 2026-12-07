// Ausfall-Test: Was steht still, wenn jemand morgen ausfällt? Dazu das
// Notfallblatt zum Ausdrucken: wer was übernimmt, und was noch offen ist.
import { h, fuege, neuZeichnen } from '../dom.js';
import { zahl, monat } from '../format.js';
import { kennzahl, kennzeichen, knopf, verweis } from '../bausteine.js';
import { ausfall } from '../kern/alltag.js';

let gewaehlt = null;

const VON_HAND = ['Zuerst anrufen', 'Bankvollmacht liegt bei', 'Zugänge und Passwörter liegen bei', 'Schlüssel liegen bei'];

function zeichne(el, k) {
  const b = k.zustand.beispiel;
  const { personen } = b.vertretung;
  const a = ausfall(b.vertretung, gewaehlt) || ausfall(b.vertretung, (personen.find(p => p.inhaber) || personen[0]).id);
  const { person, still, weiter, gesamt } = a;
  const wer = person.inhaber ? 'Sie' : `die Rolle „${person.rolle}“`;
  const helfer = new Set(weiter.flatMap(w => w.uebernimmt.map(p => p.id)));

  const zweite = bereich => {
    const naechste = personen.find(p => !p.inhaber && p.id !== person.id && !bereich.koennen.includes(p.id));
    return naechste ? knopf('Zweite Person eintragen', {
      class: 'btn-klein', data: { aktion: 'zweite-person', fokus: `ausfall-${bereich.id}` },
      'aria-label': `Zweite Person für „${bereich.name}“ eintragen`,
      onclick: () => {
        k.speicher.aendere(z => { z.beispiel.vertretung.bereiche.find(x => x.id === bereich.id).koennen.push(naechste.id); });
        k.melde(`${naechste.rolle} ist als zweite Person für „${bereich.name}“ eingetragen.`);
      },
    }) : null;
  };

  fuege(el, h('div', { class: 'seite blattseite' },
    h('header', { class: 'seitenkopf' },
      h('p', { class: 'vorzeile' }, 'Im Alltag · Ausfall-Test'),
      h('h1', null, still.length
        ? `Ohne ${wer} ${still.length === 1 ? 'steht' : 'stehen'} ${zahl(still.length)} von ${zahl(gesamt)} Aufgabenbereichen still.`
        : `Ohne ${wer} läuft alles weiter.`),
      h('p', { class: 'einleitung' }, 'Ein Unfall, eine Krankheit: Niemand plant das. Der Test zeigt, was dann liegen bleibt. Das Notfallblatt sagt Ihrem Team, wer was übernimmt.')),

    k.lage.modus === 'eigen' ? h('p', { class: 'werkzeug-beispiel' }, kennzeichen('beispiel'), ' Der Test zeigt das Beispielunternehmen.') : null,

    h('div', { class: 'auswahl' },
      h('label', { for: 'ausfall-wer' }, 'Wer fällt aus?'),
      h('select', { class: 'input', id: 'ausfall-wer', data: { eingabe: 'ausfall-wer', fokus: 'ausfall-wer' },
        onchange: ereignis => { gewaehlt = ereignis.target.value; neuZeichnen(el, feld => zeichne(feld, k)); } },
        personen.map(p => h('option', { value: p.id, selected: p.id === person.id }, p.rolle)))),

    h('dl', { class: 'kennzahlen kennzahlen-drei' },
      kennzahl({ name: 'Stehen still', wert: zahl(still.length), einheit: `von ${zahl(gesamt)}`, zusatz: 'Ziel: 0', wertName: 'ausfall-still' }),
      kennzahl({ name: 'Laufen weiter', wert: zahl(weiter.length), einheit: `von ${zahl(gesamt)}`, zusatz: 'jemand übernimmt', wertName: 'ausfall-weiter' }),
      kennzahl({ name: 'Springen ein', wert: zahl(helfer.size), einheit: helfer.size === 1 ? 'Person' : 'Personen', zusatz: 'aus dem Team', wertName: 'ausfall-helfer' })),

    still.length ? h('section', { class: 'abschnitt abschnitt-warnung', 'aria-labelledby': 'ausfall-still' },
      h('div', { class: 'abschnitt-kopf' }, h('h2', { id: 'ausfall-still' }, 'Das steht still'),
        h('p', { class: 'leise' }, 'Tragen Sie eine zweite Person ein, sobald sie die Aufgabe übernehmen kann.')),
      h('ul', { class: 'zeilenliste' }, still.map(bereich => h('li', { class: 'zeile paar', data: { still: bereich.id } },
        h('span', { class: 'bereich-name' }, bereich.name),
        h('span', null, kennzeichen('treffer', 'steht still')),
        h('span', { class: 'paar-aktion' }, zweite(bereich)))))) : null,

    weiter.length ? h('section', { class: 'abschnitt', 'aria-labelledby': 'ausfall-weiter' },
      h('div', { class: 'abschnitt-kopf' }, h('h2', { id: 'ausfall-weiter' }, 'Das läuft weiter')),
      h('ul', { class: 'zeilenliste' }, weiter.map(w => h('li', { class: 'zeile paar', data: { weiter: w.bereich.id } },
        h('span', { class: 'bereich-name' }, w.bereich.name),
        h('span', { class: 'leise' }, `übernimmt: ${w.uebernimmt.map(p => p.rolle).join(', ')}`),
        h('span', { class: 'paar-aktion' }, kennzeichen('belegt', 'läuft weiter')))))) : null,

    h('section', { class: 'blatt', data: { notfallblatt: true }, 'aria-labelledby': 'blatt-titel' },
      h('div', { class: 'blatt-kopf' },
        h('h2', { id: 'blatt-titel' }, 'Notfallblatt'),
        h('p', null, `${b.unternehmen.name} · Stand ${monat(k.lage.heute)}`)),
      h('p', { class: 'blatt-satz' }, person.inhaber ? 'Wer übernimmt, wenn die Geschäftsführung ausfällt.' : `Wer übernimmt, wenn die Rolle „${person.rolle}“ ausfällt.`),
      h('ul', { class: 'blatt-tabelle' },
        h('li', { class: 'blatt-spalten', 'aria-hidden': 'true' }, h('span', null, 'Aufgabe'), h('span', null, 'Übernimmt')),
        b.vertretung.bereiche.map(bereich => {
          const eintrag = weiter.find(w => w.bereich.id === bereich.id);
          return h('li', { data: { 'blatt-zeile': bereich.id, offen: eintrag ? null : 'ja' } },
            h('span', null, bereich.name),
            h('span', { class: 'blatt-wert' }, eintrag ? eintrag.uebernimmt.map(p => p.rolle).join(', ') : 'noch offen'));
        })),
      h('ul', { class: 'blatt-linien', 'aria-label': 'Von Hand auszufüllen' },
        VON_HAND.map(text => h('li', null, h('span', null, `${text}:`), h('span', { class: 'blatt-linie', 'aria-hidden': 'true' })))),
      h('p', { class: 'fussnote' }, 'Das Blatt ersetzt keine Vollmacht. Bankvollmacht, Handlungsvollmacht und Vorsorgevollmacht regeln Sie getrennt, mit Notar oder Anwalt.')),

    h('div', { class: 'knopfzeile' },
      knopf('Notfallblatt drucken', { data: { aktion: 'drucken' }, onclick: () => window.print() }, 'primary'),
      verweis('Vertretung regeln', 'schritt/1'),
      verweis('Notfallkoffer packen', 'notfall'))));
}

export const ausfallTest = {
  titel: () => 'Ausfall-Test',
  zeichne,
  aktualisiere(el, k) { neuZeichnen(el, feld => zeichne(feld, k)); },
};
