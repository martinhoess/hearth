# Spec Delta

## MODIFIED Requirements

### Requirement: Geräteseite nach Fähigkeit
Die Geräteseite SHALL einen Ring für die wichtigste Größe des Geräts zeigen: Stärke beim Ventilator, Solltemperatur beim Heizen, Laufzeit bei einem Schalter mit run_timer. Die Mitte SHALL schalten. Darunter SHALL sie nur Bedienelemente zeigen, die das Gerät meldet, und den Timer nur bei einem Eintrag von run_timer.

#### Scenario: Ring ziehen
- **WHEN** der Ring gezogen wird
- **THEN** folgt die Anzeige sofort, geschaltet wird einmal beim Loslassen (Beleg: `tools/browser.py`, „Ring schaltet einmal“)

#### Scenario: Laufzeit wählen
- **WHEN** ein ausgeschalteter Schalter mit run_timer geöffnet wird
- **THEN** steht der Ring auf seiner Standardlaufzeit, und die Mitte schaltet ihn für die eingestellte Zeit ein (Beleg: `tools/browser.py`, „Laufzeit“)

#### Scenario: Folgenreiches Schalten
- **WHEN** ein Gerät mit `confirm: "always"` geöffnet wird
- **THEN** braucht die Mitte zwei Tipps, auch zum Einschalten, und es gibt kein „Jetzt an, aus nach“ (Beleg: `tools/browser.py`, „Mitte: erst scharf“)

#### Scenario: Schalter ohne feste Laufzeit
- **WHEN** die Standardlaufzeit eines Schalters 0 ist
- **THEN** schaltet die Mitte ihn ohne Ende ein und der Ring fehlt, solange er aus ist (Beleg: `tools/browser.py`, „ohne feste Laufzeit“)

#### Scenario: Schalter mit eigener Laufzeit
- **WHEN** ein eingeschalteter Schalter sein Ende im Attribut `ends_at` nennt
- **THEN** steht unter seinem Namen „aus um …“ (Beleg: `tools/browser.py`, „Schalter nennt sein Ende selbst“)

#### Scenario: Ventilator ohne Stufen
- **WHEN** ein Ventilator nur an und aus kann
- **THEN** zeigt die Seite weder Regler noch Prozentwert (Beleg: `tools/browser.py`, „Ventilator ohne Stufen“)

#### Scenario: Heizung ohne Timer
- **WHEN** eine Heizung ohne run_timer geöffnet wird
- **THEN** zeigt die Seite Solltemperatur und Modi, aber keinen Timer (Beleg: `tools/browser.py`, „Heizung ohne Timer“)

#### Scenario: Tastatur und Vorlesen
- **WHEN** der Ring den Fokus hat und eine Pfeiltaste gedrückt wird
- **THEN** ändert sich der Wert um einen Schritt, und das Gerät wird einmal geschaltet (Beleg: `tools/browser.py`, „Ring mit Tastatur“)
