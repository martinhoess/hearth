/** Kleinstes ZIP, das `find_gcode` lesen kann, dazu G-Code eines Würfels. Für die Prüfungen in Node und im Browser. */
export function make_zip(files: [string, string][], pack?: (data: Uint8Array) => Uint8Array): ArrayBuffer {
  const enc = new TextEncoder(), parts: Uint8Array[] = [], list: Uint8Array[] = []; let at = 0;
  for (const [name, text] of files) {
    const plain = enc.encode(text), data = pack ? pack(plain) : plain, title = enc.encode(name), head = new DataView(new ArrayBuffer(30)), entry = new DataView(new ArrayBuffer(46)), extra = new Uint8Array(4), way = pack ? 8 : 0;
    head.setUint32(0, 0x04034b50, true); head.setUint16(8, way, true); head.setUint16(26, title.length, true); head.setUint16(28, extra.length, true);
    entry.setUint32(0, 0x02014b50, true); entry.setUint16(10, way, true); entry.setUint32(20, data.length, true); entry.setUint16(28, title.length, true); entry.setUint32(42, at, true);
    parts.push(new Uint8Array(head.buffer), title, extra, data); list.push(new Uint8Array(entry.buffer), title); at += 30 + title.length + extra.length + data.length;
  }
  const end = new DataView(new ArrayBuffer(22)); end.setUint32(0, 0x06054b50, true); end.setUint16(10, files.length, true); end.setUint32(16, at, true);
  const all = [...parts, ...list, new Uint8Array(end.buffer)], out = new Uint8Array(all.reduce((n, p) => n + p.length, 0)); let to = 0; for (const p of all) { out.set(p, to); to += p.length; } return out.buffer;
}
export const layer = (z: number, body: string) => `; CHANGE_LAYER\n; Z_HEIGHT: ${z}\n; LAYER_HEIGHT: 0.2\n${body}\n`;
export const wall = (points: [number, number][]) => "; FEATURE: Outer wall\n" + points.map(([x, y], i) => `G1 X${x} Y${y}${i ? " E1" : " F9000"}`).join("\n") + "\n";
