import type { Calendar, Hass } from "./ha.ts";
import { short_day, t } from "./text.ts";

export interface Entry { calendar: Calendar; title: string; start: Date; /** gehört nicht mehr dazu */ end: Date; all_day: boolean }
type Raw = { summary?: string; start: { date?: string; dateTime?: string }; end: { date?: string; dateTime?: string } };

export const day_start = (d: Date, plus = 0) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + plus);
/** Ganztägiges meint den Tag hier, `new Date("2026-12-27")` wäre Mitternacht in London. */
const at = (x: { date?: string; dateTime?: string }) => { if (x.dateTime) return new Date(x.dateTime); const [y, m, d] = x.date!.split("-").map(Number); return new Date(y, m - 1, d); };
/** Titel ohne führendes Bildzeichen (das Symbol steht schon davor) und ohne den Zusatz des Kalenders. */
export function to_entry(raw: Raw, calendar: Calendar): Entry {
  let title = (raw.summary ?? "").replace(/^[\p{Extended_Pictographic}\u{FE0F}\u{200D}\s]+/u, "").trim();
  if (calendar.trim && title.endsWith(calendar.trim)) title = title.slice(0, -calendar.trim.length).trim();
  return { calendar, title: title || t("Termin"), start: at(raw.start), end: at(raw.end), all_day: !raw.start.dateTime };
}
/** Termine eines Tages in der Reihenfolge der Kalender, dann nach Uhrzeit. Vorbei ist vorbei. */
export function on_day(list: Entry[], day: Date, now = new Date()): Entry[] {
  const from = Math.max(+day_start(day), +now), to = +day_start(day, 1);
  return list.filter((e) => +e.end > from && +e.start < to);
}
/** „Heute“, „Morgen“, sonst der Wochentag. Was schon läuft, zählt zu heute. */
export function day_name(d: Date, now = new Date()): string {
  if (d < day_start(now, 1)) return t("Heute"); if (d < day_start(now, 2)) return t("Morgen");
  return short_day(d);
}

const KEEP = 14 * 60e3, known = new Map<string, Entry[]>();
let cache: { key: string; at: number; data: Promise<{ all: Entry[]; failed: number }> } | undefined;
/** Eine Woche ab heute, eine Viertelstunde gemerkt, damit Startseite und Woche denselben Stand zeigen. */
export function load_week(h: Hass, calendars: Calendar[], now = new Date()): Promise<Entry[]> {
  const start = day_start(now), key = +start + calendars.map((c) => c.entity).join();
  if (cache?.key === key && +now - cache.at < KEEP) return cache.data.then((l) => l.all);
  const data = fetch_week(h, calendars, start), mine = (cache = { key, at: +now, data });
  const forget = () => { if (cache === mine) cache = undefined; };
  data.then((l) => { if (l.failed) forget(); }, forget);
  return data.then((l) => l.all);
}
/** Nacheinander, HA steuert nebenbei das Haus. Antwortet ein Kalender nicht, gilt sein letzter Stand. Erst wenn von keinem etwas da ist, ist es ein Fehler. */
async function fetch_week(h: Hass, calendars: Calendar[], start: Date): Promise<{ all: Entry[]; failed: number }> {
  const span = `start=${encodeURIComponent(start.toISOString())}&end=${encodeURIComponent(day_start(start, 7).toISOString())}`, all: Entry[] = []; let failed = 0;
  for (const c of calendars) await h.callApi<Raw[]>("GET", `calendars/${c.entity}?${span}`).then((l) => { known.set(c.entity, l.map((e) => to_entry(e, c)).sort((a, b) => +a.start - +b.start)); }, () => { failed++; }).then(() => all.push(...(known.get(c.entity) ?? [])));
  if (failed === calendars.length && !calendars.some((c) => known.has(c.entity))) throw new Error("Kein Kalender antwortet");
  return { all, failed };
}
