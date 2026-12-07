// Mit meinen Zahlen rechnen: drei kurze Blätter. Der Entwurf steht im Zustand
// und überlebt das Neuladen. Erst "Auswerten" schaltet auf die eigenen Zahlen.
import { h, fuege, leere } from '../dom.js';
import { zahl } from '../format.js';
import { begrenze } from '../eingabe.js';
import { knopf } from '../bausteine.js';
import { zahlfeld, monatswahl } from '../felder.js';
import { berechne } from '../kern/score.js';
import { befundAusEigenen } from '../kern/ableitung.js';

const BLAETTER = ['Die Formel', 'Die Käuferbrille', 'Termin und Wert'];
const ANTWORTEN = [['ja', 'ja', true], ['nein', 'nein', false], ['weiss-nicht', 'weiß nicht', null]];
const zahlOderNull = x => (typeof x === 'number' && Number.isFinite(x) ? x : null);
const feldText = n => (zahlOderNull(n) === null ? '' : (Number.isInteger(n) ? zahl(n) : String(n).replace('.', ',')));

function frischerEntwurf(z) {
  const e = z.eigen || {};
  return { blatt: 1, messwerte: { ...(e.messwerte || {}) }, kaeuferbrille: { ...(e.kaeuferbrille || {}) },
    wunschtermin: e.wunschtermin || '', jahresergebnis: zahlOderNull(e.jahresergebnis), faktor: zahlOderNull(e.faktor) };
}
const entwurf = k => k.zustand.entwurf || frischerEntwurf(k.zustand);
const schreibe = (k, fn) => k.speicher.aendere(z => { if (!z.entwurf) z.entwurf = frischerEntwurf(z); fn(z.entwurf); });
const beantwortet = (k, e) => k.stamm.formel.messgroessen.filter(m => zahlOderNull(e.messwerte[m.id]) !== null).length;

function frage(m, k) {
  const tage = m.einheit === 'arbeitstage';
  const reglerMax = tage ? 30 : 100;
  const feld = zahlfeld({
    id: `frage-${m.id}`, name: m.frage, attribut: { frage: m.id }, einheit: tage ? 'Tage' : '%', gueltig: n => n !== null,
    fehlertext: `Bitte eine Zahl von 0 bis ${zahl(m.max)} eingeben.`, hilfe: `Ziel: ${m.ziel}.`,
    beiEingabe: wert => {
      const fest = begrenze(wert, m.min, m.max);
      if (fest !== null) regler.value = String(Math.min(fest, reglerMax));
      schreibe(k, e => { e.messwerte[m.id] = fest; });
    } });
  const eingabe = feld.querySelector('input');
  const start = zahlOderNull(entwurf(k).messwerte[m.id]);
  eingabe.value = feldText(start);
  // Beim Verlassen steht im Feld, womit gerechnet wird.
  eingabe.addEventListener('blur', () => { const w = zahlOderNull(entwurf(k).messwerte[m.id]); if (w !== null) eingabe.value = feldText(w); });
  const regler = h('input', { type: 'range', min: 0, max: reglerMax, step: 1, value: start === null ? 0 : Math.min(start, reglerMax),
    'aria-label': `${m.name}, Regler`, data: { 'regler-frage': m.id },
    oninput: ereignis => {
      const wert = Number(ereignis.target.value);
      eingabe.value = feldText(wert);
      eingabe.setAttribute('aria-invalid', 'false');
      const fehler = feld.querySelector('.feldfehler'); fehler.hidden = true; fehler.textContent = '';
      schreibe(k, e => { e.messwerte[m.id] = wert; });
    } });
  feld.classList.add('frage');
  feld.dataset.frageFeld = m.id;
  feld.insertBefore(regler, feld.querySelector('.feldhilfe'));
  return feld;
}

function blatt1(k) {
  return [
    h('p', { class: 'leise' }, 'Schätzen Sie. Genauer wird es später mit Unterlagen. Lassen Sie ein Feld leer, wenn Sie es nicht wissen: Das zählt dann als Lücke.'),
    h('div', { class: 'fragen' }, k.stamm.formel.messgroessen.map(m => frage(m, k))),
    h('div', { data: { fehlerfeld: true } }),
    h('div', { class: 'knopfzeile' }, knopf('Weiter', { data: { aktion: 'weiter' } }, 'primary')),
  ];
}

