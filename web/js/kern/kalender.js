// Termine in den Kalender: die Meilensteine des Fahrplans und die Aufgaben mit
// Termin als Kalenderdatei (iCalendar, RFC 5545). Ganztägig, mit Erinnerung.
import { aufgabenVon, aufgabenstand } from './alltag.js';

const zwei = n => String(n).padStart(2, '0');
const ziffern = tag => tag.replace(/-/g, '');

// Letzter Tag eines Monats ('2028-02' → '2028-02-29'). „Bis Februar“ heißt: bis zum Monatsende.
export function letzterTag(monat) {
  const [jahr, m] = monat.split('-').map(Number);
  return `${monat}-${zwei(new Date(Date.UTC(jahr, m, 0)).getUTCDate())}`;
}

function folgetag(tag) {
  const [j, m, t] = tag.split('-').map(Number);
  const d = new Date(Date.UTC(j, m - 1, t + 1));
  return `${d.getUTCFullYear()}${zwei(d.getUTCMonth() + 1)}${zwei(d.getUTCDate())}`;
}

// diskret: Titel ohne das Wort „Verkauf“, falls andere den Kalender sehen.
export function termine(zustand, lage, { diskret = true } = {}) {
  const liste = [];
  const plan = lage.fahrplan;
  if (plan) {
    const von = id => `${plan.abschnitte.find(a => a.id === id).von}-01`;
    liste.push(
      { id: 'beginn', tag: `${plan.beginnSpaetestens}-01`, titel: 'Meisterwerk: Vorbereitung beginnt spätestens', text: 'Maßnahmen umsetzen. Dabei entstehen die Belege.' },
      { id: 'nachweis', tag: von('nachweis'), titel: 'Meisterwerk: Nachweis beginnt', text: 'Neu messen und zeigen, dass es hält.' },
      { id: 'verkauf', tag: von('verkauf'), titel: diskret ? 'Meisterwerk: Dritter Abschnitt beginnt' : 'Meisterwerk: Verkaufsprozess beginnt',
        text: diskret ? 'Der Fahrplan in Meisterwerk nennt die Schritte.' : 'Käufer finden, prüfen lassen, verhandeln.' },
      { id: 'wunschtermin', tag: `${lage.wunschtermin}-01`, titel: diskret ? 'Meisterwerk: Wunschtermin' : 'Meisterwerk: Wunschtermin für den Verkauf',
        text: 'Der Termin, auf den der Fahrplan rechnet.' });
  }
  const personen = zustand.beispiel.vertretung.personen;
  const stand = aufgabenstand(lage.plan, aufgabenVon(zustand, lage.modus, lage.heute), lage.erledigt, lage.heute);
  for (const a of stand.zeilen) {
    if (a.erledigt || a.bis === '') continue;
    const person = personen.find(p => p.id === a.wer);
    const wer = person ? (person.inhaber ? 'Inhaber' : person.rolle) : '';
    liste.push({ id: `aufgabe-${a.id}`, tag: letzterTag(a.bis), titel: `Meisterwerk: ${a.titel}`, text: `${wer ? `Zuständig: ${wer}. ` : ''}Termin aus dem Aktionsplan.` });
  }
  return liste.filter(t => t.tag.slice(0, 7) >= lage.heute)
    .map((t, i) => ({ t, i })).sort((a, b) => (a.t.tag < b.t.tag ? -1 : a.t.tag > b.t.tag ? 1 : a.i - b.i)).map(x => x.t);
}

const maskiere = text => String(text).replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

// Zeilen dürfen höchstens 75 Bytes lang sein. Längere werden gefaltet: Umbruch, dann ein Leerzeichen.
function falte(zeile) {
  const bytes = zeichen => (zeichen.codePointAt(0) < 0x80 ? 1 : zeichen.codePointAt(0) < 0x800 ? 2 : zeichen.codePointAt(0) < 0x10000 ? 3 : 4);
  const teile = [];
  let aktuell = '';
  let laenge = 0;
  for (const zeichen of zeile) {
    const b = bytes(zeichen);
    if (laenge + b > 75) { teile.push(aktuell); aktuell = ' '; laenge = 1; }
    aktuell += zeichen; laenge += b;
  }
  teile.push(aktuell);
  return teile.join('\r\n');
}

// stempel: Zeitpunkt der Erstellung in UTC, 'JJJJMMTTThhmmssZ'.
export function kalenderdatei(liste, stempel) {
  const zeilen = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Meisterwerk//Fahrplan//DE', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  for (const t of liste) {
    zeilen.push('BEGIN:VEVENT', `UID:${t.id}-${ziffern(t.tag)}@meisterwerk`, `DTSTAMP:${stempel}`,
      `DTSTART;VALUE=DATE:${ziffern(t.tag)}`, `DTEND;VALUE=DATE:${folgetag(t.tag)}`,
      `SUMMARY:${maskiere(t.titel)}`, `DESCRIPTION:${maskiere(t.text)}`, 'TRANSP:TRANSPARENT',
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${maskiere(t.titel)}`, 'TRIGGER:-P7D', 'END:VALARM', 'END:VEVENT');
  }
  zeilen.push('END:VCALENDAR');
  return zeilen.map(falte).join('\r\n') + '\r\n';
}
