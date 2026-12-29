# Spec Delta

## MODIFIED Requirements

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
