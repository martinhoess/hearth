import { css, html, nothing, svg } from "lit";
import { HearthElement, Arm, Every, Pending } from "../base/element.ts";
import { shared } from "../base/style.ts";
import { percent_sign, percent_text, t } from "../base/text.ts";
import { icon } from "../base/icon.ts";
import { type Scale, RUN_TIME, linear, run_text } from "../base/scale.ts";
import type { Pick } from "../blocks/picks.ts";
import { type Reading, readings, readings_css } from "../blocks/readings.ts";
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

/** Seite eines Geräts: ein Ring für das, was zählt, die Mitte schaltet. Ventilator: Stärke, Heizung: Temperatur, reiner Schalter: Laufzeit. Zeigt nur, was das Gerät meldet. */
export class HearthDevice extends HearthElement {
  static override properties = { entity: {}, config: { attribute: false }, sliding: { state: true }, want: { state: true }, later: { state: true } };
  declare entity: string; declare config: Config; /** Wert unter dem Finger */ declare sliding?: number; /** gewählte Laufzeit, solange es aus ist */ declare want?: number; /** Zeitknöpfe planen das Einschalten */ declare later: boolean;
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
  static override styles = [shared, readings_css, css`
    .hub { inline-size: 52%; aspect-ratio: 1; border-radius: 50%; display: grid; justify-items: center; align-content: center; gap: 5px; line-height: 1.2; }
    .fan .hub { inline-size: 35%; background: var(--h-card); box-shadow: 0 0 0 1px var(--h-line), 0 8px 26px rgb(0 0 0 / .35); }
    .hub ha-icon { color: var(--h-soft); } .on .hub ha-icon { color: var(--c); }
    .hub b { font-weight: 300; font-size: 2.875rem; line-height: 1.1; white-space: nowrap; font-variant-numeric: tabular-nums; } .fan .hub b { font-size: var(--h-xl); }
    .hub small { font-size: var(--h-s); color: var(--h-soft); } .hub:disabled { opacity: .45; }
    .hub.armed { background: color-mix(in srgb, var(--h-bad) 30%, var(--h-card)); } .hub.armed ha-icon { color: var(--h-ink); }
    .panel { background: var(--h-card); border-radius: var(--h-r-card); padding: 14px; display: grid; gap: 12px; }
    .row { display: flex; align-items: center; gap: 14px; } .row > span { display: grid; flex: 1; line-height: 1.3; } .row b { font-weight: 500; } .row small { font-size: var(--h-s); color: var(--h-soft); }
    .row > button { inline-size: 44px; block-size: 44px; border-radius: 50%; display: grid; place-items: center; background: var(--h-raised); }
    .pills { display: flex; gap: 6px; } .pills button { flex: 1 1 0; min-block-size: 44px; border-radius: 22px; background: var(--h-raised); font-size: var(--h-s); white-space: nowrap; }
    .pills button:is([aria-pressed="true"]) { background: var(--h-ink); color: var(--h-on-light); } .pills .armed { background: color-mix(in srgb, var(--h-good) 28%, var(--h-raised)); }
    .which { display: flex; gap: 4px; margin-inline: -6px; } .which button { min-block-size: 36px; padding-inline: 12px; border-radius: 18px; font-size: var(--h-s); color: var(--h-soft); } .which button[aria-pressed="true"] { background: var(--h-high); color: var(--h-ink); }
    .panel > b { font-weight: 500; font-size: var(--h-s); }
    .cone { inline-size: 84px; flex: none; } .cone .area { fill: color-mix(in srgb, var(--h-cool) 14%, var(--h-raised)); } .cone circle { fill: var(--h-ink); } .cone .beam { stroke: var(--h-soft); stroke-width: 3; stroke-linecap: round; transform-origin: 60px 60px; }
    .cone.moves .area { fill: color-mix(in srgb, var(--h-cool) 34%, var(--h-raised)); } .cone.moves .beam { stroke: var(--h-cool); animation: sway 5s ease-in-out infinite alternate; }
    @keyframes sway { from { rotate: calc(var(--half) * -1); } to { rotate: var(--half); } }
    @media (prefers-reduced-motion: reduce) { .cone.moves .beam { animation: none; } }
    .plan { display: flex; align-items: center; gap: 12px; min-block-size: 52px; background: var(--h-card); border-radius: var(--h-r-card); padding-inline: 14px 8px; font-size: var(--h-m); }
    .plan > ha-icon { color: var(--h-light); }
    .plan button { inline-size: 44px; block-size: 44px; display: grid; place-items: center; margin-inline-start: auto; }
  `];
  protected override render() {
    const s = this.hass.states[this.entity], d = domain(this.entity);
    if (lost(s)) return html`<div class="plan">${icon("lan-disconnect")}${t("Gerade nicht erreichbar")}</div>`;
    return html`<div class="stack">${d === "fan" ? this.fan(s) : d === "climate" ? this.climate(s) : this.plug(s)}${this.timer ? this.plan(is_on(s), d !== "fan" && d !== "climate") : nothing}${this.values()}</div>`;
  }
  private modes(s: State, attribute: string): Pick[] {
    const own = this.option?.labels ?? {};
    return ((s.attributes[attribute + "s"] ?? []) as string[]).map((m) => ({ value: m, icon: mode_icon(m), label: own[m] ?? this.hass.formatEntityAttributeValue?.(s, attribute, m) ?? m }));
  }
  /** Ring mit der Taste in der Mitte. Ohne `scale` nur die Taste. */
  private dial(s: State, o: { look: "fan" | "heat"; color: string; big: string; small: string; label?: string; scale?: Scale; value?: number; now?: number; speed?: number; set?: (v: number) => void; press?: () => Promise<boolean> }) {
    const id = this.entity, on = is_on(s), what = what_of(id, on), armed = this.arm.is(what), verb = this.option?.verbs?.[on ? 1 : 0] ?? (on ? t("Ausschalten") : t("Einschalten"));
    return html`<hearth-ring class="${o.look} ${on ? "on" : ""}" style="--c:var(--h-${o.color})" look=${o.look} label=${o.label ?? ""} text=${o.big} .scale=${o.scale} .value=${o.value ?? 0} .now=${o.now} .speed=${o.speed ?? 1.5} ?on=${on}
      @slide=${(e: CustomEvent<number | null>) => { this.sliding = e.detail ?? undefined; if (e.detail === null) this.shown.clear(); }} @commit=${(e: CustomEvent<number>) => { this.sliding = undefined; this.shown.release(e.detail); o.set?.(e.detail); }}>
      <button type="button" class="hub ${armed ? "armed" : ""}" aria-pressed=${on} aria-label=${armed ? t("{}, zum Bestätigen noch einmal tippen", verb) : verb} @click=${() => this.arm.press(what, needs_confirm(this.config, id, on), () => void (o.press ?? (() => this.turn(id, !on)))())}>
        ${icon(armed ? "lock-open-variant" : "power")}<b>${o.big}</b><small>${armed ? t("wirklich?") : o.small}</small></button></hearth-ring>`;
  }
  private fan(s: State) {
    const id = this.entity, a = s.attributes, on = is_on(s), step = Math.max(1, a.percentage_step ?? 1), can = (f: number) => (a.supported_features & f) !== 0;
    const modes = this.modes(s, "preset_mode"), levels = Array.isArray(a.speed_list) && a.speed_list.length > 1 && a.speed_list.length <= 5 ? a.speed_list.length : 0;
    const heat = this.heater ? this.hass.states[this.heater] : undefined, heats = on && heat?.state === "heat" && (heat.attributes.supported_features & TARGET) !== 0, mode = modes.find((m) => m.value === a.preset_mode)?.label ?? "";
    const set = (percentage: number) => void this.call(id, "fan.set_percentage", { percentage }), share = heats ? 0 : this.sliding ?? this.shown.show(a.percentage ?? 0);  // beim Heizen gehört der Ring der Temperatur
    const marks = Array.from({ length: levels }, (_, i) => ({ v: Math.round(((i + 1) * 100) / levels), text: String(i + 1) }));
    return html`${heats ? this.dial(s, this.target(heat!)) : this.dial(s, { look: "fan", color: "cool", big: !on && this.sliding === undefined ? t("aus") : can(FAN.speed) ? percent_text(Math.round(share)) : t("an"), small: mode, label: t("Stärke"), speed: 1.9 - share * 0.014, set,
        scale: can(FAN.speed) ? linear(step, 100, step, marks) : undefined, value: a.percentage || step })}
      ${this.mode_picks(modes, on ? a.preset_mode : undefined, "fan.set_preset_mode", "preset_mode", 1)}
      ${heats && can(FAN.speed) ? html`<div class="panel"><b>${t("Stärke")}</b><hearth-slider style="--c:var(--h-cool)" unit=${percent_sign()} label=${t("Stärke")} .min=${step} .step=${step} .value=${a.percentage || step} @commit=${(e: CustomEvent<number>) => set(e.detail)}></hearth-slider></div>` : nothing}
      ${heat && !lost(heat) && heat.attributes.supported_features & FLOW ? this.flow(heat) : nothing}
      ${can(FAN.oscillate) ? this.swing(a, can(FAN.direction)) : nothing}`;
  }
  /** Luftstrom. HA führt ihn an der Heizung des Lüfters, er gilt aber auch ohne Heizen. */
  private flow(heat: State) {
    const a = heat.attributes, list = (a.fan_modes ?? []) as string[]; if (list.length < 2 || !list.every((m) => FLOWS[m])) return nothing;
    return html`<div class="panel"><b>${t("Luftstrom")}</b><div class="pills">${list.map((m) => html`<button type="button" aria-pressed=${m === a.fan_mode} @click=${() => this.call(heat.entity_id, "climate.set_fan_mode", { fan_mode: m })}>${this.option?.labels?.[m] ?? t(FLOWS[m])}</button>`)}</div></div>`;
  }
  /** Wohin er bläst, von oben gesehen. */
  private swing(a: State["attributes"], turns: boolean) {
    const id = this.entity, s = this.angle ? this.hass.states[this.angle] : undefined, angles = lost(s) ? [] : (s!.attributes.options as string[]), on = !!a.oscillating, wide = on ? Math.min(359, parseFloat(s?.state ?? "") || a.oscillation_span || 90) : 30, half = (wide / 2) * (Math.PI / 180), side = (k: number) => `${(60 + 50 * Math.sin(k * half)).toFixed(1)} ${(60 - 50 * Math.cos(half)).toFixed(1)}`;
    const swing = (oscillating: boolean) => (on === oscillating ? undefined : this.call(id, "fan.oscillate", { oscillating }));
    return html`<div class="panel"><div class="row"><svg class="cone ${on && is_on(this.hass.states[id]) ? "moves" : ""}" viewBox="0 0 120 ${wide > 180 ? 120 : 74}" style="--half:${wide / 2}deg" aria-hidden="true">${svg`<path class="area" d="M60 60L${side(-1)}A50 50 0 ${wide > 180 ? 1 : 0} 1 ${side(1)}Z"/><path class="beam" d="M60 60V10"/><circle cx="60" cy="60" r="7"/>`}</svg>
        <span><b>${t("Schwenken")}</b><small>${!on ? t("steht") : lost(s) ? t("an") : s!.state.trim() + "°"}</small></span>
        ${turns ? html`<button type="button" aria-label=${t("Nach links")} @click=${() => this.call(id, "fan.set_direction", { direction: "reverse" })}>${icon("chevron-left")}</button><button type="button" aria-label=${t("Nach rechts")} @click=${() => this.call(id, "fan.set_direction", { direction: "forward" })}>${icon("chevron-right")}</button>` : nothing}</div>
      <div class="pills"><button type="button" aria-pressed=${!on} aria-label=${t("Nicht schwenken")} @click=${() => swing(false)}>${t("Aus")}</button>
        ${angles.length ? angles.map((v) => html`<button type="button" aria-pressed=${on && v === s!.state} @click=${async () => { if (v === s!.state || (await this.call(this.angle!, "select.select_option", { option: v }))) await swing(true); }}>${v.trim()}°</button>`) : html`<button type="button" aria-pressed=${on} aria-label=${t("Schwenken")} @click=${() => swing(true)}>${t("An")}</button>`}</div></div>`;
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
  private climate(s: State) {
    const a = s.attributes, presets = this.modes(s, "preset_mode"), modes = presets.length ? presets : this.modes(s, "hvac_mode").filter((m) => m.value !== "off");
    return html`${this.dial(s, this.target(s))}${presets.length ? this.mode_picks(modes, is_on(s) ? a.preset_mode : undefined, "climate.set_preset_mode", "preset_mode") : this.mode_picks(modes, is_on(s) ? s.state : undefined, "climate.set_hvac_mode", "hvac_mode")}`;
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
  private values() {
    const s = this.hass.states, a = this.area, temp = s[a?.temperature_entity_id ?? ""], damp = s[a?.humidity_entity_id ?? ""], w = s[this.power ?? ""], room = this.config.rooms.find((r) => r.area === a?.area_id), list: Reading[] = [];
    if (!lost(temp)) list.push({ icon: "thermometer", name: t("Raum"), text: degrees(temp), tone: temperature_color(temp) });
    if (!lost(damp)) list.push({ icon: "water-percent", name: t("Feuchte"), text: percent(damp), tone: room && is_damp(room, damp) ? "warn" : undefined });
    if (value_of(w) !== undefined) list.push({ icon: "lightning-bolt", name: t("Leistung"), text: watts(value_of(w)) });
    return list.length ? readings(list) : nothing;
  }
  /** Geplante Schaltung und Zeitknöpfe. Bei einem Schalter stellt der Ring die Laufzeit, übrig bleibt das Einschalten. */
  private plan(on: boolean, plug: boolean) {
    const id = this.entity, p = this.plan_now, careful = this.careful, o = this.option;
    const verb = (on: boolean) => o?.verbs?.[on ? 0 : 1] ?? (on ? t("Einschalten") : t("Ausschalten")), choose = !on && !plug, later = !on && (plug || this.later), service = on ? "off_in" : later ? "on_in" : "extend", title = t("{} in", verb(!on));
    return html`${p ? html`<div class="plan">${icon("timer-outline")}${o?.verbs ? t("{} um {}", verb(p.what === "on"), clock(p.at)) : p.what === "off" ? t("Geht aus um {}", clock(p.at)) : t("Geht an um {}", clock(p.at))}<button type="button" aria-label=${t("Timer löschen")} @click=${() => this.call(id, "run_timer.cancel", { what: p.what })}>${icon("close")}</button></div>` : nothing}
      ${on && plug && !careful ? nothing : html`<div class="panel">${choose ? html`<div class="which"><button type="button" aria-pressed=${!later} @click=${() => { this.later = false; }}>${t("Jetzt an, aus nach")}</button><button type="button" aria-pressed=${later} @click=${() => { this.later = true; }}>${title}</button></div>` : html`<b>${title}</b>`}
        <div class="pills minutes">${MINUTES.map((m) => { const what = service + m, armed = this.arm.is(what); return html`<button type="button" class=${armed ? "armed" : ""} @click=${() => this.arm.press(what, careful, () => service === "extend" ? this.start(m) : this.call(id, "run_timer." + service, { minutes: m }))}>${armed ? t("wirklich?") : m < 60 ? m + " min" : m / 60 + " h"}</button>`; })}</div></div>`}`;
  }
}
customElements.define("hearth-device", HearthDevice);
