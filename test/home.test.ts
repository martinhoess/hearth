import test from "node:test";
import assert from "node:assert/strict";
import { config, make_hass } from "./fixture.ts";
import { in_season, done_percent, flow_of, is_workday, key_shown, left_text, running_now, until_text } from "../src/base/home.ts";
import { by_day, day_name, load_week, on_day, to_entry } from "../src/base/calendar.ts";
import { ticks } from "../src/base/chart.ts";

const s = (state: string, unit?: string) => ({ entity_id: "x", state, attributes: { unit_of_measurement: unit } });
test("Restzeit aus jeder Einheit, sonst leer", () => {
  assert.equal(left_text(s("42", "min")), "0:42"); assert.equal(left_text(s("0.7", "h")), "0:42"); assert.equal(left_text(s("1.43", "h")), "1:26"); assert.equal(left_text(s("90", "minutes")), "1:30"); assert.equal(left_text(s("61", "s")), "0:02");
  for (const x of [s("0", "min"), s("unknown", "min"), s("5"), s("abc", "min"), undefined]) assert.equal(left_text(x), "");
  const now = Date.parse("2026-01-01T10:00:00Z"); assert.equal(until_text(s("2026-01-01T10:14:00+00:00"), now), "0:14"); assert.equal(until_text(s("2026-01-01T09:00:00+00:00"), now), ""); assert.equal(until_text(s("unknown"), now), "");
});
test("Laufbalken füllt sich: eigener Fortschritt, Timer, Restzeit", () => {
  const now = Date.parse("2026-01-01T10:15:00Z"), r = { entity: "a", name: "", icon: "" }, from = "2026-01-01T10:00:00+00:00";
  const done = (x: object, b?: object, c = s("on")) => done_percent({ a: c, b: { ...s("unknown"), ...b } }, { ...r, ...x }, now);
  const timer = (state: string, started_at: string | null) => done({ until: "b" }, { state, attributes: { started_at } });
  assert.equal(timer("2026-01-01T10:20:00+00:00", from), 75); assert.equal(timer("2026-01-01T10:10:00+00:00", from), 100); assert.equal(timer("2026-01-01T10:20:00+00:00", null), 0); assert.equal(timer("unknown", from), 0);
  assert.equal(done({ until: "b" }, { ...s("2026-01-01T10:20:00+00:00"), last_changed: from }), 75); assert.equal(done({ press: "button.x" }), 100);
  assert.equal(done({ left: "b" }, s("5", "minutes"), { ...s("on"), last_changed: from }), 75); assert.equal(done({ left: "b" }, s("unknown", "min"), { ...s("on"), last_changed: from }), 0);
  assert.equal(done({ progress: "b" }, s("58")), 58); assert.equal(done({ progress: "b" }), 0); assert.equal(done({}), 0); assert.equal(done({ alarm: true }), 100);
});
test("Laufbalken: nur Laufendes, Meldung verdrängt alles", () => {
  const h = make_hass(), names = () => running_now(h, config.running).map((r) => r.name), set = (id: string, v: string) => { h.states[id] = { ...h.states[id], state: v }; };
  assert.deepEqual(names(), []); set("sensor.printer", "running"); set("binary_sensor.washer", "on"); assert.deepEqual(names(), ["Wäsche", "3D-Druck"]);
  set("binary_sensor.washer", "unavailable"); assert.deepEqual(names(), ["3D-Druck"]); set("binary_sensor.water", "on"); assert.deepEqual(names(), ["Wasser in der Küche"]);
});
test("Laufbalken: kürzeste Restzeit zuerst, ohne Restzeit zuletzt, Warnung vorn", () => {
  const now = Date.parse("2026-01-01T10:00:00Z"), h = make_hass(), item = (name: string, more: object = {}) => ({ entity: "on", name, icon: "", ...more });
  h.states = { on: s("on"), h1: s("1.5", "h"), m20: s("20", "min"), t5: s("2026-01-01T10:05:00+00:00"), weg: s("unknown", "min"), null: s("0", "min") };
  const names = (...list: ReturnType<typeof item>[]) => running_now(h, list, now).map((r) => r.name);
  const lang = item("lang", { left: "h1" }), mittel = item("mittel", { left: "m20" }), kurz = item("kurz", { until: "t5" }), offen = item("offen"), weg = item("weg", { left: "weg" }), warnung = item("Warnung", { color: "warn" });
  assert.deepEqual(names(offen, lang, mittel, kurz), ["kurz", "mittel", "lang"]); assert.deepEqual(names(offen, weg, kurz), ["kurz", "offen", "weg"]); assert.deepEqual(names(item("bereitet vor", { left: "null" }), lang), ["lang", "bereitet vor"]); assert.deepEqual(names(lang, mittel, kurz, warnung), ["Warnung", "kurz", "mittel"]);
});
test("Arbeitstag: Wochenende und Kalender zählen, ein eingeschalteter Knopf bleibt", () => {
  const h = make_hass(), o = config.options["switch.work"], mon = new Date(2026, 0, 12, 9), sun = new Date(2026, 0, 11, 9), sat = new Date(2026, 0, 10, 9);
  assert.equal(is_workday(h, [], mon), true); assert.equal(is_workday(h, [], sun), false); assert.equal(is_workday(h, [], sat), false); assert.equal(key_shown(h, "switch.work", o, mon), true); assert.equal(key_shown(h, "switch.work", o, sun), false);
  h.states["calendar.holidays"] = { ...h.states["calendar.holidays"], state: "on" }; assert.equal(key_shown(h, "switch.work", o, mon), false);
  h.states["switch.work"] = { ...h.states["switch.work"], state: "on" }; assert.equal(key_shown(h, "switch.work", o, sun), true); assert.equal(key_shown(h, "switch.fehlt", undefined, mon), false); assert.equal(key_shown(h, "switch.pc", undefined, sun), true);
});
test("Monate, auch über Neujahr", () => {
  const at = (m: number, d = 15) => new Date(2026, m - 1, d), winter: [number, number] = [10, 3];
  assert.deepEqual([at(10, 1), at(12), at(1), at(3, 31), at(4, 1), at(7), at(9, 30)].map((d) => in_season(winter, d)), [true, true, true, true, false, false, false]); assert.deepEqual([at(4), at(5), at(8), at(9)].map((d) => in_season([5, 8], d)), [false, true, true, false]); assert.equal(in_season(undefined, at(7)), true);
});
test("Blitz: rot, grün, nahe null bleibt die Farbe", () => {
  assert.equal(flow_of(s("592"), "soft"), "bad"); assert.equal(flow_of(s("-330"), "bad"), "good"); assert.equal(flow_of(s("5"), "good"), "good"); assert.equal(flow_of(s("-5"), "bad"), "bad"); assert.equal(flow_of(s("unavailable"), "bad"), "soft"); assert.equal(flow_of(undefined, "bad"), "soft");
});
const cal = config.calendars[0], day = new Date(2026, 0, 12), all = (summary: string, a: string, b: string) => to_entry({ summary, start: { date: a }, end: { date: b } }, cal);
test("Termine je Tag: Ende gehört nicht dazu, Mehrtägiges steht an jedem Tag", () => {
  const list = [all("gestern", "2026-01-11", "2026-01-12"), all("lang", "2026-01-10", "2026-01-14"), all("heute", "2026-01-12", "2026-01-13"), to_entry({ summary: "früh", start: { dateTime: new Date(2026, 0, 12, 8).toISOString() }, end: { dateTime: new Date(2026, 0, 12, 9).toISOString() } }, cal)];
  const names = (d: Date, now: Date) => on_day(list, d, now).map((e) => e.title);
  assert.deepEqual(names(day, new Date(2026, 0, 12, 7)), ["lang", "heute", "früh"]); assert.deepEqual(names(day, new Date(2026, 0, 12, 10)), ["lang", "heute"]); assert.deepEqual(names(new Date(2026, 0, 13), new Date(2026, 0, 12, 7)), ["lang"]);
  assert.equal(list[2].start.getHours(), 0); assert.equal(list[3].all_day, false);
});
test("Tage mit Terminen: heute immer, leere Tage nie, Mehrtägiges einmal mit Ende", () => {
  const at = (h: number, d = 12) => new Date(2026, 0, d, h).toISOString(), list = [all("vorbei", "2026-01-11", "2026-01-12"), all("lang", "2026-01-10", "2026-01-14"), to_entry({ summary: "früh", start: { dateTime: at(8) }, end: { dateTime: at(9) } }, cal), all("Mittwoch", "2026-01-14", "2026-01-15"), all("spät", "2026-01-20", "2026-01-21")];
  const show = (l: typeof list, most: number, now: Date) => by_day(l, most, now).map((d) => [d.day.getDate(), ...d.entries.map((e) => e.entry.title + (e.until ? " bis " + e.until.getDate() : ""))]);
  assert.deepEqual(show(list, 5, new Date(2026, 0, 12, 7)), [[12, "lang bis 13", "früh"], [14, "Mittwoch"], [20, "spät"]]); assert.deepEqual(show(list, 2, new Date(2026, 0, 12, 10)), [[12, "lang bis 13"], [14, "Mittwoch"]]);
  assert.deepEqual(show(list, 5, new Date(2026, 0, 13, 7)), [[13, "lang"], [14, "Mittwoch"], [20, "spät"]]); assert.deepEqual(show([], 5, day), [[12]]);
});
test("Skala: runde Werte, höchstens fünf, alles liegt darin", () => {
  assert.deepEqual(ticks(0, 1750), [0, 500, 1000, 1500, 2000]); assert.deepEqual(ticks(20, 20), [19, 19.5, 20, 20.5, 21]); assert.deepEqual(ticks(0, 0), [0, 0.5, 1, 1.5, 2]);
  for (const [lo, hi] of [[-330, 2900], [15, 21], [0, 3], [-12, -4], [0, 11000], [0.2, 0.4], [99, 101]]) { const t = ticks(lo, hi); assert.ok(t.length >= 2 && t.length <= 5 && t[0] <= lo && t.at(-1)! >= hi, `${lo}…${hi}: ${t}`); }
});
test("Titel ohne Bildzeichen und Zusatz, Tage in Worten", () => {
  assert.equal(all("🚚 Tonne (privat)", "2026-01-12", "2026-01-13").title, "Tonne"); assert.equal(all("1. Feiertag", "2026-01-12", "2026-01-13").title, "1. Feiertag"); assert.equal(all("", "2026-01-12", "2026-01-13").title, "Termin");
  const now = new Date(2026, 0, 12, 23, 59); assert.equal(day_name(new Date(2026, 0, 10), now), "Heute"); assert.equal(day_name(new Date(2026, 0, 13), now), "Morgen"); assert.equal(day_name(new Date(2026, 0, 14), now), "Mi 14.");
});
test("Woche: antwortet ein Kalender nicht, gilt sein letzter Stand, und es wird bald neu gefragt", async () => {
  const log: unknown[] = [], h = make_hass(log), api = h.callApi; let broken = ["calendar.waste"];
  h.callApi = (m, p) => (broken.some((b) => p.includes(b)) ? Promise.reject(new Error("weg")) : api.call(h, m, p)) as never;
  assert.equal((await load_week(h, config.calendars)).length, 6); broken = [];
  assert.equal((await load_week(h, config.calendars)).length, 8); const n = log.length; await load_week(h, config.calendars); assert.equal(log.length, n);
  broken = config.calendars.map((c) => c.entity); assert.equal((await load_week(h, config.calendars, new Date(Date.now() + 864e5))).length, 8);
  broken = ["calendar.neu"]; await assert.rejects(load_week(h, [{ entity: "calendar.neu", icon: "calendar" }]));
});
