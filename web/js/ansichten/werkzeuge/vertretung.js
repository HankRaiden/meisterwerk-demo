// Werkzeug zu Schritt 1: wer was kann, wer vertritt, und der Urlaubstest als
// Beleg. Jede Änderung hier ändert die Messwerte und damit den Score.
import { h, neuZeichnen, fuege } from '../../dom.js';
import { zahl, datum, tage } from '../../format.js';
import { kennzeichen, knopf } from '../../bausteine.js';
import { schluesselwissen, laeuftOhneInhaber } from '../../kern/ableitung.js';

const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// Zwei Wochen ab dem ersten Montag des übernächsten Monats: zehn Arbeitstage.
export function naechsterTest(heute = new Date()) {
  const von = new Date(heute.getFullYear(), heute.getMonth() + 2, 1);
  while (von.getDay() !== 1) von.setDate(von.getDate() + 1);
  const bis = new Date(von.getFullYear(), von.getMonth(), von.getDate() + 11);
  return { id: `ut-${iso(von)}`, von: iso(von), bis: iso(bis), status: 'geplant', geplante_tage: 10, stoerungsfreie_tage: null, protokoll: [] };
}

function zeichne(el, k) {
  const b = k.zustand.beispiel;
  const { personen, bereiche, urlaubstests } = b.vertretung;
  const darf = k.zustand.sicht !== 'kaeufer';
  const person = id => personen.find(p => p.id === id);
  const ohne = bereiche.filter(x => laeuftOhneInhaber(b, x)).length;

  const zeilen = bereiche.map(bereich => {
    const allein = bereich.koennen.length === 1;
    const inhaberAllein = allein && person(bereich.koennen[0]).inhaber;
    const naechste = personen.find(p => !p.inhaber && !bereich.koennen.includes(p.id));
    return h('li', { class: 'zeile bereich', data: { bereich: bereich.id, 'inhaber-allein': inhaberAllein ? 'ja' : 'nein' } },
      h('span', { class: 'bereich-name' }, bereich.name),
      h('span', { class: 'personen' }, bereich.koennen.map(id => {
        const p = person(id);
        return h('abbr', { class: `person${p.inhaber ? ' person-inhaber' : ''}`, title: p.rolle }, p.kuerzel);
      })),
      h('span', { class: 'bereich-stand' }, allein ? kennzeichen('treffer', 'Schlüsselwissen') : kennzeichen('belegt', 'vertreten')),
      h('span', { class: 'bereich-aktion' }, allein && darf && naechste
        ? knopf('Zweite Person eintragen', {
          class: 'btn-klein', data: { aktion: 'zweite-person', fokus: `zweite-${bereich.id}` },
          'aria-label': `Zweite Person für „${bereich.name}“ eintragen`,
          onclick: () => {
            k.speicher.aendere(z => { z.beispiel.vertretung.bereiche.find(x => x.id === bereich.id).koennen.push(naechste.id); });
            k.melde(`${naechste.rolle} ist als zweite Person für „${bereich.name}“ eingetragen.`);
          },
        }) : null));
  });

  const geplant = urlaubstests.find(t => t.status === 'geplant');
  const tests = urlaubstests.map(test => (test.status === 'ausgewertet'
    ? h('li', { class: 'urlaubstest', data: { urlaubstest: 'ausgewertet' } },
      h('div', { class: 'urlaubstest-kopf' },
        h('strong', null, `${tage(test.stoerungsfreie_tage)} ohne Störung`),
        kennzeichen('belegt', 'ausgewertet')),
      h('p', { class: 'leise' }, `${datum(test.von)} bis ${datum(test.bis)}${test.geplante_tage ? `, geplant waren ${tage(test.geplante_tage)}` : ''}.`),
      test.protokoll.length ? h('div', { class: 'protokoll', data: { protokoll: true } },
        h('p', { class: 'vorzeile' }, 'Was liegen blieb'),
        h('ul', null, test.protokoll.map(p => h('li', null,
          h('span', null, p.was), h('span', { class: 'leise' }, `Hing an ${p.hing_an} · erledigt ${p.erledigt_durch}`))))) : null)
    : h('li', { class: 'urlaubstest', data: { urlaubstest: 'geplant' } },
      h('div', { class: 'urlaubstest-kopf' }, h('strong', null, `${datum(test.von)} bis ${datum(test.bis)}`), kennzeichen('ungeklaert', 'geplant')),
      h('p', { class: 'leise' }, `${tage(test.geplante_tage)} Abwesenheit. Das Protokoll füllt sich in dieser Zeit: was liegen blieb und an wem es hing.`),
      darf ? knopf('Planung zurücknehmen', { class: 'btn-klein', data: { aktion: 'urlaubstest-zuruecknehmen', fokus: 'urlaubstest' },
        onclick: () => k.speicher.aendere(z => { z.beispiel.vertretung.urlaubstests = z.beispiel.vertretung.urlaubstests.filter(t => t.id !== test.id); }) }) : null)));

  fuege(el, 
    h('div', { class: 'werkzeug-zahlen' },
      h('p', null, h('strong', { class: 'ziffern', data: { wert: 'schluesselwissen' } }, zahl(schluesselwissen(b))),
        h('span', null, `von ${zahl(bereiche.length)} Aufgabenbereichen beherrscht nur eine Person`)),
      h('p', null, h('strong', { class: 'ziffern' }, zahl(ohne)),
        h('span', null, `von ${zahl(bereiche.length)} laufen ohne den Inhaber`))),

    h('div', { class: 'tabelle' },
      h('div', { class: 'tabelle-kopf', 'aria-hidden': 'true' }, h('span', null, 'Aufgabenbereich'), h('span', null, 'Wer es kann'), h('span', null, 'Stand'), h('span')),
      h('ul', { class: 'zeilenliste', 'aria-label': 'Aufgabenbereiche' }, zeilen)),
    h('p', { class: 'fussnote' }, personen.map(p => `${p.kuerzel} ${p.rolle}`).join(' · ')),

    h('div', { class: 'unterblock' },
      h('h3', null, 'Urlaubstest'),
      h('p', { class: 'leise' }, 'Der Inhaber bleibt geplant weg. Das Protokoll hält fest, was liegen blieb und an wem es hing. Das Ergebnis ist der Beleg für diesen Schritt.'),
      h('ul', { class: 'urlaubstests' }, tests),
      !geplant && darf ? knopf('Neuen Urlaubstest planen', { data: { aktion: 'urlaubstest-planen', fokus: 'urlaubstest' },
        onclick: () => k.speicher.aendere(z => { z.beispiel.vertretung.urlaubstests.push(naechsterTest()); }) }) : null));
}

export const werkzeug = {
  zeichne,
  aktualisiere(el, k) { neuZeichnen(el, feld => zeichne(feld, k)); },
};
