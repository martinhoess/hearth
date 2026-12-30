# basis Specification

## Purpose

Grundlage aller Karten: Zeichnen nur bei eigenen Änderungen, ein Pop-up mit Adresse, Bedienregeln.


## Requirements

### Requirement: Zeichnen nur bei eigenen Änderungen
Eine Karte SHALL nur neu zeichnen, wenn sich eine von ihr genannte Entität, ein Bereich oder ein Gerät ändert.

#### Scenario: Fremde Änderungen
- **WHEN** 2000 Zustandsänderungen einer nicht gezeigten Entität eintreffen
- **THEN** zeichnet keine Karte neu (Beleg: `tools/browser.py`, „2000 fremde Änderungen“)

#### Scenario: Eigene Änderung
- **WHEN** sich die Temperatur eines gezeigten Raums ändert, in dem man gerade nicht ist
- **THEN** zeichnet genau eine Karte neu (Beleg: `tools/browser.py`, „eine eigene“)

#### Scenario: Aktueller Raum
- **WHEN** sich die Temperatur des Raums ändert, in dem man gerade ist
- **THEN** zeichnen nur seine Kachel und der Raumkasten (Beleg: `tools/browser.py`, „Temperatur des aktuellen Raums“)

### Requirement: Pop-up
Die Seite SHALL genau ein Pop-up haben, dessen Inhalt in der Adresse steht und das nach dem Schließen nicht im DOM bleibt.

#### Scenario: Zwei Ebenen
- **WHEN** aus einem Raum ein Gerät geöffnet und das Pop-up geschlossen wird
- **THEN** ist die Adresse leer und das DOM so groß wie vorher (Beleg: `tools/browser.py`, „geschlossen bleibt nichts im DOM“)

#### Scenario: Zurück am Gerät
- **WHEN** im ersten Pop-up die Zurück-Funktion des Geräts benutzt wird
- **THEN** schließt das Pop-up (Beleg: `tools/browser.py`, „Zurück am Gerät schließt“)

### Requirement: Zweiter Tipp
Geräte mit `confirm: "off"` SHALL erst beim zweiten Tipp innerhalb von vier Sekunden ausschalten und mit einem Tipp einschalten. Mit `confirm: "always"` SHALL jeder Knopf und jeder Schalter zum Ein- und Ausschalten zwei Tipps brauchen, ebenso das Setzen eines Timers. Mit einem Tipp gehen weiter: Timer löschen, Modus, Schwenken, die Lampe der Raumkachel, Regler und Ring. Scharf SHALL ein Knopf nur für dasselbe Gerät und dieselbe Richtung sein.

#### Scenario: Ausschalten
- **WHEN** der Schalter eines solchen Geräts einmal angetippt wird
- **THEN** wird er nur scharf, ein zweiter Tipp schaltet aus (Beleg: `tools/browser.py`, „PC aus“)

#### Scenario: Anderes Gerät auf demselben Platz
- **WHEN** ein Knopf scharf ist und der Raum wechselt
- **THEN** schaltet der nächste Tipp auf diesen Platz nichts (Beleg: `tools/browser.py`, „Raumwechsel“)

### Requirement: Adresse einer Seite
Unbekannte Adressen SHALL die Seite nicht als Pop-up öffnen.

#### Scenario: Fremder Hash
- **WHEN** die Adresse `#anderes` lautet
- **THEN** bleibt das Pop-up zu (Beleg: `test/ha.test.ts`, „Wege“)

### Requirement: Takt nur bei sichtbarer Seite
Regelmäßige Arbeit SHALL ruhen, solange die Seite verdeckt ist, und an entfernten Elementen enden.

#### Scenario: Pop-up zu, bevor die Daten da sind
- **WHEN** ein Raum geschlossen wird, während sein Verlauf noch lädt
- **THEN** läuft danach kein Wecker dieses Raums weiter (Beleg: `tools/browser.py`, „entfernte Elemente haben keinen Wecker“)

### Requirement: Sprache
Die Texte der Karte SHALL bei deutscher Sprache im Profil von Home Assistant deutsch sein, sonst englisch. Zahlen, Wochentage und Uhrzeit SHALL dem Profil folgen. Eine Sprache in der Einstellung der Karte SHALL dem Profil vorgehen. Namen aus der Einstellung und aus Home Assistant SHALL sie unverändert zeigen.

#### Scenario: Profil auf Englisch
- **WHEN** das Profil auf Englisch steht und jede Seite einmal geöffnet wird
- **THEN** bleibt kein deutscher Text der Karte stehen (Beleg: `tools/browser.py`, „Englisch ohne deutsche Reste“)

#### Scenario: Neuer Text ohne Übersetzung
- **WHEN** im Code ein deutscher Text ohne englisches Gegenstück steht
- **THEN** schlägt der Test fehl (Beleg: `test/text.test.ts`, „jeder deutsche Text hat ein Gegenstück“)

#### Scenario: Sprache festgelegt
- **WHEN** die Karte `language: de` hat und das Profil auf Englisch steht
- **THEN** sind Texte und Zahlen deutsch (Beleg: `test/text.test.ts`, „Sprache, Zahlen und Uhrzeit“)

#### Scenario: Uhrzeit
- **WHEN** das Profil 24 Stunden verlangt, die Sprache aber Englisch ist
- **THEN** steht „21:05“ statt „9:05 PM“ (Beleg: `test/text.test.ts`, „Sprache, Zahlen und Uhrzeit“)

### Requirement: Farben aus dem Theme
Jede benannte Farbe und beide Eckenradien SHALL zuerst aus `hearth-…` im Theme von Home Assistant kommen, sonst gilt der Wert aus dem Code. Ein Theme, das nur für eine Ansicht gilt, SHALL auch im Pop-up einzelner Karten gelten.

#### Scenario: Eigene Farbe
- **WHEN** das Theme `hearth-card` und `hearth-heat` nennt
- **THEN** ändern sich Kacheln und warme Temperaturen, ohne Theme sieht alles aus wie vorher (Beleg: `tools/browser.py`, „Theme und Grenzwerte“)

#### Scenario: Lampen
- **WHEN** eine Lampe an ist
- **THEN** ist ihr Balken in der Farbe `lamp` so kräftig wie der im Laufbalken (`hearth-fill`) und die Schrift darauf heller (Beleg: `tools/browser.py`, „Lampe: kräftiger Balken“)

#### Scenario: Theme nur für eine Ansicht
- **WHEN** eine einzelne Karte in einer solchen Ansicht angetippt wird
- **THEN** hat das Pop-up dieselben Farben (Beleg: `tools/browser.py`, „Theme nur für die Ansicht“)

### Requirement: Grenzwerte
`limits` SHALL ändern, ab wann Temperatur (`cold`, `warm`), Feuchte (`damp`) und der Blitz in der Leiste (`grid`) farbig werden, wie viele Termine je Tag auf der Startseite stehen (`events`) und welche Verbraucher die Energieseite nennt (`consumers`, `consumer_watts`). Unbekanntes und Unbrauchbares SHALL gemeldet werden, dann gilt der Standard.

#### Scenario: Tippfehler
- **WHEN** `limits` einen unbekannten Namen oder Text statt einer Zahl enthält
- **THEN** steht das auf der Startseite, die übrigen Werte gelten (Beleg: `test/layout.test.ts`, „Grenzwerte“)

#### Scenario: Weniger Termine
- **WHEN** `limits` `events: 1` nennt
- **THEN** steht je Tag ein Termin da und die Zahl der übrigen (Beleg: `tools/browser.py`, „Termine je Tag“)
