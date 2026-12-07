// Läuft vor der Demo: Ohne gemerkte E-Mail-Adresse geht es zur Landingpage,
// direkt zum Formular. Die gründliche Prüfung steht in zugang.js.
(function () {
  var offen = false;
  try {
    var eintrag = JSON.parse(window.localStorage.getItem('mw:zugang') || 'null');
    offen = !!eintrag && typeof eintrag.email === 'string' && eintrag.email.indexOf('@') > 0;
  } catch (fehler) { offen = false; }
  if (!offen) window.location.replace('/#demo-starten');
})();
