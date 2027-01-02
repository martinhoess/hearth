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

interface Stored { filename: string; path: string; size: number; modified: string; printer_device_id?: string; printer_serial?: string; /** Diese zwei nennt bambu_lab erst ab 3.0.3 */ path_exists?: boolean; remote_path?: string }
const plain = (name: string) => name.toLowerCase().replace(/\.(gcode|3mf)/g, "").replace(/[^\p{L}\p{N}]/gu, "");
/** Datei zum laufenden Druck. Der Name muss passen, sonst zeigte die Seite nach einem fehlgeschlagenen Abruf das vorige Teil. Vor dem Namen kann die Größe stehen. */
export const pick_file = (files: Stored[], device: string | undefined, name: string) => files.filter((f) => (!f.printer_device_id || f.printer_device_id === device) && [plain(f.filename), plain(f.filename.replace(/^\d+-/, ""))].includes(plain(name))).sort((a, b) => b.modified.localeCompare(a.modified))[0] as Stored | undefined;
const PATIENCE = 180e3;
/** Seit 3.0.3 behält bambu_lab von einem Druck nur Name und Vorschaubild, die Datei holt es auf Zuruf vom Drucker und meldet dabei jedes Prozent. Bleibt es `PATIENCE` lang still, etwa nach einer Trennung, gilt das als gescheitert. */
const bring = (h: Hass, f: Stored) => new Promise<boolean>((done) => {
  let stop: (() => void) | undefined, over = false, timer: ReturnType<typeof setTimeout>; const end = (ok: boolean) => { if (over) return; over = true; clearTimeout(timer); stop?.(); done(ok); }, wait = () => { clearTimeout(timer); timer = setTimeout(end, PATIENCE, false); }; wait();
  h.connection.subscribeMessage<{ status: string }>((m) => { if (over) return; if (m.status === "progress") wait(); else end(m.status === "complete"); }, { type: "bambu_lab/download_model_to_cache", serial: f.printer_serial, path: f.remote_path }, { resubscribe: false }).then((s) => { stop = s; if (over) s(); }, () => end(false));
});
/** Zwei Abrufe derselben Datei zugleich kommen sich in bambu_lab in die Quere. Wer dazukommt, wartet auf den laufenden. */
const coming = new Map<string, Promise<boolean>>();
function bring_once(h: Hass, f: Stored) { const key = f.printer_serial + "/" + f.remote_path, now = coming.get(key) ?? bring(h, f).finally(() => coming.delete(key)); coming.set(key, now); return now; }
let kept: { path: string; at: string; shape?: Shape } | undefined;
/** Das Teil zum laufenden Druck, `undefined` ohne passende Datei. Das letzte bleibt gemerkt, auch wenn nichts zu zeichnen war: Sonst käme eine unlesbare Datei jede Minute neu. */
export async function load_shape(h: Hass, entity: string, name: string, alive: () => boolean): Promise<Shape | undefined> {
  const find = async () => pick_file((await h.callApi<{ files?: Stored[] }>("GET", "bambu_lab/print_history")).files ?? [], h.entities[entity]?.device_id ?? undefined, name); let f = await find();
  if (f?.path_exists === false) { if (!alive() || !(await bring_once(h, f)) || !alive()) return undefined; f = await find(); } if (!f || f.size > TOO_BIG) return undefined;
  if (kept?.path === f.path && kept.at === f.modified) return kept.shape;
  // Ohne Zwischenspeicher: Holt ein zweites Gerät dieselbe Datei, kann sie beim ersten Lesen noch halb sein.
  const got = await fetch(await sign(h, "/api/bambu_lab/file_cache/" + f.path.split("/").map(encodeURIComponent).join("/")), { cache: "no-store" }); if (!got.ok || !alive()) return undefined;
  const shape = await read_shape(await got.arrayBuffer(), alive).catch(() => undefined); if (alive()) kept = { path: f.path, at: f.modified, shape };
  return shape;
}
