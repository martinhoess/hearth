# raum Specification

## Purpose

Raumkachel, Raum-Pop-up und Geräteseite, gebaut aus dem Bereich in Home Assistant.

## Requirements

### Requirement: Raum aus Home Assistant
Ein Raum SHALL Name, Symbol, Temperatur und Feuchte aus dem Bereich und Licht und Geräte aus dem Label übernehmen, wenn nichts anderes eingestellt ist. Versteckte Entitäten SHALL er weglassen. Geräte aus dem Label SHALL er in der Reihenfolge von `options` zeigen, den Rest danach nach Name. Sensoren mit dem Label SHALL er nur auf der Raumseite als Messwert zeigen, nie als Knopf.

#### Scenario: Nur der Bereich ist angegeben
- **WHEN** ein Raum nur mit seinem Bereich eingestellt ist
- **THEN** erscheinen das Licht und die Geräte mit dem Label, versteckte nicht (Beleg: `test/ha.test.ts`, „Raum baut sich aus dem Label“)

#### Scenario: Kalter Raum
- **WHEN** es unter 16 °C kalt ist und `limits` nichts anderes nennt
- **THEN** sind Temperatur und Verlauf blau, über 24 °C orange, dazwischen hell (Beleg: `tools/browser.py`, „Kurve und Wert“)

#### Scenario: Pflanzensensor
- **WHEN** ein Sensor mit Prozentwert das Label trägt und unter seiner Grenze `low` liegt
- **THEN** steht er auf der Raumseite unter seiner Gruppe mit Balken und Warnfarbe (Beleg: `tools/browser.py`, „Messwert auf der Raumseite“)

### Requirement: Geräteseite nach Fähigkeit
Die Geräteseite SHALL einen Ring für die wichtigste Größe des Geräts zeigen: Stärke beim Ventilator, Solltemperatur beim Heizen, Laufzeit bei einem Schalter mit run_timer. Die Mitte SHALL schalten. Darunter SHALL sie nur Bedienelemente zeigen, die das Gerät meldet, und den Timer nur bei einem Eintrag von run_timer. Luftstrom, Schwenken und Timer SHALL sie als Kacheln mit ihrem Stand zeigen: Bei zwei Möglichkeiten schaltet ein Tipp um, sonst klappt er die Auswahl darunter auf, höchstens eine zugleich. Am Desktop SHALL die Bedienung neben dem Ring stehen. Hängen an einem Gerät mehrere Schalter, SHALL der Timer nur bei dem stehen, zu dem run_timer ihn zählt.

#### Scenario: Auswahl aufklappen
- **WHEN** „Schwenken“ offen ist und jemand „Timer“ antippt
- **THEN** stehen dort nur noch die Zeiten, und ein zweiter Tipp klappt sie zu (Beleg: `tools/browser.py`, „eine Auswahl zur Zeit“ und „Kachel klappt wieder zu“)

#### Scenario: Messwerte
- **WHEN** die Zahl der Kacheln ungerade ist
- **THEN** füllen Temperatur, Feuchte und Leistung den freien Platz, sonst stehen sie klein darunter (Beleg: `tools/browser.py`, „Messwerte füllen die Lücke“ und „Messwerte als Zeile“)

#### Scenario: Gleiche Höhe
- **WHEN** Modusleiste, Regler, Kacheln und die Auswahl fürs Schwenken untereinander stehen
- **THEN** sind sie gleich hoch, wie die Räume auf der Startseite (Beleg: `tools/browser.py`, „alle Zeilen gleich hoch“ und „Regler so hoch wie die Kacheln“)

#### Scenario: Neben dem Ring
- **WHEN** die Geräteseite am Desktop geöffnet wird
- **THEN** steht die Bedienung rechts vom Ring (Beleg: `tools/browser.py`, „Bedienung neben dem Ring“)

#### Scenario: Ring ziehen
- **WHEN** der Ring gezogen wird
- **THEN** folgt die Anzeige sofort, geschaltet wird einmal beim Loslassen (Beleg: `tools/browser.py`, „Ring schaltet einmal“)

#### Scenario: Scrollen auf dem Ring
- **WHEN** ein Finger neben dem Knopf ansetzt und scrollt oder weit vom Ring entfernt loslässt
- **THEN** ändert sich nichts, ein Tipp auf den Ring stellt dagegen den Wert (Beleg: `tools/browser.py`, „Finger neben dem Knopf“, „vom Ring weggezogen“)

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

#### Scenario: Timer gesetzt
- **WHEN** jemand auf der Geräteseite des Ventilators die Kachel „Timer“ und dort 30 min antippt
- **THEN** bleibt die Seite offen und die Kachel zeigt „aus um …“ (Beleg: `tools/browser.py`, „Timer gesetzt, Seite bleibt offen“)

#### Scenario: Zwei Schalter an einem Gerät
- **WHEN** nur einer von zwei Schaltern eines Geräts einen Eintrag in run_timer hat
- **THEN** zeigt der andere keinen Timer (Beleg: `test/ha.test.ts`, „Zwei Schalter an einem Gerät“)

#### Scenario: Lüfter heizt
- **WHEN** ein Lüfter mit Heizung heizt und jemand am Ring die Solltemperatur einstellt
- **THEN** bleibt der neue Wert stehen, bis das Gerät antwortet (Beleg: `tools/browser.py`, „Solltemperatur bleibt stehen“)

#### Scenario: Luftstrom
- **WHEN** die Heizung eines Lüfters mehrere `fan_modes` hat, etwa direkt und indirekt
- **THEN** zeigt die Seite des Lüfters den eingestellten und schaltet um, auch ohne Heizen (Beleg: `tools/browser.py`, „Luftstrom“)

#### Scenario: Heizung ohne Timer
- **WHEN** eine Heizung ohne run_timer geöffnet wird
- **THEN** zeigt die Seite Solltemperatur und Modi, aber keinen Timer (Beleg: `tools/browser.py`, „Heizung ohne Timer“)

#### Scenario: Tastatur und Vorlesen
- **WHEN** der Ring den Fokus hat und eine Pfeiltaste gedrückt wird
- **THEN** ändert sich der Wert um einen Schritt, und das Gerät wird einmal geschaltet (Beleg: `tools/browser.py`, „Ring mit Tastatur“)

### Requirement: Unbekannte Steckdosen
Ein Schalter ohne Eintrag in `options` SHALL sich erst beim zweiten Tipp ausschalten lassen.

#### Scenario: Label selbst gesetzt
- **WHEN** ein Schalter nur das Label trägt und an ist
- **THEN** macht der erste Tipp nur scharf, einschalten geht mit einem (Beleg: `tools/browser.py`, „ohne Eintrag“)

### Requirement: Langer Druck
Ein langer Druck SHALL die Geräteseite öffnen, und sie SHALL beim Loslassen offen bleiben.

#### Scenario: Finger über dem Hintergrund
- **WHEN** der Finger nach dem Öffnen losgelassen wird
- **THEN** bleibt die Seite offen, und nichts darunter schaltet (Beleg: `tools/browser.py`, „Loslassen“)

### Requirement: Nicht erreichbare Geräte
Ein nicht erreichbares Gerät SHALL gesperrt und als solches beschriftet sein.

#### Scenario: Licht am Wandschalter aus
- **WHEN** das Licht eines Raums `unavailable` meldet
- **THEN** ist die Lampe gesperrt (Beleg: `tools/browser.py`, „WC-Licht am Wandschalter“)
