/** Liest die Druckdatei (.gcode.3mf) und macht daraus Flächen zum Zeichnen: Außenwände senkrecht, Deckflächen waagrecht. Füllung und Stützen fehlen. */
export interface Layer { z: number; /** Linienzüge als x, y, x, y …, dazwischen NaN */ walls: number[]; tops: number[] }
export interface Shape { /** x, y, z und Richtung der Fläche, sechs Zahlen je Ecke, um die Mitte des Teils */ corners: Float32Array; /** Zahl der Ecken bis einschließlich dieser Schicht */ ends: Uint32Array; height: number; /** halbe Diagonale der Grundfläche */ radius: number }

const WALLS = new Set(["Outer wall", "Overhang wall"]), TOPS = new Set(["Top surface"]), MOST = 600_000, FINE = 0.12, WIDE = 0.25, ARC = 0.35, CHUNK_MS = 12;
export const TOO_BIG = 80e6;

/** Nimmt den G-Code zeilenweise. Rechnet mit relativer Förderung (M83), so schreibt es Bambu Studio. */
export class Reader {
  layers: Layer[] = []; private x = 0; private y = 0; private to?: "walls" | "tops"; private pen = false;
  line(l: string) {
    const c = l.charCodeAt(0);
    if (c === 59) {  // ;
      if (l.startsWith("; CHANGE_LAYER")) { this.layers.push({ z: 0, walls: [], tops: [] }); this.pen = false; }
      else if (l.startsWith("; Z_HEIGHT:")) { const now = this.layers.at(-1); if (now) now.z = parseFloat(l.slice(11)); }
      else if (l.startsWith("; FEATURE:")) { const f = l.slice(10).trim(); this.to = WALLS.has(f) ? "walls" : TOPS.has(f) ? "tops" : undefined; this.pen = false; }
      return;
    }
    if (c !== 71 || l.charCodeAt(2) !== 32) return;  // „G1 …“
    const kind = l.charCodeAt(1) - 48; if (kind < 0 || kind > 3) return;
    let x = this.x, y = this.y, i = 0, j = 0, e = 0, moved = false;
    for (let at = 3; at < l.length; ) {
      const k = l.charCodeAt(at); if (k === 59) break; let end = l.indexOf(" ", at); if (end < 0) end = l.length; const v = +l.slice(at + 1, end);
      if (k === 88) { x = v; moved = true; } else if (k === 89) { y = v; moved = true; } else if (k === 69) e = v; else if (k === 73) i = v; else if (k === 74) j = v;
      at = end + 1;
    }
    const now = this.layers.at(-1);
    if (now && this.to && e > 0 && (moved || kind > 1)) {
      const out = now[this.to]; if (!this.pen) { out.push(NaN, NaN, this.x, this.y); this.pen = true; }
      if (kind > 1) this.arc(out, x, y, i, j, kind === 2); else this.point(out, x, y);
    } else if (moved) this.pen = false;
    this.x = x; this.y = y;
  }
  private point(out: number[], x: number, y: number) { if (Math.abs(out.at(-2)! - x) + Math.abs(out.at(-1)! - y) >= FINE) out.push(x, y); }
  private arc(out: number[], x: number, y: number, i: number, j: number, clockwise: boolean) {
    const cx = this.x + i, cy = this.y + j, r = Math.hypot(i, j), from = Math.atan2(-j, -i); let to = Math.atan2(y - cy, x - cx); if (clockwise && to >= from) to -= 2 * Math.PI; if (!clockwise && to <= from) to += 2 * Math.PI;
    const n = Math.max(1, Math.floor(Math.abs(to - from) / ARC)); for (let k = 1; k < n; k++) { const a = from + ((to - from) * k) / n; this.point(out, cx + r * Math.cos(a), cy + r * Math.sin(a)); }
    this.point(out, x, y);
  }
}
/** Strecken in einem Linienzug, je zwei Dreiecke. */
const lines_in = (list: number[]) => { let n = 0; for (let k = 2; k < list.length; k += 2) if (list[k] === list[k] && list[k - 2] === list[k - 2]) n++; return n; };
/** Flächen aus den Schichten. Sind es zu viele, fallen Schichten weg, die übrigen werden dafür höher. */
export function build(layers: Layer[], most = MOST): Shape | undefined {
  let left = Infinity, right = -Infinity, front = Infinity, back = -Infinity, walls = 0, tops = 0;
  for (const l of layers) { walls += lines_in(l.walls); tops += lines_in(l.tops); for (let k = 0; k < l.walls.length; k += 2) { const x = l.walls[k], y = l.walls[k + 1]; if (x < left) left = x; if (x > right) right = x; if (y < front) front = y; if (y > back) back = y; } }
  if (!walls) return undefined;
  const per = 6, top_step = Math.max(1, Math.ceil((tops * per) / (most / 3))), last = layers.length - 1, keep = (i: number, step: number) => i % step === 0 || i === last;
  const count = (step: number) => layers.reduce((n, l, i) => n + (keep(i, step) ? lines_in(l.walls) : 0) + (i % top_step === 0 ? lines_in(l.tops) : 0), 0) * per; let step = Math.max(1, Math.floor((walls * per) / most)); while (count(step) > most && step < layers.length) step++;
  const corners = new Float32Array(count(step) * 6), ends = new Uint32Array(layers.length), mx = (left + right) / 2, my = (front + back) / 2; let at = 0, below = 0;
  const put = (x: number, y: number, z: number, nx: number, ny: number, nz: number) => { corners[at++] = x; corners[at++] = y; corners[at++] = z; corners[at++] = nx; corners[at++] = ny; corners[at++] = nz; };
  const each = (list: number[], draw: (ax: number, ay: number, bx: number, by: number, nx: number, ny: number) => void) => { for (let k = 2; k < list.length; k += 2) { const ax = list[k - 2] - mx, ay = list[k - 1] - my, bx = list[k] - mx, by = list[k + 1] - my; if (ax !== ax || bx !== bx) continue; const n = Math.hypot(bx - ax, by - ay) || 1; draw(ax, ay, bx, by, (by - ay) / n, (ax - bx) / n); } };
  layers.forEach((l, i) => {
    const z = l.z;
    if (keep(i, step)) { const lo = below; each(l.walls, (ax, ay, bx, by, nx, ny) => { put(ax, ay, lo, nx, ny, 0); put(bx, by, lo, nx, ny, 0); put(bx, by, z, nx, ny, 0); put(ax, ay, lo, nx, ny, 0); put(bx, by, z, nx, ny, 0); put(ax, ay, z, nx, ny, 0); }); below = z; }
    if (i % top_step === 0) each(l.tops, (ax, ay, bx, by, nx, ny) => { const u = nx * WIDE, v = ny * WIDE; put(ax + u, ay + v, z, 0, 0, 1); put(bx + u, by + v, z, 0, 0, 1); put(bx - u, by - v, z, 0, 0, 1); put(ax + u, ay + v, z, 0, 0, 1); put(bx - u, by - v, z, 0, 0, 1); put(ax - u, ay - v, z, 0, 0, 1); });
    ends[i] = at / 6;
  });
  return { corners, ends, height: layers[last].z, radius: Math.hypot(right - left, back - front) / 2 };
}
/** Der G-Code im ZIP, noch gepackt. */
export function find_gcode(zip: ArrayBuffer): { data: Uint8Array<ArrayBuffer>; packed: boolean } | undefined {
  const v = new DataView(zip); let end = zip.byteLength - 22; while (end >= 0 && v.getUint32(end, true) !== 0x06054b50) end--; if (end < 0) return undefined;
  for (let at = v.getUint32(end + 16, true), n = v.getUint16(end + 10, true); n-- && v.getUint32(at, true) === 0x02014b50; ) {
    const name = v.getUint16(at + 28, true), size = v.getUint32(at + 20, true), from = v.getUint32(at + 42, true);
    if (new TextDecoder().decode(new Uint8Array(zip, at + 46, name)).endsWith(".gcode")) return { data: new Uint8Array(zip, from + 30 + v.getUint16(from + 26, true) + v.getUint16(from + 28, true), size), packed: v.getUint16(at + 10, true) === 8 };
    at += 46 + name + v.getUint16(at + 30, true) + v.getUint16(at + 32, true);
  }
  return undefined;
}
/** Liest in Stücken und gibt dazwischen ab, damit die Seite bedienbar bleibt. `alive` bricht ab, wenn niemand mehr wartet. */
export async function read_shape(zip: ArrayBuffer, alive: () => boolean = () => true): Promise<Shape | undefined> {
  const file = find_gcode(zip); if (!file) return undefined;
  const raw = new Blob([file.data]).stream(), text = (file.packed ? raw.pipeThrough(new DecompressionStream("deflate-raw")) : raw).getReader(), reader = new Reader(), decode = new TextDecoder(); let rest = "", since = performance.now();
  for (;;) {
    const { value, done } = await text.read(); const lines = (rest + (value ? decode.decode(value, { stream: true }) : "")).split("\n"); rest = done ? "" : lines.pop()!;
    for (const l of lines) reader.line(l);
    if (done) break; if (performance.now() - since > CHUNK_MS) { await new Promise((r) => setTimeout(r)); since = performance.now(); if (!alive()) { void text.cancel(); return undefined; } }
  }
  return build(reader.layers);
}
