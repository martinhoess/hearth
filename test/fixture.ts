/** Erfundenes Haus. Keine echten Namen, das Repo soll öffentlich werden können. */
import { type Config, type Entity, type Hass, type State, DEFAULTS } from "../src/base/ha.ts";

export function make_hass(log: unknown[] = []): Hass & { set(id: string, state: string, attributes?: object, since?: number): void; onchange?: (h: Hass) => void; refuse?: boolean; slow?: number } {
  const states: Record<string, State> = {}, entities: Record<string, Entity> = {}, devices: Record<string, { area_id: string; labels?: string[]; name?: string }> = {};
  const add = (id: string, area: string, state: string, attributes: object = {}, e: Partial<Entity> = {}) => {
    const device_id = e.device_id ?? "dev_" + id; devices[device_id] ??= { area_id: area };
    states[id] = { entity_id: id, state, attributes }; entities[id] = { entity_id: id, labels: ["dashboard"], ...e, device_id };
  };
  const timer = (id: string, name: string, off = "unknown", minutes = 30) => {
    add(`number.${name}_default_run_time`, "", String(minutes), {}, { device_id: "dev_" + id, platform: "run_timer", translation_key: "default_minutes", labels: [] });
    add(`sensor.${name}_next_stop`, "", off, {}, { device_id: "dev_" + id, platform: "run_timer", translation_key: "off_time", labels: [] });
    add(`sensor.${name}_next_start`, "", "unknown", {}, { device_id: "dev_" + id, platform: "run_timer", translation_key: "on_time", labels: [] });
  };
  for (const [a, t, f] of [["living", "20.9", "46"], ["office", "23.1", "42"], ["bath", "7.8", ""], ["toilet", "5.6", "84"]]) {
    add(`sensor.${a}_t`, a, t, {}, { labels: [] }); if (f) add(`sensor.${a}_h`, a, f, {}, { labels: [] });
  }
  add("light.living", "living", "off", { friendly_name: "Licht Wohnzimmer" });
  add("light.office", "office", "on", { friendly_name: "Licht Büro", brightness: 158 });
  add("light.toilet", "toilet", "unavailable", { friendly_name: "Licht WC" });
  add("climate.living", "living", "auto", { friendly_name: "Heizung Wohnzimmer", temperature: 7, current_temperature: 20.5, min_temp: 7, max_temp: 30, target_temp_step: 0.5, preset_mode: "frost_guard", preset_modes: ["schedule", "boost", "away", "frost_guard"], hvac_modes: ["auto", "heat", "off"], supported_features: 401 });
  add("fan.living", "living", "on", { friendly_name: "Ventilator Wohnzimmer", percentage: 50, percentage_step: 1, preset_mode: "Straight Wind", preset_modes: ["Natural Wind", "Straight Wind"], speed_list: ["1", "2", "3", "4"], oscillating: false, supported_features: 63 });
  timer("fan.living", "fan_living", new Date(Date.now() + 3 * 3600e3).toISOString());
  add("select.fan_angle", "living", "30 ", { options: ["30 ", "60", "90"] }, { device_id: "dev_fan.living", translation_key: "fan-horizontal_angle", labels: [] });
  add("switch.blanket", "living", "off", { friendly_name: "Steckdose Heizdecke Wohnzimmer" }); timer("switch.blanket", "blanket");
  add("sensor.soil", "living", "12.4", { friendly_name: "Bodenfeuchte Wohnzimmer", unit_of_measurement: "%" });
  add("switch.pc", "office", "on", { friendly_name: "PC" }); timer("switch.pc", "pc", "unknown", 0);
  add("switch.work", "office", "off", { friendly_name: "Arbeit" }, { labels: [] }); timer("switch.work.timer", "work"); entities["switch.work"].device_id = null;  // wie bei Schaltern ohne eigenes Gerät
  add("sensor.me_room", "", "office", {}, { labels: [] }); add("sensor.grid", "", "592", { unit_of_measurement: "W" }, { labels: [] });
  add("binary_sensor.washer", "bath", "off", {}, { labels: [] }); add("sensor.washer_left", "bath", "42", { unit_of_measurement: "min" }, { labels: [] }); add("sensor.washer_done", "bath", "58", { unit_of_measurement: "%" }, { labels: [] });
  add("sensor.printer", "office", "idle", {}, { labels: [] }); add("sensor.printer_left", "office", "1.43", { unit_of_measurement: "h" }, { labels: [] }); add("sensor.printer_done", "office", "64", {}, { labels: [] });
  add("switch.heater", "bath", "off", { friendly_name: "Heizlüfter Bad" }); timer("switch.heater", "heater");
  add("sensor.speaker_next_timer", "", "unknown", {}, { labels: [] }); add("timer_list.speaker", "", "0", {}, { labels: [] }); add("timer_list.away", "", "unavailable", {}, { labels: [] }); add("binary_sensor.speaker_ringing", "", "off", {}, { labels: [] });
  add("binary_sensor.water", "", "off", {}, { labels: [] }); add("todo.shopping", "", "0", {}, { labels: [] });
  for (const c of ["private", "waste", "holidays", "routine"]) add("calendar." + c, "", "off", {}, { labels: [] });
  for (const c of ["door", "yard", "barn", "garage"]) add("camera." + c, "", "idle", { friendly_name: "Kamera " + c, entity_picture: "cam.svg?token=" + c, client_id: "nvr", camera_name: c + "_nvr" }, { labels: [] });
  for (const [n, name, v, more] of [["remote", "Fernbedienung Batterie", "15", { battery_type_and_quantity: "2× AAA", battery_type: "AAA", battery_last_replaced: "2026-03-09T10:00:00+00:00" }], ["scale", "Waage Batterie", "medium", undefined], ["door", "Türkontakt Batterie", "100.0", undefined], ["gone", "Melder Batterie", "unavailable", undefined]] as const) {
    add(`sensor.${n}_battery`, "", v, { friendly_name: name }, { labels: ["battery"], device_id: "dev_" + n }); if (more) add(`sensor.${n}_battery_plus`, "", v, more, { labels: [], device_id: "dev_" + n });
  }
  add("sensor.leak", "", "ok", {}, { labels: [], device_id: "dev_leak" }); add("sensor.leak_rssi", "", "-60", {}, { labels: [], device_id: "dev_leak" }); timer("leak", "leak"); Object.assign(devices.dev_leak, { labels: ["important"], name: "Wassermelder" });
  for (const [n, v] of [["fridge", "80"], ["rack", "244"], ["tv", "49"], ["home", "576"], ["balcony", "8.3"], ["roof", "14"]]) add(`sensor.${n}_w`, "", v, { unit_of_measurement: "W" }, { labels: [] });
  for (const [n, v] of [["day", "8.76"], ["month", "377.2"], ["year", "5218.4"], ["tomorrow", "0.86"]]) add(`sensor.use_${n}`, "", v, { unit_of_measurement: "kWh" }, { labels: [] });
  add("sensor.soc", "", "8", { unit_of_measurement: "%" }, { labels: [] }); add("sun.sun", "", "below_horizon", {}, { labels: [] }); add("update.core", "", "off", { title: "Core", supported_features: 1 }, { labels: [] });
  add("sensor.disk_1", "", "33.4", { unit_of_measurement: "°C" }, { labels: [] }); add("sensor.disk_2", "", "39", { unit_of_measurement: "°C" }, { labels: [] }); add("sensor.ups", "", "26.2", { unit_of_measurement: "min" }, { labels: [] }); add("sensor.ups_load", "", "19", { unit_of_measurement: "%" }, { labels: [] });
  add("switch.hall_lamp", "garage", "off", { friendly_name: "Lampe Garage" }, { labels: ["expose"] }); add("switch.everything", "", "on", { friendly_name: "Alle Lampen" }, { labels: ["expose"] }); add("climate.living_fan", "living", "off", { friendly_name: "Lüfterheizung" }, { labels: ["expose"], device_id: "dev_fan.living" });
  add("switch.secret", "office", "on", { friendly_name: "Versteckt" }, { hidden: true });
  const noon = new Date(); noon.setHours(0, 0, 20, 0); const today = noon.getTime() / 1000, review = (id: string, camera: string, at: number, objects: string[], has_been_reviewed: boolean) => ({ id, camera: camera + "_nvr", start_time: today + at, end_time: today + at + 8, has_been_reviewed, thumb_path: `/media/clips/review/${id}.webp`, data: { objects } });
  const reviews = [review("r1", "door", 0, ["person"], true), review("r2", "door", 2, ["car"], false), review("r3", "door", 4, ["klingel", "person"], false), review("r4", "yard", 1, ["bewegungsmelder"], true), review("r5", "door", -86400, ["person-verified"], false)];
  /** Laufende Timer der Liste, wie HA sie meldet. */
  let tell: ((m: unknown) => void) | undefined, timers: any[] = []; const as_dict = (x: any) => ({ ...x, remaining: x.finishes_at ? (Date.parse(x.finishes_at) - Date.now()) / 1000 : 0 });
  let items: { uid: string; summary: string; status: string }[] = [], uid = 0, listen: (() => void) | undefined;
  const hass: any = {
    listening: () => !!listen, counting: () => !!tell,
    language: "de",
    states, entities, devices,
    areas: { living: { area_id: "living", name: "Wohnzimmer", icon: "mdi:sofa", temperature_entity_id: "sensor.living_t", humidity_entity_id: "sensor.living_h" }, office: { area_id: "office", name: "Büro", icon: "mdi:desk", temperature_entity_id: "sensor.office_t", humidity_entity_id: "sensor.office_h" },
      bath: { area_id: "bath", name: "Bad", icon: "mdi:shower", temperature_entity_id: "sensor.bath_t" }, garage: { area_id: "garage", name: "Garage" }, toilet: { area_id: "toilet", name: "WC", icon: "mdi:toilet", temperature_entity_id: "sensor.toilet_t", humidity_entity_id: "sensor.toilet_h" } },
    async callWS(m: any) {
      log.push(m.type); if (m.type === "energy/get_prefs") return { device_consumption: [{ name: "Kühlschrank", stat_rate: "sensor.fridge_w", stat_consumption: "x" }, { name: "Schrank", stat_rate: "sensor.rack_w", stat_consumption: "y" }, { name: "Fernseher", stat_rate: "sensor.tv_w", stat_consumption: "z" }, { name: "ohne Leistung", stat_consumption: "q" }] };
      if (m.type === "call_service") { log.push(["ws", m.domain + "." + m.service, m.target.entity_id, m.service_data]); return { response: Object.fromEntries([m.target.entity_id].flat().filter((id) => +current.states[id].state > 0).map((id) => [id, { timers: id === "timer_list.away" ? [{ timer_id: "fern", remaining: 300 }] : [{ timer_id: "spät", remaining: 900 }, { timer_id: "bald", remaining: 60 }] }])) }; }  // wie HA: Wer offline ist, fehlt in der Antwort
      if (m.type === "run_timer/list") { const all: Record<string, Record<string, string>> = {}; for (const e of Object.values(entities) as any[]) if (e.platform === "run_timer" && e.device_id) (all[e.device_id.slice(4)] ??= {})[e.translation_key] = e.entity_id; return all; }
      if (m.type === "auth/sign_path") return { path: m.path.includes("/clips/") ? "cam.svg?sig" : m.path + "?sig" };
      if (m.type === "frigate/reviews/viewed") { log.push(["seen", ...m.ids]); for (const r of reviews) if (m.ids.includes(r.id)) r.has_been_reviewed = true; return {}; }
      if (m.type === "frigate/reviews/get") { if (hass.refuse) throw new Error("weg"); const l = reviews.filter((r) => m.cameras.includes(r.camera) && r.start_time >= m.after && r.start_time < m.before && (m.reviewed === undefined || r.has_been_reviewed === m.reviewed)); return m.reviewed === undefined ? l.map((r) => ({ ...r })) : JSON.stringify(l); }
      if (m.type === "conversation/process") { log.push(["ask", m.text, m.conversation_id]); await new Promise((r) => setTimeout(r, 200)); if (hass.refuse) throw new Error("weg"); return { response: { speech: { plain: { speech: "Antwort auf: " + m.text } } }, conversation_id: "c1" }; }
      if (hass.slow) await new Promise((r) => setTimeout(r, hass.slow)); const now = Date.now();
      return { [m.statistic_ids?.[0]]: Array.from({ length: 288 }, (_, i) => ({ start: now - 864e5 + i * 3e5, mean: 18 + 3 * Math.sin(i / 40) })) };
    },
    connection: { ready: new Set<() => void>(), disconnected: new Set<() => void>(), addEventListener(type: "ready" | "disconnected", f: () => void) { this[type].add(f); }, removeEventListener(type: "ready" | "disconnected", f: () => void) { this[type].delete(f); }, async subscribeMessage(f: (m: unknown) => void, m: any) { log.push(m.type); if (m.type === "timer_list/item/subscribe") { if (hass.absent || current.states[m.entity_id].state === "unavailable") throw new Error("weg"); await null; const own = (tell = (x: unknown) => f(x)); tell({ type: "timers", timers: timers.map(as_dict) }); return () => { log.push("abgemeldet"); if (tell === own) tell = undefined; }; } listen = () => f({ items: items.map((i) => ({ ...i })) }); listen(); return () => { listen = undefined; }; } },
    async callApi(_: string, path: string) {
      log.push(path.split("?")[0]); const day = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
      const all = (n: number, days: number, summary: string) => ({ summary, start: { date: day(n) }, end: { date: day(n + days) } });
      return { private: [all(0, 1, "Besuch (privat)"), all(1, 1, "Frühstück bei den Nachbarn"), all(3, 1, "Werkstatt")], waste: [all(1, 1, "🚚 Papiertonne"), all(4, 1, "✅ 🚚 Restmüll")], holidays: [all(-1, 4, "Ferien")], routine: [all(0, 1, "Filter reinigen"), all(2, 1, "Pflanzen gießen")] }[path.split(/[.?]/)[1]] ?? [];
    },
    async callService(d: string, s: string, data: any, target: any) {
      log.push([d + "." + s, target?.entity_id, data]);
      const id = target?.entity_id ?? ""; if (hass.refuse) throw new Error("abgelehnt");
      if (/turn_on|turn_off|toggle/.test(s)) this.set(id, s === "turn_on" || (s === "toggle" && states_of(this)[id].state === "off") ? "on" : "off", data.brightness_pct ? { brightness: Math.round(data.brightness_pct * 2.55) } : {});
      if (s === "create_timer") { const x = { timer_id: "t" + ++uid, name: data.name ?? null, status: "active", created_duration: data.duration, finishes_at: new Date(Date.now() + data.duration * 1000).toISOString() }; timers.push(x); tell?.({ type: "change", event_type: "created", timer: as_dict(x) }); }
      if (s === "cancel_timer") { const x = timers.find((i) => i.timer_id === data.timer_id); if (x) { timers = timers.filter((i) => i !== x); tell?.({ type: "change", event_type: "cancelled", timer: { ...as_dict(x), status: "cancelled", finishes_at: null } }); } }
      if (d === "todo") {
        if (s === "add_item") items.push({ uid: "u" + ++uid, summary: data.item, status: "needs_action" }); if (s === "update_item") items.find((i) => i.uid === data.item)!.status = data.status; if (s === "remove_completed_items") items = items.filter((i) => i.status !== "completed");
        this.set(id, String(items.filter((i) => i.status !== "completed").length)); listen?.();
      }
      if (s === "set_percentage") this.set(id, "on", { percentage: data.percentage });
      if (s === "set_preset_mode") this.set(id, states_of(this)[id].state, { preset_mode: data.preset_mode });
      if (s === "oscillate") this.set(id, "on", { oscillating: data.oscillating });
      if (s === "select_option") this.set(id, data.option);
      if (s === "set_fan_mode") this.set(id, states_of(this)[id].state, { fan_mode: data.fan_mode });
      if (s === "set_temperature") this.set(id, "auto", { temperature: data.temperature });
      if (d === "run_timer") for (const x of Object.values(entities)) if (x.device_id === "dev_" + id && x.translation_key === (s === "on_in" ? "on_time" : "off_time")) this.set(x.entity_id, s === "cancel" ? "unknown" : new Date(Date.now() + data.minutes * 6e4).toISOString());
      if (d + s === "run_timerextend" && states_of(this)[id].state === "off") this.set(id, "on");
    },
    /** Wie HA: neues hass-Objekt, neues Zustandsobjekt nur für die geänderte Entität. */
    set(id: string, state: string, attributes: object = {}, since = Date.now()) {
      const cur = states_of(this)[id]; current = { ...current, states: { ...current.states, [id]: { entity_id: id, state, attributes: { ...cur?.attributes, ...attributes }, last_changed: cur?.state === state ? cur.last_changed : new Date(since).toISOString() } } };
      hass.onchange?.(current);
    },
  };
  let current: any = hass; const states_of = (_: unknown) => current.states as Record<string, State>;
  return hass;
}
export const config: Config = { ...DEFAULTS, strip: ["Steckdose"], grid: "sensor.grid", cameras: ["camera.door", "camera.yard", "camera.barn", "camera.garage"],
  here: { sensor: "sensor.me_room", away: "not_home", keys: { office: ["switch.pc", null, "switch.blanket", "switch.work"], not_home: ["switch.work"] } },
  calendars: [{ entity: "calendar.private", icon: "calendar", trim: "(privat)" }, { entity: "calendar.waste", icon: "trash-can-outline", color: "good" }, { entity: "calendar.holidays", icon: "beach", color: "heat" }, { entity: "calendar.routine", icon: "calendar-refresh", color: "soft", home: false }],
  running: [{ entity: "binary_sensor.water", name: "Wasser in der Küche", icon: "water-alert", alarm: true, open: "room/bath" }, { entity: "binary_sensor.washer", name: "Wäsche", icon: "washing-machine", color: "#2196F3", left: "sensor.washer_left", progress: "sensor.washer_done", phase: "sensor.washer_phase", labels: { Dry: "Trocknen", Idle: "" }, open: "room/bath" },
    { entity: "switch.heater", name: "Heizlüfter", icon: "fan-auto", color: "heat", until: "sensor.heater_next_stop", open: "room/bath" }, { entity: "sensor.printer", states: ["running", "prepare"], name: "3D-Druck", icon: "printer-3d", color: "#FF9800", left: "sensor.printer_left", progress: "sensor.printer_done", open: "room/office" },
    { entity: "binary_sensor.speaker_ringing", name: "Timer Küche", icon: "timer-alert", color: "warn", press: "button.speaker_stop" }, { entity: "sensor.speaker_next_timer", name: "Timer Küche", icon: "timer-outline", color: "light", until: "sensor.speaker_next_timer", cancel: ["timer_list.away", "timer_list.speaker"] }],
  energy: { now: [{ entity: "sensor.home_w", name: "Haus", icon: "home-lightning-bolt", color: "bad" }, { entity: "sensor.balcony_w", name: "Balkon", icon: "solar-panel", color: "good" }, { entity: "sensor.soc", name: "Akku", icon: "battery-60", color: "light", above: 10 }], chart: ["sensor.home_w", "sensor.balcony_w"], solar: { name: "Dach", entity: "sensor.roof_w" },
    sums: [{ name: "Verbrauch", icon: "home-lightning-bolt", color: "bad", day: "sensor.use_day", month: "sensor.use_month", year: "sensor.use_year" }, { name: "Balkon", icon: "solar-panel", color: "good", day: "sensor.use_tomorrow", month: "sensor.use_day", year: "sensor.use_month", tomorrow: "sensor.use_tomorrow" }] },
  system: [{ title: "Rack", rows: [{ name: "Festplatten", icon: "harddisk", entities: ["sensor.disk_1", "sensor.disk_2"] }] }, { title: "USV", rows: [{ name: "Büro", icon: "power-plug-battery", entities: ["sensor.ups"], note: { name: "Last", entity: "sensor.ups_load" } }] }],
  agent: "conversation.test", shopping: "todo.shopping", timers: ["timer_list.away", "timer_list.speaker"], apps: [{ name: "3D-Drucker", icon: "printer-3d", url: "app://printer" }], links: { agent: { name: "Sitzungen", icon: "open-in-new", url: "https://example.org/" } },
  parcels: { list: "sensor.parcels", driver: "device_tracker.driver" },
  map: [{ entity: "device_tracker.phone", name: "Telefon", icon: "cellphone", color: "cool" }, { entity: "device_tracker.car", name: "Auto", icon: "car", color: "bad" }, { entity: "device_tracker.old", name: "Alt", icon: "car", color: "good", off: true }],
  rooms: [{ area: "office" }, { area: "living" }, { area: "bath" }, { area: "toilet" }],
  options: { "sensor.soil": { icon: "flower", group: "Pflanzen", low: 15 }, "switch.work": { confirm: "always", icon: "briefcase", verbs: ["Einbuchen", "Ausbuchen"], timer: { off: "sensor.work_next_stop", on: "sensor.work_next_start" }, workday: ["calendar.holidays"] }, "switch.heater": { icon: "fan-auto", color: "heat", group: "Klima" }, "switch.pc": { confirm: "off", icon: "desktop-tower-monitor" }, "climate.living": { icon: "radiator", labels: { schedule: "Zeitplan", boost: "Boost", away: "Weg", frost_guard: "Frostschutz" } }, "fan.living": { icon: "fan", labels: { "Natural Wind": "Natur", "Straight Wind": "Normal" } }, "switch.blanket": { group: "Klima", color: "heat", icon: "sofa-single" } } };
