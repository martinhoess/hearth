# Design

## Context

Motivation siehe proposal.md. `hearth-page` hält Pop-up-Stapel, Adresse und Startseite in einer Klasse. Alle Karten liegen in einem `hearth.js`, das Home Assistant genau einmal laden darf. Am 26.12.2026 an einem echten Home Assistant 2026.12 geprüft: `auth/sign_path` gilt auch für die Druckdatei von `bambu_lab`, die Frigate-Integration liefert Aufnahmen als HLS und als MP4, `frigate/recordings/get` und `weather/subscribe_forecast` antworten.

## Goals / Non-Goals

**Goals:**
- Eine Grundlage für beide Seiten, kein zweites Pop-up-System.
- Die drei Leistungsprüfungen gelten unverändert.

**Non-Goals:**
- Keine Karte, die sich nach der Fensterbreite zwischen Telefon und Desktop entscheidet.
- Unter 1100 Pixel Breite wird die Desktop-Seite nicht unterstützt.
- Die Kameraseite am Telefon ändert sich nicht.

## Decisions

- **Zweites Element statt Umschalten nach Breite.** `hearth-desk` erbt von `hearth-page` und ersetzt nur Startseite, Leiste und Lage des Pop-ups. Welche Räume in der Spalte stehen, gehört zum Haus, also in die Einstellung. Verworfen: eine Media Query in derselben Karte, denn halbe Fenster und Tablets im Querformat wären dann nicht zu unterscheiden.
- **Größe über CSS `zoom`.** Ein Faktor von 1 bis 1,25 vergrößert Schrift, Abstände und Bilder gleichmäßig. Eingebettete Karten von Home Assistant bekommen den Kehrwert, weil Leaflet unter `zoom` falsch rechnet. Gesten rechnen mit `getBoundingClientRect` statt `clientWidth`.
- **Lage neben der Seitenleiste von Home Assistant.** Die Seite misst ihr Elternelement und legt sich genau darüber. So bleibt eine angedockte Seitenleiste sichtbar, ohne dass hearth ihren Aufbau kennt.
- **Der Ring ist ein eigener Baustein** (`hearth-ring`) mit `slide` und `commit` wie `hearth-slider`. Darunter liegt ein echtes `input type=range` für Tastatur und VoiceOver.
- **Laufzeit über `run_timer.extend`.** Aus und mit Zeit heißt `extend`, das schaltet ein und setzt das Ende in einem Aufruf. Läuft das Gerät, setzt `off_in` das Ende neu. Die Standardlaufzeit kommt von der Entität mit `translation_key` `default_minutes`.
- **Kameraseite erbt von der am Telefon.** Laden, Tage, Filter und Abspielen bleiben eins, nur Darstellung und Zeitleiste sind neu.
- **HLS, wo der Browser es kann, sonst MP4.** MP4 ist kein Standard für alle, weil Frigate es für jeden Abruf erst zusammensetzt.
- **3D ohne Bibliothek.** Die `.gcode.3mf` ist ein ZIP. `DecompressionStream` entpackt sie im Strom, gelesen werden nur Außenwände, Überhänge und Deckflächen. Mehr als 600 000 Eckpunkte werden durch Weglassen von Schichten vermieden, Dateien über 80 MB gar nicht geladen.
- **Drucker aus einer Entität.** Die übrigen findet hearth über Gerät und `translation_key`, die AMS über `via_device_id`. Eigene Namen und umbenannte Entitäten stören damit nicht.

## Risks / Trade-offs

- [Die neue Geräteseite trifft mit dem Update sofort alle, auch das Telefon] → Prüfung in Chrome und im iPhone-Simulator vor dem Release. Zurück geht es im Marketplace auf 0.1.2.
- [Große Drucke dauern beim Lesen] → Lesen in Stücken, die Seite bleibt bedienbar, bis dahin steht die Kamera groß da.
- [H.265-Aufnahmen spielt nicht jeder Browser] → Die Seite sagt es wie bisher.
- [`zoom` verhält sich in Browsern verschieden] → Gesten sind bei Faktor 1 und 1,25 geprüft.

## Migration Plan

Release, Update im Marketplace, Dashboard neu laden. Danach legt das Haus sein Desktop-Dashboard an. Zurück: Marketplace auf 0.1.2 und das neue Dashboard löschen.
