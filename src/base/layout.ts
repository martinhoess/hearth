/** Was wo steht. Der Standard hat dasselbe Format wie die Einstellung (`layout`, `pages`), danach gibt es nur noch fertige Listen. Rein und ohne DOM. */
import { type Config, type Hass, type Parcel, type Tracker, is_limit, limit, parcels_of } from "./ha.ts";
import { type Flow, flow_of } from "./home.ts";
import { PARTS, type Size, VIEWS, has, split } from "./parts.ts";
import { batteries_of, offline_devices, problem_count } from "./problems.ts";
import { answer_of, is_template } from "./template.ts";
import { t } from "./text.ts";

export type Place = "bar" | "more" | "home" | "column" | "main";
/** Baustein einer Seite. Von `map` bis `row` steht genau eins da, `when` geht bei jedem. */
export interface Block { when?: string;
  /** Geräte auf der Karte. `filter`: ein Knopf je Gerät. `hours`: Länge der Spur */ map?: Tracker[]; filter?: boolean; hours?: number;
  /** eine große Zeile, `note` steht leiser daneben */ text?: string; note?: string;
  /** Zeilen aus einem Template, das eine Liste ergibt. `empty` steht da, wenn sie leer ist */ list?: string; empty?: string;
  devices?: string[]; /** Karte von Home Assistant */ card?: object;
  /** ein Teil wie „calendar“ oder „room/office“, mit „page/…“ der Inhalt einer Seite */ part?: string; size?: Size; /** Bausteine nebeneinander */ row?: Block[] }
/** Eine Zeile aus `list`. Bei mehreren Namen steht jeder in einer eigenen Zeile. `items`: was dazugehört, steht abgesetzt darunter. */
export interface Line { name: string | string[]; note?: string; items?: string[]; icon?: string; color?: string; value?: string | number; unit?: string }
/** `when`, `count`, `alert`: Template oder eine Zahl aus `NUMBERS`. `color`: Farbe des Symbols, ein Name aus der Palette, ein Template oder „grid“ (rot bei Netzbezug, grün bei Einspeisung). `short`: Name in der Leiste. */
export interface Page { name?: string; short?: string; icon?: string; when?: string; count?: string; alert?: string; color?: string; blocks?: Block[] }
/** Eintrag eines Orts. `blocks` ohne `page` stellt Bausteine direkt auf die Startseite. */
export type Entry = string | ({ page?: string; size?: Size } & Page);
export type Layout = Partial<Record<Place, Entry[]>>;
/** Fertiger Eintrag. `path`: „page/parcels“, „room/office“ oder ein Baustein wie „cameras“. */
export interface Item extends Page { path: string; size?: Size }
export interface Board { pages: Record<string, Page>; places: Record<Place, Item[]>; /** Einträge, die es nicht gibt */ wrong: string[]; /** Seiten, die sich selbst enthalten */ loops: string[]; /** alle Templates der Anordnung */ templates: string[] }

const PLACES: Place[] = ["bar", "more", "home", "column", "main"];
/** Teile gehen einer gleichnamigen Seite vor, die Seite hieße dort „page/…“. In den Leisten stehen nur Seiten und Räume. */
const STARTS: Place[] = ["home", "column", "main"];
/** Teile, die es an diesem Ort schon vor den eigenen Seiten gab. Die übrigen kamen später dazu und lassen einer gleichnamigen eigenen Seite den Vortritt. */
const FIRST: Partial<Record<Place, string[]>> = { home: ["calendar", "here", "cameras", "rooms"], column: ["calendar", "power", "running", "house", "sky"], main: ["cameras", "house", "rooms", "sky"] };
/** Alle Teile in Bausteinen, auch in Reihen. */
export const parts_in = (list: Block[] = []): string[] => list.flatMap((b) => [...(b.part ? [b.part] : []), ...parts_in(b.row)]);
const KINDS = ["map", "text", "list", "devices", "card", "part", "row"];
export const PALETTE = ["light", "lamp", "heat", "cool", "good", "bad", "warn", "plum", "soft", "ink"];

const pieces = (list: Parcel[]) => list.reduce((n, p) => n + (p.barcodes?.length || 1), 0);
/** Zahlen, die hearth selbst kennt. Sie hängen an Labels und Geräten und wären als Template lang. */
export const NUMBERS: Record<string, (h: Hass, c: Config) => number> = {
  shopping: (h, c) => +(h.states[c.shopping ?? ""]?.state ?? 0) || 0, /** Pakete, auch wenn mehrere mit einem Wagen kommen */ parcels: (h, c) => pieces(parcels_of(h, c.parcels)), /** ohne die schon zugestellten */ parcels_left: (h, c) => pieces(parcels_of(h, c.parcels).filter((p) => p.status !== "delivered")), offline: (h, c) => offline_devices(h, c).length, problems: problem_count,
  weak_batteries: (h, c) => batteries_of(h, c).filter((b) => b.level < c.battery_levels.weak).length, empty_batteries: (h, c) => batteries_of(h, c).filter((b) => b.level < c.battery_levels.empty).length,
};

