## ADDED Requirements

### Requirement: Zeichnen nur bei eigenen Änderungen
Eine Karte SHALL nur neu zeichnen, wenn sich eine von ihr genannte Entität, ein Bereich oder ein Gerät ändert.

#### Scenario: Fremde Änderungen
- **WHEN** 2000 Zustandsänderungen einer nicht gezeigten Entität eintreffen
- **THEN** zeichnet keine Karte neu (Beleg: `tools/browser.py`, „2000 fremde Änderungen“)

#### Scenario: Eigene Änderung
- **WHEN** sich die Temperatur eines gezeigten Raums ändert
- **THEN** zeichnet genau eine Karte neu (Beleg: `tools/browser.py`, „eine eigene“)

### Requirement: Pop-up
Die Seite SHALL genau ein Pop-up haben, dessen Inhalt in der Adresse steht und das nach dem Schließen nicht im DOM bleibt.

#### Scenario: Zwei Ebenen
- **WHEN** aus einem Raum ein Gerät geöffnet und das Pop-up geschlossen wird
- **THEN** ist die Adresse leer und das DOM so groß wie vorher (Beleg: `tools/browser.py`, „geschlossen bleibt nichts im DOM“)

#### Scenario: Zurück am Gerät
- **WHEN** im ersten Pop-up die Zurück-Funktion des Geräts benutzt wird
- **THEN** schließt das Pop-up (Beleg: `tools/browser.py`, „Zurück am Gerät schließt“)

### Requirement: Zweiter Tipp
Geräte mit `confirm: "off"` SHALL erst beim zweiten Tipp innerhalb von vier Sekunden ausschalten und mit einem Tipp einschalten.

#### Scenario: Ausschalten
- **WHEN** der Schalter eines solchen Geräts einmal angetippt wird
- **THEN** wird er nur scharf, ein zweiter Tipp schaltet aus (Beleg: `tools/browser.py`, „PC aus“)
