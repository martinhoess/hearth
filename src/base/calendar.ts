import type { Calendar, Hass } from "./ha.ts";
import { short_day, t } from "./text.ts";

export interface Entry { calendar: Calendar; title: string; start: Date; /** gehört nicht mehr dazu */ end: Date; all_day: boolean; /** abgehakt: Titel beginnt mit ✅ */ done: boolean }
type Raw = { summary?: string; start: { date?: string; dateTime?: string }; end: { date?: string; dateTime?: string } };

export const day_start = (d: Date, plus = 0) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + plus);
/** Ganztägiges meint den Tag hier, `new Date("2026-12-27")` wäre Mitternacht in London. */
const at = (x: { date?: string; dateTime?: string }) => { if (x.dateTime) return new Date(x.dateTime); const [y, m, d] = x.date!.split("-").map(Number); return new Date(y, m - 1, d); };
/** Titel ohne führendes Bildzeichen (das Symbol steht schon davor) und ohne den Zusatz des Kalenders. */
export function to_entry(raw: Raw, calendar: Calendar): Entry {
  let title = (raw.summary ?? "").replace(/^[\p{Extended_Pictographic}\u{FE0F}\u{200D}\s]+/u, "").trim();
  if (calendar.trim && title.endsWith(calendar.trim)) title = title.slice(0, -calendar.trim.length).trim();
  return { calendar, title: title || t("Termin"), start: at(raw.start), end: at(raw.end), all_day: !raw.start.dateTime, done: /^\s*✅/u.test(raw.summary ?? "") };
}
/** Termine eines Tages in der Reihenfolge der Kalender, dann nach Uhrzeit. Vorbei ist vorbei. */
export function on_day(list: Entry[], day: Date, now = new Date()): Entry[] {
  const from = Math.max(+day_start(day), +now), to = +day_start(day, 1);
  return list.filter((e) => +e.end > from && +e.start < to);
}
/** Macht ein ganztägiger Termin den Tag frei? */
const is_off = (list: Entry[], day: Date) => on_day(list, day, day).some((e) => e.calendar.off && e.all_day);
/** Ohne Ganztägiges aus Kalendern mit `timed` und ohne Arbeit, die ganz auf freie Tage fällt. Geprüft werden nur die geladenen Tage. */
export function relevant(list: Entry[], start: Date, days: number): Entry[] {
  const free = Array.from({ length: days }, (_, i) => day_start(start, i)).map((d) => ({ d, off: is_off(list, d) }));
  return list.filter((e) => !(e.calendar.timed && e.all_day) && !(e.calendar.work && free.filter(({ d }) => on_day([e], d, d).length).every((x) => x.off)));
}
/** Ein Tag am Telefon, wo nur zwei Termine Platz haben: erst Termine mit Uhrzeit, dann Ganztägiges in der Reihenfolge der Kalender. Von der Arbeit steht nur der nächste vorn, sonst verdrängten zwei Besprechungen alles Private. */
export function ranked_day(list: Entry[], day: Date, now = new Date()): Entry[] {
  const today = +day_start(day) === +day_start(now), off = is_off(list, day), all = on_day(list, day, now).filter((e) => e.calendar.home !== false && !(today && e.calendar.today === false) && !(off && e.calendar.work));
  return ranked(all, day);
}
/** Mit `whole` steht auch die Arbeit einfach nach Uhrzeit. Abgehaktes macht als Erstes Platz. */
function ranked(all: Entry[], day: Date, whole = false): Entry[] {
  const timed = all.filter((e) => !e.all_day && e.start >= day).sort((a, b) => +a.start - +b.start), next = timed.find((e) => e.calendar.work && !e.done), later = whole ? [] : timed.filter((e) => e.calendar.work && e !== next);
  const list = [...timed.filter((e) => !later.includes(e)), ...all.filter((e) => !timed.includes(e)), ...later];
  return [...list.filter((e) => !e.done), ...list.filter((e) => e.done)];
}
/** Tage mit Terminen, heute immer. Jeder Termin steht einmal, an seinem ersten Tag ab heute; dauert er länger, nennt `until` den letzten. Höchstens `fits` je Tag, ausgewählt wie am Telefon und nach Uhrzeit gezeigt, `more` zählt den Rest. Arbeit rückt auf den ersten Tag, der nach `every` (alle Kalender) nicht frei ist. */
export function by_day(list: Entry[], most: number, now = new Date(), fits = Infinity, every = list): { day: Date; entries: { entry: Entry; until?: Date }[]; more: number }[] {
  const today = day_start(now), days = new Map<number, { entry: Entry; until?: Date }[]>([[+today, []]]);
  for (const entry of list) {
    if (+entry.end <= +now) continue;
    const last = day_start(new Date(+entry.end - 1)); let first = new Date(Math.max(+today, +day_start(entry.start))); while (entry.calendar.work && first < last && is_off(every, first)) first = day_start(first, 1);
    const at = days.get(+first) ?? [];
    at.push({ entry, until: +last > +first ? last : undefined }); days.set(+first, at);
  }
  return [...days].sort(([a], [b]) => a - b).slice(0, most).map(([at, entries]) => { const day = new Date(at), until = new Map(entries.map((x) => [x.entry, x.until])); return { day, more: Math.max(0, entries.length - fits), entries: ranked(ranked(entries.map((x) => x.entry), day).slice(0, fits), day, true).map((entry) => ({ entry, until: until.get(entry) })) }; });
}
/** „Heute“, „Morgen“, sonst der Wochentag. Was schon läuft, zählt zu heute. */
export function day_name(d: Date, now = new Date()): string {
  if (d < day_start(now, 1)) return t("Heute"); if (d < day_start(now, 2)) return t("Morgen");
  return short_day(d);
}

