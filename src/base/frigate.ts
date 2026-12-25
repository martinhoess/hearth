/** Alarme und Aufnahmen von Frigate, alles über Home Assistant. */
import { nothing } from "lit";
import { type Hass, clock } from "./ha.ts";
import { t } from "./text.ts";
import { day_start } from "./calendar.ts";

export type Kind = "person" | "car" | "bell" | "motion";
export const KINDS: Record<Kind, { name: string; icon: string }> = { person: { name: "Person", icon: "account" }, car: { name: "Fahrzeug", icon: "car" }, bell: { name: "Klingel", icon: "doorbell" }, motion: { name: "Bewegung", icon: "motion-sensor" } };
export const kind_name = (k: Kind) => t(KINDS[k].name);
export interface Alarm { id: string; /** Name in Frigate */ camera: string; start: number; end: number; kind: Kind; seen: boolean; picture: string }
interface Review { id: string; camera: string; start_time: number; end_time?: number | null; has_been_reviewed: boolean; thumb_path?: string; data: { objects?: string[]; sub_labels?: string[]; audio?: string[] } }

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
export const to_alarm = (r: Review, now = Date.now()): Alarm => ({ id: r.id, camera: r.camera, start: r.start_time * 1000, end: r.end_time ? r.end_time * 1000 : now, seen: r.has_been_reviewed,
  kind: kind_of([...(r.data.objects ?? []), ...(r.data.sub_labels ?? []), ...(r.data.audio ?? [])]), picture: r.thumb_path?.split("/clips/")[1] ?? "" });
/** Alarme eines Tages, der neueste zuerst. Je nach Fassung antwortet die Integration mit Text statt mit Daten. */
export async function load_alarms(h: Hass, instance: string, cameras: string[], day: Date, more: object = {}): Promise<Alarm[]> {
  const got = await h.callWS<Review[] | string>({ type: "frigate/reviews/get", instance_id: instance, cameras, severity: "alert", after: +day_start(day) / 1000, before: +day_start(day, 1) / 1000, limit: 200, ...more });
  return (typeof got === "string" ? (JSON.parse(got) as Review[]) : got).map((r) => to_alarm(r)).sort((a, b) => b.start - a.start);
}
export const mark_seen = (h: Hass, instance: string, id: string) => h.callWS({ type: "frigate/reviews/viewed", instance_id: instance, ids: [id] });

const LASTS = 3600;
const signed = new Map<string, { url: Promise<string>; until: number }>();
/** Bild und Video laden ohne Anmeldung, dafür mit einer Adresse, die HA für eine Stunde unterschreibt. */
export function sign(h: Hass, path: string): Promise<string> {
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
/** Fünf Sekunden davor und danach, denn mancher Alarm dauert nur einen Augenblick. Safari spielt das Format von allein. */
export const clip_path = (instance: string, a: Alarm) => `/api/frigate/${instance}/vod/${a.camera}/start/${Math.floor(a.start / 1000) - 5}/end/${Math.ceil(a.end / 1000) + 5}/index.m3u8`;
export const alarm_name = (a: Alarm) => `${kind_name(a.kind)} ${clock(new Date(a.start))}`;
