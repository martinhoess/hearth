## Context

Daten kommen über Home Assistant, eine eigene Anmeldung bei Frigate gibt es in der Karte nicht.

## Goals / Non-Goals

**Goals:** Wie im Entwurf, ein Livebild zugleich, Aufnahmen ohne Zusatzbibliothek.
**Non-Goals:** Kamera schwenken, Aufnahmen löschen, Zeitleiste.

## Decisions

- **HLS statt `clip.mp4`.** Safari fragt Videos stückweise an, darauf antwortet `clip.mp4` mit 400. HLS spielt Safari ohne Bibliothek.
- **Livebild über die HA-Karte `picture-entity`.** Sie wählt selbst zwischen WebRTC und HLS.
- **Unterschriebene Adressen** gelten eine Stunde und werden gemerkt, sonst entstünde bei jedem Zeichnen eine neue.
- **Der Punkt gilt nur für heute.** Ältere ungesehene Alarme gibt es fast immer, dann leuchtete er ständig.
- **Abfrage je Minute statt Abo.** Ein Abo mehr müsste jede Unterbrechung überstehen, eine Minute Verzug ist hier egal.

- **Frigate-Name einer Kamera wird gemerkt.** HA lässt ihn weg, sobald die Kamera ausfällt, und gerade dann will man die Aufnahmen sehen.
- **Die offene Aufnahme hängt nicht an der Liste.** Sonst bräche sie um Mitternacht ab.

## Risks / Trade-offs

- Browser ohne HLS zeigen statt der Aufnahme einen Hinweis.
