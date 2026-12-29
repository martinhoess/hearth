import type { Config } from "./ha.ts";

/** Alle Seiten außer Räumen, Geräten und Batterien: Titel, Symbol und ob sie eingerichtet sind. Übersetzt wird beim Zeichnen. */
export interface Page { name: string; icon: string; there?: (c: Config) => unknown }
export const PAGES: Record<string, Page> = {
  shop: { name: "Einkauf", icon: "cart-outline", there: (c) => c.shopping }, agent: { name: "Agent", icon: "creation", there: (c) => c.agent }, map: { name: "Karte", icon: "map-outline", there: (c) => c.map },
  parcels: { name: "Pakete", icon: "package-variant-closed", there: (c) => c.parcels },
  printer: { name: "3D-Drucker", icon: "printer-3d", there: (c) => c.printer }, weather: { name: "Wetter", icon: "weather-partly-cloudy", there: (c) => c.weather }, week: { name: "Termine", icon: "calendar", there: (c) => c.calendars.length },
  energy: { name: "Energie", icon: "lightning-bolt", there: (c) => c.energy }, timers: { name: "Timer", icon: "timer-outline", there: (c) => c.timers.length }, batteries: { name: "Batterien", icon: "battery-60" }, system: { name: "System", icon: "server" }, more: { name: "Mehr", icon: "dots-horizontal" },
};
/** Am Desktop stehen Karte, Batterien und System schon in der Leiste, übrig bleiben die Geräte. */
export const MORE_DESK: Page = { name: "Geräte", icon: "view-grid-outline" };
