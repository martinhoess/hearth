import type { Layout, Page } from "./layout.ts";
import { digits_of, locale, percent_text, t } from "./text.ts";

/** Der Ausschnitt von HAs `hass`, den hearth braucht. Alles hier ist rein und ohne DOM, also mit node testbar. */
export interface State { entity_id: string; state: string; attributes: Record<string, any>; last_changed?: string; /** `parent_id` hat ein Zustand, den eine Automation ausgelöst hat, die selbst auf einen Zustand oder ein Ereignis reagiert */ context?: { parent_id?: string | null } }
export interface Entity { entity_id: string; device_id?: string | null; area_id?: string | null; labels?: string[]; hidden?: boolean; /** „config“ oder „diagnostic“ */ entity_category?: string | null;
  platform?: string; translation_key?: string | null }
export interface Area { area_id: string; name: string; icon?: string | null; temperature_entity_id?: string | null; humidity_entity_id?: string | null }
export interface Hass {
  /** Sprache der Oberfläche, aus dem Profil */ language?: string; locale?: { time_format?: string; number_format?: string }; /** Tastenkürzel, aus dem Profil */ enableShortcuts?: boolean;
  /** aus dem Thema, `false` heißt hell */ themes?: { darkMode?: boolean };
  user?: { is_admin?: boolean }; services?: Record<string, Record<string, unknown>>; panels?: Record<string, { url_path: string; title?: string | null; icon?: string | null; require_admin?: boolean; show_in_sidebar?: boolean }>;
  formatEntityState?(state: State): string; localize?(key: string): string;
  states: Record<string, State>; entities: Record<string, Entity>; devices: Record<string, { area_id?: string | null; labels?: string[]; name?: string | null; name_by_user?: string | null; via_device_id?: string | null }>; areas: Record<string, Area>;
  callService(domain: string, service: string, data?: object, target?: object): Promise<unknown>;
  callWS<T>(message: object): Promise<T>;
  connection: { subscribeMessage<T>(callback: (message: T) => void, message: object, options?: { resubscribe?: boolean }): Promise<() => void>; addEventListener?(type: "ready" | "disconnected", run: () => void): void; removeEventListener?(type: "ready" | "disconnected", run: () => void): void };
  callApi<T>(method: "GET", path: string): Promise<T>;
  formatEntityAttributeValue?(state: State, attribute: string, value?: unknown): string;
}
/**
 * Abweichungen je Gerät, die HA nicht kennt. `confirm`: zweiter Tipp beim Ausschalten („off“) oder immer („always“). `active`: Entität, die sagt, ob es
 * wirklich läuft, etwa bei einer Waschmaschine an der Steckdose. `short`: Name auf dem schmalen Knopf. `verbs`: was ein Tipp tut, erst fürs Einschalten,
 * dann fürs Ausschalten („Einbuchen“, „Ausbuchen“). `timer`: Sensoren von run_timer, wenn das Gerät in HA kein eigenes Gerät hat. `workday`: Knopf nur Montag bis Freitag, solange keiner dieser Kalender läuft.
 * `power`: Sensor für die Leistung auf der Geräteseite, wenn er an einem anderen Gerät hängt. `low`: Messwert, unter dem ein Sensor auffällt. `high`: ab da leuchtet er im Raumkasten. `months`: erster und letzter Monat, in dem ihn der Raumkasten zeigt, auch über Neujahr.
 */
