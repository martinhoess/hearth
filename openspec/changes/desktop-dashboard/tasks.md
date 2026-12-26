# Tasks

## 1. Geräteseite mit Ring

- [x] 1.1 Baustein `hearth-ring` mit `slide`, `commit`, Marken, Tastatur (`tools/browser.py`: „Ring schaltet einmal“, „Ring mit Tastatur“)
- [x] 1.2 Geräteseite für Ventilator, Heizung und Schalter auf den Ring umbauen, zweiter Tipp in der Mitte, Laufzeit aus `default_minutes`; betroffene Prüfungen gleich streng umschreiben (`npm test`, `tools/browser.py` ohne FEHLT)
- [x] 1.3 Ring im iPhone-Simulator ziehen und antippen (Foto und Protokoll des Fingers)

## 2. Desktop-Seite

- [x] 2.1 `hearth-page` so teilen, dass Startseite, Leiste und Lage des Pop-ups ersetzbar sind (`tools/browser.py` unverändert grün)
- [x] 2.2 `hearth-desk` mit Leiste, Spalte, Kameras, Raumkarten und Haus-Karte (`tools/browser.py`: „Spalte“, „Plätze bleiben“, „Vergrößerung“, „fünf Knöpfe“, „Leiste wechselt“)
- [x] 2.3 Termine der nächsten Tage und sechs Wochen, Energie mit Skala (`test/home.test.ts`: „Tage mit Terminen“)
- [x] 2.4 `tools/browser.py` prüft auch bei 1230, 1536 und 3072 Pixel Breite, `verify.md` nennt es im selben Commit

## 3. Kameras, Wetter, Drucker

- [x] 3.1 Kameraseite am Desktop mit Zeitleiste und Titel, MP4 als Ausweg (`test/frigate.test.ts`, `tools/browser.py`: „Zeitleiste rastet ein“)
- [x] 3.2 Live bei Bewegung (`tools/browser.py`: „live bei Bewegung“)
- [x] 3.3 Wetterkachel und Wetterseite (`test/weather.test.ts`, `tools/browser.py`: „Wetter“)
- [x] 3.4 Druckseite mit Werten, Tempo, AMS (`tools/browser.py`: „Druck läuft“, „AMS fehlt“)
- [x] 3.5 Druckdatei lesen und in 3D zeichnen (`test/gcode.test.ts`, Foto mit einer echten Datei, die nicht ins Repo kommt)

## 4. Ausliefern

- [x] 4.1 README, Demo-Haus, Bilder und Beschreibung der Karte (Bilder angesehen, nichts Privates)
- [x] 4.2 Review ohne offene Fehler, `.claude/verify.md` vollständig grün
- [ ] 4.3 Release und Update im Marketplace (SHA-256 der Anhänge gleich `dist/`, eine Ressource)
