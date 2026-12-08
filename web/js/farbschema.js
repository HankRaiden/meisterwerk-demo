// Hell oder Dunkel, gewählt auf der Landingpage. Die Demo übernimmt die Wahl,
// solange sie noch keinen eigenen Stand gespeichert hat; gibt es einen, wird
// die Wahl dort eingetragen. So zeigen alle Seiten dasselbe Schema.
export const SCHLUESSEL = 'mw:schema';
export const ZUSTAND = 'mw:zustand:v1';

const gilt = wahl => wahl === 'hell' || wahl === 'dunkel';

export function gewaehltesSchema(ablage) {
  try { const wahl = ablage.getItem(SCHLUESSEL); return gilt(wahl) ? wahl : null; } catch { return null; }
}

export function merkeSchema(ablage, wahl) {
  if (!ablage || !gilt(wahl)) return;
  try { ablage.setItem(SCHLUESSEL, wahl); } catch { return; /* gesperrt: gilt für diesen Besuch */ }
  try {
    const stand = JSON.parse(ablage.getItem(ZUSTAND));
    if (stand && typeof stand === 'object' && !Array.isArray(stand)) { stand.schema = wahl; ablage.setItem(ZUSTAND, JSON.stringify(stand)); }
  } catch { /* kein lesbarer Stand: die Demo liest die Wahl beim Start */ }
}
