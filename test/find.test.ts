import { test } from "node:test";
import assert from "node:assert/strict";
import { type Item, search } from "../src/base/find.ts";

const item = (key: string, name: string, detail = "", more: Partial<Item> = {}): Item => ({ key, name, detail, deed: { info: key }, entity: key, more: key, ...more });
const all = [item("sensor.a", "Leistung Heizlüfter", "Bad"), item("switch.a", "Heizlüfter", "Bad"), item("switch.b", "Heizdecke", "Büro"), item("sensor.b", "Heizlüfter Signalstärke", "Bad", { minor: true }), item("light.a", "Licht", "Küche")];
const keys = (q: string, recent: string[] = [], first?: Set<string>) => search(all, q, recent, first).map((i) => i.key);

test("Suche: Anfang des Namens vor Wortanfang, Diagnose zuletzt", () => assert.deepEqual(keys("heizl"), ["switch.a", "sensor.a", "sensor.b"]));
test("Suche: Umlaute, Raum und Kennung zählen mit, jedes Wort muss passen", () => { assert.deepEqual(keys("heizlufter")[0], "switch.a"); assert.deepEqual(keys("licht kuche"), ["light.a"]); assert.deepEqual(keys("switch.b"), ["switch.b"]); assert.deepEqual(keys("heiz küche"), []); });
test("Suche: eigene Geräte vor fremden", () => assert.equal(keys("heiz", [], new Set(["switch.a"]))[0], "switch.a"));
test("Suche ohne Text: zuletzt Geöffnetes, dann die eigenen, sonst nichts", () => assert.deepEqual(keys("", ["sensor.a"], new Set(["switch.b", "light.a"])), ["sensor.a", "switch.b", "light.a"]));
test("Suche ohne Text: nichts fällt hinten herunter", () => { const many = Array.from({ length: 80 }, (_, i) => item("x" + i, "X " + i)); assert.equal(search(many, "", []).length, 80); assert.equal(search(many, "x", []).length, 50); });
