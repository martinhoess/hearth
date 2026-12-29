# Proposal

## Why

Wer in hearth eine Kachel an einen anderen Platz schieben will, braucht heute eine neue Fassung der Karte: 0.12.2 bestand nur daraus, „Pakete“ am Desktop von „Geräte“ in die Leiste zu holen. Räume, Geräte und Kalender stehen längst in der Einstellung, die Anordnung noch im Code, samt Sonderfällen für einzelne Seiten.

## What Changes

- Neue Einstellung `layout`: je Ort eine geordnete Liste. Orte sind die Leiste, „Mehr“, die Startseite am Telefon und am Desktop die Spalte und die Hauptfläche.
- Neue Einstellung `pages`: Name, Symbol, Bedingung und Zahl je Seite. Bedingungen und Zahlen sind Templates von Home Assistant.
- Seiten aus Bausteinen: Karte mit oder ohne Filter, Text, Liste, Geräte und Karten von Home Assistant, die Inhalte als Templates. Neue Seiten brauchen damit keine neue Fassung von hearth. „Karte“ und „Pakete“ sind nur noch zwei solche Seiten, `map` und `parcels` bleiben als Kurzform.
- Batterien zählen auf Telefon und Desktop gleich: unter 40 %, rot ab einer unter 20 %. Bisher zählte die Leiste am Desktop erst unter 20 %. Die Schwellen stehen in der Einstellung.
- Fehler in der Anordnung stehen als Meldung auf der Startseite, der Rest der Karte läuft weiter.
- Sonderfälle für „Pakete“, „3D-Druck“ und den Blitz der Energie im Code entfallen, sie werden Standardwerte im selben Format.

## Capabilities

### New Capabilities
- `anordnung`: Welche Seiten und Bausteine wo stehen, unter welcher Bedingung und mit welcher Zahl.

### Modified Capabilities
- `desktop`: Der Aufbau ist nur noch der Standard und lässt sich ändern.
- `seiten`: Die Zahl an „Batterien“ gilt überall gleich.

## Impact

- `src/base/pages.ts`, `src/page.ts`, `src/desk.ts`, `src/views/rail.ts`, `src/views/nav.ts`, `src/views/more.ts`, `src/base/find.ts`, neu `src/base/layout.ts`, `src/base/template.ts` und `src/views/blocks.ts` (ersetzt `src/views/parcels.ts`).
- Keine neue Abhängigkeit. Templates rechnet Home Assistant über seinen Websocket.
- Bestehende Einstellungen gelten weiter und sehen aus wie vorher, bis auf die Zahl an „Batterien“ am Desktop.
