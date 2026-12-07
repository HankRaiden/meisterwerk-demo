// Bildschirme über den Adress-Anker: #/cockpit, #/schritt/2. Unbekannte oder
// in der Sicht gesperrte Adressen führen zur Startseite der Sicht.

function zerlege(hash) {
  let route = hash.replace(/^#\/?/, '');
  try { route = decodeURIComponent(route); } catch { route = ''; }
  const teile = route.split('/');
  return { route, schluessel: teile[0], parameter: teile.length > 1 ? teile.slice(1).join('/') : null };
}

export function erzeugeRouter({ ansichten, erlaubt, startroute, beiWechsel }) {
  let aktuell = { route: null, schluessel: null, parameter: null };

  function pruefe() {
    const ziel = zerlege(location.hash);
    if (!erlaubt(ziel.route) || !Object.hasOwn(ansichten, ziel.schluessel)) {
      const start = startroute();
      if (ziel.route === start) throw new Error(`Für die Startseite „${start}“ fehlt die Ansicht.`);
      history.replaceState(null, '', `#/${start}`);
      pruefe();
      return;
    }
    aktuell = ziel;
    beiWechsel(ziel);
  }

  return {
    starte() { window.addEventListener('hashchange', pruefe); pruefe(); },
    geheZu(route) {
      if (`#/${route}` === location.hash) pruefe(); else location.hash = `#/${route}`;
    },
    // Prüft die offene Adresse erneut, etwa nach einem Wechsel der Sicht.
    pruefe,
    aktuell: () => ({ route: aktuell.route, parameter: aktuell.parameter }),
  };
}
