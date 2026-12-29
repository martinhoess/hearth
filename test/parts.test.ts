import test from "node:test";
import assert from "node:assert/strict";
import { DETAILS, PARTS, VIEWS, has, look_of, missing, split } from "../src/base/parts.ts";
import { dashboard_in, find_card, source_of } from "../src/base/source.ts";
import { EN } from "../src/base/text.ts";
import { config, make_hass } from "./fixture.ts";

test("Raster: jedes Teil nennt Spalten, Zeilen nur bei fester Höhe", () => {
  for (const [name, p] of Object.entries(PARTS)) for (const g of [p.grid.flat, p.grid.tall]) if (g) { assert.ok(g.columns >= 1 && g.columns <= 12 && (g.min_columns ?? 1) <= g.columns, name); assert.ok(g.rows === undefined || (g.rows >= (g.min_rows ?? 1)), name); }
  assert.deepEqual([PARTS.room.grid.flat!.rows, PARTS.room.grid.tall!.rows, PARTS.calendar.grid.flat!.rows], [1, undefined, 1]); for (const [name, p] of Object.entries(PARTS)) { assert.ok(p.grid.flat, name); assert.ok(!p.tall || p.grid.tall, name); }
});
test("jeder Name ist übersetzt", () => { for (const x of [...Object.values(PARTS), ...Object.values(VIEWS)]) for (const n of [x.name, "short" in x ? x.short : undefined]) assert.ok(!n || n in EN, n); });
test("Termine: Telefon eine Woche, Desktop zwei, einstellbar", () => {
  const days = (more: object) => { const c = { ...config, ...more }; return look_of(c, VIEWS.week)!.props!(c, "").days; };
  assert.deepEqual([days({}), days({ desk: true }), days({ calendar_days: 21 }), days({ desk: true, calendar_days: 10 })], [7, 14, 21, 10]); for (const calendar_days of [0, 1, -3, 1.5, "10", null]) assert.equal(days({ desk: true, calendar_days }), 14, String(calendar_days));
});
test("Was fehlt, steht mit Namen da", () => {
  assert.equal(missing({ ...config, here: undefined }, ["here", "rooms"]), "here"); assert.equal(missing({ ...config, rooms: [] }, ["here", "rooms"]), "rooms"); assert.equal(missing(config), undefined); assert.ok(!has({ ...config, calendars: [] }, "calendars"));
  assert.deepEqual(split("camera/a/b"), ["camera", "a/b"]); assert.equal(look_of({ ...config, desk: true }, DETAILS.camera)!.tag, "hearth-monitor"); assert.equal(look_of(config, DETAILS.camera)!.tag, "hearth-cameras");
});
test("Einstellung aus einem Dashboard", async () => {
  assert.deepEqual(["/dashboard-home/0", "dashboard-home", "lovelace", "/lovelace/2", ""].map(dashboard_in), ["dashboard-home", "dashboard-home", null, null, null]);
  const card = { type: "custom:hearth-desk", rooms: ["a"] }; assert.equal(find_card({ views: [{ cards: [{ type: "tile" }] }, { sections: [{ cards: [{ type: "vertical-stack", cards: [card] }] }] }] }), card); assert.equal(find_card({ views: [{ cards: [{ type: "custom:hearth-part" }] }] }), undefined);
  let calls = 0, down = true; const h: any = { ...make_hass(), connection: {}, callWS: async () => { calls++; if (down) throw new Error("weg"); return { views: [{ cards: [card] }] }; } };
  await assert.rejects(source_of(h, "x")); down = false; assert.equal(await source_of(h, "/x/0"), card); assert.equal(await source_of(h, "x"), card); assert.equal(calls, 2, "ein Fehlschlag wird nicht gemerkt, eine Antwort schon");
});
