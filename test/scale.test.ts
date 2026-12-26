import test from "node:test";
import assert from "node:assert/strict";
import { RUN_TIME, linear, nearest, ring_share, run_text } from "../src/base/scale.ts";

test("Laufzeit: erste Stunde auf zwei Dritteln, Marken liegen auf ihrem Wert", () => {
  assert.equal(RUN_TIME.at(0), 0); assert.equal(RUN_TIME.at(60).toFixed(3), "0.667"); assert.equal(RUN_TIME.at(240), 1); assert.equal(RUN_TIME.at(900), 1);
  for (const m of RUN_TIME.marks) assert.equal(nearest(RUN_TIME, RUN_TIME.at(m.v)), m.v);
  assert.equal(nearest(RUN_TIME, 0), 5);  // null Minuten gibt es nicht
});
test("Temperatur in halben Grad ohne Rechenreste", () => {
  const s = linear(7, 30, 0.5); assert.equal(s.values.length, 47); assert.equal(nearest(s, s.at(21.5)), 21.5); assert.equal(nearest(linear(1, 37, 1), 1), 37); assert.equal(linear(10, 100, 10).values.join(), "10,20,30,40,50,60,70,80,90,100");
});
test("Punkt zum Ring: oben ist die Hälfte, in der Lücke zählt das nähere Ende", () => {
  assert.equal(ring_share(0, -100), 0.5); assert.equal(ring_share(-100, 100), 0); assert.equal(ring_share(100, 100), 1); assert.equal(ring_share(-10, 100), 0); assert.equal(ring_share(10, 100), 1);
});
test("Laufzeit als Text", () => { assert.deepEqual([5, 60, 150].map(run_text), ["5 min", "1 h", "2:30 h"]); });
