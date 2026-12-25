## ADDED Requirements

### Requirement: Energie
Die Energieseite SHALL Netz, eingestellte Werte, die größten Verbraucher und Summen zeigen, ohne Beträge.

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
Die Batterieseite SHALL Batterien unter 100 % zeigen, die schwächste zuerst, und Texte wie „medium“ als geschätzte Prozent.

#### Scenario: Wechsel eintragen
- **WHEN** „Batterie gewechselt“ zweimal angetippt wird
- **THEN** trägt Battery Notes den Wechsel ein, nach einem Tipp nicht (Beleg: `tools/browser.py`, „gewechselt“)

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
