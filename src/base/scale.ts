/** Skalen für den Ring. Rein und ohne DOM. */
/** `values`: alle Werte, die sich einstellen lassen, aufsteigend. `at`: Lage eines Werts auf dem Ring, 0 bis 1. */
export interface Scale { values: number[]; at(v: number): number; marks: { v: number; text: string }[] }
const clamp = (f: number) => Math.max(0, Math.min(1, f));

export function linear(min: number, max: number, step: number, marks: Scale["marks"] = []): Scale {
  const n = Math.max(1, Math.round((max - min) / step));
  return { values: Array.from({ length: n + 1 }, (_, i) => +(min + i * step).toFixed(4)), at: (v) => clamp((v - min) / (max - min || 1)), marks };
}
const STOPS = [0, 15, 30, 45, 60, 120, 240];
/** Laufzeit in Minuten: Die erste Stunde nimmt zwei Drittel des Rings ein, dort wird meistens gestellt. */
export const RUN_TIME: Scale = {
  values: [...Array.from({ length: 12 }, (_, i) => (i + 1) * 5), 75, 90, 105, 120, 150, 180, 210, 240],
  at(v) { const i = STOPS.findIndex((s) => s > v); return i < 0 ? 1 : v <= 0 ? 0 : (i - 1 + (v - STOPS[i - 1]) / (STOPS[i] - STOPS[i - 1])) / (STOPS.length - 1); },
  marks: STOPS.slice(1).map((v) => ({ v, text: v < 60 ? String(v) : v / 60 + " h" })),
};
/** Der einstellbare Wert, der dieser Stelle am nächsten liegt. */
export const nearest = (s: Scale, f: number) => s.values.reduce((best, v) => (Math.abs(s.at(v) - f) < Math.abs(s.at(best) - f) ? v : best), s.values[0]);

/** Der Ring beginnt unten links, läuft über oben und lässt unten ein Viertel frei. Maße in einem Feld von 360 × 360. */
const FROM = 135, SPAN = 270, MID = 180;
export function ring_point(r: number, f: number): [number, number] { const a = ((FROM + SPAN * f) * Math.PI) / 180; return [+(MID + r * Math.cos(a)).toFixed(1), +(MID + r * Math.sin(a)).toFixed(1)]; }
export const ring_path = (r: number, f: number) => `M${ring_point(r, 0)}A${r} ${r} 0 ${f * SPAN > 180 ? 1 : 0} 1 ${ring_point(r, Math.max(f, 0.0001))}`;
/** Stelle auf dem Ring zu einem Punkt, gemessen ab der Mitte. In der Lücke unten zählt das nähere Ende. */
export function ring_share(x: number, y: number): number { const a = ((Math.atan2(y, x) * 180) / Math.PI - FROM + 720) % 360; return a <= SPAN ? a / SPAN : a > SPAN + (360 - SPAN) / 2 ? 0 : 1; }
/** Minuten als „30 min“ oder „2:30 h“. */
export const run_text = (m: number) => (m < 60 ? m + " min" : m % 60 ? `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")} h` : m / 60 + " h");
