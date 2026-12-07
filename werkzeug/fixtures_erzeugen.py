"""Erzeugt die Vergleichswerte für den Rechenkern.

Rechnet jeden Befund aus tests/kern/befunde/ mit dem Python-Paket des offenen
Repos meisterwerk-ai, aber mit der neutralen Formel, den Maßnahmen und der
Käuferbrille dieser Demo (web/daten/). Das Ergebnis liegt in
tests/kern/erwartet/ und wird eingecheckt, damit die Tests ohne Python laufen.

Aufruf:  python3 werkzeug/fixtures_erzeugen.py /pfad/zu/meisterwerk-ai
"""
import json
import math
import sys
from pathlib import Path

WURZEL = Path(__file__).resolve().parent.parent

if len(sys.argv) != 2:
    sys.exit(__doc__)
sys.path.insert(0, str(Path(sys.argv[1]).resolve()))

from meisterwerk import kaeuferbrille, massnahmen, plan, score  # noqa: E402


def lade(pfad):
    with open(WURZEL / pfad, encoding="utf-8") as f:
        return json.load(f)


def runde6(x):
    """Rundet Fließkommazahlen wie Math.round in JavaScript auf sechs Stellen."""
    if isinstance(x, bool) or x is None:
        return x
    if isinstance(x, float):
        return math.floor(x * 1e6 + 0.5) / 1e6
    if isinstance(x, dict):
        return {k: runde6(v) for k, v in x.items()}
    if isinstance(x, list):
        return [runde6(v) for v in x]
    return x


def kennungen(brille):
    return {art: [p["id"] for p in brille[art]] for art in ("treffer", "ungeklaert", "entwarnt")}


def plan_kurz(p):
    kurz = {"sofort": [x["id"] for x in p["sofort"]],
            "klaeren": [[x["art"], x["id"]] for x in p["klaeren"]]}
    for abschnitt in ("tage_30", "tage_90", "tage_180", "spaeter"):
        kurz[abschnitt] = [x["massnahme"]["id"] for x in p[abschnitt]]
    for feld in ("prognose_score", "prognose_vorsichtig", "hinweis"):
        kurz[feld] = p[feld]
    return kurz


formel = lade("web/daten/formel.json")
katalog = lade("web/daten/massnahmen.json")
brille_katalog = lade("web/daten/kaeuferbrille.json")

ziel = WURZEL / "tests" / "kern" / "erwartet"
ziel.mkdir(parents=True, exist_ok=True)
for datei in sorted((WURZEL / "tests" / "kern" / "befunde").glob("*.json")):
    befund = lade(datei.relative_to(WURZEL))
    ergebnis = score.berechne(befund, formel)
    brille = kaeuferbrille.auswerten(befund, brille_katalog)
    rang = massnahmen.rangfolge(ergebnis, formel, katalog)
    aktionsplan = plan.aktionsplan(rang, brille, ergebnis, formel)
    erwartet = runde6({
        "ergebnis": ergebnis,
        "brille": kennungen(brille),
        "rang": [{"id": r["massnahme"]["id"], "punktgewinn": r["punktgewinn"], "aufwand_mitte": r["aufwand_mitte"]} for r in rang],
        "plan": plan_kurz(aktionsplan),
    })
    with open(ziel / datei.name, "w", encoding="utf-8") as f:
        json.dump(erwartet, f, ensure_ascii=False, indent=1)
        f.write("\n")
    print(f"{datei.stem}: Score {ergebnis['score']}, belegt {ergebnis['score_belegt']}, {len(rang)} Maßnahmen im Rang")
