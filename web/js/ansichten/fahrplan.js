// Fahrplan: rückwärts vom Wunschtermin des Verkaufs. Die Dauern sind Annahmen.
import { h, fuege, leere } from '../dom.js';
import { zahl, monat } from '../format.js';
import { knopf } from '../bausteine.js';
import { zahlfeld, monatswahl, setzeMonatswahl } from '../felder.js';
import { STANDARD, gueltigeAnnahmen } from '../kern/fahrplan.js';
import { termine, kalenderdatei } from '../kern/kalender.js';

const ABSCHNITTE = {
  vorbereitung: ['Vorbereitung', 'Maßnahmen umsetzen. Dabei entstehen die Belege.'],
  nachweis: ['Nachweis', 'Neu messen und zeigen, dass es hält.'],
  verkauf: ['Verkaufsprozess', 'Käufer finden, prüfen lassen, verhandeln.'],
};
// Monat und Jahr bleiben in einer Zeile.
const fest = text => monat(text).replace(' ', '\u00a0');
const monate = n => (n === 1 ? '1 Monat' : `${zahl(n)} Monate`);

export function fahrplanSatz(plan) {
  const beginn = `Spätester Beginn: ${fest(plan.beginnSpaetestens)}.`;
  const p = plan.pufferMonate;
  if (p > 0) return `${beginn} Sie haben ${monate(p).replace(' ', '\u00a0')} Puffer.`;
  if (p === 0) return `${beginn} Das ist genau jetzt.`;
  return `${beginn} ${p === -1 ? 'Es fehlt 1 Monat' : `Es fehlen ${zahl(-p)} Monate`}. Dann zählen die ersten 30 Tage des Plans.`;
}

function zeichneStrahl(el, k) {
  leere(el);
  const { lage } = k;
  const plan = lage.fahrplan;
  if (!plan) {
    fuege(el, h('p', { class: 'bitte', data: { 'bitte-termin': true }, role: 'status' }, lage.terminVergangen
      ? 'Bitte wählen Sie einen neuen Termin. Dann rechnet der Fahrplan rückwärts.'
      : 'Bitte wählen Sie Monat und Jahr, in dem Sie verkaufen möchten. Dann rechnet der Fahrplan rückwärts.'));
    return;
  }
  const dauer = gueltigeAnnahmen(k.zustand.annahmen.fahrplan);
  const puffer = Math.max(0, plan.pufferMonate);
  const gesamt = Math.max(1, puffer + dauer.vorbereitung + dauer.nachweis + dauer.verkauf);
  const teil = (klasse, laenge, daten, ...kinder) => {
    const li = h('li', { class: `strahl-teil ${klasse}`, data: daten }, kinder);
    li.style.setProperty('--anteil', String(Math.max(laenge, 0.6) / gesamt));
    return li;
  };

  fuege(el,
    h('p', { class: 'fahrplan-satz', data: { 'fahrplan-satz': true } }, fahrplanSatz(plan)),
    h('ol', { class: 'strahl', 'aria-label': 'Zeitstrahl bis zum Verkauf' },
      puffer > 0 ? teil('strahl-puffer', puffer, { puffer: true },
        h('span', { class: 'strahl-name' }, 'Puffer'), h('span', { class: 'strahl-dauer ziffern' }, monate(puffer)),
        h('span', { class: 'strahl-zeit' }, `heute bis ${monat(plan.beginnSpaetestens)}`)) : null,
      plan.abschnitte.map(a => teil(`strahl-${a.id}`, dauer[a.id], { abschnitt: a.id },
        h('span', { class: 'strahl-name' }, ABSCHNITTE[a.id][0]),
        h('span', { class: 'strahl-dauer ziffern' }, monate(dauer[a.id])),
        h('span', { class: 'strahl-zeit' }, `${monat(a.von)} bis ${monat(a.bis)}`),
        h('span', { class: 'strahl-text' }, ABSCHNITTE[a.id][1])))),
    h('p', { class: 'strahl-ziel' }, h('span', { class: 'vorzeile' }, 'Wunschtermin'), ` ${monat(lage.wunschtermin)}`),
    plan.pufferMonate < 0 ? h('p', null, h('a', { class: 'btn btn-secondary', href: '#/aktionsplan' }, 'Die ersten 30 Tage ansehen')) : null);
}

