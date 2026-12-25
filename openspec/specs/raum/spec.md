# raum Specification

## Purpose

Raumkachel, Raum-Pop-up und Geräteseite, gebaut aus dem Bereich in Home Assistant.


## Requirements

### Requirement: Raum aus Home Assistant
Ein Raum SHALL Name, Symbol, Temperatur und Feuchte aus dem Bereich und Licht und Geräte aus dem Label übernehmen, wenn nichts anderes eingestellt ist. Versteckte Entitäten SHALL er weglassen. Geräte aus dem Label SHALL er in der Reihenfolge von `options` zeigen, den Rest danach nach Name. Sensoren mit dem Label SHALL er nur auf der Raumseite als Messwert zeigen, nie als Knopf.

#### Scenario: Nur der Bereich ist angegeben
- **WHEN** ein Raum nur mit seinem Bereich eingestellt ist
- **THEN** erscheinen das Licht und die Geräte mit dem Label, versteckte nicht (Beleg: `test/ha.test.ts`, „Raum baut sich aus dem Label“)

#### Scenario: Kalter Raum
- **WHEN** es unter 16 °C kalt ist
- **THEN** sind Temperatur und Verlauf blau, über 24 °C orange, dazwischen hell (Beleg: `tools/browser.py`, „Kurve und Wert“)

#### Scenario: Pflanzensensor
- **WHEN** ein Sensor mit Prozentwert das Label trägt und unter seiner Grenze `low` liegt
- **THEN** steht er auf der Raumseite unter seiner Gruppe mit Balken und Warnfarbe (Beleg: `tools/browser.py`, „Messwert auf der Raumseite“)

### Requirement: Geräteseite nach Fähigkeit
Die Geräteseite SHALL nur Bedienelemente zeigen, die das Gerät meldet, und den Timer nur bei einem Eintrag von run_timer.

#### Scenario: Schalter mit eigener Laufzeit
- **WHEN** ein eingeschalteter Schalter sein Ende im Attribut `ends_at` nennt
- **THEN** steht unter seinem Namen „aus um …“ (Beleg: `tools/browser.py`, „Schalter nennt sein Ende selbst“)

#### Scenario: Ventilator ohne Stufen
- **WHEN** ein Ventilator nur an und aus kann
- **THEN** zeigt die Seite weder Regler noch Prozentwert (Beleg: `tools/browser.py`, „Ventilator ohne Stufen“)

#### Scenario: Heizung ohne Timer
- **WHEN** eine Heizung ohne run_timer geöffnet wird
- **THEN** zeigt die Seite Solltemperatur und Modi, aber keinen Timer (Beleg: `tools/browser.py`, „Heizung ohne Timer“)

### Requirement: Unbekannte Steckdosen
Ein Schalter ohne Eintrag in `options` SHALL sich erst beim zweiten Tipp ausschalten lassen.

#### Scenario: Label selbst gesetzt
- **WHEN** ein Schalter nur das Label trägt und an ist
- **THEN** macht der erste Tipp nur scharf, einschalten geht mit einem (Beleg: `tools/browser.py`, „ohne Eintrag“)

### Requirement: Langer Druck
Ein langer Druck SHALL die Geräteseite öffnen, und sie SHALL beim Loslassen offen bleiben.

#### Scenario: Finger über dem Hintergrund
- **WHEN** der Finger nach dem Öffnen losgelassen wird
- **THEN** bleibt die Seite offen, und nichts darunter schaltet (Beleg: `tools/browser.py`, „Loslassen“)

### Requirement: Nicht erreichbare Geräte
Ein nicht erreichbares Gerät SHALL gesperrt und als solches beschriftet sein.

#### Scenario: Licht am Wandschalter aus
- **WHEN** das Licht eines Raums `unavailable` meldet
- **THEN** ist die Lampe gesperrt (Beleg: `tools/browser.py`, „WC-Licht am Wandschalter“)
