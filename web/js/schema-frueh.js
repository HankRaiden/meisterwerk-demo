// Setzt das Farbschema, bevor die Seite gezeichnet wird, damit nichts aufblitzt.
// Liest die Wahl des Besuchers aus dem gespeicherten Zustand; ohne Wahl gilt
// die Einstellung des Geräts.
(function () {
  var wahl = 'auto';
  try {
    var roh = window.localStorage.getItem('mw:zustand:v1');
    var stand = roh ? JSON.parse(roh) : null;
    if (stand && (stand.schema === 'hell' || stand.schema === 'dunkel')) wahl = stand.schema;
  } catch (fehler) { /* gesperrter Speicher: Einstellung des Geräts */ }
  var dunkel = wahl === 'dunkel' || (wahl === 'auto' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.setAttribute('data-schema', dunkel ? 'dunkel' : 'hell');
})();