// Bleibt, solange die Seite offen ist: Titel ohne das Wort „Verkauf“.
let diskret = true;
const zwei = n => String(n).padStart(2, '0');
const stempel = () => { const d = new Date(); return `${d.getUTCFullYear()}${zwei(d.getUTCMonth() + 1)}${zwei(d.getUTCDate())}T${zwei(d.getUTCHours())}${zwei(d.getUTCMinutes())}${zwei(d.getUTCSeconds())}Z`; };

function zeichneKalender(el, k) {
  leere(el);
  const liste = termine(k.zustand, k.lage, { diskret });
  el.hidden = liste.length === 0;
  if (!liste.length) return;
  const aufgaben = liste.filter(t => t.id.startsWith('aufgabe-')).length;
  const meilen = liste.length - aufgaben;
  const teile = [meilen ? `${zahl(meilen)} aus dem Fahrplan` : '', aufgaben ? `${aufgaben === 1 ? '1 Aufgabe' : `${zahl(aufgaben)} Aufgaben`} mit Termin` : ''].filter(Boolean);
  fuege(el,
    h('div', { class: 'abschnitt-kopf' }, h('h2', { id: 'kalender-titel' }, 'In Ihren Kalender')),
    h('p', null, h('strong', null, liste.length === 1 ? '1 Termin' : `${zahl(liste.length)} Termine`), `: ${teile.join(' und ')}. Jeder Termin erinnert Sie eine Woche vorher.`),
    h('label', { class: 'wahl' },
      h('input', { type: 'checkbox', checked: diskret, data: { eingabe: 'kalender-diskret' }, onchange: ereignis => { diskret = ereignis.target.checked; } }),
      h('span', { class: 'wahl-kasten', 'aria-hidden': 'true' }),
      h('span', { class: 'wahl-text' }, 'Ohne das Wort „Verkauf“, falls andere Ihren Kalender sehen')),
    h('div', { class: 'knopfzeile' },
      knopf('Termine in den Kalender legen', { data: { aktion: 'kalender' }, onclick: ereignis => {
        const aktuell = termine(k.zustand, k.lage, { diskret });
        const link = ereignis.currentTarget.parentElement.querySelector('[data-kalender-link]');
        link.href = URL.createObjectURL(new Blob([kalenderdatei(aktuell, stempel())], { type: 'text/calendar;charset=utf-8' }));
        link.download = 'meisterwerk-termine.ics';
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(link.href), 2000);
        k.melde(`${aktuell.length === 1 ? '1 Termin liegt' : `${zahl(aktuell.length)} Termine liegen`} als Datei bei Ihren Downloads. Ein Doppelklick öffnet sie im Kalender.`);
      } }),
      h('a', { hidden: true, data: { 'kalender-link': true } })),
    h('p', { class: 'fussnote' }, 'Die Datei passt zu Outlook, Apple Kalender und Google Kalender. Ändert sich der Fahrplan, legen Sie die Termine neu an.'));
}

