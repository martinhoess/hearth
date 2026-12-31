# hearth: Verify-Kontrakt

Diese Datei sagt Prüf-Agents (`mother`, `jones`, `ash`), was in diesem Repo gilt. Was hier nicht steht, wird nicht geraten.

## Prüfen

```bash
npm run check                  # Typen, keine Ausgabe
npm test                       # reine Funktionen, „fail 0“
npm run build                  # dist/hearth.js, Größe steht in der Ausgabe
python3 tools/browser.py       # Bedienung, Leistung und Englisch in Chrome, nur Zeilen „ok“, Exit 0
```

`tools/browser.py` prüft die Telefonseite bei 500 × 852, die Desktop-Seite bei 1230 × 1300, 1536 × 1600 und 3072 × 1600 und die einzelnen Karten bei 500 × 900. Die Ausgabe hat je Größe einen Abschnitt „-- …“, fehlt
einer oder ist er leer, ist der Lauf rot.

Ohne Chrome auf diesem Rechner läuft `tools/browser.py` mit `HEARTH_MAC=<Name>` auf einem Mac (Kopf der Datei).

`tools/browser.py` enthält den Leistungstest: 2000 fremde Zustandsänderungen ergeben 0 Zeichnungen, eine eigene genau eine, 30-mal (Desktop 20-mal) öffnen und
schließen lässt das DOM nicht wachsen. Diese drei Zeilen dürfen nie abgeschwächt werden, um einen Lauf grün zu bekommen.

**Sichtprüfung vor jedem Deploy:** `python3 tools/browser.py home three count count_three alarm away week work energy more timers batteries battery system agent shop map parcels parcels_done camera clip printer printer_ready living office fan flow swing timer phase heat own layout parts bright bright_room`, `python3 tools/browser.py part-parts part-light part-printer part-printer_light part-popup part-popup_light` und `python3 tools/browser.py desk-home@1230x1300 desk-home@3072x1600 desk-docked desk-weather desk-week desk-camera desk-close desk-clip desk-asks desk-busy desk-phase desk-count desk-find desk-deeds desk-printer desk-fan`, Fotos in `test/out/` ansehen und mit dem Entwurf vergleichen.

**Bilder der README:** Ändert sich das Aussehen, `python3 tools/browser.py demo` laufen lassen, jedes Bild in `docs/` ansehen und mit einchecken. Sie zeigen nur das
erfundene Haus aus `demo/`, nie ein echtes.

## Deploy (liest `jones`, führt niemand automatisch aus)

Ausgerollt wird nur über ein Release (unten) und das Update im Marketplace von Home Assistant, dort als eigenes Repository vom Typ „Dashboard“. Danach das Dashboard neu
laden, ein Neustart ist nicht nötig. Nie zusätzlich von Hand nach `/config/www/` legen, sonst lädt die Karte doppelt.
Beleg: Unter den Ressourcen steht genau eine Zeile `/local/community/hearth/hearth.js?v=…-v<Version>`, und die Datei dahinter hat dieselbe SHA-256 wie der Anhang des Releases.
Die Einstellungen eines Hauses stehen in dessen Repo.

## Release

Version in `package.json`, Tag `v<Version>` auf GitHub, angehängt alle Dateien aus `dist/` (`hearth.js`, `rubik.woff2`, `rubik-license.txt`). HACS lädt genau diese Anhänge.
Den Tag legt `gh release create v<Version> --target main <Dateien>` an. Der Lauf „Validate“ für den Tag wird manchmal rot („images“, „hacsjson“), obwohl derselbe Stand auf `main` grün ist: GitHub liefert die Dateien am neuen Tag noch nicht aus. Dann `gh run rerun <ID> --failed`.
Beleg: Die SHA-256 der Anhänge ist gleich der von `dist/`, der Workflow „Validate“ ist grün.

## Nicht abgedeckt

- Seitenleiste und Vollbild am Desktop: Die Tests bilden den Rahmen von Home Assistant nur nach. Nach einem Update des Frontends dort Menüknopf, Vollbild und eine Seite aus der Suche („>“) einmal anfassen.
- Einzelne Karte (`hearth-part`): Kartenauswahl, Formular, Raster und das Pop-up über Kopfzeile und Seitenleiste gibt es nur im echten Home Assistant, ebenso ein Thema nur für eine Ansicht und ein Dialog von Home Assistant, der aus dem Pop-up aufgeht: schließen, dann „zurück“.
- Teil in 3D am iPhone: Drehen, Vergrößern mit zwei Fingern und Scrollen prüfen die Tests mit nachgebauten Fingern, das Gefühl nur am echten Gerät.
- iPhone-App: Safe-Area, Zurück-Wischen und Tippgefühl sind am echten Gerät zu prüfen.
- Ob ein echtes Gerät schaltet: Die Tests laufen gegen ein nachgebautes HA.
- Safari zieht Regler anders als Chrome. `tools/browser.py <name>` legt `test/out/test.html` ab, damit lässt sich die Karte im iPhone-Simulator anfassen.
  Die Seite nie auf demselben Port wie ein echtes Home Assistant ausliefern: Dessen Service Worker fängt die Adresse ab, Gesten träfen das echte Dashboard.