/** Alle Seiten von hearth, wie `pages` sie ändern kann. */
function pages_of(c: Config): Record<string, Page> {
  const pages: Record<string, Page> = Object.fromEntries(Object.entries(VIEWS).map(([k, { name, short, icon, count, alert, color }]) => [k, { name, icon, ...(short ? { short } : {}), ...(count ? { count } : {}), ...(alert ? { alert } : {}), ...(color ? { color } : {}) }]));
  if (c.map) pages.map.blocks = [{ map: c.map, filter: true }];
  if (c.parcels) Object.assign(pages.parcels, { when: "parcels", count: "parcels_left", blocks: [...(c.parcels.driver ? [{ when: "parcels", map: [{ entity: c.parcels.driver }] }] : []), { text: "parcels", note: "parcels" }, { list: "parcels" }] });
  if (c.desk) pages.more = { name: "Geräte", icon: "view-grid-outline" };  // dort stehen die Seiten schon in der Leiste, übrig bleiben die Geräte
  return pages;
}
/** Ist die Seite eingerichtet? Zählt für den Standard und die Suche. Was jemand selbst einträgt, steht immer da und sagt, was fehlt. */
export const is_ready = (c: Config, page: string, pages: Record<string, Page>) => !!pages[page]?.blocks || has(c, VIEWS[page]?.needs);

function standard(c: Config, pages: Record<string, Page>): Record<Place, Entry[]> {
  const ready = (...list: string[]) => list.filter((p) => is_ready(c, p, pages));
  return { bar: c.desk ? ready("shop", "agent", "map", "parcels", "printer", "batteries", "system", "more") : ["energy", "shop", "agent", "more"], more: c.desk ? [] : ready("timers", "batteries", "system", "map", "parcels", "printer"),
    home: ["calendar", "here", "cameras", "rooms"], column: ["calendar", ...c.column.filter((a) => c.rooms.some((r) => r.area === a)).map((a) => "room/" + a), "power", "running"], main: ["cameras", "house", "rooms", "sky"] };
}

