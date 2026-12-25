import test from "node:test";
import assert from "node:assert/strict";
import { make_hass } from "./fixture.ts";
import { clip_path, kind_of, load_alarms, sign, source_of, to_alarm } from "../src/base/frigate.ts";

test("Art: das Auffälligste zählt", () => {
  assert.equal(kind_of(["person", "klingel"]), "bell"); assert.equal(kind_of(["car", "person-verified"]), "person"); assert.equal(kind_of(["motorcycle"]), "car"); assert.equal(kind_of(["bewegungsmelder"]), "motion"); assert.equal(kind_of([]), "motion");
});
test("Aufnahme mit Vor- und Nachlauf, laufender Alarm endet jetzt", () => {
  const r = { id: "a", camera: "tor", start_time: 1000.7, end_time: 1000.7, has_been_reviewed: false, thumb_path: "/media/x/clips/review/a.webp", data: {} }, a = to_alarm(r);
  assert.equal(clip_path("nvr", a), "/api/frigate/nvr/vod/tor/start/995/end/1006/index.m3u8"); assert.equal(a.picture, "review/a.webp"); assert.equal(to_alarm({ ...r, end_time: null }, 2_000_000).end, 2_000_000); assert.equal(to_alarm({ ...r, thumb_path: undefined }).picture, "");
});
test("Alarme eines Tages, neueste zuerst, auch wenn die Antwort Text ist", async () => {
  const h = make_hass(), s = source_of(h, "camera.door")!; assert.deepEqual(s, { instance: "nvr", camera: "door_nvr" }); assert.equal(source_of(h, "switch.pc"), undefined);
  assert.deepEqual((await load_alarms(h, s.instance, [s.camera], new Date())).map((a) => a.id), ["r3", "r2", "r1"]); assert.deepEqual((await load_alarms(h, s.instance, [s.camera], new Date(), { reviewed: false })).map((a) => a.id), ["r3", "r2"]);
});
test("Unterschrift wird gemerkt, ein Fehler nicht", async () => {
  const log: unknown[] = [], h = make_hass(log), n = () => log.filter((x) => x === "auth/sign_path").length; await sign(h, "/a"); await sign(h, "/a"); assert.equal(n(), 1);
  const ws = h.callWS; h.callWS = (() => Promise.reject(new Error("weg"))) as never; await assert.rejects(sign(h, "/b")); h.callWS = ws; assert.equal(await sign(h, "/b"), "/b?sig");
});
