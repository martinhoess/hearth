# wetter Specification

## Purpose

Vorhersage für die nächsten Stunden und Tage, ohne den eigenen Fühler mit dem Wert eines Wetterdienstes zu verwechseln.

## Requirements

### Requirement: Vorhersage
Die Wetterkachel SHALL sechs Stundenwerte im Abstand von zwei Stunden und darunter die nächsten sechs Tage zeigen. Die aktuelle Temperatur des Wetterdienstes SHALL sie nicht zeigen.

#### Scenario: Vorhersage kommt an
- **WHEN** Home Assistant stündliche und tägliche Werte liefert
- **THEN** stehen sechs Stunden und sechs Tage da, heute fehlt bei den Tagen (Beleg: `test/weather.test.ts`, „Stunden und Tage“)

#### Scenario: Kein Abo bleibt übrig
- **WHEN** die Seite ausgehängt wird
- **THEN** endet das Abo der Vorhersage (Beleg: `tools/browser.py`, „Wetter abbestellt“)

### Requirement: Wetterseite
Die Wetterseite SHALL oben den eigenen Fühler zeigen, wenn einer eingestellt ist, und darunter Stunden und eine Woche mit Regenmenge.

#### Scenario: Ohne eigenen Fühler
- **WHEN** kein Fühler eingestellt ist
- **THEN** zeigt die Seite nur die Vorhersage (Beleg: `tools/browser.py`, „Wetter ohne Fühler“)
