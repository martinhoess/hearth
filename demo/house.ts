/** Erfundenes englisches Haus für Demo und Bildschirmfotos. Nichts davon gibt es wirklich. */
import { type Config, type Hass, DEFAULTS } from "../src/base/ha.ts";
import { make_hass } from "../test/fixture.ts";
import { equip } from "../test/desk_house.ts";
import { scene } from "./scenes.ts";

const HOUR = 3600e3, W = { unit_of_measurement: "W" }, KWH = { unit_of_measurement: "kWh" }, P = { unit_of_measurement: "%" }, C = { unit_of_measurement: "°C" };
const stamp = (d: Date) => d.toTimeString().slice(0, 8), key = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
/** Gleichmäßiges Rauschen, jeder Lauf ergibt dasselbe Bild. */
const noise = (i: number) => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); };

export function make_house(log: unknown[] = []): ReturnType<typeof make_hass> {
  const h: any = make_hass(log), now = new Date(), ahead = (min: number) => new Date(+now + min * 6e4).toISOString(), base = h.callWS.bind(h);
  h.states = {}; h.entities = {}; h.devices = {}; h.areas = {}; h.language = "en"; h.locale = { time_format: "24" };
  const add = (id: string, area: string, state: string, attributes: object = {}, labels: string[] = [], e: object = {}) => {
    const device_id = (e as any).device_id ?? "dev_" + id; h.devices[device_id] ??= { area_id: area || null };
    h.states[id] = { entity_id: id, state, attributes, last_changed: ahead(-37) }; h.entities[id] = { entity_id: id, labels, ...e, device_id };
  };
  const timer = (id: string, off = "unknown", started = 0) => { const n = id.split(".")[1]; for (const [k, tk, v] of [["stop", "off_time", off], ["start", "on_time", "unknown"]]) add(`sensor.${n}_next_${k}`, "", v, k === "stop" && started ? { started_at: ahead(-started) } : {}, [], { device_id: "dev_" + id, platform: "run_timer", translation_key: tk }); };
  const D = ["dashboard"];
  for (const [id, name, icon, temp, damp, light] of [["living_room", "Living room", "sofa", "22.4", "48", 65], ["kitchen", "Kitchen", "pot-steam", "23.1", "52", 100], ["office", "Office", "desk", "24.6", "44", 0], ["bedroom", "Bedroom", "bed", "20.8", "50", 0], ["bathroom", "Bathroom", "shower", "23.4", "78", 40], ["kids_room", "Kids' room", "teddy-bear", "22.0", "47", 30], ["hallway", "Hallway", "stairs", "21.3", "49", 0], ["garden", "Garden", "tree", "26.2", "38", 0]] as const) {
    h.areas[id] = { area_id: id, name, icon: "mdi:" + icon, temperature_entity_id: `sensor.${id}_temperature`, humidity_entity_id: `sensor.${id}_humidity` };
    add(`sensor.${id}_temperature`, id, temp, C); add(`sensor.${id}_humidity`, id, damp, P); add(`light.${id}`, id, light ? "on" : "off", { friendly_name: name + " light", ...(light ? { brightness: Math.round(light * 2.55) } : {}) }, D);
  }
  add("climate.living_room", "living_room", "heat", { friendly_name: "Radiator", temperature: 21.5, current_temperature: 22.4, min_temp: 7, max_temp: 28, target_temp_step: 0.5, preset_mode: "schedule", preset_modes: ["schedule", "boost", "away", "eco"], hvac_modes: ["heat", "off"], supported_features: 401 }, D);
  add("fan.living_room", "living_room", "on", { friendly_name: "Tower fan", percentage: 45, percentage_step: 1, preset_mode: "natural", preset_modes: ["natural", "normal"], speed_list: ["1", "2", "3", "4"], oscillating: true, supported_features: 63 }, D); timer("fan.living_room", ahead(78), 42);
  add("select.fan_angle", "living_room", "60", { options: ["30", "60", "90", "120"] }, [], { device_id: "dev_fan.living_room", translation_key: "horizontal_angle" });
  add("switch.reading_lamp", "living_room", "on", { friendly_name: "Reading lamp" }, D); timer("switch.reading_lamp");
  add("switch.tv", "living_room", "off", { friendly_name: "TV corner" }, D); timer("switch.tv");
  add("sensor.monstera", "living_room", "12", { friendly_name: "Monstera", ...P }, D); add("sensor.ficus", "living_room", "41", { friendly_name: "Ficus", ...P }, D);
  add("switch.coffee", "kitchen", "on", { friendly_name: "Coffee machine" }, D); timer("switch.coffee", ahead(24), 36); add("switch.dishwasher", "kitchen", "on", { friendly_name: "Dishwasher" }, D); timer("switch.dishwasher");
  add("switch.pc", "office", "on", { friendly_name: "Desktop PC" }, D); timer("switch.pc"); add("switch.printer", "office", "on", { friendly_name: "3D printer" }, D); timer("switch.printer"); add("fan.office", "office", "on", { friendly_name: "Desk fan", percentage: 30, percentage_step: 10, supported_features: 1 }, D); timer("fan.office");
  add("switch.blanket", "bedroom", "off", { friendly_name: "Heated blanket" }, D); timer("switch.blanket"); add("switch.washer", "bathroom", "on", { friendly_name: "Washer" }, D); timer("switch.washer"); add("switch.towel_rail", "bathroom", "off", { friendly_name: "Towel rail" }, D); timer("switch.towel_rail");
  add("switch.night_light", "kids_room", "off", { friendly_name: "Night light" }, D); timer("switch.night_light"); add("switch.sprinkler", "garden", "on", { friendly_name: "Sprinkler" }, D); timer("switch.sprinkler", ahead(11), 9); add("switch.all_lights", "", "on", { friendly_name: "All lights" }, ["expose"]);
  add("sensor.my_room", "", "living_room"); add("binary_sensor.washer_running", "bathroom", "on"); add("sensor.washer_left", "bathroom", "24", { unit_of_measurement: "min" }); add("sensor.washer_done", "bathroom", "68", P); add("sensor.washer_phase", "bathroom", "Rinsing"); add("binary_sensor.leak", "", "off");
  add("sensor.print", "office", "running"); add("sensor.print_left", "office", "1.7", { unit_of_measurement: "h" }); add("sensor.print_done", "office", "41", P);
  for (const c of ["family", "waste", "school", "chores"]) add("calendar." + c, "", "off");
  for (const [c, n] of [["door", "Front door"], ["driveway", "Driveway"], ["garden", "Garden"], ["garage", "Garage"]]) add("camera." + c, "", "idle", { friendly_name: n, entity_picture: scene(c, stamp(now)), client_id: "nvr", camera_name: c });
  for (const [n, name, v, type, when] of [["remote", "Living room remote", "14", "2× AAA", "2025-02-11"], ["window", "Bedroom window", "31", "CR2032", "2025-06-02"], ["lock", "Front door lock", "46", "4× AA", "2025-11-20"], ["motion", "Hallway motion", "72", "CR2450", "2025-09-14"], ["leak", "Leak sensor", "88", "CR2032", "2026-01-08"], ["valve", "Radiator valve", "93", "2× AA", "2026-02-22"], ["button", "Doorbell button", "97", "CR2032", "2026-03-03"]])
    add(`sensor.${n}_battery`, "", v, { friendly_name: name + " Battery", battery_type_and_quantity: type, battery_type: type, battery_last_replaced: when }, ["battery"], { device_id: "dev_" + n });
  add("sensor.hub", "", "ok", {}, [], { device_id: "dev_hub" }); Object.assign(h.devices.dev_hub, { labels: ["important"], name: "Zigbee hub" });
  for (const [n, v] of [["grid", "-1240"], ["home", "912"], ["roof", "1874"], ["balcony", "278"], ["oven", "0"], ["dishwasher", "386"], ["washer", "214"], ["pc", "118"], ["printer", "96"], ["fridge", "54"]]) add(`sensor.${n}_power`, "", v, W);
  for (const [n, d, m, y, t] of [["use", "9.4", "168.2", "1846", ""], ["roof_sum", "24.6", "402.5", "2310", "21.8"], ["balcony_sum", "3.1", "51.7", "322", "2.9"]]) { add(`sensor.${n}_day`, "", d, KWH); add(`sensor.${n}_month`, "", m, KWH); add(`sensor.${n}_year`, "", y, KWH); if (t) add(`sensor.${n}_tomorrow`, "", t, KWH); }
  add("sensor.storage", "", "82", P); add("sun.sun", "", "above_horizon", { next_rising: ahead(11 * 60 + 5), next_setting: ahead(3.8 * 60) }); add("todo.groceries", "", "0"); add("update.core", "", "on", { supported_features: 1, title: "Home Assistant Core" });
  for (const [n, v] of [["disk_1", "34"], ["disk_2", "37"], ["disk_3", "36"], ["cpu", "48"]]) add("sensor." + n, "", v, C); add("sensor.ups_runtime", "", "42", { unit_of_measurement: "min" }); add("sensor.ups_load", "", "17", P);

  /** Verlauf einer Entität, 24 Stunden bis jetzt. */
  const curve = (id: string) => Array.from({ length: 288 }, (_, i) => {
    const at = new Date(+now - 24 * HOUR + i * 3e5), t = at.getHours() + at.getMinutes() / 60, sun = Math.max(0, Math.sin(((t - 5.3) / 16.2) * Math.PI)), end = +h.states[id].state, cloud = 1 - 0.35 * noise(Math.floor(i / 5)) * noise(i);
    const mean = /roof/.test(id) ? sun ** 1.6 * 3900 * cloud : /balcony/.test(id) ? sun ** 1.8 * 640 * cloud : /home/.test(id) ? 240 + 90 * noise(i) + (t > 6.5 && t < 8.5 ? 900 * noise(Math.floor(i / 3)) : 0) + (t > 11.7 && t < 13 ? 1500 * noise(Math.floor(i / 2)) : 0) + (t > 16.5 && t < 21 ? 620 : 0) : end - 1.1 + 1.5 * Math.sin(((t - 11) / 24) * 2 * Math.PI) - (end - 1.1 + 1.5 * Math.sin(((17.7 - 11) / 24) * 2 * Math.PI) - end) + 0.12 * noise(i);
    return { start: +at, mean };
  });
  const today = +new Date(now.getFullYear(), now.getMonth(), now.getDate()), alarms = ([["a1", "door", 17.35, "person", false], ["a2", "door", 15.1, "parcel", false], ["a3", "door", 12.62, "person", true], ["a4", "door", 8.05, "person", true], ["a5", "door", 7.71, "parcel", true], ["a6", "driveway", 16.9, "car", false], ["a7", "driveway", 7.8, "car", true], ["a8", "garden", 13.4, "cat", true], ["a9", "door", 7.2, "person", true]] as const)
    .map(([id, camera, hour, who, seen]) => ({ id, camera, who, start_time: today / 1000 + hour * 3600, end_time: today / 1000 + hour * 3600 + 12, has_been_reviewed: seen as boolean, thumb_path: `/media/clips/review/${id}.webp`, data: { objects: who === "parcel" ? ["bell"] : [who] } }));
  h.callWS = async (m: any) => {
    if (m.type === "energy/get_prefs") return { device_consumption: [["Dishwasher", "dishwasher"], ["Washer", "washer"], ["Desktop PC", "pc"], ["3D printer", "printer"], ["Fridge", "fridge"], ["Oven", "oven"]].map(([name, n]) => ({ name, stat_rate: `sensor.${n}_power`, stat_consumption: n })) };
    if (m.type === "recorder/statistics_during_period") return { [m.statistic_ids[0]]: curve(m.statistic_ids[0]) };
    if (m.type === "auth/sign_path") { const a = alarms.find((x) => m.path.includes(`/${x.id}.webp`)); return { path: a ? scene(a.camera, stamp(new Date(a.start_time * 1000)), a.who) : m.path }; }
    if (m.type === "frigate/reviews/get") return alarms.filter((r) => m.cameras.includes(r.camera) && r.start_time >= m.after && r.start_time < m.before && (m.reviewed === undefined || r.has_been_reviewed === m.reviewed));
    if (m.type === "frigate/reviews/viewed") { for (const r of alarms) if (m.ids.includes(r.id)) r.has_been_reviewed = true; return {}; }
    if (m.type === "conversation/process") { await new Promise((r) => setTimeout(r, 250)); return { conversation_id: "demo", response: { speech: { plain: { speech: TALK.find(([q]) => q === m.text)?.[1] ?? "This is a demo house, there is nobody home to answer that." } } } }; }
    return base(m);
  };
  h.callApi = async (_: string, path: string) => {
    const day = (n: number) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + n), all = (n: number, days: number, summary: string) => ({ summary, start: { date: key(day(n)) }, end: { date: key(day(n + days)) } }), at = (n: number, hour: number, long: number, summary: string) => ({ summary, start: { dateTime: new Date(+day(n) + hour * HOUR).toISOString() }, end: { dateTime: new Date(+day(n) + (hour + long) * HOUR).toISOString() } });
    return ({ family: [at(0, 19, 2, "Dinner with Alex"), at(1, 9.5, 1, "Dentist"), at(2, 14, 4, "Mia's birthday party"), at(4, 18, 1.5, "Yoga")], waste: [all(1, 1, "♻️ Recycling"), all(5, 1, "🗑️ Garden waste")], school: [all(1, 1, "School trip")], chores: [all(0, 1, "Water the plants"), all(3, 1, "Descale coffee machine")] } as Record<string, unknown>)[path.split(/[.?]/)[1]] ?? [];
  };
  return h as Hass & ReturnType<typeof make_hass>;
}
export const TALK = [["Is the washing machine done yet?", "Not quite. The washer has about 24 minutes left."], ["Tell me when it is. And turn off the sprinkler.", "The sprinkler is off. I'll let you know when the washer finishes."], ["How much did the roof make today?", "24.6 kWh so far, and it is still feeding 1.2 kW into the grid."]];

