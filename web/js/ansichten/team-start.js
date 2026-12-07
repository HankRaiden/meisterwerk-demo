// "Heute dran": die Startseite des Teams. Sie zeigt den Alltag einer Rolle
// und sagt nichts darüber, wofür das Unternehmen vorbereitet wird.
import { h, fuege, neuZeichnen } from '../dom.js';
import { monat, datum } from '../format.js';
import { kennzeichen } from '../bausteine.js';

const ZAHLWORT = ['nichts', 'ein Punkt', 'zwei Punkte', 'drei Punkte', 'vier Punkte', 'fünf Punkte', 'sechs Punkte'];

function zeichne(el, k) {
  const b = k.zustand.beispiel;
  const { personen, bereiche, urlaubstests } = b.vertretung;
  const ich = personen.find(p => p.id === b.vertretung.team_sicht && !p.inhaber) || personen.find(p => !p.inhaber);
  const kuerzel = id => (personen.find(p => p.id === id) || { kuerzel: id }).kuerzel;
  const jetzt = String(b.unternehmen.stichtag || '').slice(0, 7) || k.lage.heute;

  // Abläufe, deren Prüftermin erreicht ist. Die eigenen zuerst.
  const faellig = b.ablaeufe.ablaeufe.filter(a => a.stand === 'aufgeschrieben' && typeof a.pruefung === 'string' && a.pruefung <= jetzt)
    .sort((x, y) => Number(y.zustaendig === ich.kuerzel) - Number(x.zustaendig === ich.kuerzel) || x.pruefung.localeCompare(y.pruefung));
  const meine = bereiche.filter(bereich => bereich.koennen.includes(ich.id));
  const allein = meine.filter(bereich => bereich.koennen.length === 1);
  const abwesenheit = urlaubstests.find(t => t.status === 'geplant');
  const anzahl = faellig.filter(a => a.zustaendig === ich.kuerzel).length + allein.length + (abwesenheit ? 1 : 0);

  fuege(el, h('div', { class: 'seite' },
    h('header', { class: 'seitenkopf', data: { tour: 'team' } },
      h('p', { class: 'vorzeile' }, 'Heute dran'),
      h('h1', null, anzahl === 0 ? 'Heute ist nichts offen.' : `Heute ${anzahl === 1 ? 'ist' : 'sind'} ${ZAHLWORT[anzahl] || `${anzahl} Punkte`} dran.`),
      h('p', { class: 'einleitung', data: { 'heute-rolle': true } }, `Sie sehen, was die ${ich.rolle} sieht: die eigenen Abläufe, die eigenen Vertretungen und wer gerade fehlt.`)),

    h('section', { class: 'unterblock unterblock-fest', 'aria-labelledby': 'heute-ablaeufe' },
      h('h2', { id: 'heute-ablaeufe' }, 'Abläufe zur Prüfung'),
      faellig.length ? h('ul', { class: 'zeilenliste heute-liste' }, faellig.map(a => h('li', { class: 'zeile', data: { 'heute-ablauf': a.id } },
        h('a', { href: '#/schritt/2' }, a.name),
        h('span', { class: 'leise' }, `zuständig: ${a.zustaendig}${a.zustaendig === ich.kuerzel ? ' (Sie)' : ''}`),
        h('span', { class: 'rechts' }, kennzeichen(a.pruefung < jetzt ? 'treffer' : 'ungeklaert', a.pruefung < jetzt ? `fällig seit ${monat(a.pruefung)}` : `fällig im ${monat(a.pruefung)}`)))))
        : h('p', { class: 'leise' }, 'Kein Ablauf steht zur Prüfung an.'),
      h('p', { class: 'leise' }, 'Prüfen heißt: Stimmt der Ablauf noch so, wie er aufgeschrieben ist? Wenn ja, bestätigen. Wenn nein, ändern.')),

    h('section', { class: 'unterblock unterblock-fest', 'aria-labelledby': 'heute-vertretung' },
      h('h2', { id: 'heute-vertretung' }, 'Ihre Vertretungen'),
      meine.length ? h('ul', { class: 'zeilenliste heute-liste' }, meine.map(bereich => {
        const andere = bereich.koennen.filter(id => id !== ich.id).map(kuerzel);
        return h('li', { class: 'zeile', data: { 'heute-vertretung': bereich.id } },
          h('a', { href: '#/schritt/1' }, bereich.name),
          h('span', { class: 'leise' }, andere.length ? `Sie und ${andere.join(', ')}` : 'Nur Sie können das. Es fehlt eine zweite Person.'),
          h('span', { class: 'rechts' }, andere.length ? kennzeichen('belegt', 'vertreten') : kennzeichen('treffer', 'ohne Vertretung')));
      })) : h('p', { class: 'leise' }, 'Ihnen ist noch kein Aufgabenbereich zugeordnet.')),

    h('section', { class: 'unterblock unterblock-fest', data: { abwesenheit: true }, 'aria-labelledby': 'heute-abwesenheit' },
      h('h2', { id: 'heute-abwesenheit' }, 'Abwesenheit'),
      abwesenheit
        ? [h('p', { class: 'heute-satz' }, `Die Geschäftsführung ist vom ${datum(abwesenheit.von)} bis ${datum(abwesenheit.bis)} nicht erreichbar.`),
          h('p', { class: 'leise' }, 'Entscheiden Sie in dieser Zeit, was in Ihren Bereich fällt. Notieren Sie jede Frage, die offen bleibt, und an wem sie hing.')]
        : h('p', { class: 'leise' }, 'Zurzeit ist keine Abwesenheit der Geschäftsführung geplant.')),

    h('div', { class: 'knopfzeile' },
      h('a', { class: 'btn btn-primary', href: '#/schritt/2' }, 'Zu den Abläufen'),
      h('a', { class: 'btn btn-secondary', href: '#/schritt/1' }, 'Zur Vertretung'))));
}

export const teamStart = {
  titel: () => 'Heute dran',
  zeichne,
  aktualisiere(el, k) { neuZeichnen(el, feld => zeichne(feld, k)); },
};
