/**
 * Verzeichnis aller Teile und Seiten, reine Daten. Startseiten, Leisten, Pop-ups, Suche und die einzelne Karte lesen nur, was hier steht.
 * Ein neues Teil ist sein Element (Import in `index.ts`) und ein Eintrag hier.
 */
import type { Config } from "./ha.ts";

/** Der Ort gibt sie vor: am Telefon flach, am Desktop hoch. */
export type Size = "flat" | "tall";
/** Element und was es außer `hass` und `config` bekommt. `ref` ist, was hinter dem Schrägstrich steht, etwa der Bereich. */
export interface Look { tag: string; attrs?: string[]; props?: (c: Config, ref: string) => Record<string, unknown> }
/** Platz im Raster von Home Assistant. Ohne `rows` richtet sich die Höhe nach dem Inhalt. */
export interface Grid { columns: number; rows?: number; min_columns?: number; min_rows?: number }
export type Need = "rooms" | "calendars" | "here" | "cameras" | "energy" | "running" | "home" | "weather" | "shopping" | "agent" | "map" | "parcels" | "printer" | "timers";
/** Teil einer Startseite. */
export interface Part { name: string; /** ohne diese Angabe bleibt es weg */ needs?: Need | Need[]; flat: Look; /** sonst wie `flat` */ tall?: Look; /** am Desktop eine Zelle neben den Räumen */ cell?: boolean; /** lädt laufend Bilder und ruht unter einem Pop-up */ live?: boolean; grid: Partial<Record<Size, Grid>> }
/** Seite im Pop-up. `phone` gilt auch am Desktop, wenn dort nichts Eigenes steht. */
export interface View { name: string; short?: string; icon: string; needs?: Need; count?: string; alert?: string; color?: string; phone?: Look; desk?: Look; /** braucht am Desktop ein breites Pop-up */ broad?: boolean }

export const room_of = (c: Config, area: string) => c.rooms.find((r) => r.area === area) ?? { area };
const room = (c: Config, area: string) => ({ room: room_of(c, area) });
const entity = (_: Config, id: string) => ({ entity: id });
const days_of = (c: Config, usual: number) => (Number.isInteger(c.calendar_days) && c.calendar_days! > 1 ? c.calendar_days! : usual);
const WIDE: Grid = { columns: 12, min_columns: 9 };

export const PARTS: Record<string, Part> = {
  calendar: { name: "Termine", needs: "calendars", flat: { tag: "hearth-agenda" }, tall: { tag: "hearth-days" }, grid: { flat: { ...WIDE, rows: 1 }, tall: WIDE } },
  here: { name: "Aktueller Raum", needs: ["here", "rooms"], flat: { tag: "hearth-here" }, grid: { flat: WIDE } },
  cameras: { name: "Kameras", needs: "cameras", flat: { tag: "hearth-cams" }, tall: { tag: "hearth-cams", attrs: ["wide"], props: () => ({ wide: true }) }, live: true, grid: { flat: { ...WIDE, rows: 3, min_rows: 3 }, tall: WIDE } },
  rooms: { name: "Alle Räume", needs: "rooms", flat: { tag: "" }, cell: true, grid: { flat: WIDE } },  // zeichnet `draw.ts` als Raster aus `room`
  room: { name: "Raum", flat: { tag: "hearth-tile", props: room }, tall: { tag: "hearth-card", props: room }, cell: true, grid: { flat: { columns: 6, rows: 1, min_columns: 4 }, tall: { columns: 6, min_columns: 4 } } },
  house: { name: "Haus", needs: "home", flat: { tag: "hearth-card" }, cell: true, grid: { flat: { columns: 6, min_columns: 4 } } },
  power: { name: "Energie", needs: "energy", flat: { tag: "hearth-power" }, grid: { flat: { ...WIDE, rows: 5, min_rows: 5 } } },
  running: { name: "Laufbalken", needs: "running", flat: { tag: "hearth-strip" }, tall: { tag: "hearth-strip", attrs: ["column"], props: () => ({ column: true }) }, grid: { flat: { ...WIDE, rows: 1 }, tall: { ...WIDE, rows: 3, min_rows: 3 } } },
  sky: { name: "Wetter", needs: "weather", flat: { tag: "hearth-sky" }, cell: true, grid: { flat: { ...WIDE, rows: 3, min_rows: 3 } } },
};