export interface Option { active?: string; icon?: string; color?: Color; name?: string; short?: string; group?: string; confirm?: "off" | "always"; labels?: Record<string, string>; verbs?: [string, string]; workday?: string[]; timer?: Timer; power?: string; low?: number; high?: number; months?: [number, number] }
export type Color = "light" | "lamp" | "heat" | "cool" | "good" | "bad" | "warn" | "plum";
/** `keys`: Knöpfe auf der Raumkarte am Desktop, höchstens fünf, `null` lässt einen Platz frei; ohne sie die ersten fünf Geräte. `head`: ein Knopf rechts im Kopf der Karte. */
export interface Room { area: string; icon?: string; light?: string | false; devices?: string[]; keys?: (string | null)[]; head?: string; /** draußen ist hohe Feuchte kein Warnzeichen */ outdoor?: boolean }
/** Eintrag im Laufbalken. `color`: auch als `#rrggbb`, damit er zu anderen Anzeigen passt. Läuft, wenn die Entität an ist oder in `states` steht, dort heißt `*x*` „enthält x“. `by_hand`: nicht, wenn eine Automation es eingeschaltet hat, die auf einen Zustand oder ein Ereignis reagiert (Uhrzeit und Start von HA vermerkt HA nicht, und nach einem Neustart ist die Herkunft vergessen). `left`: Restzeit, `until`: Zeitpunkt, sonst zählt `ends_at` der Entität, `count_up`: ohne bekanntes Ende steht da, seit wann es läuft, gezählt ab dem letzten Zustandswechsel, also nur für Entitäten mit einem einzigen laufenden Zustand, `progress`: Prozent, `phase`: was es gerade tut, `labels`: eigene Wörter dafür, ein leeres blendet die Phase aus. `open`: Pop-up. `url`: öffnet stattdessen eine andere App oder Seite. Statt etwas zu öffnen, drückt ein Tipp mit `press` diese Taste, mit `cancel` bricht der zweite Tipp den nächsten Timer dieser timer_list ab, bei mehreren den nächsten aus allen; sind alle leer, läuft nichts. */
export interface Running { entity: string; name: string; icon: string; color?: Color | `#${string}`; states?: string[]; by_hand?: boolean; left?: string; until?: string; count_up?: boolean; progress?: string; phase?: string; labels?: Record<string, string>; open?: string; /** Bereich, dessen Kachel die Phase auch zeigt, anstelle der Feuchte. Ohne steht sie nur im Laufbalken und in der Gerätezeile */ room?: string; url?: string; press?: string; cancel?: string | string[]; alarm?: boolean }
/** Kalender, der wichtigste zuerst. `home: false` steht nur in der Woche, `trim` fällt am Ende des Titels weg. `off`: Ganztägiges darin macht den Tag frei. `work`: Arbeit, fällt an freien Tagen überall weg. `today: false`: am Telefon nicht bei heute. `timed`: nur Termine mit Uhrzeit. */
export interface Calendar { entity: string; icon: string; color?: Color | "soft"; home?: boolean; trim?: string; off?: boolean; work?: boolean; today?: boolean; timed?: boolean }
/** Der Raum, in dem man ist. `keys`: feste Plätze je Zustand des Sensors, `null` lässt einen frei; ohne sie stehen die ersten vier Geräte da. `away`: Zustand für unterwegs. */
export interface Here { sensor: string; away: string; keys?: Record<string, (string | null)[]> }
/** Gerät auf der Karte. `off`: anfangs ausgeblendet. */
export interface Tracker { entity: string; name?: string; icon?: string; color?: Color; off?: boolean }
/** Pakete von heute, etwa von parcel_arrival. `list`: Sensor mit dem Attribut `parcels`, das nächste zuerst. `driver`: der Fahrer für die Karte, mit `distance_km`. */
export interface Parcels { list: string; driver?: string }
export interface Parcel { carrier?: string | null; /** Artikel, mit „; “ getrennt */ contents?: string | null; /** alle Pakete dieser Lieferung */ barcodes?: string[]; status?: string; planned_from?: string | null; planned_to?: string | null; stops?: number | null; /** mindestens einer mehr als `stops` */ stops_more?: boolean; /** nur bei `status` „delivered“ */ delivered_at?: string | null }
export const parcels_of = (h: Hass, p?: Parcels): Parcel[] => { const s = h.states[p?.list ?? ""]; return lost(s) ? [] : (s!.attributes.parcels as Parcel[] | undefined) ?? []; };
/** Energieseite. `now`: Werte neben dem Netz, `above` zeigt einen erst über dieser Grenze. `chart`: Verbrauch, dann Erzeugung. `solar`: Anlage mit eigenem Verlauf. */
export interface Energy { now: { entity: string; name: string; icon: string; color: Color; above?: number }[]; chart: string[]; solar?: { name: string; entity: string };
  sums: { name: string; icon: string; color: Color; day: string; month: string; year: string; tomorrow?: string }[] }
