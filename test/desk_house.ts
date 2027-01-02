/** Das erfundene Haus aus fixture.ts mit allem, was nur die Desktop-Seite zeigt: Wetter, Drucker mit zwei von drei AMS, Aufnahmen. */
import type { Config } from "../src/base/ha.ts";
import { config, make_hass } from "./fixture.ts";
import { layer, make_zip, wall } from "./zip.ts";

/** Ein gedrehter Turm aus 60 Schichten. */
export const tower = () => Array.from({ length: 60 }, (_, i) => layer((i + 1) * 0.6, wall(Array.from({ length: 7 }, (_, k) => { const a = (k * Math.PI) / 3 + i / 40, r = 18 - i / 8; return [+(100 + r * Math.cos(a)).toFixed(3), +(100 + r * Math.sin(a)).toFixed(3)]; })))).join("");

const HOUR = 3600e3;
type Desk = ReturnType<typeof make_hass> & { subs: { type: string; stop: boolean }[]; files: { filename: string }[]; /** Reparaturen: was ansteht, wer zuhört */ issues: { ignored: boolean }[]; heard: Set<() => void>; ready: Set<() => void> };
const adder = (h: any) => (id: string, device_id: string, state: string, attributes: object = {}, e: object = {}) => { h.states[id] = { entity_id: id, state, attributes }; h.entities[id] = { entity_id: id, labels: [], device_id, ...e }; };
export function make_desk_hass(log: unknown[] = []): Desk {
  const h: any = make_hass(log), add = adder(h);
  h.areas.hall = { area_id: "hall", name: "Flur", icon: "mdi:stairs" }; h.areas.yard = { area_id: "yard", name: "Draußen", icon: "mdi:tree", temperature_entity_id: "sensor.yard_t" };
  add("sensor.yard_t", "dev_yard", "8.2", { unit_of_measurement: "°C" }); add("light.yard", "dev_yard", "off", { friendly_name: "Hoflicht" }); h.devices.dev_yard = { area_id: "yard" };
  return equip(h, log);
}
/** Gibt einem Haus Wetter, Drucker und Aufnahmen. `warm` hebt die Vorhersage, die Demo spielt im Juni. */
export function equip(h: any, log: unknown[] = [], warm = 0): Desk {
  const add = adder(h), subs: Desk["subs"] = (h.subs = []), ws = h.callWS.bind(h), sub = h.connection.subscribeMessage;
  add("weather.home", "", "rainy", { precipitation_unit: "mm", temperature: 99 }); add("binary_sensor.door_motion", "", "off");
  const part = { platform: "printer_test" }; h.devices.dev_printer = { area_id: "office", name: "Drucker" }; for (const n of [1, 3]) h.devices["dev_ams_" + n] = { area_id: "office", name: "AMS " + n, via_device_id: "dev_printer" };
  for (const [key, id, state, more] of [["print_status", "sensor.p_status", "running"], ["print_progress", "sensor.p_progress", "64"], ["current_layer", "sensor.p_layer", "38"], ["total_layers", "sensor.p_layers", "60"], ["remaining_time", "sensor.p_left", "86", { unit_of_measurement: "min" }], ["nozzle_temp", "sensor.p_nozzle", "219.6", { unit_of_measurement: "°C" }], ["bed_temp", "sensor.p_bed", "60", { unit_of_measurement: "°C" }], ["chamber_temp", "sensor.p_chamber", "34", { unit_of_measurement: "°C" }],
    ["end_time", "sensor.p_end", "2026-06-18T11:26:00+00:00"], ["subtask_name", "sensor.p_name", "vase.gcode.3mf"], ["printing_speed", "select.p_speed", "standard", { options: ["silent", "standard", "sport", "ludicrous"] }], ["pause", "button.p_pause", "unknown"], ["resume", "button.p_resume", "unavailable"], ["stop", "button.p_stop", "unknown"], ["chamber_light", "light.p_light", "on"]] as const) add(id, "dev_printer", state, more, { ...part, translation_key: key });
  for (const n of [1, 3]) { add(`sensor.ams_${n}_damp`, "dev_ams_" + n, n === 1 ? "1" : "4", {}, { ...part, translation_key: "humidity_index" }); for (let i = 1; i <= 4; i++) add(`sensor.ams_${n}_tray_${i}`, "dev_ams_" + n, "PETG", { color: ["#F98C36FF", "#FFFFFFFF", "#0ACC38FF", "#161616FF"][i - 1], type: "PETG", active: n === 3 && i === 1, slot: i, empty: n === 1 && i === 4 }, { ...part, translation_key: "tray" }); }
  add("camera.printer", "", "idle", { friendly_name: "Kamera Drucker", entity_picture: "cam.svg?token=p" }); add("sensor.printer_w", "", "112", { unit_of_measurement: "W" });
  const api = h.callApi.bind(h); h.files = [{ filename: "99-vase.gcode.3mf", path: "abc/prints/99-vase.gcode.3mf", size: 99, modified: "2026-06-18T11:00:00", printer_device_id: "dev_printer" }];
  h.callApi = async (method: string, path: string) => { if (path !== "bambu_lab/print_history") return api(method, path); log.push(path); return { files: h.files }; };
  h.issues = []; h.heard = new Set(); h.ready = h.connection.ready ?? new Set();
  h.callWS = async (m: any) => {
    if (m.type === "repairs/list_issues") { log.push(m.type); return { issues: h.issues.map((i: object) => ({ ...i })) }; }
    if (m.type === "auth/sign_path" && m.path.includes("/file_cache/")) { log.push(m.path); return { path: URL.createObjectURL(new Blob([make_zip([["Metadata/plate_1.gcode", tower()]])])) }; }
    if (m.type === "frigate/recordings/get") { log.push(m.type); return JSON.stringify([[0, 600], [608, 900], [7200, 7260]].map(([a, b]) => ({ start_time: m.after + a, end_time: m.after + b }))); }
    if (m.type === "frigate/reviews/get") { const got = await ws(m), list = typeof got === "string" ? JSON.parse(got) : got; return list.map((r: any) => (r.id === "r3" ? { ...r, data: { ...r.data, metadata: { title: "Paket wird abgegeben", scene: "Ein Bote kommt von links, stellt ein Paket vor die Haustür und klingelt. Danach geht er zurück zu seinem Lieferwagen. Die Tür bleibt geschlossen, das Paket steht am Ende neben der Matte.", potential_threat_level: 0, other_concerns: null } } } : r)); }
    return ws(m);
  };
  h.connection = { ...h.connection, ready: h.ready, addEventListener(type: string, f: () => void) { this[type]?.add(f); }, removeEventListener(type: string, f: () => void) { this[type]?.delete(f); }, async subscribeMessage(f: (m: unknown) => void, m: any) {
    if (m.event_type === "repairs_issue_registry_updated") { const tell = () => f({}); h.heard.add(tell); return () => h.heard.delete(tell); }
    if (m.type !== "weather/subscribe_forecast") return sub(f, m);
    log.push(m.type); const me = { type: m.forecast_type as string, stop: false }; subs.push(me); const start = new Date(); start.setMinutes(0, 0, 0); const today = new Date(); today.setHours(1, 0, 0, 0);
    setTimeout(() => f({ type: m.forecast_type, forecast: m.forecast_type === "hourly" ? Array.from({ length: 30 }, (_, i) => ({ datetime: new Date(+start + i * HOUR).toISOString(), condition: ["fog", "cloudy", "rainy"][i % 3], temperature: warm + 5 + (i % 4) })) : Array.from({ length: 9 }, (_, i) => ({ datetime: new Date(today.getFullYear(), today.getMonth(), today.getDate() + i, 1).toISOString(), condition: i % 2 ? "rainy" : "sunny", temperature: warm + 7 + i, templow: warm + i, precipitation: i % 2 ? 1.5 : 0 })) }), 5);
    return () => { me.stop = true; };
  } };
  return h;
}
export const desk_config: Config = { ...config, options: { ...config.options, "switch.everything": { ...config.options["switch.everything"], short: "Lampen" } }, column: ["yard", "office"], home: { name: "Haus", keys: ["switch.everything", "switch.hall_lamp"] }, weather: { entity: "weather.home", sensor: "sensor.yard_t" }, motion: { "camera.door": "binary_sensor.door_motion" },
  printer: { entity: "sensor.p_status", camera: "camera.printer", power: "sensor.printer_w", ams: 3, switch: "switch.heater" },
  rooms: [{ area: "yard", light: "light.yard", keys: ["switch.hall_lamp", "switch.everything", "switch.heater"], outdoor: true }, { area: "office", keys: ["switch.pc", "switch.blanket", "fan.living", "switch.heater", "climate.living"], head: "switch.work" }, { area: "living" }, { area: "bath" }, { area: "toilet", keys: [], head: "switch.heater" }, { area: "garage", keys: [], light: false }, { area: "hall", light: false }] };
