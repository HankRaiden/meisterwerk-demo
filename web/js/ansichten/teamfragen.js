// Fragebogen fürs Team: ein Blatt zum Austeilen und eine Strichliste für die
// Antworten. Zeigt, wofür das Team den Chef am häufigsten fragen muss.
import { h, fuege, neuZeichnen } from '../dom.js';
import { zahl, prozent } from '../format.js';
import { knopf } from '../bausteine.js';
import { erlaubt } from '../sichten.js';
import { teamfragenVon, teamfragenstand } from '../kern/werk.js';

function zeichne(el, k) {
  const daten = k.stamm.werk.teamfragen;
  const wert = teamfragenVon(k.zustand, k.stamm, k.lage.modus);
  const stand = teamfragenstand(daten, wert);
  const groesste = Math.max(1, ...stand.zeilen.map(x => x.anzahl));
  const aendere = (id, um) => k.speicher.aendere(z => {
    const jetzt = teamfragenVon(z, k.stamm, k.lage.modus);
    z.werk.teamfragen[k.lage.modus] = { ...jetzt, [id]: Math.min(99, Math.max(0, jetzt[id] + um)) };
  });
  const taste = (g, um) => h('button', { type: 'button', class: 'btn btn-secondary zaehl-taste', disabled: um < 0 ? wert[g.id] === 0 : wert[g.id] === 99,
    data: { aktion: um > 0 ? 'strich-mehr' : 'strich-weniger', fokus: `grund-${g.id}-${um}` },
    'aria-label': `${g.name}: eine Nennung ${um > 0 ? 'mehr' : 'weniger'}`, onclick: () => aendere(g.id, um) },
  h('span', { 'aria-hidden': 'true' }, um > 0 ? '+' : '−'));
  const balken = anteil => { const b = h('span', { class: 'strich-balken', 'aria-hidden': 'true' }, h('span')); b.style.setProperty('--anteil', `${anteil}%`); return b; };

  fuege(el, h('div', { class: 'seite blattseite', data: { teamfragen: true } },
    h('header', { class: 'seitenkopf' },
      h('p', { class: 'vorzeile' }, 'Für den Betrieb · Fragebogen fürs Team'),
      h('h1', null, stand.spitze ? `Am häufigsten geht es um ${stand.spitze.um}.` : 'Fragen Sie Ihr Team, woran es hängt.'),
      h('p', { class: 'einleitung' }, 'Ihr Team weiß am besten, wofür es Sie braucht. Teilen Sie das Blatt aus, sammeln Sie es nach einer Woche ein und zählen Sie die Antworten. Dann wissen Sie, womit Sie anfangen.')),

    h('div', { class: 'abschnitt-kopf' }, h('h2', null, '1 · Blatt austeilen'), h('p', { class: 'leise' }, 'ohne Namen, eine Woche lang')),
    h('section', { class: 'blatt', data: { fragebogen: true }, 'aria-label': 'Fragebogen zum Ausdrucken' },
      h('div', { class: 'blatt-kopf' }, h('h2', null, 'Kurze Frage an das Team'), h('p', null, 'ohne Namen')),
      h('p', null, 'Wir wollen Abläufe einfacher machen. Dafür brauchen wir Ihre Sicht. Bitte kurz ausfüllen und zurückgeben.'),
      daten.fragen.map((frage, i) => h('div', { class: 'blatt-frage', data: { blattfrage: i + 1 } },
        h('p', null, `${i + 1}. ${frage}`),
        h('span', { class: 'blatt-linie', 'aria-hidden': 'true' }), h('span', { class: 'blatt-linie', 'aria-hidden': 'true' }))),
      h('p', { class: 'fussnote' }, 'Danke. Die Antworten bleiben im Betrieb.')),
    h('div', { class: 'knopfzeile' }, knopf('Blatt drucken', { data: { aktion: 'drucken' }, onclick: () => window.print() }, 'primary')),

    h('section', { class: 'abschnitt', data: { strichliste: true }, 'aria-labelledby': 'strich-titel' },
      h('div', { class: 'abschnitt-kopf' }, h('h2', { id: 'strich-titel' }, '2 · Antworten zählen'),
        h('p', { class: 'leise' }, stand.gesamt === 1 ? '1 Nennung' : `${zahl(stand.gesamt)} Nennungen`)),
      h('ul', { class: 'strichliste' }, daten.gruende.map(g => h('li', { data: { grund: g.id } },
        h('span', { class: 'strich-name' }, g.name),
        h('span', { class: 'zaehler' }, taste(g, -1), h('output', { class: 'ziffern', data: { anzahl: true }, 'aria-label': `${g.name}: ${wert[g.id]}` }, zahl(wert[g.id])), taste(g, 1)))))),

    h('section', { class: 'abschnitt', data: { auswertung: true }, 'aria-labelledby': 'auswertung-titel' },
      h('div', { class: 'abschnitt-kopf' }, h('h2', { id: 'auswertung-titel' }, '3 · Womit Sie anfangen')),
      stand.spitze ? [
        h('ul', { class: 'strich-auswertung' }, stand.zeilen.filter(x => x.anzahl > 0).map(x => h('li', { data: { zeile: x.id } },
          h('span', { class: 'strich-name' }, x.name), balken(100 * x.anzahl / groesste),
          h('span', { class: 'ziffern leise' }, `${zahl(x.anzahl)} · ${prozent(x.anteil)}`)))),
        h('p', { class: 'punkt-schritte', data: { tipp: true } }, h('span', { class: 'vorzeile' }, 'Der erste Schritt'), ` ${stand.spitze.tipp} `,
          erlaubt(k.zustand.sicht, stand.spitze.route) ? h('a', { href: `#/${stand.spitze.route}` }, stand.spitze.ort) : null),
      ] : h('p', { class: 'bitte' }, 'Noch keine Antworten gezählt. Tragen Sie oben ein, wie oft ein Grund genannt wurde.'))));
}

export const teamfragenAnsicht = {
  titel: () => 'Fragebogen fürs Team',
  zeichne,
  aktualisiere(el, k) { neuZeichnen(el, feld => zeichne(feld, k)); },
};
