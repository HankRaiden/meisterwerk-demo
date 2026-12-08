// Läuft vor dem Zeichnen der Landingpage: Wer schon Zugang hat, sieht gleich den direkten Weg
// zur Demo statt des Formulars. So springt die Seite nicht, wenn landing.js später gründlich prüft
// (zeigeStand). Hier genügt ein grober Blick; die Regel für eine saubere Adresse steht in zugang.js.
(function () {
  try {
    var eintrag = JSON.parse(window.localStorage.getItem('mw:zugang') || 'null');
    if (eintrag && typeof eintrag.email === 'string' && eintrag.email.indexOf('@') > 0) document.documentElement.setAttribute('data-zugang', 'offen');
  } catch (fehler) { /* gesperrter Speicher: Das Formular bleibt stehen. */ }
})();
