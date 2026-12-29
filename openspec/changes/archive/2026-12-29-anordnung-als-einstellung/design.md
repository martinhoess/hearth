# Design

## Context

Motivation siehe proposal.md. Leiste, Navigation und „Mehr“ haben je eine eigene Liste und rechnen ihre Zahlen selbst, mit drei verschiedenen Regeln für Batterien. `next_stack`, die Suche und der Titel des Pop-ups kennen nur die Seiten aus `PAGES`. Am Quelltext von Home Assistant 2026.12.0 geprüft: Der Websocket-Befehl `render_template` verlangt keine Adminrechte, meldet sich nur bei neuem Ergebnis und schickt Fehler mit `report_errors`.

## Goals / Non-Goals

**Goals:**
- Standard und Einstellung haben dasselbe Format. Der Code enthält keine Regel, die eine Seite beim Namen nennt, außer ihrem Inhalt.
- Die drei Leistungsprüfungen gelten unverändert.

**Non-Goals:**
- Kein freies Raster. Größe, Spaltenbreite, die Reihenfolge hoher vor flachen Raumkarten und der Platz des Wetters im Raster bleiben Aussehen und damit Code.
- Kein Editor mit Oberfläche.
- Der Laufbalken am Telefon bleibt fest über der Leiste.

## Decisions

- **`layout.ts` macht aus der Einstellung einmal in `setConfig` eine fertige Liste je Ort.** Eintrag = Standard der Seite, darüber `pages`, darüber die Angaben am Ort. Alle Teile lesen diese Liste. Verworfen: jede Ansicht liest `layout` selbst, das wäre die heutige Doppelung.
- **Adressen wie bisher.** Einträge heißen `parcels` für eine Seite oder `room/<Bereich>` wie in `open` des Laufbalkens (Geräte nicht, dafür gibt es die Raumkarten). Bausteine der Startseiten haben eigene Namen (`calendar`, `here`, `cameras`, `rooms`, `power`, `running`, `house`, `sky`), weil „Energie“ und „Wetter“ zugleich Seiten sind.
- **Templates statt eigener Bedingungssprache.** Wer Home Assistant kennt, kennt sie, und sie lassen sich dort unter „Entwicklerwerkzeuge“ ausprobieren. Verworfen: das Format `visibility` der HA-Karten (kann nicht rechnen) und eigene Schlüssel wie `above`.
- **Bausteine statt Seiten mit eigenem Code.** „Karte“ und „Pakete“ sind beide Geräte auf einer Karte plus Zeilen. Es gibt ein Element, das `blocks` zeichnet, und einen Baustein Karte. Die Kurzform `parcels` ergibt dieselben Bausteine, nur kommen Text und Zeilen aus eingebauten, übersetzten Texten statt aus einem Template. Verworfen: die Kurzform als mitgeliefertes Template, es ließe sich hier nicht prüfen und nicht übersetzen.
- **Eingebaute Zahlen mit Namen.** Batterien und Ausfälle hängen an Labels und Geräten, als Template wären sie lang und liefen für jeden Nutzer ohne Einstellung im Server. Ein Wert ohne `{{` oder `{%` ist ein solcher Name.
- **Ein Abo je Template und Verbindung**, geteilt von allen Teilen. Templates der Anordnung laufen, solange die Karte zu sehen ist, die der Bausteine nur bei offener Seite. Zeichnen löst nur aus, wenn sich die fertige Liste ändert: Vergleich als Zeichenkette aus Adresse, Zahl und Farbe.
- **`column` bleibt** als Kurzform und ergibt den Standard von `layout.column`. `apps` hängt weiter hinter den Kacheln von `more`.
- **Farbe des Blitzes** wird die Angabe `color: grid` am Standard der Energie, sie wandert also mit.

## Risks / Trade-offs

- [Einträge mit Template erscheinen einen Augenblick später als der Rest] → Sie fehlen bis zur Antwort, statt kurz aufzublitzen.
- [Eine neue Seite in einer späteren Fassung fehlt an Orten mit eigener Liste] → README sagt es, die Suche am Desktop findet sie trotzdem.
- [Karten von Home Assistant zeichnen, wann sie wollen] → Sie stehen nur auf offenen eigenen Seiten, nicht auf der Startseite.

## Migration Plan

Release, Update im Marketplace, Dashboard neu laden, danach die Einstellungen des Hauses. Zurück: vorige Fassung im Marketplace, sie übergeht `layout` und `pages`.
