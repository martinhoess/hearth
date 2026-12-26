/** Drucker der Integration bambu_lab. Aus einer Entität finden sich alle übrigen über Gerät und `translation_key`, die AMS über `via_device_id`. Umbenannte Entitäten stören damit nicht. */
import type { Hass, State } from "./ha.ts";
import { lost } from "./ha.ts";
import { sign } from "./frigate.ts";
import { type Shape, TOO_BIG, read_shape } from "./gcode.ts";

export interface Spool { color?: string; type: string; active: boolean }
export interface Ams { number: number; /** 1 trocken bis 5 feucht */ damp?: number; spools: Spool[] }
/** Entitäten eines Geräts nach `translation_key`. Ein Fach heißt überall „tray“, deshalb Listen. */
function parts(h: Hass, device: string) { const all: Record<string, string[]> = {}; for (const e of Object.values(h.entities)) if (e.device_id === device && e.translation_key) (all[e.translation_key] ??= []).push(e.entity_id); return all; }
export function printer_parts(h: Hass, entity: string): Record<string, string | undefined> { const device = h.entities[entity]?.device_id; return device ? Object.fromEntries(Object.entries(parts(h, device)).map(([k, v]) => [k, v[0]])) : {}; }
/** Farbe eines Fachs ohne Deckkraft. Ganz durchsichtig heißt: unbekannt. */
const color_in = (s?: State) => { const c = String(s?.attributes.color ?? ""); return /^#[\da-f]{8}$/i.test(c) && !/00$/.test(c) ? c.slice(0, 7) : /^#[\da-f]{6}$/i.test(c) ? c : undefined; };
/** Alle AMS der Reihe nach. Fehlt eine Nummer bis `most`, steht dort `undefined`: eingebaut, aber nicht erkannt. Ein AMS HT zählt ab 128, die Lücke davor ist keine. */
export function ams_of(h: Hass, entity: string, most = 0): (Ams | undefined)[] {
  const device = h.entities[entity]?.device_id, found = new Map<number, Ams>(); if (!device) return [];
  for (const [id, d] of Object.entries(h.devices)) {
    if (d.via_device_id !== device) continue; const p = parts(h, id), n = +(/(\d+)\s*$/.exec(d.name_by_user ?? "") ?? /(\d+)\s*$/.exec(d.name ?? ""))?.[1]!; if (!p.tray || !n) continue;
    const trays = p.tray.map((x) => h.states[x]).filter((s): s is State => !!s).sort((a, b) => (a.attributes.slot ?? 0) - (b.attributes.slot ?? 0) || a.entity_id.localeCompare(b.entity_id)), damp = h.states[p.humidity_index?.[0] ?? ""];
    found.set(n, { number: n, damp: lost(damp) ? undefined : +damp!.state || undefined, spools: trays.map((s) => (s.attributes.empty || lost(s) ? { type: "", active: false } : { color: color_in(s), type: s.attributes.type ?? "", active: !!s.attributes.active })) });
  }
  return found.size ? [...Array.from({ length: most }, (_, i) => found.get(i + 1)), ...[...found.values()].filter((a) => a.number > most).sort((a, b) => a.number - b.number)] : [];
}
/** Entitäten, die auf der Druckseite zu sehen sind. */
export function printer_watch(h: Hass, entity: string): string[] { const device = h.entities[entity]?.device_id, ids = new Set([device, ...Object.entries(h.devices).filter(([, d]) => device && d.via_device_id === device).map(([id]) => id)]); return Object.values(h.entities).filter((e) => e.device_id && ids.has(e.device_id)).map((e) => e.entity_id); }

interface Stored { filename: string; path: string; size: number; modified: string; printer_device_id?: string }
const plain = (name: string) => name.toLowerCase().replace(/\.(gcode|3mf)/g, "").replace(/[^\p{L}\p{N}]/gu, "");
/** Datei zum laufenden Druck. Der Name muss passen, sonst zeigte die Seite nach einem fehlgeschlagenen Abruf das vorige Teil. Vor dem Namen kann die Größe stehen. */
export const pick_file = (files: Stored[], device: string | undefined, name: string) => files.filter((f) => (!f.printer_device_id || f.printer_device_id === device) && [plain(f.filename), plain(f.filename.replace(/^\d+-/, ""))].includes(plain(name))).sort((a, b) => b.modified.localeCompare(a.modified))[0] as Stored | undefined;
let kept: { path: string; at: string; shape?: Shape } | undefined;
/** Das Teil zum laufenden Druck, `undefined` ohne passende Datei. Das letzte bleibt gemerkt, auch wenn nichts zu zeichnen war: Sonst käme eine unlesbare Datei jede Minute neu. */
export async function load_shape(h: Hass, entity: string, name: string, alive: () => boolean): Promise<Shape | undefined> {
  const { files } = await h.callApi<{ files?: Stored[] }>("GET", "bambu_lab/print_history"), f = pick_file(files ?? [], h.entities[entity]?.device_id ?? undefined, name); if (!f || f.size > TOO_BIG) return undefined;
  if (kept?.path === f.path && kept.at === f.modified) return kept.shape;
  const got = await fetch(await sign(h, "/api/bambu_lab/file_cache/" + f.path.split("/").map(encodeURIComponent).join("/"))); if (!got.ok || !alive()) return undefined;
  const shape = await read_shape(await got.arrayBuffer(), alive).catch(() => undefined); if (alive()) kept = { path: f.path, at: f.modified, shape };
  return shape;
}
