# Proposal

## Why

hearth ist bisher eher eine Website in einer Karte als ein Satz Karten für Home Assistant. Ein neues Teil steht an rund zehn Stellen im Code, für Telefon und Desktop getrennt, und außerhalb der ganzen Seite läuft keines. Künftig sind die Teile die eigentlichen Karten und die Seite ist nur noch die Hülle, die sie anordnet.

## What Changes

- Ein Verzeichnis beschreibt jedes Teil und jede Seite als Daten: Name, nötige Einstellung, Größen, Element. Startseiten, Leisten, Pop-ups, Suche und die neue Karte lesen nur noch dieses Verzeichnis.
- Jedes Teil geht auf jeder Startseite, am Telefon wie am Desktop. Den Unterschied macht die Größe (`flat` oder `tall`), der Ort gibt nur den Standard vor.
- Baukasten: Bausteine einer Seite nehmen auch Teile (`part`) und Reihen (`row`), Startseiten nehmen auch Bausteine (`blocks`).
- Das Pop-up wird ein eigenes Element.
- Neue Karte `custom:hearth-part` für jedes Dashboard: ein Teil mit Pop-up, Formular im Editor, Größe im Raster und den Farben des Themas.
- „Mobile“ und „Desktop“ sehen aus wie vorher, alte Einstellungen gelten weiter.

## Capabilities

### New Capabilities
- `teile`: Teile als einzelne Karten in jedem Dashboard, allein und zusammengesetzt.

### Modified Capabilities
- `anordnung`: Jedes Teil geht an jedem Ort, Größe wählbar, Bausteine auch auf Startseiten.

## Impact

- Neu `src/base/parts.ts`, `src/base/supply.ts`, `src/blocks/draw.ts`, `src/views/sheet.ts`, `src/part.ts`. Kleiner werden `src/page.ts`, `src/desk.ts`, `src/base/layout.ts`.
- Keine neue Abhängigkeit.
