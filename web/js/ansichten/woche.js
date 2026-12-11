// Meine Woche: wie viele Stunden das Tagesgeschäft den Inhaber bindet und
// wie viele der Plan zurückgibt. Der Nutzen, der auch ohne Verkauf bleibt.
import { h, fuege, neuZeichnen } from '../dom.js';
import { zahl, monat } from '../format.js';
import { kennzahl, kennzeichen, knopf, verweis } from '../bausteine.js';
import { leseZahl } from '../eingabe.js';
import { wochenstand, gueltigeStunden, ARBEITSWOCHEN } from '../kern/alltag.js';

const STRICH = '–';
const std = n => zahl(n, Number.isInteger(n) ? 0 : 1);

function zeichne(el, k, fehler = '') {
  const { lage } = k;
  const eigen = lage.modus === 'eigen';
  const w = wochenstand(k.stamm, k.zustand, lage);
  const offen = w.zurueck - w.erreicht;

  const schalte = (id, an) => k.speicher.aendere(z => {
    const liste = z.erledigt[lage.modus];
    const stelle = liste.indexOf(id);
    if (an && stelle < 0) liste.push(id);
    if (!an && stelle >= 0) liste.splice(stelle, 1);
  });

  const zeilen = w.zeilen.map(x => h('li', { class: 'zeile stunden-zeile', data: { 'stunden-zeile': x.id, erledigt: x.erledigt ? 'ja' : null } },
    h('span', { class: 'stunden-titel' }, x.titel),
    h('span', { class: 'stunden-wer leise' }, x.erledigt ? kennzeichen('erledigt', 'zurückgewonnen')
      : [x.wer || 'noch nicht verteilt', x.bis ? `bis ${monat(x.bis)}` : ''].filter(Boolean).join(', ')),
    h('span', { class: 'stunden-wert ziffern' }, `${std(x.stunden)} Std. pro Woche`),
    knopf(x.erledigt ? 'Zurücknehmen' : 'Abhaken', {
      class: 'btn-klein', data: { aktion: x.erledigt ? 'stunden-offen' : 'stunden-erledigt', fokus: `stunden-${x.id}` },
      'aria-label': x.erledigt ? `${x.titel}: wieder als offen führen` : `${x.titel}: als erledigt melden`,
      onclick: () => {
        schalte(x.id, !x.erledigt);
        k.melde(x.erledigt ? `${x.titel} ist wieder offen.` : `${std(x.stunden)} Std. pro Woche zurückgewonnen.`);
      },
    }, x.erledigt ? 'ghost' : 'secondary')));

  const uebernimm = feld => {
    const wert = feld.value.trim() === '' ? null : leseZahl(feld.value);
    if (wert !== null && !gueltigeStunden(wert)) { neuZeichnen(el, bereich => zeichne(bereich, k, 'Bitte eine Zahl zwischen 1 und 100 eintragen.')); return; }
    k.speicher.aendere(z => { z.alltag.woche.eigen = wert; });
  };

  fuege(el, h('div', { class: 'seite', data: { stundenplan: true } },
    h('header', { class: 'seitenkopf', data: { tour: 'woche' } },
      h('p', { class: 'vorzeile' }, 'Im Alltag · Meine Woche'),
      h('h1', null, offen > 0 ? `Der Plan gibt Ihnen ${std(w.zurueck)} Stunden pro Woche zurück.` : `Sie haben ${std(w.zurueck)} Stunden pro Woche zurückgewonnen.`),
      h('p', { class: 'einleitung' }, 'Was das Unternehmen unabhängiger macht, nimmt Ihnen Arbeit ab. Hier steht, wie viele Stunden pro Woche. Das gilt auch, wenn Sie nie verkaufen.')),

    eigen ? h('div', { class: 'field stunden-feld' },
      h('label', { for: 'woche-stunden' }, 'Wie viele Stunden pro Woche bindet Sie das Tagesgeschäft?'),
      h('div', { class: 'feld-mit-einheit' },
        h('input', { class: 'input', id: 'woche-stunden', type: 'text', inputmode: 'decimal', autocomplete: 'off', value: w.basis === null ? '' : std(w.basis),
          data: { eingabe: 'woche-stunden', fokus: 'woche-stunden' }, 'aria-describedby': 'woche-stunden-hilfe woche-stunden-fehler', 'aria-invalid': fehler ? 'true' : 'false',
          onchange: ereignis => uebernimm(ereignis.target) }),
        h('span', { 'aria-hidden': 'true' }, 'Std.')),
      h('p', { class: 'feldhilfe', id: 'woche-stunden-hilfe' }, 'Eine Schätzung genügt. Die Zahl bleibt auf diesem Gerät.'),
      h('p', { class: 'feldfehler', id: 'woche-stunden-fehler', role: 'alert', hidden: !fehler, data: { 'woche-fehler': true } }, fehler)) : null,

    h('dl', { class: 'kennzahlen kennzahlen-drei' },
      kennzahl({ name: 'Heute', wert: w.jetzt === null ? STRICH : std(w.jetzt), einheit: w.jetzt === null ? '' : 'Std.', wertName: 'woche-heute',
        zusatz: w.jetzt === null ? 'Stunden oben eintragen' : w.erreicht > 0 ? `pro Woche, zum Start ${std(w.basis)}` : 'pro Woche im Tagesgeschäft' }),
      kennzahl({ name: 'Nach dem Plan', wert: w.nachPlan === null ? STRICH : std(w.nachPlan), einheit: w.nachPlan === null ? '' : 'Std.', wertName: 'woche-plan',
        zusatz: w.nachPlan === null ? `${std(w.zurueck)} Std. pro Woche weniger` : `pro Woche, ${std(w.zurueck)} weniger` }),
      kennzahl({ name: 'Im Jahr zurück', wert: zahl(w.proJahr), einheit: 'Std.', wertName: 'woche-jahr', zusatz: `bei ${zahl(ARBEITSWOCHEN)} Arbeitswochen` })),

    h('section', { class: 'abschnitt', 'aria-labelledby': 'stunden-titel' },
      h('div', { class: 'abschnitt-kopf' }, h('h2', { id: 'stunden-titel' }, 'Woher die Stunden kommen'),
        h('p', { class: 'leise' }, w.erreicht > 0 ? `${std(w.erreicht)} von ${std(w.zurueck)} Std. zurückgewonnen` : 'die größte Entlastung zuerst')),
      h('ol', { class: 'zeilenliste' }, zeilen)),

    h('p', { class: 'fussnote' }, eigen
      ? 'Die Stunden je Maßnahme sind Annahmen, keine Messung. Ihre Woche kann anders aussehen.'
      : 'Die Stunden des Beispiels und die Stunden je Maßnahme sind Annahmen, keine Messung.'),
    h('div', { class: 'knopfzeile' },
      verweis('Aufgaben verteilen', 'aktionsplan', 'primary'),
      verweis('Zum Ausfall-Test', 'ausfall'))));
}

export const meineWoche = {
  titel: () => 'Meine Woche',
  zeichne(el, k) { zeichne(el, k); },
  aktualisiere(el, k) { neuZeichnen(el, feld => zeichne(feld, k)); },
};
