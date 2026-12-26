# drucker Specification

## Purpose

Den laufenden Druck sehen und steuern, ohne die App des Druckers zu öffnen.

## Requirements

### Requirement: Druckseite
Die Druckseite SHALL aus einer einzigen Entität des Druckers alle übrigen finden und Fortschritt, Ende, Schicht, Temperaturen, Tempo und Filament zeigen. Was der Drucker nicht meldet, SHALL fehlen.

#### Scenario: Druck läuft
- **WHEN** der Drucker druckt
- **THEN** stehen Prozent, Ende und Schicht im Bild (Beleg: `tools/browser.py`, „Druck läuft“)

#### Scenario: Fehlendes AMS
- **WHEN** drei AMS eingestellt sind und Home Assistant nur Nummer 1 und 3 kennt
- **THEN** steht bei Nummer 2 „nicht erkannt“ (Beleg: `tools/browser.py`, „AMS fehlt“)

#### Scenario: Feuchtes AMS
- **WHEN** ein AMS Stufe 4 von 5 meldet
- **THEN** steht dort „feucht“ mit dem ungefähren Bereich in Prozent, das Zeichen ist orange (Beleg: `tools/browser.py`, „AMS fehlt“)

#### Scenario: Abbrechen
- **WHEN** „Abbrechen“ einmal angeklickt wird
- **THEN** wird es nur scharf, erst der zweite Klick bricht ab (Beleg: `tools/browser.py`, „Abbrechen: erst scharf“)

### Requirement: Teil in 3D
Die Druckseite SHALL das Teil aus der Druckdatei zeichnen, gedruckte Schichten deckend, den Rest als Schatten. Die Datei SHALL sie nur bei offener Seite laden. Fehlt die Datei oder ist sie zu groß, SHALL groß die Kamera zu sehen sein.

#### Scenario: Schichten
- **WHEN** eine Datei mit Außenwänden gelesen wird
- **THEN** ergibt jede Schicht Linien in ihrer Höhe, Stützen und Füllung fehlen (Beleg: `test/gcode.test.ts`, „Außenwände je Schicht“)

#### Scenario: Keine Datei
- **WHEN** Home Assistant keine Datei zum Druck hat
- **THEN** zeigt die Bühne die Kamera (Beleg: `tools/browser.py`, „ohne Datei“)