function fuelle(el, k) {
  const { lage } = k;
  const plan = lage.fahrplan;
  el.querySelector('h1').textContent = !plan ? (lage.terminVergangen ? `${monat(lage.wunschtermin)} liegt in der Vergangenheit.` : 'Wann wollen Sie verkaufen?')
    : (plan.pufferMonate < 0
      ? `Für einen Verkauf im ${monat(lage.wunschtermin)} wird die Zeit knapp.`
      : `Für einen Verkauf im ${monat(lage.wunschtermin)} beginnen Sie spätestens im ${monat(plan.beginnSpaetestens)}.`);
  setzeMonatswahl(el.querySelector('[data-monatswahl]'), lage.wunschtermin);
  const fest = gueltigeAnnahmen(k.zustand.annahmen.fahrplan);
  for (const feld of el.querySelectorAll('input[data-annahme]')) {
    if (document.activeElement !== feld) feld.value = String(fest[feld.dataset.annahme]);
  }
  zeichneStrahl(el.querySelector('[data-strahl]'), k);
  zeichneKalender(el.querySelector('[data-kalender]'), k);
}

export const fahrplan = {
  titel: () => 'Fahrplan',

  zeichne(el, k) {
    const eigen = () => k.lage.modus === 'eigen';
    const ganz = n => n !== null && Number.isInteger(n) && n >= 0 && n <= 120;

    fuege(el, h('div', { class: 'seite' },
      h('header', { class: 'seitenkopf' },
        h('p', { class: 'vorzeile' }, 'Verkaufsreife · Fahrplan'),
        h('h1', null),
        h('p', { class: 'einleitung' }, 'Ein Verkauf braucht Vorlauf. Der Fahrplan rechnet vom Wunschtermin rückwärts: erst der Verkaufsprozess, davor der Nachweis, davor die Vorbereitung.')),

      monatswahl({ id: 'wunschtermin', titel: 'Wann möchten Sie verkaufen?', wert: k.lage.wunschtermin,
        hilfe: k.lage.modus === 'eigen' ? 'Ihre Angabe bleibt auf diesem Gerät.' : 'Im Beispiel liegt der Termin zweieinhalb Jahre voraus. Wählen Sie Ihren eigenen.',
        beiAenderung: wert => k.speicher.aendere(z => { (eigen() ? z.eigen : z.beispiel).wunschtermin = wert; }) }),

      h('section', { class: 'fahrplan-ergebnis', data: { strahl: true, tour: 'fahrplan' }, 'aria-live': 'polite', 'aria-label': 'Fahrplan' }),

      h('section', { class: 'abschnitt kalender', data: { kalender: true }, 'aria-labelledby': 'kalender-titel' }),

      h('details', { class: 'annahmen', data: { id: 'annahmen' } },
        h('summary', null, 'Annahmen ändern'),
        h('div', { class: 'annahmen-inhalt' },
          h('p', { class: 'leise' }, 'Diese Dauern sind Festlegungen dieser Demo. Setzen Sie ein, was Sie für richtig halten.'),
          h('div', { class: 'annahmen-felder' }, Object.entries(ABSCHNITTE).map(([id, [name]]) => zahlfeld({
            id: `dauer-${id}`, name, attribut: { annahme: id }, einheit: 'Mon.', gueltig: ganz,
            fehlertext: 'Bitte eine ganze Zahl von 0 bis 120 eingeben.', hilfe: `Vorgabe: ${monate(STANDARD[id])}`,
            beiEingabe: wert => k.speicher.aendere(z => { z.annahmen.fahrplan[id] = wert; }) }))),
          knopf('Vorgaben wiederherstellen', { class: 'btn-klein', data: { aktion: 'annahmen-zuruecksetzen' },
            onclick: () => k.speicher.aendere(z => { z.annahmen.fahrplan = { ...STANDARD }; }) }))),

      h('p', { class: 'fussnote' }, 'Die Dauern sind Annahmen. Wie lange ein Verkauf wirklich dauert, hängt von Unternehmen, Käufer und Markt ab.'),
      h('div', { class: 'knopfzeile' },
        h('a', { class: 'btn btn-primary', href: '#/uebergabemappe' }, 'Weiter zur Übergabemappe'),
        h('a', { class: 'btn btn-secondary', href: '#/aktionsplan' }, 'Aktionsplan'))));
    fuelle(el, k);
  },

  aktualisiere(el, k) { fuelle(el, k); },
};
