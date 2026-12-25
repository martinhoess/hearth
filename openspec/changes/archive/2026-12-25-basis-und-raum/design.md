## Context

Vorlage ist ein antippbarer Entwurf fürs iPhone. Desktop und Tablets bekommen später eigene Dashboards, auch wegen der Leistung.

## Goals / Non-Goals

**Goals:** Aussehen wie im Entwurf, wenige Bausteine, messbar wenig Zeichenarbeit.
**Non-Goals:** Startseite mit Terminen und Kameras, Energie, Desktop.

## Decisions

- **Lit statt eigener Zeichenlogik.** Lit ändert nur, was sich im Bild unterscheidet. Der Entwurf ersetzt bei jeder Änderung den ganzen Inhalt, das würde Regler beim Ziehen und Livebilder abbrechen.
- **Eigenes Pop-up statt Bubble Card.** Origami legt rund 360 KB Module über Bubble Card, ein Update dort kann sie brechen.
- **Keine Strategy.** Die Karte liest Bereiche und Labels selbst, eine Strategy brächte nur eine zweite Stelle dafür.
- **`hass` geht an der Seite vorbei direkt an die Kinder** (`data-hass`). Sonst müsste die Seite bei jeder Änderung zeichnen, nur um es weiterzureichen.
- **Verläufe aus den Statistiken**, die HA ohnehin führt, nicht aus dem vollen Verlauf.

## Risks / Trade-offs

- HA kann interne Elemente wie `ha-icon` ändern. Benutzt werden nur `ha-icon`, `ha-state-icon` und Ereignisse wie `hass-toggle-menu`.
