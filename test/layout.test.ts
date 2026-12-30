import test from "node:test";
import assert from "node:assert/strict";
import { config, make_hass } from "./fixture.ts";
import { type Config, limit } from "../src/base/ha.ts";
import type { Block, Place } from "../src/base/layout.ts";
import { NUMBERS, Shelf, board_of, is_ready, is_true, troubles } from "../src/base/layout.ts";
import { places_of } from "../src/base/find.ts";

const h = make_hass(), make = (more: object = {}): Config => ({ ...config, ...more }), paths = (c: Config, place: "bar" | "more" | "home" | "column" | "main") => board_of(c).places[place].map((i) => i.path.replace("page/", "")).join();
const show = (c: Config, place: "bar" | "more") => new Shelf().draw(h, c, board_of(c).places[place]);

test("Standard: Plätze wie bisher", () => {
  const phone = make(), desk = make({ desk: true, column: ["bath", "fehlt"], printer: { entity: "sensor.printer" } });
  assert.equal(paths(phone, "bar"), "energy,shop,agent,more"); assert.equal(paths(phone, "more"), "timers,batteries,system,map,parcels"); assert.equal(paths(make({ printer: { entity: "sensor.printer" } }), "more"), "timers,batteries,system,map,parcels,printer"); assert.equal(paths(phone, "home"), "calendar,here,cameras,rooms");
  assert.equal(paths(desk, "bar"), "shop,agent,map,parcels,printer,batteries,system,more"); assert.equal(paths(desk, "more"), ""); assert.equal(paths(desk, "column"), "calendar,room/bath,power,running"); assert.equal(paths(desk, "main"), "cameras,house,rooms,sky");
  assert.equal(paths(make({ desk: true, map: undefined, parcels: undefined, agent: undefined }), "bar"), "shop,batteries,system,more"); for (const c of [phone, desk]) { assert.deepEqual(board_of(c).wrong, []); assert.deepEqual(board_of(c).templates, []); }
});
test("Verschieben: Die Liste ersetzt nur ihren Ort", () => {
  const c = make({ desk: true, layout: { bar: ["shop", "more"], more: ["parcels"] } }); assert.equal(paths(c, "bar"), "shop,more"); assert.equal(paths(c, "more"), "parcels"); assert.equal(paths(c, "main"), "cameras,house,rooms,sky");
});
test("Angabe am Ort schlägt die der Seite, die schlägt den Standard", () => {
  const c = make({ pages: { system: { name: "Technik", icon: "nas" } }, layout: { bar: [{ page: "system", name: "Netz", count: "shopping" }], more: ["system"] } });
  assert.deepEqual(show(c, "bar").map((e) => [e.name, e.icon, e.n]), [["Netz", "nas", 0]]); assert.deepEqual(show(c, "more").map((e) => e.name), ["Technik"]);
});
test("Kurzer Name nur in der Leiste, „Geräte“ am Desktop ohne Zahl", () => {
  const c = make({ desk: true, printer: { entity: "sensor.printer" } }), by = (p: string) => show(c, "bar").find((e) => e.path === "page/" + p)!; assert.deepEqual([by("printer").short, by("printer").name], ["3D-Druck", "3D-Drucker"]);
  assert.equal(NUMBERS.problems(h, c), 1); assert.deepEqual([by("more").name, by("more").n], ["Geräte", 0]); assert.equal(show(make(), "bar").find((e) => e.path === "page/more")!.n, 1);
});
test("Schwellen der Batterien gelten für jede Zahl", () => {
  const low = make_hass(); low.states["sensor.door_battery"] = { ...low.states["sensor.door_battery"], state: "35" }; const c = make(), other = make({ battery_levels: { empty: 10, weak: 30, listed: 50 } });
  assert.deepEqual([NUMBERS.weak_batteries(low, c), NUMBERS.empty_batteries(low, c), NUMBERS.problems(low, c)], [2, 1, 1]); assert.deepEqual([NUMBERS.weak_batteries(low, other), NUMBERS.empty_batteries(low, other), NUMBERS.problems(low, other)], [1, 0, 0]);
});
test("Falsches wird gemeldet, der Rest bleibt", () => {
  const c = make({ layout: { bar: ["paket", "shop", { page: "agent", wenn: "x" }, 7], leiste: [], more: "shop", home: ["rooms", "room/fehlt"] }, pages: { robot: { name: "Mäher" }, shop: { count: "einkauf" }, wash: { blocks: [{ text: "ok" }, { txt: "?" }] } } });
  assert.equal(paths(c, "bar"), "shop,agent"); assert.equal(paths(c, "more"), "timers,batteries,system,map,parcels"); assert.equal(paths(c, "home"), "rooms");
  assert.deepEqual(new Set(board_of(c).wrong), new Set(["pages.robot: blocks", "pages.shop.count: einkauf", "pages.wash.blocks[1]: txt", "layout: leiste", "layout.bar: paket", "layout.bar.agent: wenn", "layout.bar: 7", "layout.more", "layout.home: room/fehlt"])); assert.equal(board_of(c).pages.wash.blocks!.length, 1);
  assert.ok(troubles(h, c).includes("Unbekannt in layout.bar: paket")); for (const x of [{ layout: null, pages: null }, { layout: [], pages: "x" }]) assert.equal(paths(make(x), "bar"), "energy,shop,agent,more");
});
test("Falsche Typen reißen nichts ab und werden gemeldet", () => {
  const blocks = [{ map: "device_tracker.a" }, { map: ["device_tracker.a", 5] }, { devices: "switch.pc" }, { card: "tile" }, { text: "a", when: "parcel" }, { text: ["a"] }, { text: "a", list: "b" }, null, { map: ["device_tracker.b"], filter: true }, { note: "x", when: true }];
  const c = make({ pages: { shop: { name: true, short: false, icon: false, color: "blau" }, agent: "Hilfe", week: { icon: 5 }, own: { blocks }, leer: { blocks: [] } }, layout: { bar: ["shop", "agent", "week", { page: "own", blocks: [] }] } }), b = board_of(c);
  assert.deepEqual(show(c, "bar").map((e) => [e.short, e.icon]), [["Einkauf", "cart-outline"], ["Agent", "creation"], ["Termine", "5"], ["own", "file-outline"]]); assert.deepEqual(b.pages.own.blocks!.map((x) => Object.keys(x).join()), ["map", "text", "map,filter"]); assert.equal(b.pages.own.blocks![2].map![0].entity, "device_tracker.b");
  for (const x of ["pages.shop.name", "pages.shop.short", "pages.shop.icon", "pages.shop.color: blau", "pages.agent", "pages.own.blocks[0]: map", "pages.own.blocks[1]: map", "pages.own.blocks[2]: devices", "pages.own.blocks[3]: card", "pages.own.blocks[4]: when", "pages.own.blocks[5]: text", "pages.own.blocks[6]: text + list", "pages.own.blocks[7]: ?", "pages.own.blocks[9]: ?", "pages.leer: blocks", "layout.bar.own: blocks"]) assert.ok(b.wrong.includes(x), x + " fehlt in " + b.wrong);
});
test("Orte der anderen Karte stören nicht", () => { const layout = { column: ["room/fehlt"], main: ["quatsch"], home: ["unsinn"] }; assert.deepEqual(board_of(make({ layout })).wrong, ["layout.home: unsinn"]); assert.deepEqual(board_of(make({ layout, desk: true })).wrong, ["layout.column: room/fehlt", "layout.main: quatsch"]); });
test("Eine Seite geht vor, wenn „page/“ davorsteht, sonst der gleichnamige Teil", () => { const c = make({ layout: { home: ["energy", "page/week", "calendar"] } }); assert.equal(board_of(c).places.home.map((i) => i.path).join(), "page/energy,page/week,calendar"); });
test("Wahr", () => { for (const x of [true, 1, 0.5, "on", "True", " yes ", "3"]) assert.ok(is_true(x), String(x)); for (const x of [false, 0, -1, "off", "", "0", "unavailable", undefined, null, NaN]) assert.ok(!is_true(x), String(x)); });
test("Nur Templates, die dieses Gerät braucht", () => { const a = "{{ a }}", b = "{{ b }}"; const c = make({ layout: { bar: [{ page: "shop", when: a, count: a }], column: [{ page: "calendar", when: b }] } }); assert.deepEqual(board_of(c).templates, [a]); assert.deepEqual(board_of({ ...c, desk: true }).templates.sort(), [a, b]); });
test("Suche kennt eigene und umbenannte Seiten", () => {
  const c = make({ desk: true, pages: { map: { name: "Landkarte" }, robot: { name: "Mäher", blocks: [{ text: "steht" }] } } }), names = places_of(h, c).items.filter((i) => i.key.startsWith("page/")).map((i) => i.name);
  for (const x of ["Landkarte", "Mäher", "Geräte"]) assert.ok(names.includes(x), x); assert.ok(!names.includes("Wetter")); assert.ok(is_ready(make({ parcels: undefined }), "parcels", { parcels: { blocks: [] } }));
});
test("Jedes Teil an jedem Ort, die Größe gibt der Ort vor", () => {
  const all = ["calendar", { page: "power", size: "tall" }, "house", "sky", "running", "room/bath", { page: "room/bath", size: "tall" }], show = (c: Config, p: Place) => board_of(c).places[p].map((i) => `${i.path} ${i.size}`).join();
  assert.equal(show(make({ layout: { home: all } }), "home"), "calendar flat,power tall,house flat,sky flat,running flat,room/bath flat,room/bath tall"); assert.equal(show(make({ desk: true, layout: { main: ["cameras", { page: "room/bath", size: "flat" }] } }), "main"), "cameras tall,room/bath flat");
  const c = make({ layout: { home: ["rooms", { blocks: [{ text: "Hallo" }, { txt: "?" }], when: "parcels" }, { size: "tall" }, { page: "rooms", size: "riesig" }], bar: ["power", "shop"] } }), b = board_of(c);
  assert.deepEqual(b.places.home.map((i) => [i.path, i.when, i.blocks?.length]), [["rooms", undefined, undefined], ["blocks/1", "parcels", 1], ["rooms", undefined, undefined]]); assert.equal(paths(c, "bar"), "shop");
  for (const x of ["layout.home[1].blocks[1]: txt", "layout.home.rooms: size", "layout.bar: power"]) assert.ok(b.wrong.includes(x), x + " fehlt in " + b.wrong);
});
test("Teile und Reihen als Bausteine", () => {
  const c = make({ pages: { own: { blocks: [{ row: [{ part: "room/bath" }, { part: "room/fehlt" }, { text: "x" }] }, { part: "calendar", size: "tall" }, { part: "paket" }, { part: "page/shop" }, { row: "x" }, { row: [] }, { part: "calendar", size: 3 }] } } }), b = board_of(c);
  assert.deepEqual(b.pages.own.blocks, [{ row: [{ part: "room/bath" }, { text: "x" }] }, { part: "calendar", size: "tall" }, { part: "page/shop" }, { part: "calendar" }]);
  for (const x of ["pages.own.blocks[0].row[1].part: room/fehlt", "pages.own.blocks[2].part: paket", "pages.own.blocks[4]: row", "pages.own.blocks[5]: row", "pages.own.blocks[6]: size"]) assert.ok(b.wrong.includes(x), x + " fehlt in " + b.wrong);
});
test("im Kreis: Seiten werden gemeldet und dort nicht gezeigt", () => {
  const part = (p: string) => ({ part: "page/" + p }), b = board_of(make({ pages: { a: { blocks: [{ text: "a" }, { row: [part("b")] }] }, b: { blocks: [part("a"), { text: "b" }] }, self: { blocks: [part("self"), { text: "s" }] }, twice: { blocks: [part("self"), part("self")] } } }));
  assert.deepEqual([b.loops, b.wrong], [["a", "b", "self"], []]); assert.deepEqual(b.pages.a.blocks, [{ text: "a" }, { row: [] }]); assert.deepEqual(b.pages.b.blocks, [{ text: "b" }]);
  const plain = board_of(make({ pages: { c: { blocks: [part("a")] }, a: { blocks: [part("b")] }, b: { blocks: [part("a")] } } })); assert.deepEqual(plain.loops, ["a", "b"], "c führt nur hin"); assert.deepEqual([plain.pages.a.blocks, plain.pages.b.blocks, plain.pages.c.blocks], [[], [], [part("a")]]); assert.equal(b.pages.twice.blocks!.length, 2, "zweimal dasselbe ist kein Kreis");
  const walk = (list: Block[], left = 20): void => { assert.ok(left, "endet nicht"); for (const x of list) { if (x.row) walk(x.row, left - 1); if (x.part?.startsWith("page/")) walk(b.pages[x.part.slice(5)].blocks ?? [], left - 1); } }; for (const p of Object.values(b.pages)) walk(p.blocks ?? []);
});
test("Eigene Seiten behalten ihren Namen, wo es das Teil früher nicht gab; Leisten nehmen keine losen Bausteine", () => {
  const own = { name: "Strom", blocks: [{ text: "x" }] }, c = make({ pages: { power: own, rooms: own }, layout: { home: ["power", "rooms"], bar: [{ blocks: [{ text: "x" }] }, "shop"], column: ["power"] } });
  assert.equal(board_of(c).places.home.map((i) => i.path).join(), "page/power,rooms"); assert.equal(paths(c, "bar"), "shop"); assert.equal(board_of(c).wrong.length, 1); assert.equal(paths({ ...c, desk: true }, "column"), "power");
});
test("Grenzwerte: Unbrauchbares wird gemeldet, dann gilt der Standard", () => {
  const below = make({ limits: { grid: -20, damp: -1, consumer_watts: -5, cold: -10 } }); assert.deepEqual(board_of(below).wrong, ["limits: grid", "limits: damp", "limits: consumer_watts"]); assert.equal(limit(below, "cold"), -10);
  const c = make({ limits: { cold: 18, warm: "24", events: 0, consumers: 2.5, kalt: 3, damp: null, grid: 0 } }); assert.deepEqual([limit(c, "cold"), limit(c, "warm"), limit(c, "events", 2), limit(c, "consumers"), limit(c, "damp"), limit(c, "grid"), limit(make(), "consumer_watts")], [18, 24, 2, 6, 75, 0, 50]);
  assert.deepEqual(board_of(c).wrong, ["limits: warm", "limits: events", "limits: consumers", "limits: kalt", "limits: damp"]); assert.deepEqual(board_of(make({ limits: 16 })).wrong, ["limits"]); assert.deepEqual(board_of(make({ limits: { events: 3 } })).wrong, []);
});
