// Läuft vor der Demo: Ohne gemerkte E-Mail-Adresse geht es zur Landingpage,
// direkt zum Formular. Die gründliche Prüfung steht in zugang.js.
(function () {
  // Dieselbe Regel wie emailMangel() in zugang.js; ein Test hält beide gleich.
  var WEGWERF = '10minutemail.com 10minutemail.de 10minutemail.net 1secmail.com 1secmail.net 1secmail.org 20minutemail.com anonbox.net burnermail.io byom.de crazymailing.com discard.email discardmail.com discardmail.de dispostable.com dropmail.me einrot.com emailfake.com emailondeck.com emltmp.com fakeinbox.com fakemail.net getnada.com grr.la guerrillamail.biz guerrillamail.com guerrillamail.de guerrillamail.info guerrillamail.net guerrillamail.org guerrillamailblock.com harakirimail.com inboxkitten.com jetable.org luxusmail.org mail-temp.com mailcatch.com maildrop.cc mailexpire.com mailinator.com mailinator.net mailnesia.com mailnull.com mailsac.com mintemail.com minuteinbox.com moakt.com mohmal.com muellmail.com mvrht.net mytemp.email nada.email pokemail.net sharklasers.com sofort-mail.de spam4.me spambog.com spambog.de spambog.ru spamgourmet.com spoofmail.de temp-mail.de temp-mail.io temp-mail.org tempail.com tempinbox.com tempmail.com tempmail.net tempmail.plus tempmailo.com tempr.email throwawaymail.com tmail.ws tmpmail.net tmpmail.org trash-mail.com trash-mail.de trashmail.com trashmail.de trashmail.net trbvm.com wegwerfemail.de wegwerfmail.de wegwerfmail.net wegwerfmail.org yopmail.com yopmail.fr yopmail.net zehnminutenmail.de'.split(' ');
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
    for (var j = 0; j < WEGWERF.length; j++) if (teile[1] === WEGWERF[j] || teile[1].slice(-WEGWERF[j].length - 1) === '.' + WEGWERF[j]) return false;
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
