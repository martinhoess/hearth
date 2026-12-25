## Context

Vorlage ist der Entwurf. Welche Geräte, Kalender und Kameras es gibt, steht beim Haus, nicht hier.

## Goals / Non-Goals

**Goals:** Aussehen wie im Entwurf, nichts springt, keine Zeichenarbeit ohne sichtbare Änderung.
**Non-Goals:** Energieseite, Agent, Geräteliste, Kameraseite mit Aufnahmen und Punkt für neue Alarme.

## Decisions

- **Laufendes als Liste, nicht aus einem Label.** Ein Label sagt nicht, welche Entität „läuft“ bedeutet und in welcher Einheit die Restzeit kommt.
- **Ein Takt für alles Regelmäßige** (`Every`). Er ruht bei verdeckter Seite und holt beim Zurückkommen nach.
- **Kamerabilder werden erst geladen, dann ausgetauscht.** Wer nur die Adresse eines Bildes ändert, sieht in Safari ein Flackern.
- **Standbilder statt vier Livebilder.** Vier Videos auf einmal kosten Akku und Speicher, live gehört auf die Kameraseite.
- **Der Blitz wechselt erst ab 20 W.** Ein Speicher regelt das Netz auf null, ohne diese Schwelle wechselt die Farbe im Sekundentakt.
- **Raum ohne eigene Belegung:** Die ersten vier Geräte des Raums. Meldet der Sensor nichts Brauchbares, bleibt der zuletzt bekannte Raum stehen.
- **`confirm: "always"` gilt überall.** Auch das Planen braucht zwei Tipps, „Jetzt an, aus nach“ gibt es dort nicht. Scharf ist ein Knopf immer nur für ein Gerät und eine Richtung.

## Risks / Trade-offs

- `loadCardHelpers` und das Ereignis `hass-more-info` sind keine zugesicherte Schnittstelle von HA, werden aber von vielen Karten benutzt.
