// Gemeinsame Hilfen für die Tests: Dateien aus dem Repo lesen.
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const WURZEL = join(dirname(fileURLToPath(import.meta.url)), '..');
export const WEB = join(WURZEL, 'web');

export const lies = pfad => readFileSync(join(WURZEL, pfad), 'utf8');
export const json = pfad => JSON.parse(lies(pfad));
export const gibtEs = pfad => existsSync(join(WURZEL, pfad));

// Alle Dateien unter einem Ordner (relativ zur Wurzel), optional nach Endung gefiltert.
export function dateien(ordner, endungen) {
  const start = join(WURZEL, ordner);
  if (!existsSync(start)) return [];
  const treffer = [];
  const lauf = (abs, rel) => {
    for (const name of readdirSync(abs)) {
      const a = join(abs, name), r = join(rel, name);
      if (statSync(a).isDirectory()) lauf(a, r);
      else if (!endungen || endungen.some(e => name.endsWith(e))) treffer.push(r);
    }
  };
  lauf(start, ordner);
  return treffer.sort();
}

export const r1 = x => Math.round(x * 10) / 10;
