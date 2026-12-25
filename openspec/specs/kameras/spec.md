# kameras Specification

## Purpose

Die Kameraseite mit Livebild und Aufnahmen aus Frigate und der Punkt für ungesehene Alarme auf der Startseite.

## Requirements

### Requirement: Kameraseite
Die Kameraseite SHALL genau ein Bild zeigen, live oder eine Aufnahme, und darunter die Alarme der gezeigten Kamera an diesem Tag.

#### Scenario: Pfeile
- **WHEN** live ein Pfeil angetippt wird
- **THEN** wechseln Kamera und Liste, bei einer Aufnahme wechselt stattdessen die Aufnahme (Beleg: `tools/browser.py`, „Pfeil wechselt Kamera und Liste“, „Pfeil wechselt die Aufnahme“)

#### Scenario: Filter
- **WHEN** eine Art gewählt ist
- **THEN** zeigt die Liste nur diese (Beleg: `tools/browser.py`, „Filter: Person“)

#### Scenario: Kamera ausgefallen
- **WHEN** die Kamera nicht erreichbar ist
- **THEN** steht das statt des Livebilds da, und ihre Aufnahmen bleiben abspielbar (Beleg: `tools/browser.py`, „Kamera weg: Aufnahmen bleiben“, „und abspielen“)

### Requirement: Ungesehene Alarme
Eine Kamera mit ungesehenen Alarmen von heute SHALL auf der Startseite einen Punkt tragen, bis jeder davon geöffnet war.

#### Scenario: Angesehen
- **WHEN** alle Alarme geöffnet wurden und das Pop-up zugeht
- **THEN** ist der Punkt weg und Frigate kennt sie als gesehen (Beleg: `tools/browser.py`, „gesehen gemeldet“, „alles gesehen: Punkt weg“)
