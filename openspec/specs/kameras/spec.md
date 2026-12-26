# kameras Specification

## Purpose

Die Kameraseite mit Livebild und Aufnahmen aus Frigate und der Punkt für ungesehene Alarme auf der Startseite.

## Requirements

### Requirement: Kameraseite
Die Kameraseite am Telefon SHALL genau ein Bild zeigen, live oder eine Aufnahme, und darunter die Alarme der gezeigten Kamera an diesem Tag.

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

### Requirement: Bühne mit Zeitleiste
Die Kameraseite am Desktop SHALL ein großes Bild zeigen, darin eine Zeitleiste des gewählten Tages mit den aufgenommenen Abschnitten und den Alarmen, darunter alle Kameras und die Alarme der gezeigten. Läuft eine Aufnahme, SHALL das Livebild derselben Kamera klein im Bild bleiben.

#### Scenario: Alarm in der Nähe
- **WHEN** die Zeitleiste höchstens acht Minuten neben einem Alarm losgelassen wird
- **THEN** spielt dieser Alarm (Beleg: `tools/browser.py`, „Zeitleiste rastet ein“)

#### Scenario: Stelle ohne Aufnahme
- **WHEN** die Zeitleiste an einer Stelle ohne Aufnahme losgelassen wird
- **THEN** spielt der nächste aufgenommene Abschnitt danach (Beleg: `test/frigate.test.ts`, „nächster Abschnitt“)

#### Scenario: Zurück zu live
- **WHEN** das kleine Livebild angeklickt wird
- **THEN** läuft wieder das Livebild groß (Beleg: `tools/browser.py`, „klein auf groß“)

### Requirement: Nah heran und Vollbild
Das große Bild am Desktop SHALL sich mit Mausrad und Knöpfen bis zum Achtfachen vergrößern und mit der Maus verschieben lassen, live und bei Aufnahmen. Ein Knopf SHALL es samt Zeitleiste als Vollbild zeigen.

#### Scenario: Mausrad
- **WHEN** über dem Bild nach oben gerollt wird
- **THEN** wird es an der Stelle des Zeigers größer (Beleg: `tools/browser.py`, „an der Stelle des Zeigers“; `test/view.test.ts`)

#### Scenario: Seite rollen
- **WHEN** beim ganzen Bild nach unten gerollt wird
- **THEN** rollt die Seite (Beleg: `tools/browser.py`, „Rad nach unten rollt beim ganzen Bild die Seite“)

#### Scenario: Verschieben
- **WHEN** eine vergrößerte Aufnahme gezogen wird
- **THEN** wandert der Ausschnitt, und die Aufnahme läuft weiter (Beleg: `tools/browser.py`, „Ziehen hält die Aufnahme nicht an“)

#### Scenario: Andere Kamera
- **WHEN** die Kamera gewechselt wird
- **THEN** ist wieder das ganze Bild zu sehen (Beleg: `tools/browser.py`, „andere Kamera: ganzes Bild“)

### Requirement: Beschreibung eines Alarms
Die Kameraseite am Desktop SHALL den Titel nennen, den Frigate zu einem Alarm kennt, sonst Art und erkannten Namen.

#### Scenario: Ohne Titel
- **WHEN** ein Alarm keinen Titel hat und eine Person mit Namen erkannt ist
- **THEN** steht dort „Person“ und der Name (Beleg: `test/frigate.test.ts`, „Titel“)

#### Scenario: Ausführliche Beschreibung
- **WHEN** ein Alarm gezeigt wird, zu dem Frigate einen Absatz geschrieben hat
- **THEN** steht er unter dem Bild, mit einem Hinweis in Gelb, wenn Frigate etwas auffällig fand (Beleg: `tools/browser.py`, „Beschreibung zum Alarm“; `test/frigate.test.ts`, „Einschätzung aus Frigate“)

### Requirement: Aufnahme in jedem Browser
Eine Aufnahme SHALL als Video abspielen, auch wenn der Browser das Format für Livestreams nicht kennt.

#### Scenario: Browser ohne HLS
- **WHEN** der Browser kein HLS abspielt
- **THEN** lädt die Seite dieselbe Aufnahme als MP4 (Beleg: `test/frigate.test.ts`, „Adresse der Aufnahme“)

### Requirement: Live bei Bewegung
Hat eine Kamera einen Melder unter `motion`, SHALL ihr Bild auf der Startseite live laufen, solange er Bewegung meldet, und eine halbe Minute danach. Ohne Melder SHALL es ein Standbild bleiben.

#### Scenario: Bewegung
- **WHEN** der Melder der ersten Kamera auslöst
- **THEN** läuft nur diese Kamera live (Beleg: `tools/browser.py`, „live bei Bewegung“)
