# drucker Specification

## Purpose

Den laufenden Druck sehen und steuern, ohne die App des Druckers zu öffnen.

## Requirements

### Requirement: Druckseite
Die Druckseite SHALL aus einer einzigen Entität des Druckers alle übrigen finden und Fortschritt, Ende, Schicht, Temperaturen, Tempo und Filament zeigen. Was der Drucker nicht meldet, SHALL fehlen. Telefon und Desktop SHALL dieselbe Seite zeigen, in einem schmalen Pop-up die AMS untereinander.

#### Scenario: Druck läuft
- **WHEN** der Drucker druckt
- **THEN** stehen Prozent, Ende und Schicht im Bild (Beleg: `tools/browser.py`, „Druck läuft“)

#### Scenario: Fehlendes AMS
- **WHEN** drei AMS eingestellt sind und Home Assistant nur Nummer 1 und 3 kennt
- **THEN** steht bei Nummer 2 „nicht erkannt“ (Beleg: `tools/browser.py`, „AMS fehlt“)

#### Scenario: Feuchtes AMS
- **WHEN** ein AMS Stufe 4 von 5 meldet
- **THEN** steht dort „feucht“ ohne Prozentangabe, das Zeichen ist orange (Beleg: `tools/browser.py`, „AMS fehlt“)

#### Scenario: Abbrechen
- **WHEN** „Abbrechen“ einmal angeklickt wird
- **THEN** wird es nur scharf, erst der zweite Klick bricht ab (Beleg: `tools/browser.py`, „Abbrechen: erst scharf“)

#### Scenario: Telefon
- **WHEN** die Seite am Telefon offen ist
- **THEN** stehen Knöpfe, Tempo und Werte je in einer Reihe, darunter jedes AMS in einer Zeile, und nichts ist abgeschnitten (Beleg: `tools/browser.py`, „Druckerseite am Telefon“, „schmal“)

#### Scenario: App des Druckers
- **WHEN** unter `links` ein Eintrag `printer` steht
- **THEN** öffnet ein Knopf im Kopf der Seite diese App (Beleg: `tools/browser.py`, „App des Druckers“)

### Requirement: Teil in 3D
Die Druckseite SHALL das Teil aus der Druckdatei zeichnen, gedruckte Schichten deckend, den Rest als Schatten. Die Datei SHALL sie nur bei offener Seite laden. Liegt sie nur auf dem Drucker, SHALL die Seite sie über Home Assistant holen lassen. Fehlt die Datei oder ist sie zu groß, SHALL groß die Kamera zu sehen sein.

#### Scenario: Schichten
- **WHEN** eine Datei mit Außenwänden gelesen wird
- **THEN** ergibt jede Schicht Linien in ihrer Höhe, Stützen und Füllung fehlen (Beleg: `test/gcode.test.ts`, „Außenwände je Schicht“)

#### Scenario: Keine Datei
- **WHEN** Home Assistant keine Datei zum Druck hat
- **THEN** zeigt die Bühne die Kamera (Beleg: `tools/browser.py`, „ohne Datei“)

#### Scenario: Datei nur auf dem Drucker
- **WHEN** Home Assistant den Druck kennt, die Datei aber noch auf dem Drucker liegt (`bambu_lab` ab 3.0.3)
- **THEN** holt Home Assistant sie, danach erscheint das Teil. Scheitert das, bleibt die Kamera groß, und die Seite versucht es jede Minute wieder (Beleg: `test/printer.test.ts`, „liegt nur auf dem Drucker“, „bleibt die Antwort aus“)

#### Scenario: Schicht ansehen
- **WHEN** jemand den Schichtregler zieht, auch neben dem Griff
- **THEN** zeigt das Teil diese Schicht und nach 15 Sekunden wieder die des Druckers (Beleg: `tools/browser.py`, „Schichtregler“, „danach wieder“)

### Requirement: Drehen und vergrößern
Das Teil SHALL sich mit Finger, Maus und Tastatur drehen und bis auf das Achtfache vergrößern lassen. Zweimal tippen SHALL wieder das ganze Teil zeigen. Am Telefon SHALL die Seite scrollbar bleiben, auch wenn der Finger auf dem Teil beginnt.

#### Scenario: Zwei Finger
- **WHEN** zwei Finger auseinandergehen
- **THEN** wächst das Teil um ihre Mitte und dreht sich dabei nicht (Beleg: `tools/browser.py`, „zwei Finger vergrößern“, „dabei dreht nichts“)

#### Scenario: Mausrad
- **WHEN** das Rad über dem Teil nach oben dreht
- **THEN** wächst es an der Stelle des Zeigers, nach unten rollt beim ganzen Teil die Seite (Beleg: `tools/browser.py`, „Teil: Rad“)

#### Scenario: Seite scrollt
- **WHEN** der Inhalt höher ist als das Pop-up und ein Finger auf dem Teil nach oben wischt
- **THEN** scrollt die Seite, und das Teil bleibt stehen (Beleg: `tools/browser.py`, „Seite muss scrollen“, „dabei kippt nichts“)
