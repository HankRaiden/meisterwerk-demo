// Messungen, die im Browser laufen: Überlauf, Tippflächen, Beschriftungen, Kontrast.
// Jede Funktion liefert eine Liste von Verstößen; leer heißt in Ordnung.

const KURZ = `e => (e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\\s+/).join('.') : '') + ' „' + (e.getAttribute('aria-label') || e.textContent || e.name || '').replace(/\\s+/g, ' ').trim().slice(0, 28) + '“')`;
const SICHTBAR = `e => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden'`;

// Nichts ragt seitlich aus dem Fenster (außer in Feldern, die selbst rollen).
export const UEBERLAUF = `(() => {
  const kurz = ${KURZ}, sichtbar = ${SICHTBAR};
  const liste = [];
  if (document.documentElement.scrollWidth > innerWidth) liste.push('Seite rollt seitlich: ' + document.documentElement.scrollWidth + ' > ' + innerWidth);
  const gefasst = e => { for (let p = e.parentElement; p && p !== document.documentElement; p = p.parentElement) { const s = getComputedStyle(p); if (s.overflowX !== 'visible' || s.position === 'fixed' && s.overflow !== 'visible') return true; } return false; };
  for (const e of document.body.querySelectorAll('*')) {
    if (!sichtbar(e) || e.closest('.sr-only, [data-falle], [data-uebergang]')) continue;
    const r = e.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    if ((r.right > innerWidth + 1 || r.left < -1) && !gefasst(e)) liste.push(kurz(e) + ' ' + Math.round(r.left) + '…' + Math.round(r.right));
  }
  return liste.slice(0, 6);
})()`;

// Kein Wort ist abgeschnitten: Text, der in seinem Kasten nicht ganz zu sehen ist („Verkaufsr…“).
export const ABGESCHNITTEN = `(() => {
  const kurz = ${KURZ}, sichtbar = ${SICHTBAR};
  const liste = [];
  for (const e of document.body.querySelectorAll('*')) {
    if (!sichtbar(e) || !e.checkVisibility() || e.closest('.sr-only, [data-falle], svg, select, textarea, input')) continue;
    if (![...e.childNodes].some(k => k.nodeType === 3 && k.textContent.trim())) continue;
    const s = getComputedStyle(e);
    const fest = w => w === 'hidden' || w === 'clip';
    if (!fest(s.overflowX) && !fest(s.overflowY)) continue;
    if (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 2) liste.push(kurz(e) + ' braucht ' + e.scrollWidth + ', hat ' + e.clientWidth);
  }
  return liste.slice(0, 6);
})()`;

// Keine Schrift unter 11 Pixel. Darunter liest ein Mensch über 60 am Handy nicht mehr mühelos.
// 11 Pixel tragen nur die Wörter in der Leiste unten; jede andere Beschriftung hat mindestens 12.
export const KLEINE_SCHRIFT = `(() => {
  const sichtbar = ${SICHTBAR};
  const liste = new Set();
  for (const e of document.body.querySelectorAll('*')) {
    if (!sichtbar(e) || !e.checkVisibility() || e.closest('.sr-only, [data-falle], svg, [aria-hidden="true"]')) continue;
    if (![...e.childNodes].some(k => k.nodeType === 3 && k.textContent.trim())) continue;
    const groesse = parseFloat(getComputedStyle(e).fontSize);
    if (groesse < (e.closest('.fussleiste') ? 11 : 12)) liste.add(groesse + 'px ' + e.tagName.toLowerCase() + '.' + String(e.className).split(' ')[0]);
  }
  return [...liste].slice(0, 8);
})()`;

// Kein Wort bricht mitten im Wort ohne Trennstrich um („eingetrage / n“).
// Wörter mit eigenem Trennzeichen und Felder mit Silbentrennung zählen nicht.
export const WORTBRUCH = `(() => {
  const sichtbar = ${SICHTBAR};
  const liste = new Set();
  const bereich = document.createRange();
  const lauf = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let k = lauf.nextNode(); k; k = lauf.nextNode()) {
    const e = k.parentElement;
    if (!e || !k.textContent.trim() || !sichtbar(e) || !e.checkVisibility()) continue;
    if (e.closest('.sr-only, [data-falle], svg, select, textarea, input, [aria-hidden="true"]')) continue;
    if (getComputedStyle(e).hyphens === 'auto') continue;
    const muster = /[^\\s]+/g;
    for (let m = muster.exec(k.textContent); m; m = muster.exec(k.textContent)) {
      if (m[0].length < 4 || /[-–\\/·@.\\u00AD]/.test(m[0].slice(1, -1))) continue;
      bereich.setStart(k, m.index); bereich.setEnd(k, m.index + m[0].length);
      const zeilen = new Set([...bereich.getClientRects()].filter(r => r.width > 0).map(r => Math.round(r.top)));
      if (zeilen.size > 1) liste.add('„' + m[0] + '“ in ' + e.tagName.toLowerCase() + '.' + String(e.className).split(' ')[0]);
    }
  }
  return [...liste].slice(0, 8);
})()`;