export const demo_config: Config = { ...DEFAULTS, grid: "sensor.grid_power", cameras: ["camera.door", "camera.driveway", "camera.garden", "camera.garage"],
  rooms: ["living_room", "kitchen", "office", "bedroom", "bathroom", "kids_room", "hallway"].map((area) => ({ area })).concat({ area: "garden", outdoor: true } as { area: string }),
  here: { sensor: "sensor.my_room", away: "not_home", keys: { living_room: ["switch.reading_lamp", "fan.living_room", "climate.living_room", "switch.tv"] } },
  calendars: [{ entity: "calendar.family", icon: "calendar", color: "plum" }, { entity: "calendar.waste", icon: "trash-can-outline", color: "good" }, { entity: "calendar.school", icon: "school-outline", color: "cool" }, { entity: "calendar.chores", icon: "calendar-refresh", color: "soft", home: false }],
  running: [{ entity: "binary_sensor.leak", name: "Water leak", icon: "water-alert", alarm: true, open: "room/bathroom" }, { entity: "binary_sensor.washer_running", name: "Washer", icon: "washing-machine", left: "sensor.washer_left", progress: "sensor.washer_done", phase: "sensor.washer_phase", open: "room/bathroom" }, { entity: "sensor.print", states: ["running"], name: "3D print", icon: "printer-3d", color: "cool", left: "sensor.print_left", progress: "sensor.print_done", open: "room/office" }],
  energy: { now: [{ entity: "sensor.home_power", name: "Home", icon: "home-lightning-bolt", color: "bad" }, { entity: "sensor.roof_power", name: "Roof", icon: "solar-power-variant", color: "good" }, { entity: "sensor.storage", name: "Battery", icon: "battery-60", color: "light", above: 10 }], chart: ["sensor.home_power", "sensor.roof_power"], solar: { name: "Balcony solar", entity: "sensor.balcony_power" },
    sums: [{ name: "Usage", icon: "home-lightning-bolt", color: "bad", day: "sensor.use_day", month: "sensor.use_month", year: "sensor.use_year" }, { name: "Roof", icon: "solar-power-variant", color: "good", day: "sensor.roof_sum_day", month: "sensor.roof_sum_month", year: "sensor.roof_sum_year", tomorrow: "sensor.roof_sum_tomorrow" }, { name: "Balcony", icon: "solar-panel", color: "good", day: "sensor.balcony_sum_day", month: "sensor.balcony_sum_month", year: "sensor.balcony_sum_year", tomorrow: "sensor.balcony_sum_tomorrow" }] },
  system: [{ title: "Rack", rows: [{ name: "Disks", icon: "harddisk", entities: ["sensor.disk_1", "sensor.disk_2", "sensor.disk_3"] }, { name: "Server", icon: "server", entities: ["sensor.cpu"] }] }, { title: "UPS", rows: [{ name: "Rack", icon: "power-plug-battery", entities: ["sensor.ups_runtime"], note: { name: "Load", entity: "sensor.ups_load" } }] }],
  agent: "conversation.demo", shopping: "todo.groceries", apps: [{ name: "3D printer", icon: "printer-3d", url: "https://example.org/" }],
  options: { "switch.reading_lamp": { icon: "floor-lamp", color: "lamp", short: "Lamp" }, "fan.living_room": { icon: "fan", short: "Fan", labels: { natural: "Natural", normal: "Normal" } }, "climate.living_room": { icon: "radiator", labels: { schedule: "Schedule", boost: "Boost", away: "Away", eco: "Eco" } }, "switch.tv": { icon: "television", short: "TV" },
    "sensor.monstera": { icon: "flower", group: "Plants", low: 15 }, "sensor.ficus": { icon: "flower", group: "Plants", low: 15 }, "switch.coffee": { icon: "coffee-maker", color: "heat" }, "switch.dishwasher": { icon: "dishwasher", confirm: "off" }, "switch.pc": { icon: "desktop-tower-monitor", confirm: "off" }, "switch.printer": { icon: "printer-3d", confirm: "off" }, "fan.office": { icon: "fan" },
    "switch.blanket": { icon: "bed", short: "Blanket", color: "heat", group: "Climate" }, "switch.washer": { icon: "washing-machine", confirm: "off", active: "binary_sensor.washer_running" }, "switch.towel_rail": { icon: "heating-coil", color: "heat", group: "Climate" }, "switch.night_light": { icon: "weather-night", color: "plum" }, "switch.sprinkler": { icon: "sprinkler-variant", color: "cool" }, "switch.all_lights": { icon: "lightbulb-group", color: "lamp", confirm: "always" } } };