const KEEP = 14 * 60e3, known = new Map<string, Entry[]>();
const caches = new Map<number, { key: string; at: number; data: Promise<{ all: Entry[]; failed: number }> }>();
/** Eine Woche ab heute oder mehr, eine Viertelstunde gemerkt, damit Startseite und Woche denselben Stand zeigen. */
export function load_week(h: Hass, calendars: Calendar[], now = new Date(), days = 7): Promise<Entry[]> {
  const start = day_start(now), key = +start + JSON.stringify(calendars);
  const hit = caches.get(days); if (hit?.key === key && +now - hit.at < KEEP) return hit.data.then((l) => l.all);
  const data = fetch_week(h, calendars, start, days), mine = { key, at: +now, data }; caches.set(days, mine);
  const forget = () => { if (caches.get(days) === mine) caches.delete(days); };
  data.then((l) => { if (l.failed) forget(); }, forget);
  return data.then((l) => l.all);
}
/** Nacheinander, HA steuert nebenbei das Haus. Antwortet ein Kalender nicht, gilt sein letzter Stand. Erst wenn von keinem etwas da ist, ist es ein Fehler. */
async function fetch_week(h: Hass, calendars: Calendar[], start: Date, days: number): Promise<{ all: Entry[]; failed: number }> {
  const span = `start=${encodeURIComponent(start.toISOString())}&end=${encodeURIComponent(day_start(start, days).toISOString())}`, all: Entry[] = []; let failed = 0;
  for (const c of calendars) await h.callApi<Raw[]>("GET", `calendars/${c.entity}?${span}`).then((l) => { known.set(c.entity + days, l.map((e) => to_entry(e, c)).sort((a, b) => +a.start - +b.start)); }, () => { failed++; }).then(() => all.push(...(known.get(c.entity + days) ?? [])));
  if (failed === calendars.length && !calendars.some((c) => known.has(c.entity + days))) throw new Error("Kein Kalender antwortet");
  return { all: relevant(all, start, days), failed };
}