// Tippflächen mindestens 44 × 44, Schrift in Eingaben mindestens 16 px.
// Ausgenommen: Verweise im Fließtext (WCAG 2.5.8) und Kästchen, deren Beschriftung die Fläche trägt.
export const TIPPFLAECHEN = `(() => {
  const kurz = ${KURZ}, sichtbar = ${SICHTBAR};
  const liste = [];
  for (const e of document.querySelectorAll('a[href], button, input, select, textarea, summary')) {
    if (!sichtbar(e) || e.disabled || e.closest('[data-falle], [inert]')) continue;
    let r = e.getBoundingClientRect();
    if (e.matches('input[type="checkbox"], input[type="radio"]')) {
      const schild = e.closest('label') || (e.id && document.querySelector('label[for="' + e.id + '"]'));
      if (schild) { const s = schild.getBoundingClientRect(); r = { width: Math.max(r.right, s.right) - Math.min(r.left, s.left), height: Math.max(r.height, s.height) }; }
    }
    if (e.matches('a') && getComputedStyle(e).display === 'inline' && e.parentElement.matches('p, li, dd, span, small, td, address')
      && e.parentElement.textContent.trim().length > e.textContent.trim().length) continue;
    if (r.width < 43.5 || r.height < 43.5) liste.push(kurz(e) + ' ' + Math.round(r.width) + '×' + Math.round(r.height));
    if (e.matches('input:not([type="checkbox"]):not([type="radio"]):not([type="range"]), select, textarea') && parseFloat(getComputedStyle(e).fontSize) < 16) liste.push(kurz(e) + ' Schrift ' + getComputedStyle(e).fontSize);
  }
  return liste.slice(0, 40);
})()`;

// Jedes Feld hat eine Beschriftung, jedes Bild und Diagramm eine Textalternative.
export const BESCHRIFTUNG = `(() => {
  const kurz = ${KURZ};
  const liste = [];
  for (const e of document.querySelectorAll('input:not([type="hidden"]), select, textarea')) {
    if (e.closest('[data-falle]')) continue;
    const name = e.getAttribute('aria-label') || (e.getAttribute('aria-labelledby') || '').split(/\\s+/).map(id => (document.getElementById(id) || {}).textContent || '').join('').trim()
      || (e.closest('label') || {}).textContent || (e.id && (document.querySelector('label[for="' + CSS.escape(e.id) + '"]') || {}).textContent) || '';
    if (!String(name).trim()) liste.push('ohne Beschriftung: ' + kurz(e) + ' #' + e.id);
  }
  for (const e of document.querySelectorAll('img')) if (!e.hasAttribute('alt')) liste.push('Bild ohne alt: ' + e.getAttribute('src'));
  for (const e of document.querySelectorAll('svg')) {
    if (e.closest('[aria-hidden="true"]')) continue;
    const name = e.getAttribute('aria-label') || (e.querySelector(':scope > title') || {}).textContent || (e.getAttribute('aria-labelledby') || '').split(/\\s+/).map(id => (document.getElementById(id) || {}).textContent || '').join('').trim();
    // Ein Bild, oder eine benannte Gruppe, wenn die Grafik Verweise enthält (sonst wären sie für Vorleseprogramme verborgen).
    if (!(['img', 'group'].includes(e.getAttribute('role')) && String(name).trim())) liste.push('Grafik ohne Textalternative: ' + kurz(e.parentElement));
  }
  for (const e of document.querySelectorAll('button, a[href]')) {
    if (!(e.getAttribute('aria-label') || e.textContent).trim() && !e.querySelector('img[alt]:not([alt=""])')) liste.push('ohne Namen: ' + kurz(e));
  }
  return liste.slice(0, 8);
})()`;

// Kontrast von Text gegen seinen Hintergrund: 4,5 : 1, bei großer Schrift 3 : 1.
export const KONTRAST = `(() => {
  const kurz = ${KURZ}, sichtbar = ${SICHTBAR};
  const lies = wert => {
    let m = /^rgba?\\(([^)]+)\\)/.exec(wert);
    if (m) { const t = m[1].split(/[ ,/]+/).filter(Boolean).map(parseFloat); return [t[0] / 255, t[1] / 255, t[2] / 255, t.length > 3 ? t[3] : 1]; }
    m = /^color\\(srgb ([^)]+)\\)/.exec(wert);
    if (m) { const t = m[1].split(/[ /]+/).filter(Boolean).map(parseFloat); return [t[0], t[1], t[2], t.length > 3 ? t[3] : 1]; }
    return null;
  };
  const ueber = (oben, unten) => [0, 1, 2].map(i => oben[i] * oben[3] + unten[i] * (1 - oben[3])).concat(1);
  const hell = f => { const k = f.slice(0, 3).map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * k[0] + 0.7152 * k[1] + 0.0722 * k[2]; };
  const grund = e => {
    const kette = []; for (let p = e; p; p = p.parentElement) kette.unshift(p);
    let farbe = [1, 1, 1, 1];
    for (const p of kette) { const s = getComputedStyle(p); if (s.backgroundImage !== 'none' && p !== document.body && p !== document.documentElement) return null; const f = lies(s.backgroundColor); if (f && f[3] > 0) farbe = ueber(f, farbe); }
    return farbe;
  };
  const liste = []; let gemessen = 0;
  for (const e of document.body.querySelectorAll('*')) {
    if (!sichtbar(e) || e.closest('[aria-hidden="true"], .sr-only, [data-falle], svg, [inert]') || e.disabled) continue;
    if (![...e.childNodes].some(k => k.nodeType === 3 && k.textContent.trim())) continue;
    const s = getComputedStyle(e);
    if (parseFloat(s.opacity) < 1) continue;
    const hinten = grund(e), vorn = lies(s.color);
    if (!hinten || !vorn) continue;
    const a = hell(ueber(vorn, hinten)), b = hell(hinten);
    const verhaeltnis = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    const gross = parseFloat(s.fontSize) >= 24 || (parseFloat(s.fontSize) >= 18.66 && parseInt(s.fontWeight, 10) >= 700);
    gemessen++;
    if (verhaeltnis < (gross ? 3 : 4.5)) liste.push(kurz(e) + ' ' + verhaeltnis.toFixed(2));
  }
  return { gemessen, liste: [...new Set(liste)].slice(0, 8) };
})()`;
