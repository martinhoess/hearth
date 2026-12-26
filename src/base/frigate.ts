/** Alarme und Aufnahmen von Frigate, alles über Home Assistant. */
import { nothing } from "lit";
import { type Hass, clock } from "./ha.ts";
import { t } from "./text.ts";
import { day_start } from "./calendar.ts";

export type Kind = "person" | "car" | "bell" | "motion";
export const KINDS: Record<Kind, { name: string; icon: string }> = { person: { name: "Person", icon: "account" }, car: { name: "Fahrzeug", icon: "car" }, bell: { name: "Klingel", icon: "doorbell" }, motion: { name: "Bewegung", icon: "motion-sensor" } };
export const kind_name = (k: Kind) => t(KINDS[k].name);
export interface Alarm { id: string; /** Name in Frigate */ camera: string; start: number; end: number; kind: Kind; seen: boolean; picture: string; /** Beschreibung aus Frigate, wenn es eine gibt */ title?: string; /** Was im Bild geschieht, ein Absatz */ story?: string; /** Was daran bedenklich ist, sonst leer */ doubts?: string; /** erkannter Name */ who?: string }
interface Review { id: string; camera: string; start_time: number; end_time?: number | null; has_been_reviewed: boolean; thumb_path?: string; data: { objects?: string[]; sub_labels?: string[]; audio?: string[]; metadata?: { title?: string; scene?: string; potential_threat_level?: number; other_concerns?: string[] | null } | null } }

export interface Source { instance: string; camera: string }
const KEY = "hearth-frigate";
let known: Record<string, Source> | undefined;
/** Welche Kamera das in Frigate ist, steht an der Entität, aber nur solange die Kamera läuft. Deshalb merkt es sich das Telefon: Gerade nach einem Ausfall will man die Aufnahmen sehen. */
export function source_of(h: Hass, id: string): Source | undefined {
  if (!known) try { known = JSON.parse(localStorage.getItem(KEY) ?? "{}") ?? {}; } catch { known = {}; }
  const a = h.states[id]?.attributes, old = known![id]; if (!a?.client_id || !a.camera_name) return old;
  if (old?.instance === a.client_id && old.camera === a.camera_name) return old;
  known![id] = { instance: a.client_id, camera: a.camera_name };
  try { localStorage.setItem(KEY, JSON.stringify(known)); } catch { /* dann eben bis zum Neuladen */ }
  return known![id];
}
/** Das Auffälligste zählt: Klingel vor Person vor Fahrzeug, der Rest ist Bewegung. */
export function kind_of(labels: string[]): Kind {
  const has = (r: RegExp) => labels.some((l) => r.test(l));
  return has(/klingel|bell/i) ? "bell" : has(/^person|face/i) ? "person" : has(/^(car|truck|bus|motorcycle|bicycle)/i) ? "car" : "motion";
}
/** Frigate stuft jeden Alarm ein: 0 ist unauffällig, 1 sollte man ansehen, 2 ist ernst. Dazu kommt manchmal ein eigener Hinweis. */
const doubts_of = (m: Review["data"]["metadata"]) => [m?.potential_threat_level ? (m.potential_threat_level > 1 ? t("Verdächtig") : t("Bitte ansehen")) : "", ...(m?.other_concerns ?? [])].filter(Boolean).join(", ") || undefined;
export const to_alarm = (r: Review, now = Date.now()): Alarm => ({ id: r.id, camera: r.camera, start: r.start_time * 1000, end: r.end_time ? r.end_time * 1000 : now, seen: r.has_been_reviewed,
  kind: kind_of([...(r.data.objects ?? []), ...(r.data.sub_labels ?? []), ...(r.data.audio ?? [])]), picture: r.thumb_path?.split("/clips/")[1] ?? "",
  title: r.data.metadata?.title || undefined, story: r.data.metadata?.scene || undefined, doubts: doubts_of(r.data.metadata), who: r.data.sub_labels?.find((l) => kind_of([l]) === "motion" && !/melder|motion/i.test(l)) });
/** Alarme eines Tages, der neueste zuerst. Je nach Fassung antwortet die Integration mit Text statt mit Daten. */
export async function load_alarms(h: Hass, instance: string, cameras: string[], day: Date, more: object = {}): Promise<Alarm[]> {
  const got = await h.callWS<Review[] | string>({ type: "frigate/reviews/get", instance_id: instance, cameras, severity: "alert", after: +day_start(day) / 1000, before: +day_start(day, 1) / 1000, limit: 200, ...more });
  return (typeof got === "string" ? (JSON.parse(got) as Review[]) : got).map((r) => to_alarm(r)).sort((a, b) => b.start - a.start);
}
export const mark_seen = (h: Hass, instance: string, id: string) => h.callWS({ type: "frigate/reviews/viewed", instance_id: instance, ids: [id] });

