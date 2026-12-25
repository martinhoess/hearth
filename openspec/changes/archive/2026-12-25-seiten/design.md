## Context

Vorlage ist der Entwurf. Werte und Namen stehen beim Haus.

## Goals / Non-Goals

**Goals:** Alles aus vorhandenen Bausteinen, Daten aus Labels und dem Energie-Dashboard von HA.
**Non-Goals:** Beträge in Euro, CO₂, Steuerung des Speichers, Kameraseite.

## Decisions

- **Größte Verbraucher aus dem Energie-Dashboard.** Dort sind sie schon gepflegt, eine zweite Liste würde veralten.
- **Batterien und Ausfälle je Registry-Stand nur einmal gesucht.** Die Leiste fragt bei jeder Zustandsänderung, die Suche über alle Entitäten wäre dafür zu teuer.
- **Ausgefallen heißt: keine Entität des Geräts meldet mehr etwas.** Einzelne Werte fehlen auch bei gesunden Geräten.
- **Gespräch im Speicher der Seite.** Es übersteht das Schließen des Pop-ups, nicht das Neuladen.
- **Suche und Scrollstand überstehen „Zurück“,** beim Schließen sind sie vergessen.

## Risks / Trade-offs

- App-Links öffnen in der HA-App nur mit `target="_blank"`. Ob jede App ihr Schema annimmt, zeigt nur das echte Gerät.
