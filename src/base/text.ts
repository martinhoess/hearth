/** Sprache der Oberfläche. Der deutsche Text steht im Code und ist der Schlüssel, `EN` hat die Übersetzung. Andere Sprachen sehen Englisch mit ihren eigenen Zahlen und Zeiten. */
import type { Hass } from "./ha.ts";

/** Rein, ohne DOM. `test/text.test.ts` prüft, dass zu jedem `t("…")` im Code ein Eintrag gehört und keiner übrig ist. */
export const EN: Record<string, string> = {
  // Seiten und Leiste
  "Termine": "Calendar", "Energie": "Energy", "Agent": "Assistant", "Mehr": "More", "Einkauf": "Shopping", "Karte": "Map", "Batterien": "Batteries", "System": "System", "Kameras": "Cameras",
  "Bereiche": "Sections", ", Netzbezug": ", using grid power", ", Einspeisung": ", feeding in", "Zurück": "Back", "Schließen": "Close", "Einschalten": "Turn on", "Ausschalten": "Turn off",
  "Für die Karte fehlt „map“ in der Einstellung.": "The map needs “map” in the card configuration.", "Für den Einkauf fehlt „shopping“ in der Einstellung der Karte.": "The shopping list needs “shopping” in the card configuration.",
  "Für das Gespräch fehlt „agent“ in der Einstellung der Karte.": "The assistant needs “agent” in the card configuration.", "Für die Energieseite fehlt „energy“ in der Einstellung der Karte.": "The energy page needs “energy” in the card configuration.",
  "Unbekannt in {}": "Unknown in {}", "Fehler im Template: {}": "Template error: {}", "Das Template ergibt keine Liste.": "The template does not return a list.", "Diese Seite hat noch keine Bausteine.": "This page has no blocks yet.",
  // überall
  "nicht erreichbar": "unavailable", ", nicht erreichbar": ", unavailable", "wird geladen …": "loading …", "unbekannt": "unknown", "läuft": "running", "aus": "off", "an": "on", "Heute": "Today", "Morgen": "Tomorrow", "{} bis {}": "{} to {}",
  "{}, zum Bestätigen noch einmal tippen": "{}, tap again to confirm", "zum Bestätigen noch einmal tippen": "tap again to confirm", "Die Karte lässt sich nicht laden.": "This card could not be loaded.",
  // Termine
  "Termin": "Event", "Alle Termine": "All events", "bis {}": "until {}", "jetzt": "now", "frei": "nothing planned", "Termine der Woche": "This week's events", "Termine werden geladen …": "Loading events …", "Kein Kalender antwortet.": "No calendar is responding.", "In den nächsten sieben Tagen steht nichts an.": "Nothing planned for the next seven days.",
  // Räume und Geräte
  "Klima": "Climate", "Werte": "Readings", "Geräte": "Devices", "Ganzes Haus": "Whole home", "Unterwegs": "Away", "Licht {}": "{} light", "Bereich fehlt in HA": "area not found in HA", "Den Bereich „{}“ gibt es in Home Assistant nicht.": "There is no area “{}” in Home Assistant.",
  "Helligkeit, ganz links ist aus": "Brightness, far left is off", "Verlauf der letzten 24 Stunden": "Last 24 hours", "höchstens {}": "max {}", "Kein Verlauf": "No history",
  "{} einstellen": "{} settings", "aus um {}": "off at {}", "an um {}": "on at {}", "Gerade nicht erreichbar": "Unavailable right now", "Nach links": "Turn left", "Nach rechts": "Turn right", "Schwenken": "Oscillate", "Stärke": "Speed", "Luftstrom": "Airflow", "Timer": "Timer", "Löschen": "Clear", "Direkt": "Focused", "Indirekt": "Diffuse", "Nicht schwenken": "Do not oscillate", "steht": "still", "Aus": "Off", "An": "On", "Laufzeit": "Run time", "ohne Timer": "no timer", "Raum": "Room", "Feuchte": "Humidity", "Leistung": "Power",
  "Solltemperatur": "Target temperature", "im Raum {}": "{} in the room", "wirklich?": "sure?", "{} um {}": "{} at {}", "Timer löschen": "Clear timer", "{} in": "{} in", "Jetzt an, aus nach": "On now, off after",
  // Laufbalken
  "Stopp": "Stop", "{}, noch {}": "{}, {} left", ", beenden": ", stop",
  // Kameras
  "Person": "Person", "Fahrzeug": "Vehicle", "Klingel": "Doorbell", "Bewegung": "Motion", ", neu": ", new", ", neue Aufnahme": ", new clip", "Diese Aufnahme lässt sich hier nicht abspielen.": "This clip cannot be played here.", "Die Kamera ist gerade nicht erreichbar.": "This camera is unavailable right now.",
  "Vorige Aufnahme": "Previous clip", "Vorige Kamera": "Previous camera", "Nächste Aufnahme": "Next clip", "Nächste Kamera": "Next camera", "Tag zurück": "Previous day", "Tag vor": "Next day", "Nur {}": "{} only", "Frigate antwortet gerade nicht.": "Frigate is not responding.", "Keine Aufnahmen.": "No clips.", "Keine Alarme.": "No alerts.", "Aufnahme": "Recording", "zuletzt {}": "last {}", "Zurück zum Livebild": "Back to live view", "Uhrzeit": "Time", "{} Uhr": "{}:00", "Früherer Alarm": "Earlier alert", "Späterer Alarm": "Later alert", "Abspielen": "Play", "Anhalten": "Pause", 
  // Energie
  "Jetzt": "Now", "Netz": "Grid", "Einspeisung": "Feed-in", "Größte Verbraucher": "Top consumers", "Gerade braucht kein Gerät mehr als {} W.": "Nothing is using more than {} W right now.", "Die Verbraucher melden sich gerade nicht.": "No consumer is reporting right now.", "Summen": "Totals", "Monat": "Month", "Jahr": "Year",
  // Pakete
  "Pakete": "Parcels", "Paket": "Parcel", "{} Pakete": "{} parcels", "Du bist der nächste Stopp": "You are the next stop", "noch 1 Stopp": "1 stop left", "noch {} Stopps": "{} stops left", "noch über {} Stopps": "more than {} stops left", "ab {}": "from {}", "{} km entfernt": "{} km away", "Heute kommt kein Paket.": "No parcel today.", "Für Pakete fehlt „parcels“ in der Einstellung der Karte.": "“parcels” is missing in the configuration of the card.",
  // Einkauf und Agent
  "nicht gespeichert, antippen versucht es noch einmal": "not saved, tap to try again", "Die Liste ist nicht erreichbar.": "The list is unavailable.", "Die Liste ist leer.": "The list is empty.", "Erledigt": "Done", "Wirklich löschen?": "Really clear them?", "Erledigte löschen": "Clear completed", "Was fehlt?": "What do you need?", "Dazu": "Add",
  "Senden": "Send", "Frage oder Befehl": "Ask or tell me something", "denkt nach …": "thinking …", "Keine Antwort bekommen. Ein Befehl kann trotzdem ausgeführt sein.": "No answer. A command may still have been carried out.", "Fertig, ohne Antworttext.": "Done, no reply text.",
  // Timer
  "Dauer": "Length", "Dauer in Minuten": "Length in minutes", "Start": "Start", "Timer für {} Minuten starten": "Start a timer for {} minutes", "Laufende Timer": "Running timers", "Timer abbrechen": "Cancel timer", "Wirklich abbrechen?": "Really cancel?",
  "Kein Gerät für Timer erreichbar.": "No device for timers is available.", "Für Timer fehlt „timers“ in der Einstellung der Karte.": "Timers need “timers” in the card configuration.",
  // Karte und Mehr
  "Seite": "Page", "Geräte und Dienste": "Devices & services", "Entitäten": "Entities", "Automationen": "Automations", "Skripte": "Scripts", "Szenen": "Scenes", "Helfer": "Helpers", "Räume": "Areas", "Dashboards": "Dashboards", "Apps": "Apps", "Reparaturen": "Repairs", "Protokolle": "Logs", "Sicherungen": "Backups", "Werkzeuge": "Tools", "Verlauf": "History", "Aktivität": "Activity", "Kalender": "Calendars", "Listen": "To-do lists", "Medien": "Media", "Einstellungen": "Settings", "Gruppen": "Groups", "Personen": "People", "Zonen": "Zones", "Vorlagen": "Templates", "Zeitpläne": "Schedules", "{} neu laden": "Reload {}", "Konfiguration": "Configuration", "{} neu geladen": "{} reloaded", "Alles": "Everything", "Home Assistant neu starten": "Restart Home Assistant", "unterbricht alles, was läuft": "interrupts everything that is running", "Home Assistant startet neu": "Home Assistant is restarting", "Gerät, Raum oder Seite suchen": "Search for a device, room or page", "Treffer": "Results", "wirklich? Noch einmal Enter": "sure? Press Enter again", "Nichts gefunden.": "Nothing found.", "wählen": "select", "öffnen": "open", "Aktionen": "actions", "zu": "close",
  "Auf der Karte zeigen": "Show on the map", "Gerät oder Raum suchen": "Search devices or rooms", "Suchen": "Search", "Kein Gerät gefunden.": "No device found.", "Kein Gerät trägt das Label „{}“.": "No device has the label “{}”.", "Menü von Home Assistant": "Home Assistant menu", "Was zu sehen ist": "What it shows", "Verdächtig": "Suspicious", "Bitte ansehen": "Worth a look", "Die Druckerseite gibt es nur am Desktop.": "The printer page is only available on the desktop.", "Ganzes Bild zeigen": "Show the whole picture", "Verkleinern": "Zoom out", "Vergrößern": "Zoom in", "Vollbild": "Full screen", "Vollbild beenden": "Exit full screen",
  // Desktop
  "Haus": "Home", "3D-Druck": "3D print", "3D-Drucker": "3D printer", "Für den Drucker fehlt „printer“ in der Einstellung der Karte.": "The printer needs “printer” in the card configuration.",
  "Leise": "Silent", "Standard": "Standard", "Sport": "Sport", "Rasant": "Ludicrous", "sehr trocken": "very dry", "trocken": "dry", "mäßig feucht": "slightly damp", "feucht": "damp", "sehr feucht": "very damp", "Trockenmittel bald trocknen oder tauschen": "Dry or replace the desiccant soon", "Trockenmittel trocknen oder tauschen": "Dry or replace the desiccant", "Trockenmittel sofort tauschen, Filament trocknen": "Replace the desiccant now, dry the filament", "nicht erkannt": "not detected", "Düse": "Nozzle", "Bett": "Bed", "Druckraum": "Chamber", "Licht im Drucker": "Printer light", "Fortsetzen": "Resume", "Abbrechen": "Stop",
  "angehalten": "paused", "bereitet vor": "preparing", "fertig um {}": "done at {}", "noch {}": "{} left", "Bereit": "Ready", "Schicht {} von {}": "Layer {} of {}", "Schicht ansehen": "View layer", "Kamera groß zeigen": "Show camera large", "Teil groß zeigen": "Show part large", "Teil": "Part", "Das Teil in 3D, Ziehen dreht es": "The part in 3D, drag to rotate",
  "Wetter": "Weather", "draußen": "outside", "Die Vorhersage ist gerade nicht erreichbar.": "The forecast is unavailable right now.", "Für das Wetter fehlt „weather“ in der Einstellung der Karte.": "The weather needs “weather” in the card configuration.",
  // Batterien und System
  "Keine Batterie trägt das Label „{}“.": "No battery has the label “{}”.", "Nur unter {} zeigen": "Only show below {}", "{} weitere ab {}": "{} more at {} or above", "Alle {} ab {}": "All {} at {} or above", "Batterie": "Battery", "Gewechselt": "Replaced", "Wechsel eingetragen": "Replacement saved", "Wirklich gewechselt?": "Really replaced?", "Batterie gewechselt": "Battery replaced",
  "Alles erreichbar": "Everything online", "Updates": "Updates", "keine": "none",
};