/** Alle Seiten. Namen übersetzt erst das Zeichnen. `count`, `alert` und `color` sind Standardwerte im Format der Einstellung. */
export const VIEWS: Record<string, View> = {
  shop: { name: "Einkauf", icon: "cart-outline", needs: "shopping", count: "shopping", phone: { tag: "hearth-list", props: (c) => ({ entity: c.shopping }) } },
  agent: { name: "Agent", icon: "creation", needs: "agent", phone: { tag: "hearth-agent" } },
  map: { name: "Karte", icon: "map-outline", needs: "map" }, parcels: { name: "Pakete", icon: "package-variant-closed", needs: "parcels" },  // beide aus Bausteinen, siehe `pages_of` in layout.ts
  printer: { name: "3D-Drucker", short: "3D-Druck", icon: "printer-3d", needs: "printer", phone: { tag: "hearth-printer" }, broad: true },
  weather: { name: "Wetter", icon: "weather-partly-cloudy", needs: "weather", phone: { tag: "hearth-weather" } },
  week: { name: "Termine", icon: "calendar", needs: "calendars", phone: { tag: "hearth-week", props: (c) => ({ days: days_of(c, 7) }) }, desk: { tag: "hearth-days", attrs: ["full"], props: (c) => ({ full: true, days: days_of(c, 14) }) } },
  energy: { name: "Energie", icon: "lightning-bolt", needs: "energy", color: "grid", phone: { tag: "hearth-energy" } },
  timers: { name: "Timer", icon: "timer-outline", needs: "timers", phone: { tag: "hearth-timers", props: (c) => ({ lists: c.timers }) } },
  batteries: { name: "Batterien", icon: "battery-60", count: "weak_batteries", alert: "empty_batteries", phone: { tag: "hearth-batteries" } },
  system: { name: "System", icon: "server", count: "offline", phone: { tag: "hearth-system" } },
  more: { name: "Mehr", icon: "dots-horizontal", count: "problems", phone: { tag: "hearth-more" } },
};
/** Einzelnes im Pop-up: „room/office“, „device/fan.office“ … */
export const DETAILS: Record<string, Pick<View, "phone" | "desk" | "broad">> = {
  room: { phone: { tag: "hearth-room", props: room } }, device: { phone: { tag: "hearth-device", props: entity } }, battery: { phone: { tag: "hearth-battery", props: entity } },
  camera: { phone: { tag: "hearth-cameras", props: entity }, desk: { tag: "hearth-monitor", props: entity }, broad: true },
};

/** Ist da, was ein Teil oder eine Seite braucht? */
export const missing = (c: Config, needs?: Need | Need[]) => [needs ?? []].flat().find((n) => { const x = c[n]; return Array.isArray(x) ? !x.length : !x; });
export const has = (c: Config, needs?: Need | Need[]) => !missing(c, needs);
/** „room/office“ → „room“, „office“. Ohne Schrägstrich ist der zweite Teil leer. */
export const split = (path: string): [string, string] => { const i = path.indexOf("/"); return i < 0 ? [path, ""] : [path.slice(0, i), path.slice(i + 1)]; };
export const look_of = (c: Config, x: Pick<View, "phone" | "desk">) => (c.desk && x.desk) || x.phone;
/** Braucht dieser Weg am Desktop ein breites Pop-up? */
export const is_broad = (path: string) => { const [kind, ref] = split(path); return !!(kind === "page" ? VIEWS[ref] : DETAILS[kind])?.broad; };
