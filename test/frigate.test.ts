import test from "node:test";
import assert from "node:assert/strict";
import { make_hass } from "./fixture.ts";
import { alarm_text, clip_path, kind_of, load_alarms, load_segments, minute_of, next_recorded, sign, time_at, source_of, to_alarm } from "../src/base/frigate.ts";

test("Art: das Auffälligste zählt", () => {
  assert.equal(kind_of(["person", "klingel"]), "bell"); assert.equal(kind_of(["car", "person-verified"]), "person"); assert.equal(kind_of(["motorcycle"]), "car"); assert.equal(kind_of(["bewegungsmelder"]), "motion"); assert.equal(kind_of([]), "motion");
});
test("Aufnahme mit Vor- und Nachlauf, laufender Alarm endet jetzt", () => {
  const r = { id: "a", camera: "tor", start_time: 1000.7, end_time: 1000.7, has_been_reviewed: false, thumb_path: "/media/x/clips/review/a.webp", data: {} }, a = to_alarm(r);
  assert.equal(clip_path("nvr", a), "/api/frigate/nvr/vod/tor/start/995/end/1006/index.m3u8"); assert.equal(a.picture, "review/a.webp"); assert.equal(to_alarm({ ...r, end_time: null }, 2_000_000).end, 2_000_000); assert.equal(to_alarm({ ...r, thumb_path: undefined }).picture, "");
});
test("Adresse der Aufnahme: HLS, sonst dieselbe Spanne als MP4", () => {
  const a = { camera: "tor", start: 1_000_700, end: 1_000_700 }; assert.equal(clip_path("nvr", a, true), "/api/frigate/nvr/vod/tor/start/995/end/1006/index.m3u8"); assert.equal(clip_path("nvr", a, false), "/api/frigate/nvr/recording/tor/start/995/end/1006");
});
test("Titel aus Frigate, sonst Art und erkannter Name", () => {
  const text = (data: object) => alarm_text(to_alarm({ id: "a", camera: "tor", start_time: 1, has_been_reviewed: true, data }));
  assert.equal(text({ objects: ["person"], metadata: { title: "Person klingelt" } }), "Person klingelt"); assert.equal(text({ objects: ["person-verified"], sub_labels: ["klingel", "bewegungsmelder", "Kim"] }), "Klingel Kim"); assert.equal(text({ objects: ["person"], sub_labels: ["Kim"], metadata: null }), "Person Kim"); assert.equal(text({ objects: ["car"], metadata: { title: "" } }), "Fahrzeug");
});
test("nächster Abschnitt: Dateien wachsen zusammen, dazwischen gilt der folgende", async () => {
  const day = new Date(2026, 0, 12), zero = +day, load = (...parts: [number, number][]) => load_segments({ callWS: async () => JSON.stringify(parts.map(([a, b]) => ({ start_time: zero / 1000 + a, end_time: zero / 1000 + b }))) } as never, "nvr", "tor", day), all = await load([100, 110.03], [0, 10], [11, 20]);
  assert.deepEqual(all, [{ start: zero, end: zero + 20e3 }, { start: zero + 100e3, end: zero + 110030 }]); assert.equal(next_recorded(all, zero + 5e3), zero + 5e3); assert.equal(next_recorded(all, zero + 20e3), zero + 100e3); assert.equal(next_recorded(all, zero + 110030), undefined); assert.equal(next_recorded([], 0), undefined);
  assert.deepEqual(await load([-3, 7], [7, 17], [86395, 86405]), [{ start: zero, end: zero + 17e3 }, { start: zero + 86395e3, end: zero + 86400e3 }]); assert.deepEqual(await load([-20, 0]), []);  // über Mitternacht zählt nur dieser Tag
  const asked: number[] = [], more = await load_segments({ callWS: async (m: any) => { asked.push(m.after); return [{ start_time: zero / 1000 + 100, end_time: zero / 1000 + 110 }, { start_time: zero / 1000 + 110, end_time: zero / 1000 + 120 }, { start_time: zero / 1000 + 200, end_time: zero / 1000 + 210 }]; } } as never, "nvr", "tor", day, all);
  assert.deepEqual(more, [{ start: zero, end: zero + 20e3 }, { start: zero + 100e3, end: zero + 120e3 }, { start: zero + 200e3, end: zero + 210e3 }]); assert.deepEqual(asked, [zero / 1000 + 50], "Frigate nimmt nur ganze Sekunden"); assert.equal(all[1].end, zero + 110030, "die alte Liste bleibt, wie sie war");
  assert.equal(minute_of(zero - 60e3), 1439); assert.equal(minute_of(zero - 60e3, day), 0);
});
test("Zeitleiste: Minute und zurück, auch bei der Zeitumstellung", () => { for (const day of [new Date(2026, 0, 12), new Date(2026, 2, 29), new Date(2026, 9, 25)]) for (const m of [0, 60, 240, 720, 1439]) assert.equal(minute_of(time_at(day, m)), m); });
test("Alarme eines Tages, neueste zuerst, auch wenn die Antwort Text ist", async () => {
  const h = make_hass(), s = source_of(h, "camera.door")!; assert.deepEqual(s, { instance: "nvr", camera: "door_nvr" }); assert.equal(source_of(h, "switch.pc"), undefined);
  assert.deepEqual((await load_alarms(h, s.instance, [s.camera], new Date())).map((a) => a.id), ["r3", "r2", "r1"]); assert.deepEqual((await load_alarms(h, s.instance, [s.camera], new Date(), { reviewed: false })).map((a) => a.id), ["r3", "r2"]);
});
test("Unterschrift wird gemerkt, ein Fehler nicht", async () => {
  const log: unknown[] = [], h = make_hass(log), n = () => log.filter((x) => x === "auth/sign_path").length; await sign(h, "/a"); await sign(h, "/a"); assert.equal(n(), 1);
  const ws = h.callWS; h.callWS = (() => Promise.reject(new Error("weg"))) as never; await assert.rejects(sign(h, "/b")); h.callWS = ws; assert.equal(await sign(h, "/b"), "/b?sig");
  const g = make_hass(log); let ready = () => {}; g.connection = { ...g.connection, addEventListener: (_: string, run: () => void) => { ready = run; } } as never; await sign(g, "/c"); const was = n(); await sign(g, "/c"); assert.equal(n(), was); ready(); await sign(g, "/c"); assert.equal(n(), was + 1, "nach einem Neustart von HA neu unterschrieben");
});
test("Einschätzung aus Frigate: nur, wenn etwas auffällt", () => {
  const of = (metadata: object | null) => to_alarm({ id: "a", camera: "tor", start_time: 1, has_been_reviewed: true, data: { metadata } } as any);
  assert.equal(of({ scene: "Ein Auto steht.", potential_threat_level: 0, other_concerns: null }).doubts, undefined); assert.equal(of({ scene: "Ein Auto steht." }).story, "Ein Auto steht."); assert.equal(of(null).story, undefined);
  assert.equal(of({ potential_threat_level: 1, other_concerns: [] }).doubts, "Bitte ansehen"); assert.equal(of({ potential_threat_level: 2, other_concerns: ["rüttelt an der Tür"] }).doubts, "Verdächtig, rüttelt an der Tür");
});
