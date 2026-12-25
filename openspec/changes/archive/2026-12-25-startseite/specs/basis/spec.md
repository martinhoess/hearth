## ADDED Requirements

### Requirement: Fertige Karten als Seite
Die Seite SHALL eine beliebige HA-Karte als Pop-up-Seite zeigen und ihr den aktuellen Zustand weiterreichen.

#### Scenario: Einkaufsliste
- **WHEN** „Einkauf“ geöffnet wird
- **THEN** erscheint die eingestellte HA-Karte und bekommt Änderungen (Beleg: `tools/browser.py`, „HA-Karte im Pop-up“)

### Requirement: Adresse einer Seite
Unbekannte Adressen SHALL die Seite nicht als Pop-up öffnen.

#### Scenario: Fremder Hash
- **WHEN** die Adresse `#anderes` lautet
- **THEN** bleibt das Pop-up zu (Beleg: `test/ha.test.ts`, „Wege“)

### Requirement: Takt nur bei sichtbarer Seite
Regelmäßige Arbeit SHALL ruhen, solange die Seite verdeckt ist, und an entfernten Elementen enden.

#### Scenario: Pop-up zu, bevor die Daten da sind
- **WHEN** ein Raum geschlossen wird, während sein Verlauf noch lädt
- **THEN** läuft danach kein Wecker dieses Raums weiter (Beleg: `tools/browser.py`, „entfernte Elemente haben keinen Wecker“)

## MODIFIED Requirements

### Requirement: Zeichnen nur bei eigenen Änderungen
Eine Karte SHALL nur neu zeichnen, wenn sich eine von ihr genannte Entität, ein Bereich oder ein Gerät ändert.

#### Scenario: Fremde Änderungen
- **WHEN** 2000 Zustandsänderungen einer nicht gezeigten Entität eintreffen
- **THEN** zeichnet keine Karte neu (Beleg: `tools/browser.py`, „2000 fremde Änderungen“)

#### Scenario: Eigene Änderung
- **WHEN** sich die Temperatur eines gezeigten Raums ändert, in dem man gerade nicht ist
- **THEN** zeichnet genau eine Karte neu (Beleg: `tools/browser.py`, „eine eigene“)

#### Scenario: Aktueller Raum
- **WHEN** sich die Temperatur des Raums ändert, in dem man gerade ist
- **THEN** zeichnen nur seine Kachel und der Raumkasten (Beleg: `tools/browser.py`, „Temperatur des aktuellen Raums“)

### Requirement: Zweiter Tipp
Geräte mit `confirm: "off"` SHALL erst beim zweiten Tipp innerhalb von vier Sekunden ausschalten und mit einem Tipp einschalten. Mit `confirm: "always"` SHALL jedes Schalten und Planen zwei Tipps brauchen. Scharf SHALL ein Knopf nur für dasselbe Gerät und dieselbe Richtung sein.

#### Scenario: Ausschalten
- **WHEN** der Schalter eines solchen Geräts einmal angetippt wird
- **THEN** wird er nur scharf, ein zweiter Tipp schaltet aus (Beleg: `tools/browser.py`, „PC aus“)

#### Scenario: Anderes Gerät auf demselben Platz
- **WHEN** ein Knopf scharf ist und der Raum wechselt
- **THEN** schaltet der nächste Tipp auf diesen Platz nichts (Beleg: `tools/browser.py`, „Raumwechsel“)
