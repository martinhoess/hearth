# anordnung Specification

## Purpose

Welche Seiten und Bausteine wo stehen, wann sie erscheinen und welche Zahl sie tragen. All das steht in der Einstellung, nicht im Code.

## Requirements

### Requirement: Orte
Die Einstellung `layout` SHALL je Ort eine geordnete Liste nehmen: `bar` (Leiste), `more` (Kacheln unter „Mehr“), `home` (Startseite am Telefon), `column` und `main` (Desktop).

#### Scenario: Seite verschieben
- **WHEN** „Pakete“ aus `bar` genommen und in `more` eingetragen wird
- **THEN** steht es nur noch unter „Mehr“, mit derselben Karte ohne neue Fassung (Beleg: `tools/browser.py`, „Pakete verschoben“)

#### Scenario: Ohne Angabe
- **WHEN** `layout` und `pages` fehlen
- **THEN** stehen alle Teile wie vorher (Beleg: alle früheren Prüfungen in `tools/browser.py` unverändert)

#### Scenario: Seite auf der Startseite
- **WHEN** eine Seite in `home`, `column` oder `main` steht
- **THEN** erscheint sie dort als Zeile mit Symbol, Name und Zahl und öffnet beim Antippen (Beleg: `tools/browser.py`, „Seite als Zeile“)

#### Scenario: Zahl der Kacheln
- **WHEN** unter „Mehr“ genau fünf Kacheln zu sehen sind
- **THEN** stehen sie in einer Zeile, gleich welche es sind; am Desktop gilt das nicht, wenn alle fünf aus `apps` kommen (Beleg: `tools/browser.py`, „fünf Kacheln in einer Zeile“)

### Requirement: Bausteine der Startseiten
Startseiten SHALL außer Seiten auch Räume (`room/<Bereich>`), jedes Teil (`calendar`, `here`, `cameras`, `rooms`, `power`, `running`, `house`, `sky`) und eigene Bausteine (`blocks`) nehmen, am Telefon wie am Desktop. `size` SHALL zwischen `flat` und `tall` wählen, ohne Angabe gilt am Telefon `flat`, am Desktop `tall`. `rooms` SHALL alle Räume zeigen, die sonst nirgends auf der Startseite stehen. Eine Liste SHALL den Standard ihres Orts ganz ersetzen, jede Seite SHALL an jedem Ort stehen können.

#### Scenario: Raum einzeln
- **WHEN** `layout.home` einen Raum als `room/<Bereich>` vor `rooms` nennt
- **THEN** steht seine Kachel vorn und nicht noch einmal bei den übrigen (Beleg: `tools/browser.py`, „Raum einzeln vorn“)

#### Scenario: Teil vom Desktop am Telefon
- **WHEN** `layout.home` `power` und `{ page: calendar, size: tall }` nennt
- **THEN** stehen dort der Verlauf der Energie und die Termine der nächsten Tage, ohne abgeschnittenen Text (Beleg: `tools/browser.py`, „Telefon mit Teilen vom Desktop“)

#### Scenario: Laufbalken am Telefon
- **WHEN** `running` nicht in `layout.home` steht
- **THEN** bleibt er fest über der Leiste, sonst steht er an der genannten Stelle (Beleg: `tools/browser.py`, „Laufbalken an eigener Stelle“)

### Requirement: Name und Symbol
`pages` SHALL Name (`name`), kurzen Namen für die Leiste am Desktop (`short`) und Symbol (`icon`) jeder Seite überschreiben. Ein Eintrag in `layout` SHALL dieselben Angaben nur für seinen Ort nehmen.

#### Scenario: Umbenannt
- **WHEN** eine Seite in `pages` einen anderen Namen bekommt
- **THEN** steht er in Leiste, Titel des Pop-ups und Suche (Beleg: `tools/browser.py`, „umbenannt“)

### Requirement: Bedingungen und Zahlen
`when`, `count` und `alert` SHALL Templates von Home Assistant nehmen. Ein Eintrag SHALL nur dastehen, solange `when` wahr ist. Wahr sind `true`, Zahlen größer 0 und die Wörter true, on und yes. `count` SHALL seine Zahl liefern; 0, negative Werte und Text zeigen keine. Ist `alert` wahr oder größer 0, SHALL die Zahl rot sein.

#### Scenario: Bedingung ändert sich
- **WHEN** das Ergebnis von `when` von falsch auf wahr wechselt
- **THEN** erscheint der Eintrag ohne Neuladen (Beleg: `tools/browser.py`, „Bedingung wahr“)