function blatt2(k) {
  const e = entwurf(k);
  return [
    h('p', { class: 'leise' }, 'Sieben Gründe, an denen ein Verkauf ganz scheitern kann. Antworten Sie, wo Sie sicher sind. „Weiß nicht“ zählt als ungeklärt.'),
    h('div', { class: 'brillenfragen' }, k.stamm.kaeuferbrille.map(punkt => {
      const jetzt = e.kaeuferbrille[punkt.id] === true ? 'ja' : (e.kaeuferbrille[punkt.id] === false ? 'nein' : 'weiss-nicht');
      return h('fieldset', { class: 'brillenfrage', data: { punkt: punkt.id } },
        h('legend', null, punkt.frage),
        h('div', { class: 'seg punkt-wahl' }, ANTWORTEN.map(([wert, name, zutreffend]) => h('label', { class: 'seg-opt', data: { antwort: wert } },
          h('input', { type: 'radio', name: `antwort-${punkt.id}`, value: wert, checked: jetzt === wert,
            onchange: () => schreibe(k, x => { x.kaeuferbrille[punkt.id] = zutreffend; }) }), name))));
    })),
    h('div', { class: 'knopfzeile' },
      knopf('Weiter', { data: { aktion: 'weiter' } }, 'primary'), knopf('Zurück', { data: { aktion: 'zurueck' } })),
  ];
}

function blatt3(k) {
  const e = entwurf(k);
  const positiv = n => n !== null && n > 0;
  const geld = zahlfeld({ id: 'eigen-ergebnis', name: 'Jahresergebnis', attribut: { eingabe: 'jahresergebnis' }, einheit: '€', gueltig: positiv,
    fehlertext: 'Bitte eine Zahl größer als null eingeben, zum Beispiel 300.000.', hilfe: 'Der Gewinn eines normalen Jahres, vor Steuern. Für den Preishebel.',
    beiEingabe: wert => schreibe(k, x => { x.jahresergebnis = positiv(wert) ? wert : null; }) });
  const faktor = zahlfeld({ id: 'eigen-faktor', name: 'Faktor', attribut: { eingabe: 'faktor' }, einheit: '×', gueltig: positiv,
    fehlertext: 'Bitte eine Zahl größer als null eingeben, zum Beispiel 5 oder 4,5.', hilfe: 'Das Vielfache des Jahresergebnisses, das Sie für Ihr Unternehmen annehmen.',
    beiEingabe: wert => schreibe(k, x => { x.faktor = positiv(wert) ? wert : null; }) });
  geld.querySelector('input').value = feldText(e.jahresergebnis);
  faktor.querySelector('input').value = feldText(e.faktor);
  return [
    h('p', { class: 'leise' }, 'Alles auf diesem Blatt ist freiwillig. Ohne diese Angaben fehlen im Ergebnis nur der Fahrplan und der Preishebel.'),
    monatswahl({ id: 'wunschtermin', titel: 'Wann möchten Sie verkaufen?', wert: e.wunschtermin, hilfe: 'Für den Fahrplan.',
      beiAenderung: wert => schreibe(k, x => { x.wunschtermin = wert; }) }),
    h('div', { class: 'eingaben' }, geld, faktor),
    h('div', { data: { fehlerfeld: true } }),
    h('div', { class: 'knopfzeile' },
      knopf('Auswerten', { data: { aktion: 'auswerten' } }, 'primary'), knopf('Zurück', { data: { aktion: 'zurueck' } })),
  ];
}

function zeichneBlatt(el, k, fokus) {
  const e = entwurf(k);
  const nr = [1, 2, 3].includes(e.blatt) ? e.blatt : 1;
  const feld = leere(el.querySelector('[data-blattfeld]'));
  const titel = h('h2', { tabindex: '-1' }, `Blatt ${nr} von 3 · ${BLAETTER[nr - 1]}`);
  fuege(feld, h('section', { class: 'blatt', data: { blatt: nr }, 'aria-labelledby': 'blatt-titel' },
    titel, [blatt1, blatt2, blatt3][nr - 1](k)));
  titel.id = 'blatt-titel';
  el.querySelectorAll('[data-blattschritt]').forEach((li, i) => {
    if (i + 1 === nr) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    li.toggleAttribute('data-erledigt', i + 1 < nr);
  });
  if (fokus) { window.scrollTo(0, 0); titel.focus({ preventScroll: true }); }
}

function fuelle(el, k) {
  const e = entwurf(k);
  const { formel, kaeuferbrille } = k.stamm;
  const score = berechne(befundAusEigenen({ messwerte: e.messwerte, kaeuferbrille: {} }, formel, kaeuferbrille), formel).score;
  const anzahl = beantwortet(k, e);
  el.querySelector('[data-wert="score-vorschau"]').textContent = zahl(score);
  el.querySelector('[data-vorschau-zusatz]').textContent = `${zahl(anzahl)} von 6 Fragen beantwortet`;
  if (anzahl > 0) { const fehler = el.querySelector('[data-blatt-fehler]'); if (fehler) fehler.remove(); }
}

