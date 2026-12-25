## ADDED Requirements

### Requirement: Raum aus Home Assistant
Ein Raum SHALL Name, Symbol, Temperatur und Feuchte aus dem Bereich und Licht und Geräte aus dem Label übernehmen, wenn nichts anderes eingestellt ist. Versteckte Entitäten SHALL er weglassen.

#### Scenario: Nur der Bereich ist angegeben
- **WHEN** ein Raum nur mit seinem Bereich eingestellt ist
- **THEN** erscheinen das Licht und die Geräte mit dem Label, versteckte nicht (Beleg: `test/ha.test.ts`, „Raum baut sich aus dem Label“)

### Requirement: Geräteseite nach Fähigkeit
Die Geräteseite SHALL nur Bedienelemente zeigen, die das Gerät meldet, und den Timer nur bei einem Eintrag von run_timer.

#### Scenario: Heizung ohne Timer
- **WHEN** eine Heizung ohne run_timer geöffnet wird
- **THEN** zeigt die Seite Solltemperatur und Modi, aber keinen Timer (Beleg: `tools/browser.py`, „Heizung ohne Timer“)

### Requirement: Nicht erreichbare Geräte
Ein nicht erreichbares Gerät SHALL gesperrt und als solches beschriftet sein.

#### Scenario: Licht am Wandschalter aus
- **WHEN** das Licht eines Raums `unavailable` meldet
- **THEN** ist die Lampe gesperrt (Beleg: `tools/browser.py`, „WC-Licht am Wandschalter“)