#### Scenario: Gleiches Ergebnis
- **WHEN** ein Template neu gerechnet wird und dasselbe ergibt, oder sich 2000 fremde Zustände ändern
- **THEN** zeichnet nichts neu (Beleg: `tools/browser.py`, „gleiches Ergebnis“ und „fremde Änderungen“)

#### Scenario: Noch keine Antwort
- **WHEN** Home Assistant das Template noch nicht gerechnet hat
- **THEN** fehlt der Eintrag, bis die Antwort da ist (Beleg: `tools/browser.py`, „ohne Antwort“)

#### Scenario: Ohne eigene Templates
- **WHEN** die Einstellung kein Template enthält
- **THEN** fragt hearth Home Assistant nach keinem (Beleg: `tools/browser.py`, „kein Abo ohne Template“)

#### Scenario: Seite verlassen
- **WHEN** die Karte aus der Seite verschwindet oder eine Einstellung ohne Template bekommt
- **THEN** sind alle Abos beendet (Beleg: `tools/browser.py`, „Abos beendet“)

#### Scenario: Fehler im Template
- **WHEN** Home Assistant für ein Template einen Fehler meldet
- **THEN** steht der Eintrag trotzdem da, und die Startseite nennt den Fehler (Beleg: `tools/browser.py`, „Template mit Fehler“)

### Requirement: Eingebaute Zahlen
`when`, `count` und `alert` SHALL statt eines Templates auch eine der Zahlen nehmen, die hearth selbst kennt: `shopping`, `parcels`, `parcels_left`, `offline`, `weak_batteries`, `empty_batteries`, `problems`.

#### Scenario: Zahl nur an einem Ort
- **WHEN** ein Eintrag in `bar` ein eigenes `count` nennt
- **THEN** gilt es nur dort, unter „Mehr“ bleibt die Zahl der Seite (Beleg: `test/layout.test.ts`, „Angabe am Ort“)

### Requirement: Seiten aus Bausteinen
Eine Seite mit `blocks` SHALL genau diese Bausteine untereinander zeigen: `map` (Geräte auf der Karte, mit `filter` ein Knopf je Gerät), `text` mit `note`, `list` (Zeilen aus einem Template), `devices`, `card` (eine Karte von Home Assistant), `part` (ein Teil oder der Inhalt einer anderen Seite) und `row` (Bausteine nebeneinander). Jeder Baustein SHALL ein `when` nehmen. Eine solche Seite SHALL sich wie jede andere öffnen, verlinken und suchen lassen.

#### Scenario: Karte und Pakete
- **WHEN** `map` oder `parcels` in der Einstellung stehen und `pages` nichts dazu nennt
- **THEN** ergeben sie die Seiten „Karte“ und „Pakete“ wie bisher (Beleg: `tools/browser.py`, „Pakete:“)
- **AND** ein Paket mit `status: delivered` steht mit „zugestellt“ und der Uhrzeit aus `delivered_at` da, ohne Uhrzeit nur mit „zugestellt“ (Beleg: `tools/browser.py`, „zugestellt, noch in der Liste“)

#### Scenario: Neue Seite
- **WHEN** `pages` eine unbekannte Seite mit Bausteinen enthält und `bar` sie nennt
- **THEN** öffnet sie sich mit allen, auch direkt über ihre Adresse (Beleg: `tools/browser.py`, „eigene Seite“)

#### Scenario: Liste aus einem Template
- **WHEN** das Template von `list` zwei Einträge mit `name`, `note` und `icon` ergibt
- **THEN** stehen zwei Zeilen da, bei einer leeren Liste der Text aus `empty` (Beleg: `tools/browser.py`, „Liste aus Template“)

#### Scenario: Karte ohne Standort
- **WHEN** keines der Geräte einer Karte ohne `filter` einen Standort hat
- **THEN** fehlt die Karte (Beleg: `tools/browser.py`, „ohne Position keine Karte“)

#### Scenario: Neue Werte
- **WHEN** sich Text oder Liste ändern
- **THEN** wird die Karte nicht neu gebaut (Beleg: `tools/browser.py`, „Karte bleibt, Stopps zählen“)

### Requirement: Fehler in der Anordnung
Ein unbekannter Ort, eine unbekannte Seite, eine unbekannte Angabe und eine eigene Seite ohne Bausteine SHALL eine Zeile auf der Startseite ergeben, die Ort und Namen nennt. Alles andere SHALL weiter funktionieren.

#### Scenario: Tippfehler
- **WHEN** `bar` die Seite „paket“ nennt
- **THEN** steht auf der Startseite „Unbekannt in layout.bar: paket“, und die übrigen Einträge sind da (Beleg: `tools/browser.py`, „Tippfehler“)
