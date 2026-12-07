// Drei Sichten auf dieselbe Software: Inhaber, Team, Käufer. Hier steht, wer
// welchen Bildschirm öffnen darf.

export const SICHTEN = ['inhaber', 'team', 'kaeufer'];

// Der Demo-Bereich gehört nicht zur gezeigten Software und ist immer offen.
export const DEMO_ROUTEN = ['pakete', 'kontakt', 'einordnung'];

const SCHRITTE = [1, 2, 3, 4, 5].map(nr => `schritt/${nr}`);

const ROUTEN = {
  inhaber: ['cockpit', ...SCHRITTE, 'exit-score', 'kaeuferbrille', 'preishebel', 'aktionsplan', 'fahrplan', 'uebergabemappe', 'meine-zahlen', 'ergebnis',
    'ausfall', 'verlauf', 'unterlagen', 'bankblatt', 'woche', 'sichern', 'woerter', 'notfall', 'danach', 'kurzprofil', 'teamfragen', 'freiheit', 'brief', 'rahmen', 'wunschkaeufer', 'vertragsrechner', 'aushang'],
  team: ['heute', 'schritt/1', 'schritt/2'],
  kaeufer: ['uebergabemappe', ...SCHRITTE, 'kaeuferbrille'],
};

const START = { inhaber: 'cockpit', team: 'heute', kaeufer: 'uebergabemappe' };

export function erlaubt(sicht, route) {
  if (typeof route !== 'string' || !Object.hasOwn(ROUTEN, sicht)) return false;
  return DEMO_ROUTEN.includes(route) || ROUTEN[sicht].includes(route);
}

export function startroute(sicht) {
  return Object.hasOwn(START, sicht) ? START[sicht] : START.inhaber;
}
