## ADDED Requirements

### Requirement: Laufbalken
Die Startseite SHALL oben zeigen, was gerade läuft, und den Platz frei halten, wenn nichts läuft.

#### Scenario: Nichts läuft
- **WHEN** kein Eintrag läuft
- **THEN** ist die Zeile leer und die Räume stehen an derselben Stelle wie sonst (Beleg: `tools/browser.py`, „Zeile leer, nichts springt“)

#### Scenario: Restzeit
- **WHEN** ein Gerät mit 42 Minuten Rest läuft
- **THEN** steht dort „0:42“, gleich ob die Einheit Minuten oder Stunden ist (Beleg: `test/home.test.ts`, „Restzeit“)

#### Scenario: Meldung
- **WHEN** eine Meldung und zwei laufende Geräte zugleich anliegen
- **THEN** steht nur die Meldung über die ganze Breite (Beleg: `test/home.test.ts`, „Meldung verdrängt“)

### Requirement: Termine
Die Startseite SHALL Termine von heute und morgen zeigen, höchstens zwei je Tag, und beim Antippen eine Woche.

#### Scenario: Ganztägig und mehrtägig
- **WHEN** ein ganztägiger Termin gestern endete und ein mehrtägiger übermorgen endet
- **THEN** fehlt der erste und der zweite steht an beiden Tagen (Beleg: `test/home.test.ts`, „Termine je Tag“)

### Requirement: Raumkasten
Der Raumkasten SHALL den aktuellen Raum mit höchstens vier Knöpfen an festen Plätzen zeigen.

#### Scenario: Raumwechsel
- **WHEN** der Raumsensor wechselt
- **THEN** zeigt der Kasten den neuen Raum (Beleg: `tools/browser.py`, „Raumkasten folgt dem Raum“)

#### Scenario: Folgenreiches Schalten
- **WHEN** ein Knopf mit `confirm: "always"` einmal angetippt wird
- **THEN** wird nichts geschaltet, erst der zweite Tipp schaltet (Beleg: `tools/browser.py`, „Arbeit: erst scharf“)

#### Scenario: Freier Tag
- **WHEN** Wochenende ist oder einer der genannten Kalender läuft
- **THEN** bleibt der Platz des Knopfs leer, außer er ist an (Beleg: `test/home.test.ts`, „Arbeitstag“)

### Requirement: Kameras
Die Startseite SHALL Standbilder ohne Beschriftung zeigen und sie nur erneuern, solange die Seite sichtbar und kein Pop-up offen ist.

#### Scenario: Pop-up offen
- **WHEN** ein Pop-up offen ist
- **THEN** lädt keine Kamera ein neues Bild (Beleg: `tools/browser.py`, „Kameras ruhen“)

### Requirement: Leiste
Die Leiste SHALL den Blitz rot bei Netzbezug und grün bei Einspeisung zeigen und nur beim Wechsel neu zeichnen.

#### Scenario: Werte ohne Wechsel
- **WHEN** 500 verschiedene Bezugswerte eintreffen
- **THEN** zeichnet die Leiste nicht neu (Beleg: `tools/browser.py`, „Netzwerte ohne Wechsel“)