/** Dasselbe Haus am Schreibtisch: Wetter, Drucker und Aufnahmen kommen dazu. */
export function make_desk_house() {
  const h: any = equip(make_house(), [], 14), now = new Date(), get = h.callWS; h.states["camera.printer"].attributes = { friendly_name: "Printer", entity_picture: scene("printer", stamp(now)) }; h.states["sensor.p_end"].state = new Date(+now + 86 * 6e4).toISOString();
  h.callWS = async (m: any) => { if (m.type === "frigate/recordings/get") return [[2.1, 2.3], [6.8, 8.6], [10.2, 10.5], [12.4, 13.7], [15, 15.4], [16.6, 17.6]].filter(([a]) => m.after + a * 3600 < +now / 1000).map(([a, b]) => ({ start_time: m.after + a * 3600, end_time: m.after + b * 3600 })); const got = await get(m); return m.type === "frigate/reviews/get" ? got.map((r: any) => (r.id === "a1" ? { ...r, data: { ...r.data, metadata: { title: "Someone rings and waits at the door", scene: "A person in a red jacket walks up to the front door, rings the bell and waits. After a few seconds they step back and look up at the window. The door stays closed." } } } : r)) : got; };
  return h as ReturnType<typeof equip>;
}
export const desk_config: Config = { ...demo_config, column: ["garden", "office"], home: { keys: ["switch.all_lights", "switch.dishwasher"] }, weather: { entity: "weather.home", sensor: "sensor.garden_temperature" }, printer: { entity: "sensor.p_status", camera: "camera.printer", power: "sensor.printer_w", ams: 3 }, motion: { "camera.door": "binary_sensor.door_motion" }, map: [],
  options: { ...demo_config.options, "switch.all_lights": { ...demo_config.options["switch.all_lights"], short: "Lights" }, "switch.pc": { ...demo_config.options["switch.pc"], short: "PC" }, "switch.printer": { ...demo_config.options["switch.printer"], short: "Printer" }, "fan.office": { icon: "fan", short: "Fan" }, "switch.coffee": { ...demo_config.options["switch.coffee"], short: "Coffee" } },
  rooms: [{ area: "garden", outdoor: true }, { area: "office" }, { area: "living_room", keys: ["switch.reading_lamp", "fan.living_room", "climate.living_room", "switch.tv"] }, { area: "kitchen" }, { area: "bathroom", keys: [], head: "switch.washer" }, { area: "bedroom", keys: [], head: "switch.blanket" }, { area: "kids_room", keys: [] }, { area: "hallway", keys: [] }] };