/** Zeilen der Systemseite. Mehrere Entitäten in einer Zeile ergeben eine Spanne. */
export interface Group { title: string; rows: { name: string; icon: string; entities: string[]; note?: { name: string; entity: string } }[] }
/** Karte für das ganze Haus am Desktop. */
export interface Home { name?: string; icon?: string; keys: (string | null)[] }
/** Vorhersage. `sensor`: eigener Fühler draußen, er steht groß auf der Wetterseite. */
export interface Weather { entity: string; sensor?: string }
/** `entity`: eine beliebige Entität des Druckers (bambu_lab), die übrigen findet hearth selbst. `ams`: wie viele angeschlossen sein sollen, ein fehlendes fällt dann auf. */
export interface Printer { entity: string; camera?: string; /** Sensor für die Leistung */ power?: string; /** Steckdose, steht da, wenn nichts druckt */ switch?: string; ams?: number }
/** Verweis auf eine andere App oder Seite. */
export interface Link { name: string; url: string; icon: string }
export interface Config { rooms: Room[]; /** statt der Sprache im Profil, „de“ oder „en“ */ language?: string; label: string; strip: string[]; options: Record<string, Option>;
  running: Running[]; calendars: Calendar[]; /** so weit reicht die Seite „Termine“, sonst 7 Tage, am Desktop 14 */ calendar_days?: number; /** ab wann etwas farbig wird und wie viel zu sehen ist, siehe `LIMITS`. `events` sind Termine je Tag auf der Startseite */ limits?: Partial<Record<Limit, number>>; here?: Here; cameras: string[]; grid?: string; map?: Tracker[]; parcels?: Parcels;
  energy?: Energy; weather?: Weather; printer?: Printer; /** Desktop: Bereiche in der Spalte neben der Leiste */ column: string[]; /** Desktop: Karte fürs ganze Haus */ home?: Home; /** Melder je Kamera, bei Bewegung läuft sie auf der Startseite live */ motion: Record<string, string>; system: Group[]; /** Gesprächsagent */ agent?: string; /** Liste hinter „Einkauf“, etwa todo.shopping */ shopping?: string; /** Listen vom Typ `timer_list`, die dieselben Timer führen, die bevorzugte zuerst */ timers: string[]; /** Kacheln unter „Mehr“ */ apps: Link[]; /** Knopf oben im Pop-up, je Seite */ links: Record<string, Link>; battery_label: string; /** Prozent. Unter `empty` rot, unter `weak` gelb und gezählt, unter `listed` gleich in der Liste */ battery_levels: { empty: number; weak: number; listed: number }; important_label: string; expose_label: string;
  /** Was wo steht, siehe layout.ts */ layout?: Layout; pages?: Record<string, Page>; /** setzt die Karte selbst */ desk?: boolean }
/** Grenzwerte, die eine Einstellung unter `limits` ändert. Temperaturen in °C, Fühler in °F werden umgerechnet. */
export const LIMITS = { cold: 16, warm: 24, damp: 75, grid: 20, consumers: 6, consumer_watts: 50 };
export type Limit = keyof typeof LIMITS | "events";
/** Ist die Angabe brauchbar? Anzahlen sind ganz und mindestens 1. */
export const is_limit = (key: string, v: unknown): v is number => (Object.hasOwn(LIMITS, key) || key === "events") && Number.isFinite(v) && ((v as number) >= 0 || ["cold", "warm"].includes(key)) && (!["events", "consumers"].includes(key) || (Number.isInteger(v) && (v as number) > 0));
export function limit(c: Pick<Config, "limits"> | undefined, key: Limit, usual = LIMITS[key as keyof typeof LIMITS]): number { const v = c?.limits?.[key]; return is_limit(key, v) ? v : usual; }
export const DEFAULTS: Omit<Config, "rooms"> = { label: "dashboard", strip: [], options: {}, running: [], calendars: [], cameras: [], column: [], motion: {}, system: [], timers: [], apps: [], links: {}, battery_label: "battery", battery_levels: { empty: 20, weak: 40, listed: 50 }, important_label: "important", expose_label: "expose" };

export const domain = (id: string) => id.slice(0, id.indexOf("."));
export const lost = (s?: State) => !s || s.state === "unavailable" || s.state === "unknown";
export const is_on = (s?: State) => !!s && !lost(s) && s.state !== "off";
/** Läuft das Gerät wirklich? Eine eingeschaltete Steckdose allein heißt das nicht immer. */
export const is_active = (h: Hass, id: string, o?: Option) => is_on(h.states[id]) && (!o?.active || is_on(h.states[o.active]));
export const is_damp = (room: Room, s?: State, c?: Config) => !room.outdoor && !lost(s) && +s!.state > limit(c, "damp");
export const area_of = (h: Hass, id: string) => h.entities[id]?.area_id ?? h.devices[h.entities[id]?.device_id ?? ""]?.area_id ?? null;

