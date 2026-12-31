# startseite Specification

## Purpose

Was man auf einen Blick braucht: Laufendes, Termine, der aktuelle Raum, Kameras, Räume, Leiste.


## Requirements

### Requirement: Laufbalken
Die Startseite SHALL fest über der Leiste zeigen, was gerade läuft, auch beim Scrollen, und den Platz frei halten, wenn nichts läuft.

#### Scenario: Andere App
- **WHEN** ein Eintrag mit `url` läuft und angetippt wird
- **THEN** öffnet sich diese Adresse außerhalb des Dashboards, etwa die App des Druckers (Beleg: `tools/browser.py`, „Druck öffnet die App“)

#### Scenario: Nichts läuft
- **WHEN** kein Eintrag läuft
- **THEN** ist die Zeile leer und die Räume stehen an derselben Stelle wie sonst (Beleg: `tools/browser.py`, „Zeile leer, nichts springt“)

#### Scenario: Eigene Farbe
- **WHEN** ein Eintrag seine Farbe als `#rrggbb` nennt
- **THEN** haben Symbol und Füllung diese Farbe, damit sie zu anderen Anzeigen passt (Beleg: `tools/browser.py`, „Laufbalken in der eigenen Farbe“)

#### Scenario: Phase
- **WHEN** ein laufendes Gerät in `phase` sagt, was es gerade tut
- **THEN** steht das im Laufbalken unter dem Namen und auf der Raumseite in der Zeile des Geräts; in der Kachel eines Raums nur, wenn `room` ihn nennt, anstelle der Feuchte; ein leeres Wort in `labels` blendet es aus (Beleg: `tools/browser.py`, „Phase im Laufbalken“, „Phase nicht in der Raumkachel“, „Phase in der Raumkachel, wenn room sie nennt“, „leeres Wort“, „Phase in der Gerätezeile“, „lange Phase“; `test/home.test.ts`, „Phase“)
- **AND** auf der Raumkarte am Desktop steht sie dann am rechten Rand, vor einem Knopf im Kopf der Karte, zu lang wird sie gekürzt (Beleg: `tools/browser.py`, „Phase am rechten Rand“)

#### Scenario: Zustand mit Zusätzen
- **WHEN** `states` den Eintrag `*On Battery*` hat und die USV „On Battery, Battery Discharging“ meldet
- **THEN** steht sie im Laufbalken, bei „Online, Battery Charging“ nicht (Beleg: `test/home.test.ts`, „Platzhalter im Zustand“)

#### Scenario: Nur von Hand Eingeschaltetes
- **WHEN** ein Eintrag `by_hand` hat und eine Automation das Gerät wegen eines Zustands oder Ereignisses einschaltet, etwa ein Frostschutz
- **THEN** steht es nicht im Laufbalken, nach einem Tipp in Home Assistant oder der Taste am Gerät schon; Auslöser nach Uhrzeit oder beim Start vermerkt Home Assistant nicht, dann erscheint es ebenfalls (Beleg: `test/home.test.ts`, „by_hand“)

#### Scenario: Restzeit
- **WHEN** ein Gerät mit 42 Minuten Rest läuft
- **THEN** steht dort „0:42“, gleich ob die Einheit Minuten oder Stunden ist (Beleg: `test/home.test.ts`, „Restzeit“)

#### Scenario: Kein Ende bekannt
- **WHEN** ein Eintrag mit `count_up` läuft und weder Restzeit noch Ende nennt, etwa eine Mikrowelle an einer Messsteckdose
- **THEN** steht dort „seit 40 s“ oder „seit 12 min“ und zählt weiter, der Balken bleibt leer und der Eintrag hinter allen mit Restzeit; ohne `count_up` steht dort keine Zeit (Beleg: `tools/browser.py`, „zählt hoch“; `test/home.test.ts`, „zählt hoch“)

#### Scenario: Ende am Gerät selbst
- **WHEN** `until` nichts nennt, das Gerät aber ein eigenes Ende in `ends_at` hat
- **THEN** kommen Restzeit, Füllung und Reihenfolge von dort (Beleg: `test/home.test.ts`, „eigenes Ende“)

#### Scenario: Fortschritt ohne eigene Prozentangabe
- **WHEN** ein Timer von 20 Minuten seit 15 Minuten läuft
- **THEN** ist der Eintrag zu 75 % in seiner Farbe gefüllt; ohne bekanntes Ende bleibt er leer (Beleg: `test/home.test.ts`, „Laufbalken füllt sich“)

#### Scenario: Mehr läuft, als Platz hat
- **WHEN** vier Geräte laufen, eines davon ohne bekannte Restzeit
- **THEN** stehen die drei mit der kürzesten Restzeit da, die kürzeste zuerst; eine Warnung (`color: warn`) stünde noch davor (Beleg: `test/home.test.ts`, „kürzeste Restzeit zuerst“)

#### Scenario: Timer beenden
- **WHEN** ein Timer mit `press` klingelt oder einer mit `cancel` noch läuft
- **THEN** beendet ihn ein Tipp, solange er klingelt; läuft er noch, macht der erste Tipp nur scharf und erst der zweite bricht ihn ab (Beleg: `tools/browser.py`, „Timer klingelt“ und „Timer läuft“)

#### Scenario: Timer von außen beenden
- **WHEN** das Dashboard mit `#press/<Taste>` geöffnet wird, etwa aus einer Live Activity
- **THEN** wird die Taste einmal gedrückt und der Zusatz verschwindet aus der Adresse, aber nur, wenn sie im Laufbalken als `press` steht (Beleg: `tools/browser.py`, „Verweis“)