const made = new WeakMap<Config, Board>();
export function board_of(c: Config): Board {
  let b = made.get(c); if (!b) made.set(c, (b = build(c))); return b;
}
function build(c: Config): Board {
  const wrong: string[] = [], pages = pages_of(c), own = object(c.pages), layout = object(c.layout);
  const word = (v: unknown) => typeof v === "string" || typeof v === "number", paint = (v: unknown) => is_template(v) || PALETTE.includes(String(v)), rule = (v: unknown) => typeof v === "boolean" || is_template(v) || (typeof v === "string" && Object.hasOwn(NUMBERS, v)), empty = (v: unknown) => v === undefined || v === null;
  const tracker = (x: unknown): Tracker | undefined => { const o = typeof x === "string" ? { entity: x } : object(x); return typeof o.entity === "string" ? { entity: o.entity, ...(word(o.name) ? { name: String(o.name) } : {}), ...(word(o.icon) ? { icon: String(o.icon) } : {}), ...(paint(o.color) && !is_template(o.color) ? { color: o.color as Tracker["color"] } : {}), off: !!o.off } : undefined; };
  const areas = new Set(c.rooms.map((r) => r.area)), is_part = (x: string) => { const [kind, ref] = split(x); return kind === "page" ? Object.hasOwn(pages, ref) || Object.hasOwn(own, ref) : kind === "room" ? areas.has(ref) : !ref && Object.hasOwn(PARTS, kind); };
  /** Übernimmt nur, was es gibt und was den richtigen Typ hat. Der Rest wird gemeldet: Ein Fehler beim Zeichnen risse die ganze Karte ab. */
  const block = (at: string, x: unknown): Block | undefined => {
    const out: Record<string, unknown> = {}, before = wrong.length, bad = (k: string) => { wrong.push(`${at}: ${k}`); };
    for (const [k, v] of Object.entries(object(x))) {
      if (k === "map" || k === "devices") { const all = Array.isArray(v) ? v.map((e) => (k === "map" ? tracker(e) : typeof e === "string" ? e : undefined)) : [], fine = all.filter((e) => e !== undefined); if (!fine.length || fine.length < all.length) bad(k); if (fine.length) out[k] = fine; }
      else if (k === "row") { const all = Array.isArray(v) ? v.map((b, n) => block(`${at}.row[${n}]`, b)).filter((b) => b) : []; if (!all.length) bad(k); else out[k] = all; }
      else if (k === "part") { if (typeof v === "string" && is_part(v)) out[k] = v; else wrong.push(`${at}.part: ${v}`); }
      else if (k === "size") { if (v === "flat" || v === "tall") out[k] = v; else bad(k); }
      else if (k === "card" ? !Object.keys(object(v)).length : k === "when" ? !rule(v) : k === "hours" ? typeof v !== "number" : k === "filter" ? typeof v !== "boolean" : !["text", "note", "list", "empty"].includes(k) || !word(v)) bad(k); else out[k] = typeof v === "number" && k !== "hours" ? String(v) : v;
    }
    const kinds = KINDS.filter((k) => k in out); if (kinds.length > 1) bad(kinds.join(" + ")); else if (!kinds.length && wrong.length === before) bad("?"); return kinds.length === 1 ? out as Block : undefined;
  };
  const take = (at: string, x: unknown, place = false): Page & { size?: Size } => {
    const out: Record<string, unknown> = {}; if (Object.keys(object(x)).length === 0 && !empty(x)) wrong.push(at);
    for (const [k, v] of Object.entries(object(x))) {
      if (empty(v) || (place && k === "page")) continue;
      if (k === "size" && place && (v === "flat" || v === "tall")) out[k] = v;
      else if (k === "blocks" && (!place || !object(x).page)) { if (Array.isArray(v)) out[k] = v.map((b, i) => block(`${at}.blocks[${i}]`, b)).filter((b) => b); else wrong.push(`${at}.${k}`); }
      else if (["name", "short", "icon"].includes(k)) { if (word(v)) out[k] = String(v); else wrong.push(`${at}.${k}`); }
      else if (["when", "count", "alert"].includes(k) ? rule(v) : k === "color" && (v === "grid" || paint(v))) out[k] = v;
      else wrong.push(["when", "count", "alert", "color"].includes(k) ? `${at}.${k}: ${v}` : `${at}: ${k}`);
    }
    return out as Page & { size?: Size };
  };
  for (const [name, x] of Object.entries(own)) { const known = Object.hasOwn(pages, name), page = { ...(known ? pages[name] : { name, icon: "file-outline" }), ...take("pages." + name, x) }; if (!known && !page.blocks?.length) wrong.push(`pages.${name}: blocks`); pages[name] = page; }
  /** Eine Seite, die sich über andere selbst enthält, zeichnete endlos. Jeder Verweis, der im Kreis führt, fällt weg, gesucht wird vorher. */
  const refs = new Map(Object.entries(pages).map(([name, page]) => [name, parts_in(page.blocks).filter((x) => x.startsWith("page/")).map((x) => split(x)[1])])), loops: string[] = [];
  const reaches = (from: string, to: string, seen = new Set<string>()): boolean => from === to || (!seen.has(from) && !!seen.add(from) && refs.get(from)!.some((x) => reaches(x, to, seen)));
  const without = (list: Block[], bad: string[]): Block[] => list.filter((b) => !b.part || !bad.includes(b.part)).map((b) => (b.row ? { ...b, row: without(b.row, bad) } : b));
  for (const [name, to] of refs) { const bad = to.filter((x) => reaches(x, name)).map((x) => "page/" + x); if (bad.length) { loops.push(name); pages[name] = { ...pages[name], blocks: without(pages[name].blocks!, bad) }; } }
  for (const [k, v] of Object.entries(object(c.limits))) if (!is_limit(k, v)) wrong.push(`limits: ${k}`);
  if (!empty(c.limits) && !Object.keys(object(c.limits)).length) wrong.push("limits");
  for (const k of Object.keys(layout)) if (!PLACES.includes(k as Place)) wrong.push("layout: " + k);
  const mine = PLACES.filter((p) => (c.desk ? p !== "home" : p !== "column" && p !== "main"));  // die anderen gehören zur anderen Karte
  const usual = standard(c, pages), places = {} as Record<Place, Item[]>;
  for (const place of PLACES) {
    if (!mine.includes(place)) { places[place] = []; continue; }
    let list = layout[place] as unknown; if (list !== undefined && list !== null && !Array.isArray(list)) { wrong.push("layout." + place); list = undefined; }
    const at = "layout." + place, items: Item[] = places[place] = [];
    for (const x of (list ?? usual[place]) as unknown[]) {
      const more = typeof x === "string" ? {} : object(x), name = typeof x === "string" ? x : String(more.page ?? JSON.stringify(x)), [kind, ref] = name.includes("/") ? split(name) : ["", name];
      const inline = STARTS.includes(place) && x === more && more.page === undefined && more.blocks !== undefined, extra: Page & { size?: Size } = x !== more ? {} : take(inline ? `${at}[${items.length}]` : `${at}.${name}`, more, true), size = place === "home" ? "flat" : "tall";
      if (inline) { if (extra.blocks?.length) items.push({ path: `blocks/${items.length}`, ...extra }); continue; }
      if (STARTS.includes(place) && kind !== "page" && is_part(name) && (!Object.hasOwn(own, name) || FIRST[place]!.includes(name))) items.push({ path: name, size, ...extra });
      else if (kind === "room" && areas.has(ref)) items.push({ path: name, ...extra });
      else if ((!kind || kind === "page") && Object.hasOwn(pages, ref)) items.push({ path: "page/" + ref, ...pages[ref], ...extra });
      else wrong.push(`${at}: ${name}`);
    }
  }
  const templates = new Set<string>(); for (const item of mine.flatMap((p) => places[p])) for (const x of [item.when, item.count, item.alert, item.color]) if (is_template(x)) templates.add(x);
  return { pages, places, wrong, loops, templates: [...templates] };
}
const object = (x: unknown): Record<string, unknown> => (x && typeof x === "object" && !Array.isArray(x) ? (x as Record<string, unknown>) : {});

