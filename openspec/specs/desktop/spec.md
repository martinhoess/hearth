# desktop Specification

## Purpose

Die Seite für den Schreibtisch: alles Wichtige ohne Scrollen auf einem großen Monitor und im halben Fenster, bedienbar mit der Maus.

## Requirements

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

### Requirement: Feste Plätze
Die Teile der Seite SHALL in jeder Fensterbreite ab 1100 Pixel in derselben Reihenfolge und Anordnung stehen und nur ihre Größe ändern.

#### Scenario: Halbes Fenster
- **WHEN** das Fenster von 1840 auf 1200 Pixel schmaler wird
- **THEN** stehen alle Karten in derselben Zeile und Spalte wie vorher (Beleg: `tools/browser.py`, „Plätze bleiben“)

#### Scenario: Großer Monitor
- **WHEN** das Fenster breiter als 1840 Pixel ist
- **THEN** wächst die Seite höchstens auf das 1,25-Fache, die Leiste bleibt am linken Rand und der Inhalt steht mittig im Platz daneben (Beleg: `tools/browser.py`, „Leiste am linken Rand, Inhalt mittig daneben“)

### Requirement: Seitenleiste von Home Assistant
Die Seite am Desktop SHALL die Seitenleiste von Home Assistant ausblenden, solange sie gezeigt wird, und oben in der eigenen Leiste einen Knopf haben, der sie öffnet. Auf jeder anderen Seite und im Editor SHALL sie stehen wie vorher. Der Knopf SHALL Admins dieselbe Zahl zeigen wie „Einstellungen“ in der Seitenleiste: offene Reparaturen ohne ignorierte und Updates, die Home Assistant einspielen kann. Updates ohne Eintrag in der Registry zählen nicht mit.

#### Scenario: Home Assistant will etwas
- **WHEN** eine Reparatur dazukommt, etwa ein nötiger Neustart, oder ein Update bereitsteht
- **THEN** steigt die Zahl am Menüknopf ohne Neuladen (Beleg: `tools/browser.py`, „neue Reparatur kommt an“ und „Menüknopf zählt Updates“)

#### Scenario: Ohne Adminrechte
- **WHEN** jemand ohne Adminrechte die Seite öffnet und ein Update bereitsteht
- **THEN** steht keine Zahl am Knopf (Beleg: `tools/browser.py`, „ohne Adminrechte auch keine Updates“)

#### Scenario: Nichts offen
- **WHEN** alles erledigt, ignoriert oder übersprungen ist, auch nach einem Neustart von Home Assistant
- **THEN** steht keine Zahl am Knopf (Beleg: `tools/browser.py`, „nach einem Neustart neu gezählt“ und „nichts offen: keine Zahl“)

#### Scenario: Andere Seite
- **WHEN** jemand von „Desktop“ aus eine andere Seite von Home Assistant öffnet
- **THEN** steht die Seitenleiste dort wieder (Beleg: `tools/browser.py`, „Seitenleiste von HA ist zurück“)

#### Scenario: Im Editor
- **WHEN** die Karte im Editor von Home Assistant gezeigt wird
- **THEN** bleibt die Seitenleiste stehen (Beleg: `tools/browser.py`, „im Editor bleibt sie“)

#### Scenario: Bearbeiten bleibt erreichbar
- **WHEN** das Dashboard mit `?disable_km` geöffnet wird
- **THEN** bleiben Seitenleiste und Stift von Home Assistant stehen (Beleg: `tools/browser.py`, „mit ?disable_km bleibt sie“)

### Requirement: Suche mit der Tastatur
Strg+P (am Mac Cmd+P) SHALL am Desktop eine eigene Suche öffnen, die Räume, Seiten und alle sichtbaren Entitäten findet. Ein „>“ am Anfang SHALL stattdessen Aktionen suchen: Seiten von Home Assistant, Einstellungen, neu laden, neu starten. Strg+Umschalt+P SHALL gleich mit „>“ beginnen.

#### Scenario: Gerät öffnen
- **WHEN** jemand Strg+P drückt, Name und Raum tippt und Enter drückt
- **THEN** öffnet sich die Geräteseite (Beleg: `tools/browser.py`, „Enter öffnet die Geräteseite“)

