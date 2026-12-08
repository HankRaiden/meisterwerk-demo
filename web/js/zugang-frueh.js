// Läuft vor der Demo: Ohne gemerkte E-Mail-Adresse geht es zur Landingpage,
// direkt zum Formular. Die gründliche Prüfung steht in zugang.js.
(function () {
  // Dieselbe Regel wie emailMangel() in zugang.js; ein Test hält beide gleich.
  function sauber(text) {
    if (typeof text !== 'string') return false;
    var adresse = text.replace(/^\s+|\s+$/g, '').toLowerCase();
    var teile = adresse.split('@');
    if (adresse === '' || adresse.length > 254 || teile.length !== 2) return false;
    var glieder = teile[1].split('.');
    var endung = glieder[glieder.length - 1];
    if (teile[0].length > 64 || !/^[a-z0-9_%+-]+(\.[a-z0-9_%+-]+)*$/.test(teile[0]) || glieder.length < 2 || !/^[a-zäöüß]{2,24}$/.test(endung)) return false;
    for (var i = 0; i < glieder.length; i++) if (glieder[i].length > 63 || !/^[a-z0-9äöüß]([a-z0-9äöüß-]*[a-z0-9äöüß])?$/.test(glieder[i])) return false;
    if (adresse === 'name@firma.de' || /^(test|example|invalid|localhost|local)$/.test(endung) || /^example\.(com|org|net)$/.test(glieder.slice(-2).join('.'))) return false;
    return true;
  }
  var offen = false;
  var speichert = true;
  try {
    var eintrag = JSON.parse(window.localStorage.getItem('mw:zugang') || 'null');
    offen = !!eintrag && sauber(eintrag.email);
  } catch (fehler) { offen = false; }
  // Speichert der Browser nichts, gilt der Vermerk, den die Landingpage nach
  // dem Eintragen der E-Mail-Adresse an die Adresse hängt.
  try { window.localStorage.setItem('mw:probe', '1'); window.localStorage.removeItem('mw:probe'); } catch (fehler) { speichert = false; }
  if (!offen && !speichert && /[?&]ohne-speicher=1(&|$)/.test(window.location.search)) offen = true;
  if (!offen) window.location.replace('/#demo-starten');
})();
