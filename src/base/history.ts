import type { Hass } from "./ha.ts";
import { downsample, type Point } from "./chart.ts";

const DAY = 864e5, KEEP = 4 * 60e3;  // kürzer als der Takt der Karte (5 min), sonst trifft er noch den alten Stand
const cache = new Map<string, { at: number; data: Promise<number[]> }>();

/** Letzte 24 h als 48 Mittelwerte. Aus den Statistiken, die HA ohnehin führt, sonst aus dem Verlauf. Vier Minuten gemerkt. */
export function load_day(h: Hass, id: string): Promise<number[]> {
  const hit = cache.get(id); if (hit && Date.now() - hit.at < KEEP) return hit.data;
  const data = fetch_day(h, id); cache.set(id, { at: Date.now(), data });
  data.catch(() => cache.delete(id));
  return data;
}
async function fetch_day(h: Hass, id: string): Promise<number[]> {
  const to = Date.now(), from = to - DAY, start_time = new Date(from).toISOString();
  const stat = await h.callWS<Record<string, { start: number; mean?: number }[]>>({ type: "recorder/statistics_during_period", start_time, statistic_ids: [id], period: "5minute", types: ["mean"] });
  let points: Point[] = (stat[id] ?? []).filter((x) => x.mean != null).map((x) => ({ t: x.start, v: x.mean! }));
  if (!points.length) {
    const raw = await h.callWS<Record<string, { s: string; lu: number }[]>>({ type: "history/history_during_period", start_time, entity_ids: [id], minimal_response: true, no_attributes: true });
    points = (raw[id] ?? []).map((x) => ({ t: x.lu * 1000, v: parseFloat(x.s) })).filter((p) => !isNaN(p.v));
  }
  return downsample(points, 48, from, to);
}
