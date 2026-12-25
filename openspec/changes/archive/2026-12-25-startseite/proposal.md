## Why

Die Probe zeigt nur Räume. Der Entwurf hat darüber, was gerade läuft, die Termine, den Raum, in dem man ist, und die Kameras, darunter eine Leiste. Erst damit
ersetzt die Seite das alte Dashboard.

## What Changes

- Laufbalken: was gerade läuft, mit Restzeit und Fortschritt. Eine Meldung wie Wasser verdrängt alles andere. Läuft nichts, bleibt der Platz leer.
- Termine heute und morgen, antippen zeigt die Woche.
- Raumkasten mit vier festen Knöpfen je Raum.
- Vier Kameras als Standbilder, die sich erneuern.
- Leiste mit Energie, Einkauf, Agent und Mehr. Der Blitz ist rot bei Netzbezug und grün bei Einspeisung.
- Fertige HA-Karten lassen sich als Pop-up-Seite einbinden (Einkauf, Karte).

## Capabilities

### New Capabilities
- `startseite`: Laufbalken, Termine, Raumkasten, Kameras, Leiste

### Modified Capabilities
- `basis`: Pop-up-Seiten ohne Gerät oder Raum, Takt nur bei sichtbarer Seite

## Impact

Energie, Agent und der Rest von „Mehr“ folgen im nächsten Change, bis dahin steht dort „kommt noch“. Die Kameraseite ebenso, bis dahin öffnet ein Tipp das
Livebild von Home Assistant.
