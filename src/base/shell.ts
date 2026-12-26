/** Was die Seite am Rahmen von Home Assistant bedient: Seitenleiste und Suche. HA hört dafür auf Ereignisse am Fenster, einen Einstieg für Karten gibt es nicht. Fehlt etwas davon, passiert nichts. */
type Main = Element & { hass?: { kioskMode?: boolean } };
type Picker = HTMLElement & { setFieldValue?: (value: string) => void };
const root = () => document.querySelector("home-assistant") as (Element & { hass?: { kioskMode?: boolean } }) | null;
const main = () => root()?.shadowRoot?.querySelector("home-assistant-main") as Main | null | undefined;
const kiosk = (enable: boolean) => window.dispatchEvent(new CustomEvent("hass-kiosk-mode", { detail: { enable } }));

const covering = new Set<object>(); let hidden = false;
/** Blendet die Seitenleiste aus, solange mindestens eine Seite sie verdeckt. HA merkt sich das nicht: Auf jeder anderen Seite steht sie wieder da. War sie schon ausgeblendet, bleibt sie es auch danach. */
export function hide_sidebar(who: object) {
  if (covering.has(who)) return; covering.add(who);
  if (!hidden && !root()?.hass?.kioskMode) { hidden = true; kiosk(true); }
}
export function show_sidebar(who: object) {
  if (!covering.delete(who) || covering.size || !hidden) return;
  close_sidebar(); hidden = false; kiosk(false);
}
/** HA schließt die aufgeschobene Leiste beim Seitenwechsel nur auf schmalen Bildschirmen. Ohne das ginge sie beim nächsten Besuch von selbst auf. */
export function close_sidebar() { const m = main(); if (hidden && m?.hass?.kioskMode) m.dispatchEvent(new CustomEvent("hass-toggle-menu", { detail: { open: false } })); }

/** Suche von HA mit der gewünschten Auswahl. HA liest vom Ereignis die Taste und worauf sie traf. */
export const open_search = (key: "e" | "c") => window.dispatchEvent(new CustomEvent("hass-quick-bar-trigger", { detail: { key, defaultPrevented: false, preventDefault() {}, composedPath: () => [document.body] } }));
/** Wie in VS Code: Ein „>“ am Anfang der Suche wechselt zu den Befehlen, der Rest bleibt der Suchtext. Gibt es den Knopf nicht (kein Admin), bleibt das Zeichen stehen. */
export function command_prefix(e: Event) {
  const path = e.composedPath() as Element[], picker = path.find((x) => x.localName === "ha-picker-combo-box") as Picker | undefined; if (!picker?.setFieldValue || !path.some((x) => x.localName === "ha-quick-bar")) return;
  const typed = (path[0] as HTMLInputElement).value ?? ""; if (!typed.startsWith(">")) return;
  const chip = [...picker.shadowRoot?.querySelectorAll<HTMLElement & { selected?: boolean }>("ha-filter-chip") ?? []].find((c) => (c as any)["section-id"] === "command"); if (!chip) return;
  setTimeout(() => { if (!chip.selected) chip.click(); picker.setFieldValue!(typed.slice(1).trimStart()); });  // erst liest HA das Feld selbst
}