function melde(el, text) {
  const feld = leere(el.querySelector('[data-fehlerfeld]'));
  fuege(feld, h('p', { class: 'feldfehler blattfehler', data: { 'blatt-fehler': true }, role: 'alert' }, text));
}

export const eigeneZahlen = {
  titel: () => 'Mit meinen Zahlen rechnen',

  zeichne(el, k) {
    const gehe = nr => schreibe(k, e => { e.blatt = nr; });
    const seite = h('div', { class: 'seite seite-schmal', data: { formular: true } },
      h('header', { class: 'seitenkopf' },
        h('p', { class: 'vorzeile' }, 'Mit meinen Zahlen rechnen'),
        h('h1', null, 'Drei kurze Blätter. Danach rechnet die Demo mit Ihrem Unternehmen.'),
        h('p', { class: 'einleitung' }, 'Ihre Zahlen bleiben auf diesem Gerät. Nichts davon wird übertragen.')),
      h('ol', { class: 'blaetter', 'aria-label': 'Fortschritt', data: { tour: 'zahlen' } }, BLAETTER.map((name, i) => h('li', { data: { blattschritt: i + 1 } },
        h('span', { class: 'ziffern' }, `${i + 1}`), name))),
      h('div', { class: 'streifen streifen-vorschau', role: 'status' },
        h('div', null, h('span', { class: 'streifen-name' }, 'Gesagt bisher'), h('span', { class: 'streifen-zahl ziffern', data: { wert: 'score-vorschau' } })),
        h('div', null, h('span', { class: 'leise' }, 'von 100 Punkten'), h('span', { class: 'leise', data: { 'vorschau-zusatz': true } }))),
      h('div', { data: { blattfeld: true } }));
    fuege(el, seite);

    // Der Zuhörer hängt an der Seite, nicht am Hauptbereich: Der bleibt über Bildschirme hinweg bestehen.
    seite.addEventListener('click', ereignis => {
      const ziel = ereignis.target.closest('[data-aktion]');
      if (!ziel) return;
      const e = entwurf(k);
      const aktion = ziel.dataset.aktion;
      const leer = beantwortet(k, e) === 0;
      if (aktion === 'zurueck') gehe(Math.max(1, e.blatt - 1));
      if (aktion === 'weiter') {
        if (e.blatt === 1 && leer) {
          melde(el, 'Bitte beantworten Sie mindestens eine der sechs Fragen. Sonst gibt es nichts zu rechnen.');
          el.querySelector('[data-frage]').focus();
          return;
        }
        gehe(Math.min(3, e.blatt + 1));
      }
      if (aktion === 'auswerten') {
        if (leer) { gehe(1); melde(el, 'Bitte beantworten Sie mindestens eine der sechs Fragen. Sonst gibt es nichts zu rechnen.'); return; }
        k.speicher.aendere(z => {
          const x = z.entwurf || frischerEntwurf(z);
          const messwerte = {}; for (const m of k.stamm.formel.messgroessen) messwerte[m.id] = zahlOderNull(x.messwerte[m.id]);
          const brille = {}; for (const p of k.stamm.kaeuferbrille) brille[p.id] = x.kaeuferbrille[p.id] === true || x.kaeuferbrille[p.id] === false ? x.kaeuferbrille[p.id] : null;
          z.eigen = { messwerte, kaeuferbrille: brille, wunschtermin: x.wunschtermin || null, jahresergebnis: zahlOderNull(x.jahresergebnis), faktor: zahlOderNull(x.faktor) };
          z.modus = 'eigen';
          z.erledigt.eigen = [];
          // Der nächste Entwurf entsteht aus den gespeicherten Zahlen, mit allem, was in den Werkzeugen dazukam.
          z.entwurf = null;
        });
        k.geheZu('ergebnis');
      }
    });

    zeichneBlatt(el, k, false);
    seite.dataset.blattNr = String(entwurf(k).blatt);
    fuelle(el, k);
  },

  aktualisiere(el, k) {
    const nr = String(entwurf(k).blatt);
    // Nur ein Blattwechsel baut neu; beim Tippen bleiben die Felder stehen.
    const seite = el.querySelector('[data-formular]');
    if (seite.dataset.blattNr !== nr) { seite.dataset.blattNr = nr; zeichneBlatt(el, k, true); }
    fuelle(el, k);
  },
};
