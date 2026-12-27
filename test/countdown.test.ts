import test from "node:test";
import assert from "node:assert/strict";
import { type Countdown, LENGTHS, follow, left_clock, place_of, seconds_left, span_text, typed_minutes } from "../src/base/countdown.ts";

const one = (timer_id: string, more: Partial<Countdown> = {}): Countdown => ({ timer_id, status: "active", remaining: 60, ...more });
const ids = (list: Countdown[]) => list.map((x) => x.timer_id).join();

test("nur was läuft oder angehalten ist, bleibt in der Liste", () => {
  let list = follow([], { type: "timers", timers: [one("a"), one("b", { status: "finished" }), one("c", { status: "paused" }), one("d", { status: "cancelled" })] }); assert.equal(ids(list), "a,c");
  list = follow(list, { type: "change", event_type: "created", timer: one("e") }); assert.equal(ids(list), "a,c,e");
  list = follow(list, { type: "change", event_type: "time_changed", timer: one("a", { remaining: 90 }) }); assert.equal(ids(list), "c,e,a"); assert.equal(list[2].remaining, 90);
  list = follow(list, { type: "change", event_type: "finished", timer: one("a", { status: "finished" }) }); assert.equal(ids(list), "c,e");
  list = follow(list, { type: "change", event_type: "removed", timer: one("e") }); assert.equal(ids(list), "c");
});
test("Restzeit zählt bis zum Zeitpunkt, angehalten bleibt sie stehen", () => {
  const now = Date.parse("2026-06-18T12:00:00Z");
  assert.equal(seconds_left(one("a", { finishes_at: "2026-06-18T12:01:30+00:00", remaining: 999 }), now), 90); assert.equal(seconds_left(one("a", { finishes_at: "2026-06-18T11:59:00+00:00" }), now), 0);
  assert.equal(seconds_left(one("a", { status: "paused", finishes_at: null, remaining: 42 }), now), 42);
});
test("Restzeit und Dauer in Worten", () => {
  assert.equal(left_clock(300), "5:00"); assert.equal(left_clock(299.2), "5:00"); assert.equal(left_clock(59), "0:59"); assert.equal(left_clock(3600), "1:00:00"); assert.equal(left_clock(0), "0:00");
  const plain = (n: number) => span_text(n).replace(/\u00a0/g, " "); assert.equal(plain(5400), "1 h 30 min"); assert.equal(plain(45), "45 s"); assert.equal(plain(3605), "1 h 5 s"); assert.equal(plain(0), "");
});
test("Regler und Eingabe in Minuten", () => {
  assert.equal(LENGTHS.length, 44); assert.ok(LENGTHS.every((v, i) => !i || v > LENGTHS[i - 1])); assert.equal(LENGTHS.at(-1), 240);
  assert.equal(LENGTHS[place_of(10)], 10); assert.equal(LENGTHS[place_of(38)], 40); assert.equal(LENGTHS[place_of(1439)], 240); assert.equal(LENGTHS[place_of(0)], 1);
  assert.equal(typed_minutes("37"), 37); assert.equal(typed_minutes("9999"), 1439); assert.equal(typed_minutes(""), 0); assert.equal(typed_minutes("1h"), 1);
});
