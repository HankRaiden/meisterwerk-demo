# Meisterwerk-Demo

**Vom Lebenswerk zum Meisterwerk.** Klickbare Produkt-Demo für Geschäftsführer und Inhaber, die über einen Verkauf nachdenken. Sie zeigt am Beispiel eines erfundenen Unternehmens die Software, mit der ein Unternehmen verkaufsfertig wird.

Dieses Repo ist privat. Das offene Konzept für das Handwerk liegt getrennt in `meisterwerk-ai`.

## Starten

Es braucht nur Node ab Version 22. Es gibt keine Abhängigkeiten und keinen Build-Schritt.

```bash
npm run dev            # http://127.0.0.1:4173
npm test               # Rechenkern, Daten, Texte, Technik
npm run test:browser   # Durchläufe im Browser (braucht Google Chrome)
```

## Aufbau

| Ordner | Inhalt |
|---|---|
| `web/` | alles, was ausgeliefert wird |
| `web/js/kern/` | Rechenkern ohne Zugriff auf die Seite; rechnet wie das Python-Paket in `meisterwerk-ai` |
| `web/js/ansichten/` | eine Datei je Bildschirm |
| `web/daten/` | Formel, Maßnahmen, Käuferbrille, die fünf Schritte, Beispielunternehmen |
| `supabase/` | Tabellen und Funktionen für Kontaktanfragen und Startzähler |
| `werkzeug/` | lokaler Server, Erzeugung der Vergleichswerte |
| `docs/` | Spezifikation und Umsetzungsplan |

## Grundsätze

- Das Beispielunternehmen ist erfunden. Es gibt keine echten Namen und keine erfundenen Erfolgszahlen.
- Keine Garantiesprache, keine Preise, keine Unternehmensbewertung.
- Eigene Zahlen des Besuchers bleiben in seinem Browser.
- Nichts wird von fremden Adressen geladen. Die einzige fremde Verbindung sind die zwei Aufrufe an Supabase.
