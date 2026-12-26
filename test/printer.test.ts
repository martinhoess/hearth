import test from "node:test";
import assert from "node:assert/strict";
import { make_desk_hass } from "./desk_house.ts";
import { make_zip } from "./zip.ts";
import { ams_of, load_shape, pick_file, printer_parts, printer_watch } from "../src/base/printer.ts";

test("Drucker: aus einer Entität alle übrigen, AMS nach Nummer, das fehlende bleibt leer", () => {
  const h = make_desk_hass(), e = printer_parts(h, "sensor.p_status"); assert.equal(e.nozzle_temp, "sensor.p_nozzle"); assert.equal(e.stop, "button.p_stop"); assert.deepEqual(printer_parts(h, "sensor.fremd"), {});
  const feed = ams_of(h, "sensor.p_status", 3); assert.deepEqual(feed.map((a) => a?.number), [1, undefined, 3]); assert.equal(feed[0]!.damp, 1); assert.deepEqual(feed[2]!.spools[0], { color: "#F98C36", type: "PETG", active: true }); assert.deepEqual(feed[0]!.spools[3], { type: "", active: false });
  assert.deepEqual(ams_of(h, "sensor.p_status").map((a) => a!.number), [1, 3]); h.devices.dev_ams_3.name = "X_AMS_128"; assert.deepEqual(ams_of(h, "sensor.p_status", 3).map((a) => a?.number), [1, undefined, undefined, 128]); assert.equal(ams_of(h, "sensor.fremd", 3).length, 0); assert.ok(printer_watch(h, "sensor.p_status").includes("sensor.ams_3_tray_1")); assert.ok(!printer_watch(h, "sensor.p_status").includes("switch.pc"));
});
test("Druckdatei: Name und Gerät müssen passen, die neueste gilt", () => {
  const f = (filename: string, modified: string, printer_device_id = "d") => ({ filename, path: filename + modified, size: 1, modified, printer_device_id }), all = [f("123-Mein Halter.gcode.3mf", "1"), f("456-Mein_Halter.gcode.3mf", "2"), f("789-Mein_Halter.gcode.3mf", "3", "anderer"), f("9-alt.gcode.3mf", "4")];
  assert.equal(pick_file(all, "d", "Mein Halter.gcode.3mf")?.modified, "2"); assert.equal(pick_file(all, "d", "Mein_Halter")?.modified, "2"); assert.equal(pick_file(all, "d", "Haken"), undefined); assert.equal(pick_file([f("2-teilig.3mf", "1")], "d", "2-teilig")?.modified, "1"); assert.equal(pick_file([], "d", ""), undefined);
});
test("Unlesbare Druckdatei kommt nur einmal, eine neue Fassung wieder", async () => {
  const h = make_desk_hass(), get = globalThis.fetch, file = { filename: "vase.3mf", path: "leer.3mf", size: 1, modified: "1", printer_device_id: "dev_printer" }; h.files = [file]; let loads = 0, body = new ArrayBuffer(3); globalThis.fetch = (async () => { loads++; return new Response(body); }) as never;
  try { const load = () => load_shape(h, "sensor.p_status", "vase", () => true); assert.equal(await load(), undefined); await load(); assert.equal(loads, 1); h.files = [{ ...file, modified: "2" } as typeof file]; await load(); assert.equal(loads, 2);
    body = make_zip([["a.gcode", "x"]], () => new Uint8Array([255, 255, 255])); h.files = [{ ...file, modified: "3" } as typeof file]; assert.equal(await load(), undefined); await load(); assert.equal(loads, 3);  // kaputt gepackt
  } finally { globalThis.fetch = get; }
});
