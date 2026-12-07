// Die Formel-Grafik im Kopf der Landingpage. Das Bild steht fertig im HTML und
// baut sich mit CSS auf. Dieses Skript geht danach die fünf Schritte einmal
// durch, zeigt je Schritt Satz und Lage an den Achsen und antwortet auf Zeiger
// und Tastatur. Der Ablauf lässt sich anhalten und wiederholen.
const AUFBAU = 3000;   // so lange dauert der Aufbau in CSS
const TAKT = 1700;     // so lange steht ein Schritt

export function belebeFormel(huelle, fenster = window) {
  if (!huelle) return;
  const teile = new Map([...huelle.querySelectorAll('.ff-teil')].map(t => [Number(t.dataset.schritt), t]));
  const ort = huelle.querySelector('[data-figur-ort]');
  const satz = huelle.querySelector('[data-figur-satz]');
  const knopf = huelle.querySelector('[data-figur-knopf]');
  const punkte = [...huelle.querySelectorAll('.ff-punkte i')];
  if (teile.size !== 5 || !ort || !satz || !knopf) return;
  const ruhe = { ort: ort.textContent, satz: satz.textContent };
  const ruhig = fenster.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let uhr = null;
  let naechster = 1;       // Schritt, mit dem der Ablauf weitergeht
  let stand = 'ruht';      // ruht | laeuft | haelt

  function zeige(nr) {
    const teil = nr ? teile.get(nr) : null;
    for (const [n, t] of teile) t.toggleAttribute('data-an', n === nr);
    punkte.forEach((p, i) => p.toggleAttribute('data-an', nr !== null && i < nr));
    const neu = teil ? teil.dataset.satz : ruhe.satz;
    if (satz.textContent !== neu) {
      satz.textContent = neu;
      satz.removeAttribute('data-wechsel');
      void satz.offsetWidth;                    // Die kleine Bewegung beginnt bei jedem Wechsel neu.
      satz.setAttribute('data-wechsel', '');
    }
    if (teil) {
      // „von 5“ steht in einem eigenen Stück: Wo es eng wird, zeigen es die fünf Punkte allein.
      const von = fenster.document.createElement('span');
      von.className = 'ff-von';
      von.textContent = ' von 5';
      ort.replaceChildren(`Schritt ${nr}`, von, ` · ${teil.dataset.wirkung}`);
    } else ort.textContent = ruhe.ort;
    if (!teil) { delete huelle.dataset.aktiv; delete huelle.dataset.zeile; delete huelle.dataset.spalte; return; }
    const feld = teil.querySelector('[data-feld]');
    const [zeile, spalte] = feld ? feld.dataset.feld.split('-') : ['mitte', 'mitte'];
    huelle.dataset.aktiv = String(nr);
    huelle.dataset.zeile = zeile;
    huelle.dataset.spalte = spalte;
  }

  function setzeStand(neu) {
    stand = neu;
    if (neu === 'ruht') knopf.removeAttribute('data-stand'); else knopf.dataset.stand = neu;
    knopf.setAttribute('aria-label', neu === 'laeuft' ? 'Ablauf anhalten' : neu === 'haelt' ? 'Ablauf fortsetzen' : 'Die fünf Schritte noch einmal zeigen');
  }

  function schritt() {
    if (fenster.document.hidden) { uhr = fenster.setTimeout(schritt, TAKT); return; }
    if (naechster > 5) { naechster = 1; zeige(null); setzeStand('ruht'); uhr = null; return; }
    zeige(naechster);
    naechster += 1;
    uhr = fenster.setTimeout(schritt, TAKT);
  }
  const halte = () => { fenster.clearTimeout(uhr); uhr = null; };
  const starte = () => { halte(); setzeStand('laeuft'); schritt(); };
  // Wer selbst ein Feld ansteuert, übernimmt: Der Ablauf endet.
  const uebernimm = () => { halte(); naechster = 1; setzeStand('ruht'); };

  knopf.hidden = false;
  knopf.addEventListener('click', () => {
    if (stand === 'laeuft') { halte(); setzeStand('haelt'); } else starte();
  });
  for (const [nr, teil] of teile) {
    teil.addEventListener('pointerenter', ereignis => { if (ereignis.pointerType === 'mouse') { uebernimm(); zeige(nr); } });
    teil.addEventListener('pointerleave', ereignis => { if (ereignis.pointerType === 'mouse' && stand === 'ruht') zeige(null); });
    teil.addEventListener('focus', () => { uebernimm(); zeige(nr); });
    teil.addEventListener('blur', () => { if (stand === 'ruht') zeige(null); });
  }

  // Der Aufbau wartet, bis die Grafik im Fenster steht. Dann läuft der Ablauf einmal von selbst.
  const imBlick = () => { const r = huelle.getBoundingClientRect(); return r.top < fenster.innerHeight * 0.8 && r.bottom > 0; };
  const beginne = () => {
    huelle.removeAttribute('data-wartet');
    if (!ruhig) uhr = fenster.setTimeout(() => { if (stand === 'ruht' && !huelle.dataset.aktiv) starte(); }, AUFBAU);
  };
  if (imBlick() || !('IntersectionObserver' in fenster)) { beginne(); return; }
  huelle.setAttribute('data-wartet', '');
  const waechter = new fenster.IntersectionObserver(eintraege => {
    if (!eintraege.some(e => e.isIntersecting)) return;
    waechter.disconnect();
    beginne();
  }, { threshold: 0.35 });
  waechter.observe(huelle);
}
