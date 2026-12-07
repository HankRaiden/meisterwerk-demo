// Läuft vor der Demo: Ohne gemerkte E-Mail-Adresse geht es zur Landingpage,
// direkt zum Formular. Die gründliche Prüfung steht in zugang.js.
(function () {
  var offen = false;
  var speichert = true;
  try {
    var eintrag = JSON.parse(window.localStorage.getItem('mw:zugang') || 'null');
    offen = !!eintrag && typeof eintrag.email === 'string' && eintrag.email.indexOf('@') > 0;
  } catch (fehler) { offen = false; }
  // Speichert der Browser nichts, gilt der Vermerk, den die Landingpage nach
  // dem Eintragen der E-Mail-Adresse an die Adresse hängt.
  try { window.localStorage.setItem('mw:probe', '1'); window.localStorage.removeItem('mw:probe'); } catch (fehler) { speichert = false; }
  if (!offen && !speichert && /[?&]ohne-speicher=1(&|$)/.test(window.location.search)) offen = true;
  if (!offen) window.location.replace('/#demo-starten');
})();
