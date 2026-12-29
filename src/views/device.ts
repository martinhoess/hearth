import { css, html, nothing } from "lit";
import { HearthElement, Arm, Every, Pending } from "../base/element.ts";
import { shared } from "../base/style.ts";
import { percent_sign, percent_text, t } from "../base/text.ts";
import { icon } from "../base/icon.ts";
import { type Scale, RUN_TIME, linear, run_text } from "../base/scale.ts";
import type { Pick } from "../blocks/picks.ts";
import "../blocks/ring.ts";
import { needs_confirm, what_of } from "../blocks/switch.ts";
import { type Config, type State, type Timer, clock, color_of, degrees, domain, is_damp, is_on, lost, number, percent, plan_of, sibling, area_of, temperature_color, timer_of, value_of } from "../base/ha.ts";
import { watts } from "../base/home.ts";

const FAN = { speed: 1, oscillate: 2, direction: 4 }, TARGET = 1, FLOW = 8;
/** Symbole für Modi, nach Wortteilen. Unbekannte erscheinen als Text. */
const MODE_ICON: [RegExp, string][] = [[/natur|sleep/i, "leaf"], [/straight|normal|manual|fan_only/i, "weather-windy"], [/auto/i, "autorenew"], [/heat|heiz/i, "fire"], [/schedule/i, "calendar-clock"], [/boost/i, "rocket-launch"], [/away/i, "home-export-outline"], [/frost/i, "snowflake"], [/eco/i, "sprout"]];
/** Wohin die Luft geht, etwa beim Dyson. Andere `fan_modes` sind meist Stufen, die gehören nicht unter „Luftstrom“. */
const FLOWS: Record<string, string> = { focus: "Direkt", diffuse: "Indirekt" };
const mode_icon = (m: string) => MODE_ICON.find(([r]) => r.test(m))?.[1];
const MINUTES = [15, 30, 45, 60, 120, 240];

/** Nur Auffälliges bekommt Farbe. */
const tone = (x: { tone?: string }) => (x.tone && x.tone !== "ink" ? `color:var(--h-${x.tone})` : "");

