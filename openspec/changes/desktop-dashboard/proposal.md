# Proposal

## Why

hearth zeichnet bisher nur eine Seite fürs Telefon. Am Schreibtisch, auf einem 4K-Monitor oder in einem halben Fenster, verschenkt sie den Platz und zeigt weder Wetter noch 3D-Drucker. Beim Entwurf dafür ist auch eine bessere Bedienung für Ventilatoren und Heizungen entstanden, die am Telefon genauso passt.

## What Changes

- Neue Karte `custom:hearth-desk` im selben `hearth.js`: Leiste links, daneben eine Spalte mit Terminen, ausgewählten Räumen, Energie und Laufendem, rechts Kameras und die übrigen Räume. Pop-ups schieben sich neben der Leiste herein.
- Kameraseite am Desktop als Bühne mit Zeitleiste des Tages, Beschreibung des Alarms und Livebild im Bild. Die Kameraseite am Telefon bleibt.
- Seiten für Wetter und 3D-Drucker, der Drucker mit dem Teil in 3D, das Schicht für Schicht wächst.
- Geräteseite neu, am Telefon und am Desktop: ein Ring für Stärke, Temperatur oder Laufzeit, die Mitte schaltet. **BREAKING** fürs Auge, nicht für die Einstellung: Balken und zwei Blöcke Zeitknöpfe entfallen.
- Kameras auf der Startseite können bei Bewegung live laufen, wenn ein Melder dafür eingestellt ist.

## Capabilities

### New Capabilities
- `desktop`: Aufbau, Größe und Bedienung der Seite für den Schreibtisch.
- `wetter`: Vorhersage als Kachel und Seite.
- `drucker`: Seite des 3D-Druckers mit Kamera, 3D-Ansicht, Werten und Filament.

### Modified Capabilities
- `kameras`: Zeitleiste und Beschreibung am Desktop, live bei Bewegung.
- `raum`: Geräteseite mit Ring.

## Impact

- `src/page.ts` wird Grundlage für beide Seiten, `src/views/device.ts` und `src/views/cameras.ts` ändern sich, neue Dateien unter `src/views` und `src/blocks`.
- Keine neue Abhängigkeit. Die 3D-Ansicht nutzt WebGL und `DecompressionStream` des Browsers.
- Bestehende Einstellungen gelten weiter. Alle Häuser mit hearth bekommen mit dem Update die neue Geräteseite.
- README, Demo, `tools/browser.py` und `.claude/verify.md` kennen danach auch die breite Seite.
