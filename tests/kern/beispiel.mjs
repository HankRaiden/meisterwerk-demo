// Lädt Stammdaten und Beispielunternehmen für die Tests, in derselben Form
// wie ladeStamm() im Browser.
import { json, gibtEs } from '../hilfe.mjs';

export function ladeStammFuerTests() {
  const b = name => json(`web/daten/beispiel/${name}.json`);
  return {
    formel: json('web/daten/formel.json'),
    massnahmen: json('web/daten/massnahmen.json'),
    kaeuferbrille: json('web/daten/kaeuferbrille.json'),
    schritte: json('web/daten/schritte.json'),
    ...(gibtEs('web/daten/unterlagen.json') ? { unterlagen: json('web/daten/unterlagen.json') } : {}),
    ...(gibtEs('web/daten/woerter.json') ? { woerter: json('web/daten/woerter.json') } : {}),
    ...(gibtEs('web/daten/werk.json') ? { werk: json('web/daten/werk.json') } : {}),
    beispiel: {
      unternehmen: b('unternehmen'), vertretung: b('vertretung'), ablaeufe: b('ablaeufe'), vertraege: b('vertraege'),
      kennzahlen: b('kennzahlen'), marktstellung: b('marktstellung'), kaeuferbrille: b('kaeuferbrille'),
    },
  };
}
