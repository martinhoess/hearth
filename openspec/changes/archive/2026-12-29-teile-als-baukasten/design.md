# Design

## Context

Motivation siehe proposal.md. Teile sind heute schon eigene Elemente, die `hass` und die Einstellung bekommen und selbst entscheiden, wann sie zeichnen. Verteilt ist nur das Wissen über sie. Die Seite liefert ihnen stillschweigend Farben, Schrift, Sprache, die Timer von run_timer, Abos für Templates und die aufbereitete Einstellung. Am Quelltext geprüft (Core 2026.12.0, Frontend 20261125.7): `lovelace/config` lesen darf jeder Benutzer, `getGridOptions`, `getConfigForm` und `getStubConfig` sind die Schnittstellen für Raster und Editor.

## Goals / Non-Goals

**Goals:**
- Die Seite benutzt für Teile denselben Weg wie die einzelne Karte.
- Später lässt sich die Seite durch eine echte Ansicht von Home Assistant ersetzen, ohne die Teile anzufassen.
- Aussehen von Telefon und Desktop Pixel für Pixel wie vorher, die drei Leistungsprüfungen unverändert.

**Non-Goals:**
- Noch keine Ansicht (`custom` View), in der man Teile mit der Maus schiebt.
- Druckerseite und Kameraseite des Desktops bleiben dem Desktop vorbehalten.
- Leisten, „Mehr“ und die Suche werden keine einzelnen Karten, sie steuern die Seite.

## Decisions

- **Verzeichnis als reine Daten** (`parts.ts`): Teile nennen Element, Größen und die Angabe, ohne die sie nichts zeigen. So bleibt es ohne DOM prüfbar. Verworfen: Jedes Element meldet sich selbst an, dann bräuchte jeder Test der Anordnung einen Browser.
- **Ein Zeichenweg** (`draw.ts`): Aus Verzeichniseintrag, Größe und Einstellung wird das Element. Seite, Bausteine, Pop-up und `hearth-part` benutzen ihn. Hüllen dazwischen gibt es nicht, sie würden bei jeder Änderung mitzeichnen.
- **Größe statt Gerät:** Der Ort bestimmt den Standard, die Fensterbreite nie.
- **Pop-up als `hearth-sheet`** in der Seite, mit `display: contents`, damit Lage und Stapelung bleiben. Für einzelne Karten hängt dasselbe Element als `hearth-popup` dort, wo Home Assistant seine eigenen Dialoge hinhängt (im Shadow DOM von `home-assistant`): Ein Vorfahr mit `transform` oder `contain` schnitte es sonst ab, und Ereignisse der Teile kommen trotzdem bei Home Assistant an. Es entsteht beim Öffnen, bekommt `hass` von der Karte, die es geöffnet hat, und verschwindet beim Schließen. Sein Stapel steht nur im Verlauf, nicht in der Adresse, denn von mehreren Karten darf keine die Adresse besitzen.
- **Vorräte** (`supply.ts`): Schrift, Sprache, Timer und Templates holt ein gemeinsamer Controller für Seite und Karte.
- **Thema:** Die einzelne Karte übersetzt die Farbvariablen von hearth in die von Home Assistant, bei hellem Thema werden die Akzente dunkler.

## Risks / Trade-offs

- [Großer Umbau an der Mitte der Karte] → Jede Prüfung von 0.14.1 muss mit derselben Erwartung grün bleiben, dazu Bildvergleich vorher und nachher.
- [`from` lädt die Einstellung nur einmal je Seitenaufruf] → Nach einer Änderung am Quell-Dashboard einmal neu laden, steht im README.
- [Editor und Raster gibt es nur im echten Home Assistant] → Steht in `verify.md` unter „Nicht abgedeckt“.
