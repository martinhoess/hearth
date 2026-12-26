import test from "node:test";
import assert from "node:assert/strict";
import { deflateRawSync } from "node:zlib";
import { Reader, build, find_gcode, read_shape } from "../src/base/gcode.ts";
import { layer, make_zip } from "./zip.ts";

const square = "; FEATURE: Outer wall\nG1 X10 Y10 F9000\nG1 X30 Y10 E1 ; außen\nG1 X30 Y30 E1\nG1 X10 Y30 E1\nG1 X10 Y10 E1\n", infill = "; FEATURE: Sparse infill\nG1 X12 Y12\nG1 X28 Y28 E1\n; FEATURE: Support\nG1 X50 Y50\nG1 X90 Y90 E1\n";
const code = "G1 X5 Y5 E9\n" + layer(0.2, square + infill) + layer(0.4, square) + layer(0.6, square + "; FEATURE: Top surface\nG1 X10 Y11\nG1 X30 Y11 E1\n");
const zip = (files: [string, string][], packed = true) => make_zip(files, packed ? deflateRawSync : undefined);
const read = (text: string) => { const r = new Reader(); text.split("\n").forEach((l) => r.line(l)); return r.layers; };

test("Außenwände je Schicht, ohne Füllung und Stützen", async () => {
  const s = (await read_shape(zip([["Metadata/plate_1.png", "x"], ["Metadata/plate_1.gcode", code]])))!; assert.deepEqual([...s.ends], [24, 48, 78]); assert.equal(s.height, 0.6); assert.ok(Math.abs(s.radius - Math.hypot(20, 20) / 2) < 1e-6);
  const z = (from: number, to: number) => [...new Set(Array.from({ length: to - from }, (_, i) => +s.corners[(from + i) * 6 + 2].toFixed(3)))].sort(); assert.deepEqual(z(0, 24), [0, 0.2]); assert.deepEqual(z(24, 48), [0.2, 0.4]); assert.deepEqual(z(72, 78), [0.6]);
  const x = Array.from({ length: 78 }, (_, i) => s.corners[i * 6]); assert.equal(Math.min(...x), -10); assert.equal(Math.max(...x), 10);  // um die Mitte, die Stütze bei 90 zählt nicht
});
test("ungepackt geht auch, ohne G-Code oder ohne Wand kommt nichts", async () => {
  assert.equal((await read_shape(zip([["a.gcode", code]], false)))!.ends.length, 3); assert.equal(find_gcode(zip([["a.png", "x"]])), undefined); assert.equal(await read_shape(new ArrayBuffer(3)), undefined); assert.equal(await read_shape(zip([["a.gcode", layer(0.2, infill)]])), undefined);
});
test("Bogen wird zum Linienzug auf dem Kreis", () => {
  for (const [g, sign] of [["G3", 1], ["G2", -1]] as const) { const w = read(layer(0.2, `; FEATURE: Outer wall\nG1 X20 Y10\n${g} X0 Y10 I-10 J0 E1`))[0].walls.slice(2); assert.ok(w.length > 12); for (let k = 0; k < w.length; k += 2) { assert.ok(Math.abs(Math.hypot(w[k] - 10, w[k + 1] - 10) - 10) < 1e-6); assert.ok((w[k + 1] - 10) * sign >= -1e-6); } }
});
test("Leerfahrt trennt, zu viele Ecken lassen Schichten weg", () => {
  const w = read(layer(0.2, "; FEATURE: Outer wall\nG1 X0 Y0\nG1 X5 Y0 E1\nG1 X9 Y9\nG1 X9 Y5 E1"))[0].walls; assert.equal(w.filter((v) => v !== v).length, 4);
  const many = read(Array.from({ length: 100 }, (_, i) => layer((i + 1) / 5, square)).join("")), s = build(many, 600)!; assert.ok(s.corners.length / 6 <= 600); assert.equal(s.ends.length, 100); assert.equal(s.ends[99], s.corners.length / 6); assert.equal(s.corners[s.corners.length - 4], 20); assert.ok(s.ends.every((e, i) => !i || e >= s.ends[i - 1]));
});
