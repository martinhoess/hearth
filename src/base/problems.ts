/** Batterien, Erreichbarkeit und Updates. Rein und ohne DOM. Welche Entitäten zählen, wird je Stand der Registry nur einmal gesucht, denn die Leiste fragt bei jeder Änderung. */
import { locale } from "./text.ts";
import { type Config, type Hass, type State, sibling, value_of } from "./ha.ts";

interface Index { batteries: string[]; updates: string[]; important: Map<string, string[]> }
let memo: { entities: unknown; devices: unknown; labels: string; index: Index } | undefined;
function index_of(h: Hass, c: Config): Index {
  const labels = c.battery_label + "|" + c.important_label;
  if (memo?.entities === h.entities && memo.devices === h.devices && memo.labels === labels) return memo.index;
  const batteries: string[] = [], updates: string[] = [], important = new Map<string, string[]>();
  for (const e of Object.values(h.entities)) {
    if (e.labels?.includes(c.battery_label)) batteries.push(e.entity_id);
    if (e.entity_id.startsWith("update.") && !e.hidden) updates.push(e.entity_id);
    if (e.platform !== "run_timer" && e.device_id && h.devices[e.device_id]?.labels?.includes(c.important_label)) important.set(e.device_id, [...(important.get(e.device_id) ?? []), e.entity_id]);
  }
  memo = { entities: h.entities, devices: h.devices, labels, index: { batteries, updates, important } }; return memo.index;
}

export interface Battery { id: string; name: string; level: number }
/** Manche melden nur „mittel“ oder „schwach“. */
const WORDS: Record<string, number> = { high: 100, medium: 50, low: 10, off: 100, on: 10 };
export function battery_of(s?: State): number | undefined {
  const v = WORDS[s?.state ?? ""] ?? value_of(s); return v === undefined ? undefined : Math.round(v);
}
export const battery_name = (h: Hass, id: string) => (h.states[id]?.attributes.friendly_name ?? id).replace(/ (Batterie|Battery)\S*$/i, "");
export const battery_ids = (h: Hass, c: Config) => index_of(h, c).batteries;
/** Schwächste zuerst. Was gerade nichts meldet, fehlt. */
export const batteries_of = (h: Hass, c: Config): Battery[] =>
  index_of(h, c).batteries.flatMap((id) => { const b = battery_of(h.states[id]); return b === undefined ? [] : [{ id, name: battery_name(h, id), level: b }]; }).sort((a, b) => a.level - b.level || a.name.localeCompare(b.name, locale()));
/** Typ und Wechsel führt Battery Notes an einer anderen Entität desselben Geräts. */
export function battery_notes(h: Hass, id: string): { type?: string; replaced?: Date } | undefined {
  const note = sibling(h, id, (e) => !!h.states[e.entity_id]?.attributes.battery_type), a = note && h.states[note].attributes; if (!a) return undefined;
  const d = new Date(a.battery_last_replaced ?? NaN); return { type: a.battery_type_and_quantity ?? a.battery_type, replaced: isNaN(+d) ? undefined : d };
}

/** Wichtige Geräte, von denen keine einzige Entität mehr etwas meldet. Einträge von run_timer zählen nicht, die sind immer da. */
export function offline_devices(h: Hass, c: Config): string[] {
  const out: string[] = [];
  for (const [device, ids] of index_of(h, c).important) {
    const known = ids.filter((id) => h.states[id]);
    if (known.length && known.every((id) => h.states[id].state === "unavailable")) out.push(h.devices[device].name_by_user || h.devices[device].name || device);
  }
  return out.sort((a, b) => a.localeCompare(b, locale()));
}
/** Updates, die HA selbst einspielen kann (Bit 1). Dieselbe Regel wie in seiner Seitenleiste, Übersprungenes ist dort „off“. shortcut: Ohne Eintrag in der Registry (Template oder MQTT ohne `unique_id`) fehlt eines hier, dafür läuft nicht jede Meldung über alle Zustände. */
export const pending_updates = (h: Hass, c: Config) => index_of(h, c).updates.filter((id) => h.states[id]?.state === "on" && h.states[id].attributes.supported_features & 1);
/** Darunter rot (leer) bzw. gelb (schwach). */
export const LOW = 20, WEAK = 40;
/** Darunter steht eine Batterie gleich in der Liste, der Rest hinter einem Knopf. */
export const LISTED = 50;
export const problem_count = (h: Hass, c: Config) => offline_devices(h, c).length + batteries_of(h, c).filter((b) => b.level < LOW).length;
