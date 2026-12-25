# seiten Specification

## Purpose

Die Pop-up-Seiten hinter der Leiste und „Mehr“: Energie, Einkauf, Karte, Batterien, System und Agent.


## Requirements

### Requirement: Energie
Die Energieseite SHALL Netz, eingestellte Werte, die größten Verbraucher ab 50 W und Summen für heute, morgen, Monat und Jahr zeigen, ohne Beträge.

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
Die Batterieseite SHALL Batterien unter 50 % zeigen, die schwächste zuerst, die übrigen erst auf Knopfdruck, und Texte wie „medium“ als Prozent.

#### Scenario: Wechsel eintragen
- **WHEN** „Batterie gewechselt“ zweimal angetippt wird
- **THEN** trägt Battery Notes den Wechsel ein, nach einem Tipp nicht (Beleg: `tools/browser.py`, „gewechselt“)

#### Scenario: Zahl an der Kachel
- **WHEN** Batterien unter 40 % liegen
- **THEN** zeigt die Kachel „Batterien“ in „Mehr“ ihre Anzahl, gelb, und rot, sobald eine unter 20 % liegt (Beleg: `tools/browser.py`, „Blase“)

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

### Requirement: Karte
Die Karte SHALL das Pop-up in der Höhe füllen und je Gerät einen Knopf haben, der es samt Spur ein- und ausblendet. Die Auswahl SHALL auf dem Telefon gemerkt bleiben.

#### Scenario: Ausblenden
- **WHEN** ein Gerät ausgeblendet wird
- **THEN** verschwindet es, ohne dass die Karte neu aufgebaut wird (Beleg: `tools/browser.py`, „Karte nicht neu gebaut“)
