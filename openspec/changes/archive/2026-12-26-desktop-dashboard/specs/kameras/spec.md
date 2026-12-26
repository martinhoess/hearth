# Spec Delta

## ADDED Requirements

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

### Requirement: Beschreibung eines Alarms
Die Kameraseite am Desktop SHALL den Titel nennen, den Frigate zu einem Alarm kennt, sonst Art und erkannten Namen.

#### Scenario: Ohne Titel
- **WHEN** ein Alarm keinen Titel hat und eine Person mit Namen erkannt ist
- **THEN** steht dort „Person“ und der Name (Beleg: `test/frigate.test.ts`, „Titel“)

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