/** Wahr sind `true`, Zahlen über 0 und die Wörter true, on, yes. */
export const is_true = (x: unknown) => x === true || +(x as number) > 0 || (typeof x === "string" && ["true", "on", "yes"].includes(x.trim().toLowerCase()));
/** Ergebnis einer Angabe: Template, eingebaute Zahl oder fester Wert. */
export function value_in(h: Hass, c: Config, x: unknown): { value?: unknown; error?: string } { return is_template(x) ? answer_of(h, x) : { value: typeof x === "string" && Object.hasOwn(NUMBERS, x) ? NUMBERS[x](h, c) : x }; }
/** Ohne Bedingung ja, ohne Antwort noch nicht. Ein Fehler blendet nichts aus, er steht auf der Startseite. */
export const is_shown = (h: Hass, c: Config, x: { when?: string }) => { if (x.when === undefined) return true; const a = value_in(h, c, x.when); return !!a.error || is_true(a.value); };

/** So steht ein Eintrag da. */
export interface Shown { path: string; name: string; /** für die Leiste */ short: string; icon: string; n: number; alert: boolean; /** CSS-Farbe */ color?: string; /** Vorzeichen des Netzes in Worten */ say: string }
const SAY: Record<Flow, string> = { bad: ", Netzbezug", good: ", Einspeisung", soft: "" };
/** Fertige Einträge einer Liste. Je Ansicht einer: Er merkt sich die Farbe des Netzes, sie pendelt sonst um null, und ob sich seit dem letzten Zeichnen etwas geändert hat. */
export class Shelf {
  private flow: Flow = "soft"; private drawn = "";
  private find(h: Hass, c: Config, items: Item[]): Shown[] {
    return items.filter((i) => is_shown(h, c, i)).map((i) => {
      const area = i.path.startsWith("room/") ? i.path.slice(5) : undefined, room = c.rooms.find((r) => r.area === area), name = i.name !== undefined ? t(i.name) : area ? h.areas[area]?.name ?? area : i.path;
      const n = value_in(h, c, i.count).value, grid = i.color === "grid", color = grid ? (this.flow = flow_of(h.states[c.grid ?? ""], this.flow, limit(c, "grid"))) : value_in(h, c, i.color).value;
      return { path: i.path, name, short: i.short !== undefined ? t(i.short) : name, icon: i.icon ?? room?.icon ?? (area && h.areas[area]?.icon) ?? "door", n: Math.max(0, Math.round(+(n as number) || 0)), alert: is_true(value_in(h, c, i.alert).value), color: PALETTE.includes(String(color)) ? `var(--h-${color})` : undefined, say: grid ? t(SAY[this.flow]) : "" };
    });
  }
  draw(h: Hass, c: Config, items: Item[]): Shown[] { const list = this.find(h, c, items); this.drawn = JSON.stringify(list); return list; }
  differs(h: Hass, c: Config, items: Item[]) { return JSON.stringify(this.find(h, c, items)) !== this.drawn; }
}

/** Meldungen für die Startseite: falsche Einträge und Templates, die Home Assistant nicht rechnen kann. */
export const troubles = (h: Hass, c: Config): string[] => { const b = board_of(c); return [...b.wrong.map((x) => t("Unbekannt in {}", x)), ...b.loops.map((x) => t("Die Seite „{}“ enthält sich selbst.", x)), ...b.templates.flatMap((x) => { const e = answer_of(h, x).error; return e ? [t("Fehler im Template: {}", e)] : []; })]; };