const LASTS = 3600;
const signed = new Map<string, { url: Promise<string>; until: number }>(); let heard: unknown;
/** Bild und Video laden ohne Anmeldung, dafür mit einer Adresse, die HA für eine Stunde unterschreibt. */
export function sign(h: Hass, path: string): Promise<string> {
  if (heard !== h.connection) { heard = h.connection; h.connection.addEventListener?.("ready", () => signed.clear()); }  // nach einem Neustart gilt keine Unterschrift mehr
  const hit = signed.get(path); if (hit && hit.until > Date.now()) return hit.url;
  if (signed.size > 300) signed.clear();
  const url = h.callWS<{ path: string }>({ type: "auth/sign_path", path, expires: LASTS }).then((r) => r.path);
  signed.set(path, { url, until: Date.now() + (LASTS - 300) * 1000 }); url.catch(() => signed.delete(path)); return url;
}
const pictures = new WeakMap<Promise<string>, Promise<string | typeof nothing>>();
/** Adresse des Vorschaubilds. Dieselbe Unterschrift ergibt dasselbe Versprechen, sonst nähme jedes Zeichnen den Bildern kurz die Adresse weg. */
export function picture(h: Hass, instance: string, a: Alarm): Promise<string | typeof nothing> | undefined {
  if (!a.picture) return undefined;
  const url = sign(h, `/api/frigate/${instance}/clips/${a.picture}`); let p = pictures.get(url);
  if (!p) pictures.set(url, (p = url.catch(() => nothing))); return p;
}
/** Fünf Sekunden davor und danach, denn mancher Alarm dauert nur einen Augenblick. HLS beginnt sofort, das MP4 setzt Frigate erst zusammen: nur für Browser, die kein HLS kennen. */
export function clip_path(instance: string, a: Pick<Alarm, "camera" | "start" | "end">, hls = true) {
  const span = `${a.camera}/start/${Math.floor(a.start / 1000) - 5}/end/${Math.ceil(a.end / 1000) + 5}`; return `/api/frigate/${instance}/` + (hls ? `vod/${span}/index.m3u8` : `recording/${span}`);
}
export const plays_hls = () => !!document.createElement("video").canPlayType("application/vnd.apple.mpegurl");
export const alarm_name = (a: Alarm) => `${kind_name(a.kind)} ${clock(new Date(a.start))}`;
/** Was zu sehen ist: Beschreibung aus Frigate, sonst Art und erkannter Name. */
export const alarm_text = (a: Alarm) => a.title ?? kind_name(a.kind) + (a.who ? " " + a.who : "");

export interface Segment { start: number; end: number }
const GAP = 15e3;
/** Aufgenommene Abschnitte eines Tages. Frigate legt alle paar Sekunden eine Datei an, was aneinander anschließt, wird eins. Die Datei über Mitternacht kommt mit, zählt hier aber erst ab null Uhr. Mit `known` kommt nur dazu, was danach aufgenommen wurde: Ein ganzer Tag sind gut 4000 Zeilen und 1,7 MB. */
export async function load_segments(h: Hass, instance: string, camera: string, day: Date, known: Segment[] = []): Promise<Segment[]> {
  type Part = { start_time: number; end_time: number };
  const got = await h.callWS<Part[] | string>({ type: "frigate/recordings/get", instance_id: instance, camera, after: Math.floor(Math.max(+day_start(day), (known.at(-1)?.end ?? 0) - 60e3) / 1000), before: +day_start(day, 1) / 1000 }), all: Segment[] = known.map((x) => ({ ...x })), from = +day_start(day), to = +day_start(day, 1);
  for (const p of (typeof got === "string" ? (JSON.parse(got) as Part[]) : got).sort((a, b) => a.start_time - b.start_time)) {
    const last = all.at(-1), start = Math.max(from, p.start_time * 1000), end = Math.min(to, p.end_time * 1000); if (end <= start) continue;
    if (last && start - last.end <= GAP) last.end = Math.max(last.end, end); else all.push({ start, end });
  }
  return all;
}
/** Ab hier gibt es etwas zu sehen: die Stelle selbst oder der Anfang des nächsten Abschnitts. */
export function next_recorded(all: Segment[], at: number): number | undefined { const s = all.find((x) => x.end > at); return s && Math.max(s.start, at); }
/** Minute auf der Uhr und zurück, auch am Tag der Zeitumstellung. Was am Vortag begann, steht mit `day` bei null Uhr. */
export const minute_of = (at: number, day?: Date) => { if (day && at < +day_start(day)) return 0; const d = new Date(at); return d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60; };
export const time_at = (day: Date, minute: number) => +new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, minute);
