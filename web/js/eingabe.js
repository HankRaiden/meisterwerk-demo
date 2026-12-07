// Liest Zahlen so, wie Menschen sie in Deutschland tippen.

// "12,5" → 12.5 · "1.200" → 1200 · "12.5" → 12.5 · leer, negativ, Unsinn → null
export function leseZahl(text) {
  if (typeof text === 'number') return Number.isFinite(text) && text >= 0 ? text : null;
  if (typeof text !== 'string') return null;
  const roh = text.replace(/[\s ]/g, '').replace(/[%€]+$/, '');
  if (!/^\d[\d.]*(,\d*)?$/.test(roh)) return null;
  const [ganz, nachkomma] = roh.split(',');
  let wert;
  if (nachkomma !== undefined) {
    if (!/^\d+$/.test(ganz) && !/^\d{1,3}(\.\d{3})+$/.test(ganz)) return null;
    wert = Number(`${ganz.replace(/\./g, '')}.${nachkomma || '0'}`);
  } else if (/^\d+$/.test(ganz)) {
    wert = Number(ganz);
  } else if (/^\d{1,3}(\.\d{3})+$/.test(ganz)) {
    wert = Number(ganz.replace(/\./g, ''));          // Punkt als Tausendertrenner
  } else if (/^\d+\.\d+$/.test(ganz)) {
    wert = Number(ganz);                              // Punkt als Komma getippt
  } else {
    return null;
  }
  return Number.isFinite(wert) ? wert : null;
}

export function begrenze(wert, min, max) {
  if (typeof wert !== 'number' || !Number.isFinite(wert)) return null;
  return Math.max(min, Math.min(max, wert));
}
