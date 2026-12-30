import test from "node:test";
import assert from "node:assert/strict";
import { config, make_hass } from "./fixture.ts";
import { phase_in, phase_text, in_season, done_percent, flow_of, is_workday, key_shown, left_text, rest_text, running_now, since_text } from "../src/base/home.ts";
import { by_day, day_name, load_week, on_day, ranked_day, relevant, to_entry } from "../src/base/calendar.ts";
import { ticks } from "../src/base/chart.ts";

const s = (state: string, unit?: string) => ({ entity_id: "x", state, attributes: { unit_of_measurement: unit } });
test("Restzeit aus jeder Einheit, sonst leer", () => {
  assert.equal(left_text(s("42", "min")), "0:42"); assert.equal(left_text(s("0.7", "h")), "0:42"); assert.equal(left_text(s("1.43", "h")), "1:26"); assert.equal(left_text(s("90", "minutes")), "1:30"); assert.equal(left_text(s("61", "s")), "0:02");
  for (const x of [s("0", "min"), s("unknown", "min"), s("5"), s("abc", "min"), undefined]) assert.equal(left_text(x), "");
  const now = Date.parse("2026-01-01T10:00:00Z"); const until = (state: string) => rest_text({ b: s(state) }, { entity: "a", name: "", icon: "", until: "b" }, now); assert.equal(until("2026-01-01T10:14:00+00:00"), "0:14"); assert.equal(until("2026-01-01T09:00:00+00:00"), ""); assert.equal(until("unknown"), "");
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
test("Laufbalken zählt hoch, wenn kein Ende bekannt ist", () => {
  const now = Date.parse("2026-01-01T10:15:00Z"), since = (last_changed: string | undefined, more: object = { count_up: true }, b = s("unknown", "min")) => since_text({ a: { ...s("on"), last_changed }, b }, { entity: "a", name: "", icon: "", ...more }, now);
  assert.equal(since("2026-01-01T10:14:20+00:00"), "40 s"); assert.equal(since("2026-01-01T10:14:00+00:00"), "1 min"); assert.equal(since("2026-01-01T10:02:01+00:00"), "12 min"); assert.equal(since("2026-01-01T09:10:00+00:00"), "1:05 h");
  assert.equal(since("2026-01-01T10:15:03+00:00"), "0 s", "Uhr des Telefons geht nach"); assert.equal(since(undefined), ""); assert.equal(since("2026-01-01T10:02:00+00:00", {}), "", "nur auf Wunsch");
  assert.equal(since("2026-01-01T10:02:00+00:00", { count_up: true, left: "b" }, s("5", "min")), "", "die Restzeit geht vor"); assert.equal(since("2026-01-01T10:02:00+00:00", { count_up: true, left: "b" }), "13 min");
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
  assert.equal(flow_of(s("592"), "soft"), "bad"); assert.equal(flow_of(s("592"), "soft", 600), "soft"); assert.equal(flow_of(s("0.3"), "soft", 0), "bad"); assert.equal(flow_of(s("-330"), "bad"), "good"); assert.equal(flow_of(s("5"), "good"), "good"); assert.equal(flow_of(s("-5"), "bad"), "bad"); assert.equal(flow_of(s("unavailable"), "bad"), "soft"); assert.equal(flow_of(undefined, "bad"), "soft");
});
const cal = config.calendars[0], day = new Date(2026, 0, 12), all = (summary: string, a: string, b: string) => to_entry({ summary, start: { date: a }, end: { date: b } }, cal);
test("Termine je Tag: Ende gehört nicht dazu, Mehrtägiges steht an jedem Tag", () => {
  const list = [all("gestern", "2026-01-11", "2026-01-12"), all("lang", "2026-01-10", "2026-01-14"), all("heute", "2026-01-12", "2026-01-13"), to_entry({ summary: "früh", start: { dateTime: new Date(2026, 0, 12, 8).toISOString() }, end: { dateTime: new Date(2026, 0, 12, 9).toISOString() } }, cal)];
  const names = (d: Date, now: Date) => on_day(list, d, now).map((e) => e.title);
  assert.deepEqual(names(day, new Date(2026, 0, 12, 7)), ["lang", "heute", "früh"]); assert.deepEqual(names(day, new Date(2026, 0, 12, 10)), ["lang", "heute"]); assert.deepEqual(names(new Date(2026, 0, 13), new Date(2026, 0, 12, 7)), ["lang"]);
  assert.equal(list[2].start.getHours(), 0); assert.equal(list[3].all_day, false);
});
test("Termine am Telefon: Uhrzeit zuerst, Urlaub nicht heute, Arbeit nur an Arbeitstagen", () => {
  const main = { entity: "main", icon: "a" }, office = { entity: "office", icon: "b", work: true }, job = { entity: "job", icon: "c", work: true, timed: true }, feast = { entity: "feast", icon: "d", off: true }, leave = { entity: "leave", icon: "e", off: true, today: false }, chores = { entity: "chores", icon: "f", home: false };
  const d = (n: number) => `2026-12-${n}`, whole = (c: any, a: number, b: number, summary: string) => to_entry({ summary, start: { date: d(a) }, end: { date: d(b) } }, c), at = (c: any, n: number, from: string, to: string, summary: string) => to_entry({ summary, start: { dateTime: `${d(n)}T${from}:00` }, end: { dateTime: `${d(n)}T${to}:00` } }, c);
  const raw = [whole(main, 14, 15, "Spritze"), at(main, 14, "18:00", "19:00", "Essen"), whole(office, 14, 15, "Ablage"), whole(office, 15, 16, "Frist"), whole(office, 15, 17, "Messe"), whole(leave, 15, 16, "Urlaub"), whole(feast, 16, 17, "Feiertag"), whole(chores, 14, 15, "Putzen"),
    at(job, 14, "11:00", "12:00", "Planung"), at(job, 14, "08:45", "09:15", "Daily"), at(job, 15, "08:45", "09:15", "Daily"), at(job, 16, "08:45", "09:15", "Daily"), at(job, 17, "08:45", "09:15", "Daily"), whole(job, 14, 20, "Abwesend")];
  const start = new Date(2026, 11, 14), list = relevant(raw, start, 7), names = (n: number, now = start) => ranked_day(list, new Date(2026, 11, n), now).map((e) => e.title);
  assert.deepEqual(names(14), ["Daily", "Essen", "Spritze", "Ablage", "Planung"], "zweite Besprechung hinten, ohne Wiederkehrendes und Ganztägiges der Arbeit");
  assert.deepEqual(names(14, new Date(2026, 11, 14, 10)), ["Planung", "Essen", "Spritze", "Ablage"], "die nächste rückt nach");
  assert.deepEqual(names(15), ["Urlaub"], "morgen steht der Urlaub da, die Arbeit nicht"); assert.deepEqual(names(15, new Date(2026, 11, 15, 7)), [], "heute nicht");
  assert.deepEqual(names(16, new Date(2026, 11, 16, 7)), ["Feiertag"], "auch am Feiertag keine Arbeit, er selbst bleibt"); assert.deepEqual(names(17), ["Daily"]);
  const desk = (fits?: number) => { const d = by_day(list, 1, start, fits)[0]; return [...d.entries.map((x) => x.entry.title), d.more]; }; assert.deepEqual(desk(), ["Daily", "Planung", "Essen", "Spritze", "Ablage", "Putzen", 0]); assert.deepEqual(desk(4), ["Daily", "Essen", "Spritze", "Ablage", 2], "Privates verdrängt die zweite Besprechung"); assert.deepEqual(desk(6).slice(0, 2), ["Daily", "Planung"], "gezeigt nach Uhrzeit");
  const half = [at(leave, 14, "12:00", "17:00", "Halber Tag"), at(job, 14, "08:45", "09:15", "Daily")]; assert.equal(relevant(half, start, 7).length, 2, "nur Ganztägiges macht frei");
  const over = [whole(office, 15, 18, "Messe"), whole(leave, 15, 16, "Urlaub")]; assert.equal(relevant(over, start, 7).length, 2, "teils frei: bleibt in der Woche"); assert.deepEqual([14, 15, 16].map((n) => ranked_day(over, new Date(2026, 11, n), start).map((e) => e.title)), [[], ["Urlaub"], ["Messe"]], "aber nicht am freien Tag"); assert.deepEqual(by_day([over[0]], 9, start, 4, over).map((d) => [d.day.getDate(), ...d.entries.map((x) => x.entry.title)]), [[14], [16, "Messe"]], "am Desktop ab dem ersten Arbeitstag"); assert.equal(relevant([whole(office, 13, 15, "x"), whole(leave, 14, 15, "y")], start, 7).length, 1, "zählt erst ab heute");
});
test("Abgehaktes: ✅ vorn im Titel, steht hinter allem anderen", () => {
  const list = [all("✅ 🚚 Mülltonne", "2026-01-12", "2026-01-13"), all("🚚 Papiertonne", "2026-01-12", "2026-01-13"), all("Haken ✅ hinten", "2026-01-12", "2026-01-13")];
  assert.deepEqual(list.map((e) => [e.title, e.done]), [["Mülltonne", true], ["Papiertonne", false], ["Haken ✅ hinten", false]]);
  assert.deepEqual(ranked_day(list, day, day).map((e) => e.title), ["Papiertonne", "Haken ✅ hinten", "Mülltonne"]);
  const job = (h: number, summary: string) => to_entry({ summary, start: { dateTime: new Date(2026, 0, 12, h).toISOString() }, end: { dateTime: new Date(2026, 0, 12, h + 1).toISOString() } }, { ...cal, work: true });
  assert.deepEqual(ranked_day([job(9, "✅ Daily"), job(10, "Review"), list[1]], day, day).map((e) => e.title), ["Review", "Papiertonne", "Daily"], "der nächste offene Arbeitstermin bleibt vorn");
});
test("Laden: Arbeit an freien Tagen fehlt überall, geänderte Einstellung lädt neu", async () => {
  const job = { entity: "calendar.t_job", icon: "a", work: true }, leave = { entity: "calendar.t_leave", icon: "b", off: true }, now = new Date(2026, 11, 14, 7);
  const h = { callApi: async (_: string, path: string) => (path.includes("t_leave") ? [{ summary: "Frei", start: { date: "2026-12-15" }, end: { date: "2026-12-16" } }] : [14, 15].map((n) => ({ summary: "Daily " + n, start: { dateTime: `2026-12-${n}T08:45:00` }, end: { dateTime: `2026-12-${n}T09:15:00` } }))) } as never;
  assert.deepEqual((await load_week(h, [job, leave], now)).map((e) => e.title), ["Daily 14", "Frei"]);
  assert.deepEqual((await load_week(h, [{ ...job, work: false }, leave], now)).map((e) => e.title), ["Daily 14", "Daily 15", "Frei"]);
});
test("Tage mit Terminen: heute immer, leere Tage nie, Mehrtägiges einmal mit Ende", () => {
  const at = (h: number, d = 12) => new Date(2026, 0, d, h).toISOString(), list = [all("vorbei", "2026-01-11", "2026-01-12"), all("lang", "2026-01-10", "2026-01-14"), to_entry({ summary: "früh", start: { dateTime: at(8) }, end: { dateTime: at(9) } }, cal), all("Mittwoch", "2026-01-14", "2026-01-15"), all("spät", "2026-01-20", "2026-01-21")];
  const show = (l: typeof list, most: number, now: Date) => by_day(l, most, now).map((d) => [d.day.getDate(), ...d.entries.map((e) => e.entry.title + (e.until ? " bis " + e.until.getDate() : ""))]);
  assert.deepEqual(show(list, 5, new Date(2026, 0, 12, 7)), [[12, "früh", "lang bis 13"], [14, "Mittwoch"], [20, "spät"]]); assert.deepEqual(show(list, 2, new Date(2026, 0, 12, 10)), [[12, "lang bis 13"], [14, "Mittwoch"]]);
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
test("Phase: eigenes Wort, sonst das von Home Assistant, leer blendet aus", () => {
  const g = make_hass() as any, put = (id: string, state: string) => { g.states[id] = { entity_id: id, state, attributes: {} }; }, one = { entity: "binary_sensor.a", name: "A", icon: "a", phase: "sensor.a", labels: { Dry: "Trocknen", idle: "" }, open: "room/bath" }, two = { ...one, entity: "binary_sensor.b", name: "B", phase: "sensor.b" };
  g.formatEntityState = (s: { state: string }) => "HA " + s.state; put("binary_sensor.a", "on"); put("binary_sensor.b", "on"); put("sensor.a", "idle"); put("sensor.b", "Dry");
  assert.equal(phase_text(g, one), ""); assert.equal(phase_text(g, two), "Trocknen"); assert.equal(phase_in(g, [one, two], "bath")?.name, "B", "wer nichts sagt, wird übersprungen"); assert.equal(phase_in(g, [one, two], "office"), undefined); assert.equal(phase_in(g, [{ ...two, open: "page/printer", room: "office" }], "office")?.name, "B", "eigene Seite, Phase trotzdem im Raum");
  put("sensor.a", "Rinse"); assert.equal(phase_text(g, one), "HA Rinse"); assert.equal(phase_in(g, [one, two], "bath")?.name, "A"); put("binary_sensor.a", "off"); assert.equal(phase_in(g, [one, two], "bath")?.name, "B"); put("sensor.b", "unknown"); assert.equal(phase_in(g, [one, two], "bath"), undefined);
});
test("Laufbalken: Platzhalter im Zustand", () => {
  const g = make_hass() as any, ups = { entity: "sensor.ups_state", name: "USV", icon: "a", states: ["*On Battery*"], color: "warn" as const }, runs = (state: string, r = ups) => { g.states["sensor.ups_state"] = { entity_id: "sensor.ups_state", state, attributes: {} }; return running_now(g, [r]).length === 1; };
  assert.deepEqual(["On Battery", "On Battery, Battery Discharging", "Alarm, On Battery, Low Battery", "Online, Battery Charging", "Online", "unavailable"].map((x) => runs(x)), [true, true, true, false, false, false]);
  assert.equal(runs("running late", { ...ups, states: ["running"] }), false, "ohne Sterne weiter genau"); delete g.states["sensor.ups_state"]; assert.equal(running_now(g, [ups]).length, 0);
});

test("Laufbalken: by_hand zeigt nur, was keine Automation eingeschaltet hat", () => {
  const g = make_hass(), heater = { entity: "switch.frost", name: "Heizung", icon: "a", by_hand: true }, runs = (state: string, context?: { parent_id?: string | null }, r = heater) => {
    g.states["switch.frost"] = { entity_id: "switch.frost", state, attributes: {}, context }; return running_now(g, [r]).length === 1; };
  assert.equal(runs("on", { parent_id: null }), true, "Tipp in HA oder Taste am Gerät"); assert.equal(runs("on"), true); assert.equal(runs("on", { parent_id: "01A" }), false, "Automation");
  assert.equal(runs("off", { parent_id: null }), false); assert.equal(runs("on", { parent_id: "01A" }, { ...heater, by_hand: false }), true, "ohne den Schalter zählt alles");
});

test("Laufbalken: eigenes Ende der Entität, wenn until nichts nennt", () => {
  const g = make_hass() as any, now = Date.parse("2026-01-01T10:00:00Z"), car = { entity: "switch.car", name: "Auto", icon: "a", until: "sensor.car_stop" }, long = { entity: "switch.long", name: "Lang", icon: "a", until: "sensor.long_stop" };
  const put = (id: string, state: string, attributes: object = {}) => { g.states[id] = { entity_id: id, state, attributes, last_changed: "2026-01-01T09:55:00Z" }; }, both = () => running_now(g, [long, car], now).map((r) => r.name);
  put("switch.long", "on"); put("sensor.long_stop", "2026-01-01T10:40:00Z", { started_at: "2026-01-01T09:20:00Z" }); put("sensor.car_stop", "unknown", { started_at: null }); put("switch.car", "on", { ends_at: "2026-01-01T10:15:00Z" });
  assert.equal(rest_text(g.states, car, now), "0:15"); assert.equal(done_percent(g.states, car, now), 25); assert.deepEqual(both(), ["Auto", "Lang"], "die kürzere Restzeit zuerst");
  assert.equal(rest_text(g.states, { ...car, until: undefined }, now), "0:15"); assert.equal(rest_text(g.states, long, now), "0:40"); assert.equal(done_percent(g.states, long, now), (40 / 80) * 100);
  put("switch.car", "on", { ends_at: null }); assert.equal(rest_text(g.states, car, now), ""); assert.equal(done_percent(g.states, car, now), 0); assert.deepEqual(both(), ["Lang", "Auto"]);
  put("switch.car", "on", { ends_at: "2026-01-01T10:15:00Z" }); put("sensor.car_stop", "2026-01-01T10:05:00Z", { started_at: "2026-01-01T09:55:00Z" }); assert.equal(rest_text(g.states, car, now), "0:05", "until geht vor"); assert.equal(done_percent(g.states, car, now), 50);
});
