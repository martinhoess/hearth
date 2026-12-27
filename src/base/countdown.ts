/** Timer aus einer `timer_list`, wie HA sie über `timer_list/item/subscribe` meldet. Rein und ohne DOM. */
export interface Countdown { timer_id: string; name?: string | null; status: string; created_duration?: number; finishes_at?: string | null; remaining: number }
export type Message = { type: "timers"; timers: Countdown[] } | { type: "change"; event_type: string; timer: Countdown };

const LIVE = ["active", "paused"];
/** Zuerst kommt der ganze Stand, danach jede Änderung einzeln. Abgelaufenes und Abgebrochenes fällt heraus. */
export function follow(known: Countdown[], m: Message): Countdown[] {
  const list = m.type === "timers" ? m.timers : [...known.filter((x) => x.timer_id !== m.timer.timer_id), ...(m.event_type === "removed" ? [] : [m.timer])];
  return list.filter((x) => LIVE.includes(x.status));
}
/** Restzeit in Sekunden. Es zählt der Zeitpunkt, nicht die gemeldete Restzeit: Die ist beim nächsten Zeichnen schon alt. */
export const seconds_left = (x: Countdown, now = Date.now()) => Math.max(0, x.status === "active" && x.finishes_at ? (Date.parse(x.finishes_at) - now) / 1000 : x.remaining);
/** „4:05“ oder „1:04:05“, aufgerundet wie am Küchenwecker: „0:00“ steht erst da, wenn er um ist. */
export function left_clock(seconds: number): string {
  const s = Math.ceil(seconds - 1e-6), two = (n: number) => String(n).padStart(2, "0"), h = Math.floor(s / 3600);
  return (h ? h + ":" + two(Math.floor(s / 60) % 60) : Math.floor(s / 60)) + ":" + two(s % 60);
}
/** Was der Regler anbietet, in Minuten: kurz auf die Minute genau, länger in größeren Schritten. */
const upto = (from: number, to: number, step: number) => Array.from({ length: (to - from) / step + 1 }, (_, i) => from + i * step);
export const LENGTHS = [...upto(1, 30, 1), ...upto(35, 60, 5), ...upto(75, 120, 15), ...upto(150, 240, 30)];
/** Stelle auf dem Regler, die einer eingetippten Dauer am nächsten liegt. */
export const place_of = (minutes: number) => LENGTHS.reduce((best, v, i) => (Math.abs(v - minutes) < Math.abs(LENGTHS[best] - minutes) ? i : best), 0);
/** Eingetippte Minuten, höchstens 23:59 h. Alles außer Ziffern fällt weg. */
export const typed_minutes = (text: string) => Math.min(1439, +text.replace(/\D/g, "") || 0);
/** Gestellte Dauer in Worten, etwa „1 h 30 min“. */
export const span_text = (seconds: number) => { const s = Math.round(seconds); return ([[Math.floor(s / 3600), "h"], [Math.floor(s / 60) % 60, "min"], [s % 60, "s"]] as const).filter(([n]) => n).map(([n, unit]) => n + "\u00a0" + unit).join(" "); };
