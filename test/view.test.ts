import { test } from "node:test";
import assert from "node:assert/strict";
import { CLOSEST, WHOLE, moved, transform, zoomed } from "../src/base/view.ts";

test("Zoom: der Punkt unter dem Zeiger bleibt stehen", () => {
  const spot = (v: typeof WHOLE, p: number, at: "x" | "y") => (p - v[at]) / v.zoom;  // Stelle im Bild unter dem Zeiger
  const a = zoomed(WHOLE, 2, 0.7, 0.3), b = zoomed(a, 1.5, 0.7, 0.3);
  for (const v of [a, b]) { assert.ok(Math.abs(spot(v, 0.7, "x") - 0.7) < 1e-9); assert.ok(Math.abs(spot(v, 0.3, "y") - 0.3) < 1e-9); }
});
test("Zoom: nie kleiner als ganz, nie näher als erlaubt, am Ende genau das ganze Bild", () => {
  assert.equal(zoomed(WHOLE, 100).zoom, CLOSEST); assert.deepEqual(zoomed(WHOLE, 0.5), WHOLE); assert.deepEqual(zoomed(zoomed(WHOLE, 4, 0.9, 0.1), 0.25, 0.2, 0.8), WHOLE);
});
test("Zoom: viele kleine Schritte vom Trackpad sammeln sich an", () => { let v = WHOLE; for (let i = 0; i < 100; i++) v = zoomed(v, 1.01); assert.ok(v.zoom > 2.5); for (let i = 0; i < 100; i++) v = zoomed(v, 0.99); assert.deepEqual(v, WHOLE); });
test("Ziehen: kein leerer Rand", () => {
  const v = zoomed(WHOLE, 2); assert.deepEqual(moved(v, 5, 5), { zoom: 2, x: 0, y: 0 }); assert.deepEqual(moved(v, -5, -5), { zoom: 2, x: -1, y: -1 }); assert.deepEqual(moved(WHOLE, -1, 1), WHOLE);
});
test("Ausschnitt als CSS", () => { assert.equal(transform(WHOLE), "none"); assert.equal(transform({ zoom: 2, x: -0.5, y: 0 }), "translate(-50.000%, 0.000%) scale(2.000)"); });
