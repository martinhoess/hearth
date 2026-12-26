/** Reine Rechnung für Verläufe. */
export interface Point { t: number; v: number }

/** Mittelt auf `n` gleich lange Abschnitte, leere übernehmen den Wert davor. */
export function downsample(points: Point[], n: number, from: number, to: number): number[] {
  const sum = new Array(n).fill(0), count = new Array(n).fill(0);
  for (const p of points) { const i = Math.min(n - 1, Math.max(0, Math.floor(((p.t - from) / (to - from)) * n))); sum[i] += p.v; count[i]++; }
  const first = points[0]?.v; let last = first;
  return first === undefined ? [] : sum.map((s, i) => (last = count[i] ? s / count[i] : last));
}

/** Pfad der Linie. `corner`: so viel Höhe braucht der Wert oben rechts, das rechte Drittel der Linie bleibt darunter. `top`: gemeinsame Höhe für zwei Linien. */
export function line_path(v: number[], w: number, h: number, corner = 0, zero = false, top = Math.max(...v)): string {
  if (v.length < 2) return "";
  const lo = zero ? 0 : Math.min(...v) - 0.5, hi = top * (zero ? 1.05 : 1) + (zero ? 0 : 0.5);
  const right = corner ? Math.max(...v.slice(Math.floor(v.length * 0.64))) : lo;
  const f = Math.min((h - 4) / (hi - lo || 1), corner && right > lo ? (h - corner) / (right - lo) : Infinity);
  return v.map((x, i) => `${i ? "L" : "M"}${((i / (v.length - 1)) * w).toFixed(1)} ${(h - (x - lo) * f - 2).toFixed(1)}`).join("");
}

/** Runde Werte für eine Skala, höchstens fünf, `lo` und `hi` liegen darin. */
export function ticks(lo: number, hi: number): number[] {
  if (hi - lo < 2) { const mid = (hi + lo) / 2; lo = Math.max(lo >= 0 ? 0 : -Infinity, mid - 1); hi = lo + 2; }
  const size = 10 ** Math.floor(Math.log10(hi - lo)), step = [0.5, 1, 2, 5, 10].map((x) => x * size).find((x) => Math.ceil(hi / x) - Math.floor(lo / x) <= 4) ?? 10 * size, first = Math.floor(lo / step), last = Math.ceil(hi / step);
  return Array.from({ length: last - first + 1 }, (_, i) => +((first + i) * step).toFixed(6));
}

const DAY = 864e5;
/** Nachts null, denn mancher Zähler bleibt nach Sonnenuntergang auf seinem letzten Wert stehen. `v` deckt die letzten 24 Stunden ab. */
export function dark_zero(v: number[], rising: number, setting: number, now = Date.now()): number[] {
  const past = (from: number, to: number) => (((to - from) % DAY) + DAY) % DAY, light = past(rising, setting);
  return isNaN(light) ? v : v.map((x, i) => (past(rising, now - DAY + ((i + 0.5) / v.length) * DAY) < light ? x : 0));
}
