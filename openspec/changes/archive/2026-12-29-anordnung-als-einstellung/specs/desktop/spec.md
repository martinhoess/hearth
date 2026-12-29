# Spec Delta

## MODIFIED Requirements

### Requirement: Aufbau
Die Desktop-Seite SHALL ohne andere Angabe in `layout` links eine Leiste zeigen, daneben eine Spalte mit Terminen, den dafür gewählten Räumen, Energie und Laufendem und rechts davon Kameras, die übrigen Räume und das Wetter. Teile ohne Einstellung SHALL sie weglassen.

#### Scenario: Gewählte Räume
- **WHEN** zwei Bereiche unter `column` stehen
- **THEN** erscheinen sie in der Spalte und nicht noch einmal rechts (Beleg: `tools/browser.py`, „Spalte“)

#### Scenario: Räume über `layout`
- **WHEN** `layout.column` einen Raum als `room/<Bereich>` nennt
- **THEN** steht er an dieser Stelle der Spalte und nicht noch einmal rechts (Beleg: `tools/browser.py`, „Spalte umsortiert“)

#### Scenario: Wenig eingestellt
- **WHEN** nur `rooms` eingestellt ist
- **THEN** zeigt die Seite Räume und Leiste ohne Fehler (Beleg: `tools/browser.py`, „Desktop nur mit Räumen“)