let german = true, language = "de-DE", digits: string | undefined = "de-DE", grouped = true, cycle: "h12" | "h23" | undefined, fixed: string | undefined, known: Pick<Hass, "language" | "locale"> | undefined;
/** Schreibweise der Zahlen, wie Home Assistant sie im Profil nennt. `system` nimmt die des Telefons. */
const DIGITS: Record<string, string | undefined> = { comma_decimal: "en-US", decimal_comma: "de", space_comma: "fr", quote_decimal: "de-CH", none: "en-US", system: undefined };
/** Sprache aus der Einstellung der Karte. Sie geht dem Profil vor, auch bei den Zahlen. */
export function fix_language(l: string | undefined) { fixed = l; known = undefined; }
/** Aus dem Profil in Home Assistant. */
export function use_language(h: Hass) {
  if (known && known.language === h.language && known.locale === h.locale) return; known = { language: h.language, locale: h.locale };  // kommt bei jeder Zustandsänderung
  const l = fixed ?? h.language ?? "de", time = h.locale?.time_format, form = (!fixed && h.locale?.number_format) || "language"; german = /^de\b/.test(l);
  language = l === "de" ? "de-DE" : l; digits = form in DIGITS ? DIGITS[form] : language; grouped = form !== "none";
  cycle = time === "system" ? (/^h1/.test(new Intl.DateTimeFormat(undefined, { hour: "numeric" }).resolvedOptions().hourCycle ?? "") ? "h12" : "h23") : time === "12" ? "h12" : time === "24" ? "h23" : undefined;
}
/** Für Wörter: Reihenfolge und Datum. */
export const locale = () => language;
export const digits_of = (v: number, o?: Intl.NumberFormatOptions) => v.toLocaleString(digits, { useGrouping: grouped ? undefined : false, ...o });
/** Deutscher Text, je nach Sprache übersetzt. `{}` nimmt der Reihe nach die Werte auf. */
export const t = (de: string, ...values: unknown[]) => { let i = 0; return (german ? de : EN[de] ?? de).replace(/\{\}/g, () => String(values[i++])); };
export const clock = (d: Date) => d.toLocaleTimeString(language, { hour: german || cycle === "h23" ? "2-digit" : "numeric", minute: "2-digit", hourCycle: cycle });
/** „42 %“ auf Deutsch, „42%“ auf Englisch. */
export const percent_sign = () => (german ? "\u00a0%" : "%");
export const percent_text = (v: number) => digits_of(v) + percent_sign();
/** „Di 29.“ oder „Tue 29“. */
export const short_day = (d: Date) => d.toLocaleDateString(language, { weekday: "short" }).replace(".", "") + " " + d.getDate() + (german ? "." : "");
