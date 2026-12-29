# Spec Delta

## MODIFIED Requirements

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

### Requirement: Seiten aus Bausteinen
Eine Seite mit `blocks` SHALL genau diese Bausteine untereinander zeigen: `map` (Geräte auf der Karte, mit `filter` ein Knopf je Gerät), `text` mit `note`, `list` (Zeilen aus einem Template), `devices`, `card` (eine Karte von Home Assistant), `part` (ein Teil oder der Inhalt einer anderen Seite) und `row` (Bausteine nebeneinander). Jeder Baustein SHALL ein `when` nehmen. Eine solche Seite SHALL sich wie jede andere öffnen, verlinken und suchen lassen.

#### Scenario: Karte und Pakete
- **WHEN** `map` oder `parcels` in der Einstellung stehen und `pages` nichts dazu nennt
- **THEN** ergeben sie die Seiten „Karte“ und „Pakete“ wie bisher (Beleg: `tools/browser.py`, „Pakete:“)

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
