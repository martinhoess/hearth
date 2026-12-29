# seiten Specification

## Purpose

Die Pop-up-Seiten hinter der Leiste und „Mehr“: Energie, Einkauf, Timer, Karte, Batterien, System und Agent.

## Requirements

### Requirement: Energie
Die Energieseite SHALL Netz, eingestellte Werte, die größten Verbraucher (sechs ab 50 W, änderbar mit `limits`) und Summen für heute, morgen, Monat und Jahr zeigen, ohne Beträge.

#### Scenario: Einspeisung
- **WHEN** der Netzwert negativ ist
- **THEN** steht dort „Einspeisung“ mit positivem Wert (Beleg: `tools/browser.py`, „Einspeisung und Akku“)

#### Scenario: Nacht
- **WHEN** die Sonne untergegangen ist und der Zähler auf seinem letzten Wert stehen bleibt
- **THEN** zeigt die zweite Anlage 0 W (Beleg: `tools/browser.py`, „nachts steht das Dach auf 0“)

### Requirement: Alle Geräte
„Mehr“ SHALL alle schaltbaren Geräte mit dem Freigabe-Label und die Geräte der Räume zeigen, durchsuchbar nach Name und Raum, versteckte nicht.

#### Scenario: Suche
- **WHEN** ein Raumname eingegeben wird
- **THEN** erscheinen nur dessen Geräte, auch nach dem Zurückgehen aus einem Gerät (Beleg: `tools/browser.py`, „Suche“, „Zurück: Suche steht noch“)

### Requirement: Batterien
Die Batterieseite SHALL Batterien unter 50 % zeigen, die schwächste zuerst, die übrigen erst auf Knopfdruck, und Texte wie „medium“ als Prozent. Die Zahl an „Batterien“ SHALL auf Telefon und Desktop derselben Regel folgen. Die drei Schwellen SHALL sich mit `battery_levels` ändern lassen.

#### Scenario: Wechsel eintragen
- **WHEN** „Batterie gewechselt“ zweimal angetippt wird
- **THEN** trägt Battery Notes den Wechsel ein, nach einem Tipp nicht (Beleg: `tools/browser.py`, „gewechselt“)

#### Scenario: Zahl an der Kachel
- **WHEN** Batterien unter 40 % liegen
- **THEN** zeigt „Batterien“ unter „Mehr“ und in der Leiste am Desktop ihre Anzahl, gelb, und rot, sobald eine unter 20 % liegt (Beleg: `tools/browser.py`, „Blase“ und „Batterien in der Leiste“)

#### Scenario: Eigene Schwellen
- **WHEN** `battery_levels` für `weak` 30 nennt
- **THEN** zählt eine Batterie mit 35 % nirgends mehr als schwach (Beleg: `test/layout.test.ts`, „Schwellen“)

### Requirement: Ausfälle
Ein Gerät mit dem Label für wichtige Geräte SHALL als ausgefallen gelten, wenn keine seiner Entitäten mehr etwas meldet.

#### Scenario: Ein Wert fehlt
- **WHEN** nur eine von zwei Entitäten `unavailable` ist
- **THEN** gilt das Gerät als erreichbar (Beleg: `tools/browser.py`, „ein Wert weg ist noch kein Ausfall“)

### Requirement: Agent
Das Gespräch SHALL Antworten auch dann zeigen, wenn das Pop-up zwischendurch zu war, und Fehler in Worten melden.

#### Scenario: Zu und wieder auf
- **WHEN** das Pop-up während einer Frage geschlossen und neu geöffnet wird
- **THEN** erscheint die Antwort dort (Beleg: `tools/browser.py`, „zu und auf, Antwort kommt an“)

### Requirement: Einkauf
Die Einkaufsseite SHALL die eingestellte Liste von Home Assistant zeigen, mit der Eingabe am unteren Rand an derselben Stelle wie beim Agenten.

#### Scenario: Abhaken und löschen
- **WHEN** ein Eintrag angetippt wird
- **THEN** steht er unter „Erledigt“ und lässt sich zurückholen, gelöscht wird erst nach zwei Tipps (Beleg: `tools/browser.py`, „abgehakt“, „löschen: erst scharf“)

#### Scenario: Abgelehnter Eintrag
- **WHEN** Home Assistant einen Eintrag nicht annimmt
- **THEN** bleibt er als „nicht gespeichert“ stehen, auch nach dem Schließen (Beleg: `tools/browser.py`, „abgelehnt, auch nach dem Schließen“)

#### Scenario: Lange im Hintergrund
- **WHEN** Home Assistant die Seite aus- und wieder einhängt
- **THEN** zeigt die Liste weiter jede Änderung (Beleg: `tools/browser.py`, „wieder eingehängt, Liste lebt“)

### Requirement: Timer
Die Timerseite SHALL Timer von einer Minute bis 23:59 h auf die Minute genau in einer `timer_list` starten und alle laufenden mit Restzeit zeigen. Von mehreren eingestellten Listen SHALL sie die erste erreichbare benutzen. Ohne Einstellung gibt es keine Kachel, am Desktop steht sie nicht unter „Geräte“.

#### Scenario: Dauer stellen
- **WHEN** der Regler gezogen oder die Minuten eingetippt werden und „Start“ angetippt wird
- **THEN** startet genau ein Timer mit der Dauer, die dort steht, auch bei doppeltem Tipp (Beleg: `tools/browser.py`, „Start nimmt die eingetippte Dauer“, „Regler stellt“, „doppelter Tipp stellt nur einen“)

#### Scenario: Abbrechen
- **WHEN** ein laufender Timer zweimal angetippt wird
- **THEN** endet genau dieser, nach einem Tipp noch keiner (Beleg: `tools/browser.py`, „zweiter Tipp bricht genau diesen ab“)

#### Scenario: Liste fällt aus
- **WHEN** die benutzte Liste nicht erreichbar ist
- **THEN** springt die nächste ein, und ohne erreichbare Liste ist „Start“ gesperrt und der Grund steht da (Beleg: `tools/browser.py`, „die andere Liste springt ein“, „kein Gerät da“)

#### Scenario: Home Assistant startet neu
- **WHEN** die Verbindung wieder steht, die Liste aber noch fehlt
- **THEN** versucht es die Seite von selbst weiter, bis die Timer wieder dastehen (Beleg: `tools/browser.py`, „kommt von selbst wieder“)

### Requirement: Karte
Die Karte SHALL das Pop-up in der Höhe füllen und je Gerät einen Knopf haben, der es samt Spur ein- und ausblendet. Die Auswahl SHALL auf dem Telefon gemerkt bleiben.

#### Scenario: Ausblenden
- **WHEN** ein Gerät ausgeblendet wird
- **THEN** verschwindet es, ohne dass die Karte neu aufgebaut wird (Beleg: `tools/browser.py`, „Karte nicht neu gebaut“)
