/** Die Seitenleiste von Home Assistant. HA hört dafür auf ein Ereignis am Fenster, einen Einstieg für Karten gibt es nicht. Fehlt etwas davon, passiert nichts. */
type Main = Element & { hass?: { kioskMode?: boolean } };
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