/** Seite eines Geräts: ein Ring für das, was zählt, die Mitte schaltet. Ventilator: Stärke, Heizung: Temperatur, reiner Schalter: Laufzeit. Zeigt nur, was das Gerät meldet. */
export class HearthDevice extends HearthElement {
  static override properties = { entity: {}, config: { attribute: false }, sliding: { state: true }, want: { state: true }, later: { state: true }, shows: { state: true } };
  declare entity: string; declare config: Config; /** Wert unter dem Finger */ declare sliding?: number; /** gewählte Laufzeit, solange es aus ist */ declare want?: number; /** Zeitknöpfe planen das Einschalten */ declare later: boolean; /** Kachel, deren Auswahl offen ist */ declare shows?: "swing" | "timer";
  private timer?: Timer; private angle?: string; private heater?: string; private run_time?: string; private power?: string; private arm = new Arm(this); private shown = new Pending(this);
  private wait = 0;
  constructor() { super(); this.later = false; new Every(this, 30e3, () => this.requestUpdate(), () => !this.plan_now); }
  protected override watched() { return [this.entity, this.timer?.off, this.timer?.on, this.angle, this.heater, this.run_time, this.power, this.area?.temperature_entity_id, this.area?.humidity_entity_id].filter((x): x is string => !!x); }
  private get area() { return this.hass.areas[area_of(this.hass, this.entity) ?? ""]; }
  private get option() { return this.config.options[this.entity]; }
  private get plan_now() { return plan_of(this.hass, this.timer); }
  private get careful() { return this.option?.confirm === "always"; }
  protected override willUpdate() {
    const h = this.hass, id = this.entity, fan = domain(id) === "fan";
    if (lost(h.states[id])) this.sliding = undefined; if (is_on(h.states[id])) this.wait = 0;  // der Ring ist weg, sein Loslassen kommt nie
    this.timer = timer_of(h, id, this.option);
    this.angle = fan ? sibling(h, id, (e) => domain(e.entity_id) === "select" && !e.hidden && /angle/.test(e.translation_key ?? "")) : undefined;
    this.heater = fan ? sibling(h, id, (e) => domain(e.entity_id) === "climate") : undefined;
    this.run_time = this.timer?.usual;
    const watts = (not?: string) => sibling(h, id, (e) => e.entity_id !== not && domain(e.entity_id) === "sensor" && h.states[e.entity_id]?.attributes.device_class === "power"), one = watts();
    this.power = this.option?.power ?? (one && watts(one) ? undefined : one);  // eine Steckdosenleiste hat mehrere, da wäre der erste geraten
  }
  static override styles = [shared, css`
    :host { container-type: inline-size; }
    .page, .side { display: grid; gap: 8px; align-content: start; }
    @container (min-width: 680px) { .page { grid-template-columns: 320px minmax(0, 1fr); gap: 24px; } }  /* am Desktop steht die Bedienung neben dem Ring */
    .hub { inline-size: 52%; aspect-ratio: 1; border-radius: 50%; display: grid; justify-items: center; align-content: center; gap: 5px; line-height: 1.2; }
    .fan .hub { inline-size: 35%; background: var(--h-card); box-shadow: 0 0 0 1px var(--h-line), 0 8px 26px rgb(0 0 0 / .35); }
    .hub ha-icon { color: var(--h-soft); } .on .hub ha-icon { color: var(--c); }
    .hub b { font-weight: 300; font-size: 2.875rem; line-height: 1.1; white-space: nowrap; font-variant-numeric: tabular-nums; } .fan .hub b { font-size: var(--h-xl); }
    .hub small { font-size: var(--h-s); color: var(--h-soft); } .hub:disabled { opacity: .45; }
    .hub.armed { background: color-mix(in srgb, var(--h-bad) 30%, var(--h-card)); } .hub.armed ha-icon { color: var(--h-ink); }
    .tiles { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
    .tile { --c: var(--h-cool); display: flex; align-items: center; gap: 12px; min-block-size: var(--h-row); padding-inline: 14px 8px; border-radius: var(--h-r-card); background: var(--h-card); text-align: start; } .tile ha-icon { --mdc-icon-size: 24px; color: var(--h-soft); }
    .tile span { display: grid; line-height: 1.3; } .tile b { font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } .tile small { font-size: var(--h-s); color: var(--h-soft); }
    .tile.on { background: var(--h-raised); } .tile.on ha-icon { color: var(--c); } .tile[aria-expanded="true"] { box-shadow: inset 0 0 0 1px var(--h-high); }
    .panel { background: var(--h-card); border-radius: var(--h-r-card); padding: 8px; display: grid; gap: 8px; }
    .seg { display: flex; padding: 3px; border-radius: var(--h-r-btn); background: var(--h-bar); } .seg button { flex: 1 1 0; display: grid; place-items: center; min-block-size: 44px; border-radius: 8px; font-size: var(--h-s); white-space: nowrap; color: var(--h-soft); } .seg ha-icon { --mdc-icon-size: 20px; }
    .seg button[aria-pressed="true"] { background: var(--h-ink); color: var(--h-on-light); } .seg .armed { background: color-mix(in srgb, var(--h-good) 28%, var(--h-raised)); color: var(--h-ink); }
    .seg.row { block-size: var(--h-row); padding: 4px; border-radius: var(--h-r-card); background: var(--h-card); } .seg.row button { border-radius: var(--h-r-btn); }  /* ohne Überschrift, wie die Modusleiste */
    .which { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; min-block-size: 36px; } .which button { min-block-size: 36px; padding-inline: 12px; border-radius: 18px; font-size: var(--h-s); color: var(--h-soft); } .which button[aria-pressed="true"] { background: var(--h-high); color: var(--h-ink); }
    .which b { font-weight: 500; font-size: var(--h-s); padding-inline-start: 8px; } .which .drop { min-block-size: 44px; display: flex; align-items: center; gap: 4px; margin-inline-start: auto; } .drop ha-icon { --mdc-icon-size: 18px; }
    .info { display: flex; justify-content: center; gap: 18px; padding-block-start: 6px; font-size: var(--h-s); color: var(--h-soft); } .info span { display: flex; align-items: center; gap: 4px; } .info ha-icon { --mdc-icon-size: 16px; }
    .lost { display: flex; align-items: center; gap: 12px; min-block-size: 52px; background: var(--h-card); border-radius: var(--h-r-card); padding-inline: 14px; }
  `];
  /** Verschwindet eine Kachel, geht ihre Auswahl mit zu. Sonst spränge sie später ungefragt wieder auf. */
  protected override updated() { super.updated(); if (this.shows && !this.renderRoot.querySelector('.tile[aria-expanded="true"]')) this.shows = undefined; }
  protected override render() {
    const s = this.hass.states[this.entity], d = domain(this.entity);
    if (lost(s)) return html`<div class="lost">${icon("lan-disconnect")}${t("Gerade nicht erreichbar")}</div>`;
    const [ring, controls, tiles] = d === "fan" ? this.fan(s) : d === "climate" ? this.climate(s) : [this.plug(s), nothing, []], timer = this.plan_tile(is_on(s), d !== "fan" && d !== "climate"), all = timer ? [...tiles, timer] : tiles, info = this.values();
    const fill = all.length % 2 === 1 && info.length > 0;  // eine Lücke neben der letzten Kachel füllen die Messwerte
    return html`<div class="page">${ring}<div class="side">${controls}
      ${all.length ? html`<div class="tiles">${all}${fill ? html`<div class="tile values" role="img" aria-label=${info.map((x) => x.name + " " + x.text).join(", ")}>${icon(info[0].icon)}<span><b style=${tone(info[0])}>${info[0].text}</b>${info.length > 1 ? html`<small>${info.slice(1).map((x, i) => html`${i ? " • " : ""}<span style="display:inline;${tone(x)}">${x.text}</span>`)}</small>` : nothing}</span></div>` : nothing}</div>` : nothing}
      ${this.shows === "swing" && d === "fan" ? this.swing(s.attributes) : this.shows === "timer" && timer ? this.plan(is_on(s), d !== "fan" && d !== "climate") : nothing}
      ${info.length && !fill ? html`<div class="info">${info.map((x) => html`<span role="img" aria-label="${x.name} ${x.text}" title=${x.name} style=${tone(x)}>${icon(x.icon)}${x.text}</span>`)}</div>` : nothing}</div></div>`;
  }
  private modes(s: State, attribute: string): Pick[] {
    const own = this.option?.labels ?? {};
    return ((s.attributes[attribute + "s"] ?? []) as string[]).map((m) => ({ value: m, icon: mode_icon(m), label: own[m] ?? this.hass.formatEntityAttributeValue?.(s, attribute, m) ?? m }));
  }
  /** Kachel mit ihrem Stand. Mit `shows` klappt ein Tipp die Auswahl darunter auf, sonst schaltet er gleich um. */
  private tile(o: { icon: string; name: string; state: string; on?: boolean; color?: string; shows?: "swing" | "timer"; press?: () => unknown }) {
    return html`<button type="button" class="tile ${o.on ? "on" : ""}" style=${o.color ? `--c:var(--h-${o.color})` : ""} aria-label="${o.name}, ${o.state}" aria-expanded=${o.shows ? this.shows === o.shows : nothing} @click=${() => { if (o.shows) this.shows = this.shows === o.shows ? undefined : o.shows; else void o.press?.(); }}>${icon(o.icon)}<span><b>${o.name}</b><small>${o.state}</small></span></button>`;
  }
  /** Ring mit der Taste in der Mitte. Ohne `scale` nur die Taste. */
  private dial(s: State, o: { look: "fan" | "heat"; color: string; big: string; small: string; label?: string; scale?: Scale; value?: number; now?: number; speed?: number; set?: (v: number) => void; press?: () => Promise<boolean> }) {
    const id = this.entity, on = is_on(s), what = what_of(id, on), armed = this.arm.is(what), verb = this.option?.verbs?.[on ? 1 : 0] ?? (on ? t("Ausschalten") : t("Einschalten"));
    return html`<hearth-ring class="${o.look} ${on ? "on" : ""}" style="--c:var(--h-${o.color})" look=${o.look} label=${o.label ?? ""} text=${o.big} .scale=${o.scale} .value=${o.value ?? 0} .now=${o.now} .speed=${o.speed ?? 1.5} ?on=${on}
      @slide=${(e: CustomEvent<number | null>) => { this.sliding = e.detail ?? undefined; if (e.detail === null) this.shown.clear(); }} @commit=${(e: CustomEvent<number>) => { this.sliding = undefined; this.shown.release(e.detail); o.set?.(e.detail); }}>
      <button type="button" class="hub ${armed ? "armed" : ""}" aria-pressed=${on} aria-label=${armed ? t("{}, zum Bestätigen noch einmal tippen", verb) : verb} @click=${() => this.arm.press(what, needs_confirm(this.config, id, on), () => void (o.press ?? (() => this.turn(id, !on)))())}>
        ${icon(armed ? "lock-open-variant" : "power")}<b>${o.big}</b><small>${armed ? t("wirklich?") : o.small}</small></button></hearth-ring>`;
  }
  private fan(s: State): [unknown, unknown, unknown[]] {
    const id = this.entity, a = s.attributes, on = is_on(s), step = Math.max(1, a.percentage_step ?? 1), can = (f: number) => (a.supported_features & f) !== 0;
    const modes = this.modes(s, "preset_mode"), levels = Array.isArray(a.speed_list) && a.speed_list.length > 1 && a.speed_list.length <= 5 ? a.speed_list.length : 0;
    const heat = this.heater ? this.hass.states[this.heater] : undefined, heats = on && heat?.state === "heat" && (heat.attributes.supported_features & TARGET) !== 0, mode = modes.find((m) => m.value === a.preset_mode)?.label ?? "";
    const set = (percentage: number) => void this.call(id, "fan.set_percentage", { percentage }), share = heats ? 0 : this.sliding ?? this.shown.show(a.percentage ?? 0);  // beim Heizen gehört der Ring der Temperatur
    const marks = Array.from({ length: levels }, (_, i) => ({ v: Math.round(((i + 1) * 100) / levels), text: String(i + 1) }));
    const tiles = [this.flow(heat), can(FAN.oscillate) ? this.swing_tile(a, can(FAN.direction)) : undefined].filter((x) => x !== undefined);
    return [heats ? this.dial(s, this.target(heat!)) : this.dial(s, { look: "fan", color: "cool", big: !on && this.sliding === undefined ? t("aus") : can(FAN.speed) ? percent_text(Math.round(share)) : t("an"), small: mode, label: t("Stärke"), speed: 1.9 - share * 0.014, set,
        scale: can(FAN.speed) ? linear(step, 100, step, marks) : undefined, value: a.percentage || step }),
      html`${this.mode_picks(modes, on ? a.preset_mode : undefined, "fan.set_preset_mode", "preset_mode", 1)}
        ${heats && can(FAN.speed) ? html`<hearth-slider tall icon="fan" style="--c:var(--h-cool)" unit=${percent_sign()} label=${t("Stärke")} .min=${step} .step=${step} .value=${a.percentage || step} @commit=${(e: CustomEvent<number>) => set(e.detail)}></hearth-slider>` : nothing}`, tiles];
  }
  /** Luftstrom. HA führt ihn an der Heizung des Lüfters, er gilt aber auch ohne Heizen. */
  private flow(heat?: State) {
    if (!heat || lost(heat) || !(heat.attributes.supported_features & FLOW)) return undefined;
    const a = heat.attributes, list = (a.fan_modes ?? []) as string[]; if (list.length < 2 || !list.every((m) => FLOWS[m])) return undefined;
    const next = list[(list.indexOf(a.fan_mode) + 1) % list.length]; return this.tile({ icon: "weather-windy", name: t("Luftstrom"), state: this.option?.labels?.[a.fan_mode] ?? t(FLOWS[a.fan_mode] ?? "–"), press: () => this.call(heat.entity_id, "climate.set_fan_mode", { fan_mode: next }) });
  }
  private get angles() { const s = this.angle ? this.hass.states[this.angle] : undefined; return lost(s) ? [] : (s!.attributes.options as string[]); }
  /** Ohne Winkel und Richtung gibt es nur an und aus, das braucht keine Auswahl. */
  private swing_tile(a: State["attributes"], turns: boolean) {
    const on = !!a.oscillating, more = this.angles.length || turns;
    return this.tile({ icon: "arrow-left-right", name: t("Schwenken"), state: !on ? t("steht") : this.angles.length ? this.hass.states[this.angle!].state.trim() + "°" : t("an"), on, ...(more ? { shows: "swing" } : { press: () => this.call(this.entity, "fan.oscillate", { oscillating: !on }) }) });
  }
  private swing(a: State["attributes"]) {
    const id = this.entity, angles = this.angles, now = this.hass.states[this.angle ?? ""]?.state, on = !!a.oscillating, turns = (a.supported_features & FAN.direction) !== 0; if (!(a.supported_features & FAN.oscillate) || !(angles.length || turns)) return nothing;
    const swing = (oscillating: boolean) => (on === oscillating ? undefined : this.call(id, "fan.oscillate", { oscillating })), turn = (direction: string) => () => this.call(id, "fan.set_direction", { direction });
    return html`<div class="seg row">${turns ? html`<button type="button" aria-label=${t("Nach links")} @click=${turn("reverse")}>${icon("chevron-left")}</button>` : nothing}<button type="button" aria-pressed=${!on} aria-label=${t("Nicht schwenken")} @click=${() => swing(false)}>${t("Aus")}</button>
        ${angles.length ? angles.map((v) => html`<button type="button" aria-pressed=${on && v === now} @click=${async () => { if (v === now || (await this.call(this.angle!, "select.select_option", { option: v }))) await swing(true); }}>${v.trim()}°</button>`) : html`<button type="button" aria-pressed=${on} aria-label=${t("Schwenken")} @click=${() => swing(true)}>${t("An")}</button>`}
        ${turns ? html`<button type="button" aria-label=${t("Nach rechts")} @click=${turn("forward")}>${icon("chevron-right")}</button>` : nothing}</div>`;
  }
  private mode_picks(modes: Pick[], value: string | undefined, service: string, field: string, least = 2) {
    return modes.length < least ? nothing : html`<hearth-picks captions .options=${modes} .value=${value} @pick=${(e: CustomEvent<string>) => this.call(this.entity, service, { [field]: e.detail })}></hearth-picks>`;
  }
  /** Ring für die Solltemperatur, auch für die Heizung eines Lüfters. Der Punkt auf dem Ring ist die Temperatur im Raum. */
  private target(s: State) {
    const a = s.attributes, room = this.hass.states[this.area?.temperature_entity_id ?? ""], now = value_of(room) ?? a.current_temperature ?? undefined, can = (a.supported_features & TARGET) !== 0, goal = a.temperature == null ? undefined : this.sliding ?? this.shown.show(a.temperature);
    return { look: "heat" as const, color: "heat", big: !is_on(s) && this.sliding === undefined ? t("aus") : goal != null ? number(goal) + "°" : "–", small: now != null ? t("im Raum {}", degrees(room) || number(now) + "°") : "", label: t("Solltemperatur"), now,
      scale: can ? linear(a.min_temp, a.max_temp, a.target_temp_step ?? 0.5) : undefined, value: a.temperature ?? a.min_temp, set: (temperature: number) => void this.call(s.entity_id, "climate.set_temperature", { temperature }) };
  }
  private climate(s: State): [unknown, unknown, unknown[]] {
    const a = s.attributes, presets = this.modes(s, "preset_mode"), modes = presets.length ? presets : this.modes(s, "hvac_mode").filter((m) => m.value !== "off");
    return [this.dial(s, this.target(s)), presets.length ? this.mode_picks(modes, is_on(s) ? a.preset_mode : undefined, "climate.set_preset_mode", "preset_mode") : this.mode_picks(modes, is_on(s) ? s.state : undefined, "climate.set_hvac_mode", "hvac_mode"), []];
  }
  /** Schalter mit run_timer. Aus: Der Ring wählt die Laufzeit, die Mitte schaltet dafür ein. An: Er setzt das Ende neu. Was zwei Tipps braucht, stellt man nicht im Vorbeiziehen. */
  private plug(s: State) {
    const id = this.entity, on = is_on(s), p = this.plan_now, usual = value_of(this.hass.states[this.run_time ?? ""]) ?? 0, ring = !!this.timer && !this.careful && (on || usual > 0);
    const left = on && p?.what === "off" ? Math.max(1, Math.ceil((+p.at - Date.now()) / 6e4)) : 0, minutes = this.sliding ?? (on ? this.shown.show(left) : this.want ?? usual);
    const small = this.sliding !== undefined && on ? t("aus um {}", clock(new Date(Date.now() + minutes * 6e4))) : on ? (left ? t("aus um {}", clock(p!.at)) : this.timer ? t("ohne Timer") : "") : this.option?.verbs?.[0] ?? t("Einschalten");
    return this.dial(s, { look: "heat", color: color_of(id, this.option), big: ring && minutes ? run_text(minutes) : on ? t("an") : t("aus"), small, label: t("Laufzeit"), scale: ring ? RUN_TIME : undefined, value: on ? left : this.want ?? usual,
      set: (v) => { if (on) void this.call(id, "run_timer.off_in", { minutes: v }); else this.want = v; }, press: !on && ring && minutes ? () => this.start(minutes) : undefined });
  }
  /** `extend` verlängert, sobald ein Ende gesetzt ist. Ein zweiter Tipp, bevor das Gerät an ist, verdoppelte also die Laufzeit. */
  private async start(minutes: number): Promise<boolean> {
    if (Date.now() < this.wait) return false; this.wait = Infinity;
    const ok = await this.call(this.entity, "run_timer.extend", { minutes }); this.wait = ok ? Date.now() + 3000 : 0; return ok;
  }
  /** Raum und Leistung, klein: Eingestellt wird hier nichts. */
  private values() {
    const s = this.hass.states, a = this.area, temp = s[a?.temperature_entity_id ?? ""], damp = s[a?.humidity_entity_id ?? ""], w = s[this.power ?? ""], room = this.config.rooms.find((r) => r.area === a?.area_id), list: { icon: string; name: string; text: string; tone?: string }[] = [];
    if (!lost(temp)) list.push({ icon: "thermometer", name: t("Raum"), text: degrees(temp), tone: temperature_color(temp, this.config) });
    if (!lost(damp)) list.push({ icon: "water-percent", name: t("Feuchte"), text: percent(damp), tone: room && is_damp(room, damp, this.config) ? "warn" : undefined });
    if (value_of(w) !== undefined) list.push({ icon: "lightning-bolt", name: t("Leistung"), text: watts(value_of(w)) });
    return list;
  }
  private verb(on: boolean) { return this.option?.verbs?.[on ? 0 : 1] ?? (on ? t("Einschalten") : t("Ausschalten")); }
  /** Läuft ein Schalter, stellt der Ring das Ende. Ohne Ende gäbe es hinter der Kachel nichts zu tun. */
  private plan_tile(on: boolean, plug: boolean) {
    const p = this.plan_now; if (!this.timer || (on && plug && !this.careful && !p)) return undefined;
    return this.tile({ icon: "timer-outline", name: t("Timer"), state: !p ? t("aus") : this.option?.verbs ? t("{} um {}", this.verb(p.what === "on"), clock(p.at)) : t(p.what === "off" ? "aus um {}" : "an um {}", clock(p.at)), on: !!p, color: "light", shows: "timer" });
  }
  /** Zeitknöpfe, und zum Löschen die geplante Schaltung. Bei einem Schalter stellt der Ring die Laufzeit, übrig bleibt das Einschalten. */
  private plan(on: boolean, plug: boolean) {
    const id = this.entity, p = this.plan_now, careful = this.careful, choose = !on && !plug, later = !on && (plug || this.later), service = on ? "off_in" : later ? "on_in" : "extend", title = t("{} in", this.verb(!on));
    const drop = p ? html`<button type="button" class="drop" aria-label=${t("Timer löschen")} @click=${() => this.call(id, "run_timer.cancel", { what: p.what })}>${icon("close")}${t("Löschen")}</button>` : nothing;
    if (on && plug && !careful) return html`<div class="panel"><div class="which">${drop}</div></div>`;
    return html`<div class="panel"><div class="which">${choose ? html`<button type="button" aria-pressed=${!later} @click=${() => { this.later = false; }}>${t("Jetzt an, aus nach")}</button><button type="button" aria-pressed=${later} @click=${() => { this.later = true; }}>${title}</button>` : html`<b>${title}</b>`}${drop}</div>
      <div class="seg minutes">${MINUTES.map((m) => { const what = service + m, armed = this.arm.is(what), say = m < 60 ? m + " min" : m / 60 + " h"; return html`<button type="button" class=${armed ? "armed" : ""} aria-label=${armed ? t("{}, zum Bestätigen noch einmal tippen", say) : say} @click=${() => this.arm.press(what, careful, () => service === "extend" ? this.start(m) : this.call(id, "run_timer." + service, { minutes: m }))}>${armed ? icon("lock-open-variant") : say}</button>`; })}</div></div>`;
  }
}
customElements.define("hearth-device", HearthDevice);
