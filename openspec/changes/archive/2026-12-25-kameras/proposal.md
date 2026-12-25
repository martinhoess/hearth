## Why

Ein Tipp auf eine Kamera öffnete bisher nur das Livebild von Home Assistant. Aufnahmen ließen sich nur in Frigate ansehen, und neue Alarme fielen nicht auf.

## What Changes

- Kameraseite mit Livebild und Aufnahmen: Pfeile, Tageswahl, Filter nach Art, Vorschauraster.
- Gelber Punkt auf der Startseite für Kameras mit ungesehenen Alarmen von heute. Ansehen meldet „gesehen“ an Frigate.

## Capabilities

### New Capabilities
- `kameras`: Livebild, Aufnahmen und ungesehene Alarme

### Modified Capabilities

## Impact

Braucht die Frigate-Integration. Bei einer Kamera ohne Frigate zeigt die Seite nur das Livebild.
