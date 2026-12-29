import test from "node:test";
import assert from "node:assert/strict";
import { config, make_hass } from "./fixture.ts";
import { ends_of, temperature_color, degrees, group_of, is_active, is_damp, load_timers, name_of, timers_ready, plan_of, resolve_room, timer_of } from "../src/base/ha.ts";
import { dark_zero, downsample, line_path } from "../src/base/chart.ts";
import { next_stack } from "../src/base/route.ts";

const h = make_hass();
test("Name ohne Vorsatz und Raum", () => {
  assert.equal(name_of(h, "switch.blanket", config), "Heizdecke");
  assert.equal(name_of(h, "climate.living", config), "Heizung");
  assert.equal(name_of(h, "switch.fehlt", config), "switch.fehlt");
});
test("Raum baut sich aus dem Label, Verstecktes bleibt weg", () => {
  assert.deepEqual(resolve_room(h, { area: "living" }, config), { light: "light.living", devices: ["climate.living", "fan.living", "switch.blanket"], sensors: ["sensor.soil"] });
  assert.deepEqual(resolve_room(h, { area: "office" }, config).devices, ["switch.pc"]);
  assert.deepEqual(resolve_room(h, { area: "living", light: false, devices: ["fan.living"] }, config), { light: undefined, devices: ["fan.living"], sensors: ["sensor.soil"] });
  const g = make_hass(); g.entities["sensor.x"] = { entity_id: "sensor.x", area_id: "office", labels: ["dashboard"] }; const x = resolve_room(g, { area: "office" }, config); assert.deepEqual([x.devices, x.sensors], [["switch.pc"], ["sensor.x"]]);
  const own = { ...config, options: { "switch.blanket": {}, "fan.living": {} } }; assert.deepEqual(resolve_room(h, { area: "living" }, own).devices, ["switch.blanket", "fan.living", "climate.living"]);
});
test("Gruppen nach Art, Abweichung aus der Einstellung", () => {
  assert.equal(group_of("fan.living"), "Klima"); assert.equal(group_of("switch.pc"), "Geräte"); assert.equal(group_of("switch.blanket", { group: "Klima" }), "Klima");
});
test("Steckdose an heißt nicht, dass die Maschine läuft", () => {
  const g = make_hass(); assert.equal(is_active(g, "switch.pc"), true); assert.equal(is_active(g, "switch.pc", { active: "switch.blanket" }), false); assert.equal(is_active(g, "switch.pc", { active: "fehlt" }), false); assert.equal(is_active(g, "switch.pc", { active: "fan.living" }), true);
});
test("Feuchte warnt drinnen, draußen nicht", () => {
  const s = { entity_id: "x", state: "98", attributes: {} }; assert.equal(is_damp({ area: "a" }, s), true); assert.equal(is_damp({ area: "a", outdoor: true }, s), false); assert.equal(is_damp({ area: "a" }, undefined), false);
});
test("Timer hängt am selben Gerät, Vergangenes zählt nicht", () => {
  const t = timer_of(h, "fan.living"); assert.deepEqual(t, { off: "sensor.fan_living_next_stop", on: "sensor.fan_living_next_start", usual: "number.fan_living_default_run_time" });
  assert.equal(plan_of(h, t)?.what, "off"); assert.equal(plan_of(h, t, Date.now() + 864e5), undefined);
  assert.equal(timer_of(h, "climate.living"), undefined); assert.equal(timer_of(h, "switch.work"), undefined); assert.equal(timer_of(h, "switch.work", config.options["switch.work"])?.on, "sensor.work_next_start");
});
test("Zwei Schalter an einem Gerät: Der Timer gehört nur dem, den run_timer nennt", async () => {
  const g = make_hass(), near = { device_id: g.entities["switch.heater"].device_id, labels: [] }; g.entities["switch.beside"] = { entity_id: "switch.beside", ...near }; assert.equal(timer_of(g, "switch.beside")?.off, "sensor.heater_next_stop", "ohne Auskunft gilt das Gerät");
  assert.equal(timers_ready(g), false); assert.equal(await load_timers(g), true); assert.equal(timers_ready(g), true); assert.equal(await load_timers(g), false, "nichts Neues"); assert.equal(timer_of(g, "switch.beside"), undefined); assert.equal(timer_of(g, "switch.heater")?.usual, "number.heater_default_run_time");
  g.callWS = (() => Promise.reject(new Error("unbekannt"))) as never; assert.equal(await load_timers(g), false); assert.equal(timer_of(g, "switch.beside"), undefined, "ein Fehlschlag vergisst nichts");
  g.callWS = (async () => ({})) as never; assert.equal(await load_timers(g), true); assert.equal(timers_ready(g), false, "HA startet noch");
});
test("Farbe der Temperatur, auch in Fahrenheit", () => {
  const s = (state: string, unit_of_measurement: string) => ({ entity_id: "x", state, attributes: { unit_of_measurement } });
  assert.deepEqual([s("70", "°F"), s("80", "°F"), s("50", "°F"), s("20", "°C"), s("25", "°C")].map((x) => temperature_color(x)), ["ink", "heat", "cool", "ink", "heat"]); const own = { limits: { cold: 19, warm: 22, damp: 60 } } as never; assert.deepEqual([s("18", "°C"), s("23", "°C"), s("70", "°F")].map((x) => temperature_color(x, own)), ["cool", "heat", "ink"]); assert.deepEqual([undefined, own].map((c) => is_damp({ area: "a" }, s("70", "%"), c)), [false, true]);
});
test("Schalter mit eigenem Ende", () => {
  const now = Date.parse("2026-01-12T10:00:00Z"), s = (state: string, ends_at: unknown) => ({ entity_id: "switch.pause", state, attributes: { ends_at } });
  assert.deepEqual(ends_of(s("on", "2026-01-12T11:30:00+00:00"), now), { what: "off", at: new Date("2026-01-12T11:30:00Z") });
  for (const x of [s("off", "2026-01-12T11:30:00+00:00"), s("on", "2026-01-12T09:00:00+00:00"), s("on", null), s("on", undefined), undefined]) assert.equal(ends_of(x, now), undefined);
});
test("Unbekannte Werte ergeben keinen Text statt NaN", () => {
  assert.equal(degrees({ entity_id: "x", state: "unavailable", attributes: {} }), ""); assert.equal(degrees({ entity_id: "x", state: "7.8", attributes: {} }), "7,8°");
});
test("Mittelwerte: Lücken übernehmen den Wert davor", () => {
  assert.deepEqual(downsample([{ t: 0, v: 1 }, { t: 1, v: 3 }, { t: 30, v: 5 }], 4, 0, 40), [2, 2, 2, 5]); assert.deepEqual(downsample([], 4, 0, 40), []);
});
test("Nachts null, egal ob Aufgang oder Untergang als Nächstes kommt", () => {
  const at = (h: number) => Date.UTC(2026, 0, 12, h), v = new Array(24).fill(14), hours = (x: number[], now: number) => x.flatMap((y, i) => (y ? [new Date(now - 864e5 + (i + 0.5) * 36e5).getUTCHours()] : [])).sort((a, b) => a - b);
  for (const [now, rise, set] of [[at(19), at(32), at(40)], [at(12), at(32), at(16)], [at(3), at(8), at(16)]]) assert.deepEqual(hours(dark_zero(v, rise, set, now), now), [8, 9, 10, 11, 12, 13, 14, 15]);
  assert.deepEqual(dark_zero([1, 2], NaN, NaN), [1, 2]);
});
test("Linie bleibt rechts unter dem Wert in der Ecke", () => {
  const y = (p: string) => p.split(/[ML]/).slice(1).map((x) => +x.split(" ")[1]);
  const v = Array.from({ length: 48 }, (_, i) => i), ys = y(line_path(v, 300, 124, 72));
  assert.ok(Math.min(...ys.slice(31)) >= 69, String(Math.min(...ys.slice(31)))); assert.ok(Math.min(...y(line_path(v, 300, 124))) < 10); assert.equal(line_path([1], 300, 124), "");
});
test("Wege: vor, zurück, fremder Hash schließt", () => {
  assert.deepEqual(next_stack([], "#room/office"), ["room/office"]);
  assert.deepEqual(next_stack(["room/office", "device/fan.x"], "#room/office"), ["room/office"]);
  assert.deepEqual(next_stack(["room/office"], ""), []); assert.deepEqual(next_stack(["room/office"], "#anderes"), []);
  assert.deepEqual(next_stack([], "#page/week", ["week"]), ["page/week"]); assert.deepEqual(next_stack([], "#page/fehlt", ["week"]), []); assert.deepEqual(next_stack([], "#page/week"), []);
});
