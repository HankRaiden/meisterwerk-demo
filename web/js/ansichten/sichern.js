// Sichern und laden: Der Stand liegt nur in diesem Browser. Als Datei nimmt
// der Inhaber ihn mit, auf ein zweites Gerät oder als Sicherung.
import { h, fuege, neuZeichnen } from '../dom.js';
import { zahl, datum } from '../format.js';
import { knopf, rahmen } from '../bausteine.js';
import { packeStand, leseStand, inhaltVon, dateiname } from '../kern/sicherung.js';

const GRUND = {
  unlesbar: 'Diese Datei lässt sich nicht lesen. Bitte wählen Sie eine Datei, die Sie hier gesichert haben.',
  fremd: 'Das ist keine Meisterwerk-Datei. Bitte wählen Sie eine Datei, die Sie hier gesichert haben.',
  neuer: 'Diese Datei stammt aus einer neueren Fassung. Bitte laden Sie diese Seite neu und versuchen Sie es noch einmal.',
  beschaedigt: 'Diese Datei ist unvollständig. Bitte sichern Sie den Stand noch einmal.',
};

const mehrzahl = (n, eins, viele) => `${zahl(n)} ${n === 1 ? eins : viele}`;
const heuteAlsTag = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

function inhaltsliste(zustand, attribut) {
  const i = inhaltVon(zustand);
  return h('ul', { class: 'sicherung-liste', data: attribut },
    h('li', null, i.eigeneZahlen ? 'Ihre eigenen Zahlen' : 'Keine eigenen Zahlen, nur das Beispiel'),
    i.erledigt ? h('li', null, mehrzahl(i.erledigt, 'erledigte Maßnahme', 'erledigte Maßnahmen')) : null,
    i.aufgaben ? h('li', null, mehrzahl(i.aufgaben, 'verteilte Aufgabe', 'verteilte Aufgaben')) : null,
    i.staende ? h('li', null, mehrzahl(i.staende, 'festgehaltener Stand', 'festgehaltene Stände')) : null,
    i.unterlagen ? h('li', null, mehrzahl(i.unterlagen, 'abgehakte Unterlage', 'abgehakte Unterlagen')) : null,
    i.erledigt + i.aufgaben + i.staende + i.unterlagen === 0 ? h('li', null, 'Noch keine eigenen Einträge') : null);
}

// fund: die gelesene Datei, die auf das zweite Ja wartet. fehler: Text zur letzten Datei.
function zeichne(el, k, { fund = null, fehler = '' } = {}) {
  const neu = lage => neuZeichnen(el, feld => zeichne(feld, k, lage));

  function sichere(ereignis) {
    const tag = heuteAlsTag();
    const datei = new Blob([JSON.stringify(packeStand(k.zustand, tag), null, 2)], { type: 'application/json' });
    const link = ereignis.currentTarget.parentElement.querySelector('[data-sicherung-link]');
    link.href = URL.createObjectURL(datei);
    link.download = dateiname(tag);
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 2000);
    k.melde('Der Stand ist als Datei gesichert. Sie liegt bei Ihren Downloads.');
  }

  async function lies(feld) {
    const datei = feld.files && feld.files[0];
    if (!datei) return;
    let text = '';
    try { text = datei.size > 2000000 ? '' : await datei.text(); } catch { text = ''; }
    const gelesen = leseStand(text);
    neu(gelesen.ok ? { fund: gelesen } : { fehler: GRUND[gelesen.grund] });
  }

  fuege(el, h('div', { class: 'seite', data: { sicherung: true } },
    h('header', { class: 'seitenkopf' },
      h('p', { class: 'vorzeile' }, 'Hilfe · Sichern und laden'),
      h('h1', null, 'Ihr Stand gehört Ihnen. Nehmen Sie ihn als Datei mit.'),
      h('p', { class: 'einleitung' }, 'Was Sie hier eintragen, liegt nur in diesem Browser, auf diesem Gerät. Mit einer Datei haben Sie eine Sicherung und können auf einem zweiten Gerät weitermachen.')),

    h('div', { class: 'sicherung' },
      rahmen({ 'aria-labelledby': 'sichern-titel' },
        h('div', { class: 'rahmen-kopf' }, h('h2', { id: 'sichern-titel' }, 'Sichern')),
        h('p', null, 'In der Datei steht Ihr Stand von heute:'),
        inhaltsliste(k.zustand, { 'sicherung-inhalt': true }),
        knopf('Stand als Datei sichern', { data: { aktion: 'stand-sichern', fokus: 'stand-sichern' }, onclick: sichere }, 'primary'),
        h('a', { hidden: true, data: { 'sicherung-link': true } }),
        h('p', { class: 'fussnote' }, 'Die Datei enthält alle Ihre Eingaben, auch Ihre Zahlen. Bewahren Sie sie auf wie eine Unterlage Ihres Unternehmens. Sie verlässt Ihr Gerät nur, wenn Sie sie selbst weitergeben.')),

      rahmen({ 'aria-labelledby': 'laden-titel' },
        h('div', { class: 'rahmen-kopf' }, h('h2', { id: 'laden-titel' }, 'Laden')),
        h('div', { class: 'datei-feld' },
          h('label', { for: 'stand-datei' }, 'Gesicherte Datei auswählen'),
          h('input', { id: 'stand-datei', type: 'file', accept: '.json,application/json', data: { eingabe: 'stand-datei', fokus: 'stand-datei' },
            'aria-describedby': 'stand-datei-fehler', 'aria-invalid': fehler ? 'true' : 'false', onchange: ereignis => lies(ereignis.target) }),
          h('p', { class: 'feldfehler', id: 'stand-datei-fehler', role: 'alert', hidden: !fehler, data: { 'sicherung-fehler': true } }, fehler)),
        fund ? h('div', { class: 'sicherung-fund', data: { 'sicherung-fund': true } },
          h('p', null, h('strong', null, fund.erstellt ? `Stand vom ${datum(fund.erstellt)} gefunden.` : 'Stand gefunden.'), ' Darin steht:'),
          inhaltsliste(fund.zustand, { 'fund-inhalt': true }),
          h('p', null, 'Beim Laden wird der Stand auf diesem Gerät ersetzt.'),
          h('div', { class: 'knopfzeile' },
            knopf('Diesen Stand laden', { data: { aktion: 'stand-laden', fokus: 'stand-laden' }, onclick: () => {
              const gut = k.speicher.uebernimm(fund.zustand);
              k.melde(gut ? 'Der Stand ist geladen.' : 'Der Stand ließ sich nicht laden.');
              if (!gut) neu({ fehler: GRUND.beschaedigt });
            } }, 'primary'),
            knopf('Abbrechen', { data: { aktion: 'stand-verwerfen' }, onclick: () => neu({}) })))
          : h('p', { class: 'leise' }, 'Sie sehen zuerst, was in der Datei steht. Ersetzt wird erst nach einem zweiten Klick.')))));
}

export const sicherung = {
  titel: () => 'Sichern und laden',
  zeichne(el, k) { zeichne(el, k); },
  aktualisiere(el, k) { neuZeichnen(el, feld => zeichne(feld, k)); },
};