#### Scenario: Ohne Suchtext
- **WHEN** die Suche leer ist
- **THEN** stehen das zuletzt Geöffnete, danach die eigenen Geräte und Räume da (Beleg: `tools/browser.py`, „zuletzt Geöffnetes steht vorn“; `test/find.test.ts`)

#### Scenario: Neu starten
- **WHEN** jemand „Home Assistant neu starten“ wählt
- **THEN** passiert das erst nach einem zweiten Enter (Beleg: `tools/browser.py`, „Neustart: erst scharf“)

#### Scenario: Ohne Adminrechte
- **WHEN** jemand ohne Adminrechte „>“ tippt
- **THEN** stehen dort nur Seiten, die er öffnen darf (Beleg: `tools/browser.py`, „ohne Adminrechte nur Seiten“)

#### Scenario: Tastenkürzel abgeschaltet
- **WHEN** die Tastenkürzel im Profil von Home Assistant aus sind
- **THEN** druckt Strg+P wie im Browser üblich (Beleg: `tools/browser.py`, „Tastenkürzel in HA aus“)

### Requirement: Raumkarte
Eine Raumkarte SHALL Licht, Temperatur und Feuchte wie die Raumkachel zeigen und darunter bis zu fünf Geräte in einer Reihe. Reicht die Breite nicht für die Namen, SHALL sie bei mehr als drei Geräten nur die Symbole zeigen und den Namen beim Zeigen mit der Maus.

#### Scenario: Fünf Geräte im halben Fenster
- **WHEN** eine Karte mit fünf Geräten schmaler als 380 Pixel ist
- **THEN** stehen alle fünf in einer Reihe ohne Namen, und jeder Knopf nennt seinen Namen als Tooltip (Beleg: `tools/browser.py`, „fünf Knöpfe“)

#### Scenario: Zweiter Tipp
- **WHEN** ein Gerät mit `confirm: "off"` in der Karte ausgeschaltet wird
- **THEN** braucht es zwei Klicks wie überall (Beleg: `tools/browser.py`, „Desktop: erst scharf“)

### Requirement: Leiste neben dem Pop-up
Die Leiste SHALL bei offenem Pop-up bedienbar bleiben. Ein anderer Eintrag SHALL den Inhalt ersetzen, derselbe SHALL das Pop-up schließen.

#### Scenario: Wechsel
- **WHEN** bei offenem Einkauf der Agent angeklickt wird
- **THEN** steht dort der Agent ohne „Zurück“, und Schließen leert die Adresse (Beleg: `tools/browser.py`, „Leiste wechselt“)

#### Scenario: Derselbe Eintrag
- **WHEN** der Eintrag des offenen Pop-ups angeklickt wird
- **THEN** schließt es (Beleg: `tools/browser.py`, „Leiste schließt“)

### Requirement: Termine in der Spalte
Die Spalte SHALL heute und die nächsten Tage mit Terminen zeigen, höchstens vier Tage mit je vier Terminen (änderbar mit `limits`), erst die mit Uhrzeit, dann ganztägige, abgehakte wie am Telefon grau am Schluss. Gibt es mehr, SHALL sie auswählen wie das Telefon und sagen, wie viele fehlen. Ein mehrtägiger Termin SHALL einmal mit seinem letzten Tag dastehen. Ein Klick SHALL zwei Wochen öffnen, `calendar_days` SHALL die Länge ändern. Termine der Kalender mit `work` SHALL an freien Tagen fehlen, wie am Telefon.

#### Scenario: Voller Arbeitstag
- **WHEN** auf morgen fünf Termine fallen
- **THEN** stehen vier da und „+1“, und die Seite scrollt nicht (Beleg: `tools/browser.py`, „voller Arbeitstag“ und „volle Spalte“)

#### Scenario: Mehrtägig
- **WHEN** ein Termin von Montag bis Donnerstag dauert
- **THEN** steht er am Montag mit „bis Do“ und dem Datum (Beleg: `test/home.test.ts`, „Tage mit Terminen“)
