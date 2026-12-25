# hearth: Verify-Kontrakt

Diese Datei sagt Prüf-Agents (`mother`, `jones`, `ash`), was in diesem Repo gilt. Was hier nicht steht, wird nicht geraten.

## Prüfen

```bash
npm run check                  # Typen, keine Ausgabe
npm test                       # reine Funktionen, „fail 0“
npm run build                  # dist/hearth.js, Größe steht in der Ausgabe
python3 tools/browser.py       # Bedienung, Leistung und Englisch in Chrome, nur Zeilen „ok“, Exit 0
```

Ohne Chrome auf diesem Rechner läuft `tools/browser.py` mit `HEARTH_MAC=<Name>` auf einem Mac (Kopf der Datei).

`tools/browser.py` enthält den Leistungstest: 2000 fremde Zustandsänderungen ergeben 0 Zeichnungen, eine eigene genau eine, 30-mal öffnen und
schließen lässt das DOM nicht wachsen. Diese drei Zeilen dürfen nie abgeschwächt werden, um einen Lauf grün zu bekommen.

**Sichtprüfung vor jedem Deploy:** `python3 tools/browser.py home three alarm away week work energy more batteries battery system agent shop map camera clip living office fan heat`, Fotos in `test/out/` ansehen und mit dem Entwurf vergleichen.

**Bilder der README:** Ändert sich das Aussehen, `python3 tools/browser.py demo` laufen lassen, jedes Bild in `docs/` ansehen und mit einchecken. Sie zeigen nur das
erfundene Haus aus `demo/`, nie ein echtes.

## Deploy (liest `jones`, führt niemand automatisch aus)

Dieses Repo liefert nur `dist/`. Welches Haus es bekommt, steht im Repo mit den Hausdaten, dort auch der Aufruf und die Prüfsumme.
Beleg: Die ausgelieferte `/local/hearth/hearth.js` hat dieselbe SHA-256 wie `dist/hearth.js`. Ein Neustart von Home Assistant ist nicht nötig.

## Release

Version in `package.json`, Tag `v<Version>` auf GitHub, angehängt alle Dateien aus `dist/` (`hearth.js`, `rubik.woff2`, `rubik-license.txt`). HACS lädt genau diese Anhänge.
Beleg: Die SHA-256 der Anhänge ist gleich der von `dist/`, der Workflow „Validate“ ist grün.

## Nicht abgedeckt

- iPhone-App: Safe-Area, Zurück-Wischen und Tippgefühl sind am echten Gerät zu prüfen.
- Ob ein echtes Gerät schaltet: Die Tests laufen gegen ein nachgebautes HA.
- Safari zieht Regler anders als Chrome. `tools/browser.py <name>` legt `test/out/test.html` ab, damit lässt sich die Karte im iPhone-Simulator anfassen.
  Die Seite nie auf demselben Port wie ein echtes Home Assistant ausliefern: Dessen Service Worker fängt die Adresse ab, Gesten träfen das echte Dashboard.