const COLOR: Record<string, Color> = { light: "lamp", climate: "heat", fan: "cool" };
export const color_of = (id: string, o?: Option): Color => o?.color ?? COLOR[domain(id)] ?? "good";
export const group_of = (id: string, o?: Option) => o?.group ?? (["climate", "fan"].includes(domain(id)) ? t("Klima") : domain(id) === "sensor" ? t("Werte") : t("Geräte"));

/** „Steckdose Heizdecke Wohnzimmer“ → „Heizdecke“: Vorsatz und Raumname fallen weg, sie stehen schon darüber. */
export function name_of(h: Hass, id: string, c: Pick<Config, "strip" | "options">): string {
  const own = c.options[id]?.name; if (own) return own;
  let n: string = h.states[id]?.attributes.friendly_name ?? id;
  for (const p of c.strip) if (n.startsWith(p + " ")) { n = n.slice(p.length + 1); break; }
  const a = h.areas[area_of(h, id) ?? ""]?.name;
  return a && n.endsWith(" " + a) ? n.slice(0, -a.length - 1) : n;
}

export const SWITCHES = ["light", "switch", "fan", "climate"];
/** Geräte und Licht eines Raums: ausdrücklich genannt oder über das Label. Versteckte (`hidden_by`) bleiben weg. Reihenfolge wie in `options`, der Rest danach nach Name. Sensoren mit dem Label stehen für sich, sie lassen sich nicht schalten. */
export function resolve_room(h: Hass, room: Room, c: Pick<Config, "label" | "options" | "strip">): { light?: string; devices: string[]; sensors: string[] } {
  const all = Object.values(h.entities).filter((e) => !e.hidden && e.labels?.includes(c.label) && area_of(h, e.entity_id) === room.area).map((e) => e.entity_id);
  const order = Object.keys(c.options), rank = (id: string) => { const i = order.indexOf(id); return i < 0 ? order.length : i; };
  all.sort((a, b) => rank(a) - rank(b) || name_of(h, a, c).localeCompare(name_of(h, b, c), locale()));
  const tagged = all.filter((id) => SWITCHES.includes(domain(id)));
  const light = room.light === false ? undefined : room.light ?? tagged.find((id) => domain(id) === "light");
  return { light, devices: (room.devices ?? tagged).filter((id) => id !== light), sensors: all.filter((id) => domain(id) === "sensor") };
}

/** Alles Schaltbare nach Raum: was ein Raum schon zeigt und was das Label freigibt. Räume in der eingestellten Reihenfolge, dann die übrigen, zuletzt ohne Bereich. */
export function all_devices(h: Hass, c: Config): [string, string[]][] {
  const ids = new Set(c.rooms.flatMap((r) => { const x = resolve_room(h, r, c); return x.light ? [x.light, ...x.devices] : x.devices; }));
  for (const e of Object.values(h.entities)) if (!e.hidden && e.labels?.includes(c.expose_label)) ids.add(e.entity_id);
  const rank = (a: string) => { const i = c.rooms.findIndex((r) => r.area === a); return i < 0 ? (a ? 99 : 100) : i; };
  const heater = (id: string) => domain(id) === "climate" && !!sibling(h, id, (e) => domain(e.entity_id) === "fan");  // steht schon auf der Seite des Lüfters
  const groups = Map.groupBy([...ids].filter((id) => h.states[id] && SWITCHES.includes(domain(id)) && !heater(id)), (id) => area_of(h, id) ?? "");
  return [...groups].sort(([a], [b]) => rank(a) - rank(b)).map(([a, list]) => [h.areas[a]?.name ?? t("Ganzes Haus"), list]);
}

