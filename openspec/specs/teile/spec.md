# teile Specification

## Purpose

Teile von hearth als einzelne Karten in jedem Dashboard von Home Assistant, mit demselben Aussehen und Verhalten wie auf der Seite von hearth.

## Requirements

### Requirement: Teil als Karte
`custom:hearth-part` SHALL genau ein Teil zeigen, das `part` nennt: `calendar`, `here`, `cameras`, `rooms`, `power`, `running`, `house`, `sky`, `room` mit `area` oder `page/<Name>`. Es SHALL dieselben Angaben nehmen wie die Seite und nur neu zeichnen, wenn sich etwas Eigenes ändert.

#### Scenario: Raum ohne weitere Einstellung
- **WHEN** nur `part: room` und `area` angegeben sind
- **THEN** zeigt die Karte den Raum mit Licht und Geräten aus Bereich und Label (Beleg: `tools/browser.py`, „Teil allein: Raum“)

#### Scenario: Jedes Teil allein
- **WHEN** jedes Teil einzeln in einem leeren Dokument steht
- **THEN** zeigt es dasselbe wie auf der Seite, mit Farben, Schrift und Sprache (Beleg: `tools/browser.py`, „jedes Teil allein“)

#### Scenario: Fremde Änderungen
- **WHEN** 2000 fremde Zustandsänderungen eintreffen
- **THEN** zeichnet keine der Karten neu (Beleg: `tools/browser.py`, „Teile: fremde Änderungen“)

#### Scenario: Falsches Teil
- **WHEN** `part` etwas Unbekanntes nennt
- **THEN** zeigt Home Assistant seine Fehlerkarte mit dem Namen, andere Karten bleiben (Beleg: `tools/browser.py`, „unbekanntes Teil“)

### Requirement: Pop-up außerhalb der Seite
Ein Tipp auf ein Teil SHALL dasselbe Pop-up öffnen wie auf der Seite. Es SHALL über dem ganzen Dashboard liegen, die Adresse nicht ändern, mit „zurück“ schließen und danach nicht im Dokument bleiben.

#### Scenario: Öffnen und zurück
- **WHEN** eine Raumkarte angetippt, daraus ein Gerät geöffnet und zweimal zurückgegangen wird
- **THEN** ist das Pop-up zu, die Adresse unverändert und das Dokument so groß wie vorher (Beleg: `tools/browser.py`, „Pop-up eines Teils“)

#### Scenario: Zwei Teile
- **WHEN** zwei Karten auf demselben Dashboard stehen und eine angetippt wird
- **THEN** öffnet sich genau ein Pop-up, und es zeigt laufend neue Zustände (Beleg: `tools/browser.py`, „ein Pop-up für alle“)

### Requirement: Einstellung aus einem Dashboard
Mit `from` SHALL ein Teil Räume, Geräte und alles andere aus der ersten Karte von hearth auf dem genannten Dashboard übernehmen. Eigene Angaben SHALL vorgehen. Ist dort keine zu finden, SHALL die Karte das sagen.

#### Scenario: Übernehmen
- **WHEN** `from` ein Dashboard mit einer hearth-Karte nennt
- **THEN** zeigt das Teil dessen Kalender, Räume und Optionen (Beleg: `tools/browser.py`, „from übernimmt“)

#### Scenario: Nichts gefunden
- **WHEN** das Dashboard fehlt oder keine Karte von hearth hat
- **THEN** steht das in der Karte (Beleg: `tools/browser.py`, „from ohne Karte“)

### Requirement: Verhalten wie eine Karte von Home Assistant
Die Karte SHALL in der Kartenauswahl stehen, sich im Editor per Formular einstellen lassen, ihre Größe im Raster nennen und die Farben des Themas annehmen, auch eines hellen. Mit `look: hearth` SHALL sie die Farben von hearth behalten.

#### Scenario: Größe im Raster
- **WHEN** Home Assistant nach der Größe fragt
- **THEN** nennt jedes Teil Spalten und, wo seine Höhe feststeht, Zeilen (Beleg: `test/parts.test.ts`, „Raster“)

#### Scenario: Helles Thema
- **WHEN** das Thema hell ist
- **THEN** sind Fläche und Text die des Themas (Beleg: `tools/browser.py`, „helles Thema“)

### Requirement: Teile aus Teilen
Bausteine einer Seite SHALL auch ein Teil (`part`, mit `size`) oder eine Reihe von Bausteinen (`row`) sein. Startseiten SHALL Einträge mit `blocks` nehmen. Eine Seite, die sich selbst enthält, SHALL gemeldet und dort nicht gezeigt werden.

#### Scenario: Zusammengesetzte Seite
- **WHEN** eine eigene Seite eine Reihe aus zwei Räumen und die Termine enthält
- **THEN** stehen die Räume nebeneinander und die Termine darunter, und jedes Teil öffnet sein Pop-up (Beleg: `tools/browser.py`, „Teile in einer Seite“)

#### Scenario: Im Kreis
- **WHEN** Seite A die Seite B enthält und B wieder A
- **THEN** steht die Meldung auf der Startseite und nichts läuft endlos (Beleg: `test/layout.test.ts`, „im Kreis“)

### Requirement: Ein Verzeichnis
Ein neues Teil SHALL mit einem einzigen Eintrag im Verzeichnis auf jeder Startseite, in Seiten und als eigene Karte verfügbar sein.

#### Scenario: Wegwerf-Teil
- **WHEN** ein Test ein Teil einträgt
- **THEN** erscheint es auf der Startseite, in einer Seite und allein (Beleg: `tools/browser.py`, „ein Eintrag genügt“)