#### Scenario: Meldung
- **WHEN** eine Meldung und zwei laufende Geräte zugleich anliegen
- **THEN** steht nur die Meldung über die ganze Breite (Beleg: `test/home.test.ts`, „Meldung verdrängt“)

### Requirement: Termine
Die Startseite SHALL Termine von heute und morgen in je einer Zeile zeigen, höchstens zwei je Tag (änderbar mit `limits`), und beim Antippen eine Woche oder so viele Tage, wie `calendar_days` nennt. Zuerst SHALL Termine mit Uhrzeit stehen, danach ganztägige in der Reihenfolge der Kalender. Von Kalendern mit `work` SHALL nur der nächste Termin vorn stehen, weitere hinter allem anderen. Abgehakte Termine (Titel beginnt mit ✅) SHALL grau mit Haken ganz hinten stehen.

#### Scenario: Freier Tag
- **WHEN** ein Kalender mit `off` einen ganztägigen Termin hat
- **THEN** fehlen an diesem Tag die Termine der Kalender mit `work`. In der Woche fehlen sie auch, ein nur teils freier mehrtägiger bleibt dort stehen (Beleg: `test/home.test.ts`, „Termine am Telefon“ und „Laden“)

#### Scenario: Urlaub
- **WHEN** ein Kalender mit `today: false` heute und morgen einen Termin hat
- **THEN** steht er nur bei morgen (Beleg: `test/home.test.ts`, „Termine am Telefon“)

#### Scenario: Abgehakt
- **WHEN** der Titel eines Termins mit ✅ beginnt
- **THEN** steht er grau mit Haken hinter allen anderen des Tages, und der nächste offene Arbeitstermin bleibt vorn (Beleg: `test/home.test.ts`, „Abgehaktes“)

#### Scenario: Zu wenig Platz
- **WHEN** ein langer und ein kurzer Titel in einer Zeile stehen
- **THEN** wird nur der lange gekürzt (Beleg: `tools/browser.py`, „kurze Titel bleiben ganz“)

#### Scenario: Ganztägig und mehrtägig
- **WHEN** ein ganztägiger Termin gestern endete und ein mehrtägiger übermorgen endet
- **THEN** fehlt der erste und der zweite steht an beiden Tagen (Beleg: `test/home.test.ts`, „Termine je Tag“)

### Requirement: Raumkasten
Der Raumkasten SHALL den aktuellen Raum mit höchstens vier Knöpfen an festen Plätzen zeigen.

#### Scenario: Messwert nur im Winter
- **WHEN** ein Platz einen Sensor mit `months: [10, 3]` und `high` hat
- **THEN** steht dort von Oktober bis Ende März sein Wert, ab `high` in seiner Farbe, sonst bleibt der Platz leer (Beleg: `test/home.test.ts`, „Monate“; `tools/browser.py`, „Messwert im Raumkasten“)

#### Scenario: Raumwechsel
- **WHEN** der Raumsensor wechselt
- **THEN** zeigt der Kasten den neuen Raum (Beleg: `tools/browser.py`, „Raumkasten folgt dem Raum“)

#### Scenario: Folgenreiches Schalten
- **WHEN** ein Knopf mit `confirm: "always"` einmal angetippt wird
- **THEN** wird nichts geschaltet, erst der zweite Tipp schaltet (Beleg: `tools/browser.py`, „Arbeit: erst scharf“)

#### Scenario: Freier Tag
- **WHEN** Wochenende ist oder einer der genannten Kalender läuft
- **THEN** bleibt der Platz des Knopfs leer, außer er ist an, auch wenn die Seite über Mitternacht offen war (Beleg: `test/home.test.ts`, „Arbeitstag“; `tools/browser.py`, „Samstag“)

### Requirement: Kameras
Die Startseite SHALL Standbilder ohne Beschriftung zeigen und sie nur erneuern, solange die Seite sichtbar und kein Pop-up offen ist. Die Bilder SHALL sie nicht auf der Platte zwischenspeichern und höchstens 480 px hoch anfordern, am Desktop 720. Steht für eine Kamera ein Melder in `motion`, SHALL sie bei Bewegung live laufen, aber nie in einem verdeckten Tab.

#### Scenario: Pop-up offen
- **WHEN** ein Pop-up offen ist
- **THEN** lädt keine Kamera ein neues Bild (Beleg: `tools/browser.py`, „Kameras ruhen“)

#### Scenario: Ein ganzer Tag offen
- **WHEN** die Startseite den Tag über offen steht
- **THEN** kommt jedes Bild am Zwischenspeicher vorbei und in dieser Größe (Beleg: `tools/browser.py`, „Kamerabilder am Zwischenspeicher vorbei“)

#### Scenario: Bewegung bei verdecktem Tab
- **WHEN** der Melder anspringt, während ein anderer Tab vorn liegt
- **THEN** startet das Livebild erst, wenn die Seite wieder zu sehen ist (Beleg: `tools/browser.py`, „verdeckter Tab“)

### Requirement: Leiste
Die Leiste SHALL den Blitz rot bei Netzbezug und grün bei Einspeisung zeigen und nur beim Wechsel neu zeichnen.

#### Scenario: Werte ohne Wechsel
- **WHEN** 500 verschiedene Bezugswerte eintreffen
- **THEN** zeichnet die Leiste nicht neu (Beleg: `tools/browser.py`, „Netzwerte ohne Wechsel“)
