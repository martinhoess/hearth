/** Regeln der Startseite. Rein und ohne DOM. */
import { digits_of } from "./text.ts";
import { run_text } from "./scale.ts";
import { LIMITS, type Hass, type Option, type Running, type State, ends_of, is_on, lost } from "./ha.ts";

const MINUTES: Record<string, number> = { h: 60, min: 1, minutes: 1, s: 1 / 60 };
const minutes_left = (s?: State) => (lost(s) ? NaN : +s!.state * (MINUTES[s!.attributes.unit_of_measurement] ?? NaN));
/** „0:42“ aus Minuten, Stunden oder Sekunden. Leer, wenn nichts bekannt oder nichts übrig ist. */
export const left_text = (s?: State): string => minutes_text(minutes_left(s));
function minutes_text(v: number): string {
  const m = Math.ceil(v - 1e-6); return m > 0 ? Math.floor(m / 60) + ":" + String(m % 60).padStart(2, "0") : "";
}

/** Wann es endet, in Millisekunden: Restzeit, sonst Zeitpunkt, sonst das Ende, das die Entität selbst nennt, etwa bei confirm_switch. NaN, wenn nichts davon bekannt ist. */
function end_at(states: Hass["states"], r: Running, now: number): number {
  const left = minutes_left(states[r.left ?? ""]), until = states[r.until ?? ""];
  return left > 0 ? now + left * 6e4 : lost(until) ? +(ends_of(states[r.entity], now)?.at ?? NaN) : Date.parse(until!.state);
}
/** Restzeit eines Eintrags im Laufbalken. */
export const rest_text = (states: Hass["states"], r: Running, now = Date.now()): string => minutes_text((end_at(states, r, now) - now) / 6e4);

/** Wie lange ein Eintrag mit `count_up` schon läuft: „40 s“, „12 min“, „1:05 h“. Leer ohne `count_up` oder solange ein Ende bekannt ist. */
export function since_text(states: Hass["states"], r: Running, now = Date.now()): string {
  const from = Date.parse(states[r.entity]?.last_changed ?? ""); if (!r.count_up || !(from > 0) || rest_text(states, r, now)) return "";
  const s = Math.max(0, Math.floor((now - from) / 1000)); return s < 60 ? s + " s" : run_text(Math.floor(s / 60));
}

/** Füllung des Laufbalkens in Prozent. Ohne eigenen Fortschritt aus Anfang und Ende: run_timer nennt beides (`started_at`), sonst zählt, seit wann das Ende feststeht oder das Gerät läuft. 0, wenn etwas davon fehlt. */
export function done_percent(states: Hass["states"], r: Running, now = Date.now()): number {
  if (r.alarm || r.press) return 100;
  const until = states[r.until ?? ""], end = end_at(states, r, now);
  const start = Date.parse((lost(until) ? states[r.entity]?.last_changed : until!.attributes.started_at !== undefined ? until!.attributes.started_at : until!.last_changed) ?? "");
  const v = r.progress ? +(states[r.progress]?.state ?? 0) : end > start ? ((now - start) / (end - start)) * 100 : 0;
  return Math.max(0, Math.min(100, v || 0));
}

/** Je kleiner, desto weiter vorn: Warnungen, dann die kürzeste Restzeit, zuletzt was keine kennt. Null zählt als unbekannt, so meldet es ein Drucker beim Vorbereiten. */
function urgency(states: Hass["states"], r: Running, now: number): number {
  const m = end_at(states, r, now) - now;
  return r.color === "warn" ? -Number.MAX_VALUE : m > 0 ? m : Number.MAX_VALUE;
}
/** `*On Battery*` trifft jeden Zustand, der das enthält: Eine USV hängt weitere Angaben an. */
const fits = (want: string, state: string) => (want.length > 2 && want.startsWith("*") && want.endsWith("*") ? state.includes(want.slice(1, -1)) : want === state);
const runs = (h: Hass, r: Running) => !(r.by_hand && h.states[r.entity]?.context?.parent_id) && (r.states ? r.states.some((x) => fits(x, h.states[r.entity]?.state ?? "")) : is_on(h.states[r.entity]));
/** Was gerade läuft, Dringendes zuerst, bei Gleichstand wie eingestellt. Eine Meldung verdrängt alles andere, mehr als drei passen nicht. */
export function running_now(h: Hass, list: Running[], now = Date.now()): Running[] {
  const on = list.filter((r) => (!r.cancel || [r.cancel].flat().some((id) => +(h.states[id]?.state ?? 0) > 0)) && runs(h, r)), alarm = on.filter((r) => r.alarm);
  return (alarm.length ? alarm : on).map((r) => ({ r, at: urgency(h.states, r, now) })).sort((a, b) => a.at - b.at).slice(0, 3).map((x) => x.r);
}

/** Farbe eines Eintrags, aus der Palette oder frei gewählt. */
export const run_color = (r: Running) => (r.color?.startsWith("#") ? r.color : `var(--h-${r.color ?? "good"})`);
/** Was ein laufendes Gerät gerade tut, etwa „Trocknen“. Leer, wenn es nichts meldet. */
export function phase_text(h: Hass, r: Running): string {
  const s = h.states[r.phase ?? ""]; return lost(s) ? "" : r.labels?.[s!.state] ?? h.formatEntityState?.(s!) ?? s!.state;
}
/** Bereich, in dessen Kachel die Phase steht. */
export const phase_room = (r: Running) => (r.phase ? r.room ?? /^room\/(.+)/.exec(r.open ?? "")?.[1] : undefined);
/** Das erste laufende Gerät dieses Raums, das eine Phase nennt. */
export const phase_in = (h: Hass, list: Running[], area: string) => list.find((r) => phase_room(r) === area && runs(h, r) && phase_text(h, r));

/** Montag bis Freitag, und keiner der Kalender (Urlaub, Feiertage) läuft. */
export const is_workday = (h: Hass, off: string[], now = new Date()) => now.getDay() % 6 !== 0 && !off.some((id) => h.states[id]?.state === "on");
/** `[10, 3]` heißt Oktober bis Ende März. */
export function in_season(months?: [number, number], now = new Date()): boolean {
  if (!months) return true; const [from, to] = months, m = now.getMonth() + 1; return from <= to ? m >= from && m <= to : m >= from || m <= to;
}
export const key_shown = (h: Hass, id: string, o?: Option, now?: Date) => !!h.states[id] && in_season(o?.months, now) && (!o?.workday || is_on(h.states[id]) || is_workday(h, o.workday, now));

export type Flow = "bad" | "good" | "soft";
/** Bezug rot, Einspeisung grün. Nahe null bleibt die Farbe stehen, dort pendelt ein geregelter Speicher ständig. */
export const flow_of = (s: State | undefined, before: Flow, near = LIMITS.grid): Flow => (lost(s) || isNaN(+s!.state) ? "soft" : +s!.state > near ? "bad" : +s!.state < -near ? "good" : before);

export const watts = (v?: number) => (v === undefined ? "–" : digits_of(Math.round(v)) + " W");
/** Drei Stellen reichen: „0,01“, „8,8“, „377“, „5.218“. */
export const kwh = (v?: number) => (v === undefined ? "–" : digits_of(v, { maximumFractionDigits: v >= 100 ? 0 : v >= 1 ? 1 : 2 }));