/** Bricht den Timer ab, der als nächster abläuft. Die Liste zeigt HA nur auf Anfrage. */
export async function cancel_next(h: Hass, lists: string | string[]): Promise<void> {
  const r = await h.callWS<{ response: Record<string, { timers: { timer_id: string; remaining: number }[] }> }>({ type: "call_service", domain: "timer_list", service: "get_timers", service_data: { status: ["active"] }, target: { entity_id: lists }, return_response: true });
  const next = Object.entries(r.response).flatMap(([entity_id, x]) => x.timers.map((timer) => ({ entity_id, ...timer }))).sort((a, b) => a.remaining - b.remaining)[0];
  if (next) await h.callService("timer_list", "cancel_timer", { timer_id: next.timer_id }, { entity_id: next.entity_id });
}

/** Entität derselben Hardware, etwa der Timer von run_timer oder der Schwenkwinkel. */
export const sibling = (h: Hass, id: string, match: (e: Entity) => boolean) => {
  const d = h.entities[id]?.device_id;
  return d ? Object.values(h.entities).find((e) => e.device_id === d && match(e))?.entity_id : undefined;
};
export interface Timer { off: string; on?: string; /** übliche Laufzeit in Minuten */ usual?: string }
/** Von run_timer selbst: welche Entität welche Fühler hat. An einem Gerät mit zwei Schaltern ließe sich das sonst nur raten. */
let runs: Record<string, Record<string, string>> = {}, taken = new Set<string>();
/** Fragt nach. `true`, wenn sich etwas geändert hat. Ohne Antwort bleibt, was bekannt ist, und sonst gilt, was am selben Gerät hängt. */
/** Zählt neue Antworten. Mehrere Karten teilen sich eine, neu zeichnen muss jede. */
export let timers_known = 0;
export async function load_timers(h: Hass): Promise<boolean> {
  const got = await h.callWS<typeof runs>({ type: "run_timer/list" }).catch(() => undefined); if (!got || JSON.stringify(got) === JSON.stringify(runs)) return false;
  runs = got; timers_known++; taken = new Set(Object.values(got).flatMap((x) => Object.values(x))); return true;
}
/** Kennt run_timer schon alle seine Fühler? Kurz nach einem Neustart von HA noch nicht. */
export const timers_ready = (h: Hass) => Object.values(h.entities).every((e) => e.platform !== "run_timer" || taken.has(e.entity_id));
export function timer_of(h: Hass, id: string, o?: Option): Timer | undefined {
  const own = runs[id], by = (key: string) => (own ? own[key] : sibling(h, id, (e) => e.platform === "run_timer" && e.translation_key === key && !taken.has(e.entity_id)));
  const off = o?.timer?.off ?? by("off_time"); return off ? { off, on: o?.timer ? o.timer.on : by("on_time"), usual: by("default_minutes") } : undefined;
}
/** Nächste geplante Schaltung, nur wenn sie noch bevorsteht. */
export function plan_of(h: Hass, t: Timer | undefined, now = Date.now()): { what: "off" | "on"; at: Date } | undefined {
  for (const what of ["off", "on"] as const) {
    const s = t && t[what] ? h.states[t[what]!] : undefined;
    if (s && !lost(s) && Date.parse(s.state) > now) return { what, at: new Date(s.state) };
  }
  return undefined;
}

/** Schalter mit eigener Laufzeit nennen ihr Ende selbst, etwa confirm_switch. */
export function ends_of(s: State | undefined, now = Date.now()): { what: "off"; at: Date } | undefined {
  const end = Date.parse(s?.attributes.ends_at ?? ""); return is_on(s) && end > now ? { what: "off", at: new Date(end) } : undefined;
}

/** Zahl einer Entität, sonst nichts. */
export const value_of = (s?: State) => (lost(s) || s!.state.trim() === "" || isNaN(+s!.state) ? undefined : +s!.state);
export { clock } from "./text.ts";
export const number = (v: number, digits = 1) => digits_of(v, { maximumFractionDigits: digits });
export const degrees = (s?: State) => (lost(s) || isNaN(+s!.state) ? "" : digits_of(+s!.state, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + "°");
export const percent = (s?: State) => (lost(s) || isNaN(+s!.state) ? "" : percent_text(Math.round(+s!.state)));
/** Unter 16 °C kühl, über 24 °C warm. */
export function temperature_color(s: State, c?: Config) { const v = s.attributes.unit_of_measurement === "°F" ? (+s.state - 32) / 1.8 : +s.state; return v < limit(c, "cold") ? "cool" : v > limit(c, "warm") ? "heat" : "ink"; }
