import { css, html, nothing } from "lit";
import { HearthElement, Arm, Pending } from "../base/element.ts";
import { shared } from "../base/style.ts";
import { percent_text, t } from "../base/text.ts";
import { icon, state_icon } from "../base/icon.ts";
import type { Pick } from "../blocks/picks.ts";
import { type Config, type State, type Timer, clock, color_of, degrees, domain, is_on, lost, number, plan_of, sibling, area_of, timer_of } from "../base/ha.ts";

const FAN = { speed: 1, oscillate: 2, direction: 4 }, TARGET = 1;
/** Symbole für Modi, nach Wortteilen. Unbekannte erscheinen als Text. */
const MODE_ICON: [RegExp, string][] = [[/natur|sleep/i, "leaf"], [/straight|normal|manual|fan_only/i, "weather-windy"], [/auto/i, "autorenew"], [/heat|heiz/i, "fire"], [/schedule/i, "calendar-clock"], [/boost/i, "rocket-launch"], [/away/i, "home-export-outline"], [/frost/i, "snowflake"], [/eco/i, "sprout"]];
const mode_icon = (m: string) => MODE_ICON.find(([r]) => r.test(m))?.[1];
const MINUTES = [15, 30, 45, 60, 120, 240];

/** Seite eines Geräts: Bedienung für Lüfter und Heizung, darunter der Timer. Zeigt nur, was das Gerät meldet. */
export class HearthDevice extends HearthElement {
  static override properties = { entity: {}, config: { attribute: false } };
  declare entity: string; declare config: Config;
  private timer?: Timer; private angle?: string; private heater?: string; private pending = new Pending(this); private arm = new Arm(this);
  protected override watched() { return [this.entity, this.timer?.off, this.timer?.on, this.angle, this.heater, this.room_sensor].filter((x): x is string => !!x); }
  private get room_sensor() { return domain(this.entity) === "climate" ? this.hass.areas[area_of(this.hass, this.entity) ?? ""]?.temperature_entity_id : undefined; }
  protected override willUpdate() {
    const h = this.hass, id = this.entity;
    this.timer = timer_of(h, id, this.config.options[id]);
    this.angle = domain(id) === "fan" ? sibling(h, id, (e) => domain(e.entity_id) === "select" && !e.hidden && /angle/.test(e.translation_key ?? "")) : undefined;
    this.heater = domain(id) === "fan" ? sibling(h, id, (e) => domain(e.entity_id) === "climate") : undefined;
  }
  static override styles = [shared, css`
    .panel { background: var(--h-card); border-radius: var(--h-r-card); padding: 14px; display: grid; gap: 14px; }
    .head { display: flex; align-items: center; gap: 14px; }
    .head > :is(ha-icon, ha-state-icon) { inline-size: 52px; block-size: 52px; padding: 13px; --mdc-icon-size: 26px; border-radius: var(--h-r-btn); background: color-mix(in srgb, var(--c) 20%, var(--h-card)); color: var(--c); inline-size: 52px; block-size: 52px; }
    .off .head > :is(ha-icon, ha-state-icon) { background: var(--h-raised); color: var(--h-soft); }
    .off hearth-slider { --c: var(--h-high); }
    .value { display: grid; line-height: 1.2; }
    .value b { font-weight: 400; font-size: var(--h-xl); font-variant-numeric: tabular-nums; }
    .value small { color: var(--h-soft); font-size: var(--h-s); }
    .turn { display: flex; gap: 4px; margin-inline-start: auto; padding: 4px; border-radius: var(--h-r-card); background: var(--h-raised); }
    .turn button { inline-size: 44px; block-size: 44px; border-radius: var(--h-r-btn); display: grid; place-items: center; }
    .turn button[aria-pressed="true"] { background: var(--h-ink); color: var(--h-on-light); }
    .split { display: flex; gap: 8px; } .split hearth-picks { flex: 1 1 auto; }
    .minutes { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 7px; }
    .minutes button { min-block-size: 52px; border-radius: var(--h-r-btn); background: var(--h-card); font-size: var(--h-m); }
    .minutes .armed { background: color-mix(in srgb, var(--h-good) 28%, var(--h-raised)); }
    .plan { display: flex; align-items: center; gap: 12px; min-block-size: 52px; background: var(--h-card); border-radius: var(--h-r-card); padding-inline: 14px 8px; font-size: var(--h-m); }
    .plan > ha-icon { color: var(--h-light); }
    .plan button { inline-size: 44px; block-size: 44px; display: grid; place-items: center; margin-inline-start: auto; }
  `];
  protected override render() {
    const h = this.hass, s = h.states[this.entity];
    if (lost(s)) return html`<div class="plan">${icon("lan-disconnect")}${t("Gerade nicht erreichbar")}</div>`;
    const d = domain(this.entity);
    return html`<div class="stack">${d === "fan" ? this.fan(s) : d === "climate" ? this.climate(s) : nothing}${this.timer ? this.plan(is_on(s)) : nothing}</div>`;
  }
  private modes(s: State, attribute: string): Pick[] {
    const own = this.config.options[this.entity]?.labels ?? {};
    return ((s.attributes[attribute + "s"] ?? []) as string[]).map((m) => ({ value: m, icon: mode_icon(m), label: own[m] ?? this.hass.formatEntityAttributeValue?.(s, attribute, m) ?? m }));
  }
  private frame(s: State, value: string, below: string, slot: unknown, controls: unknown) {
    const o = this.config.options[this.entity];
    return html`<div class="panel ${is_on(s) ? "" : "off"}" style="--c:var(--h-${color_of(this.entity, o)})"><div class="head">${state_icon(this.hass, s, o?.icon)}<span class="value"><b>${value}</b><small>${below}</small></span>${slot}</div>${controls}</div>`;
  }
  private fan(s: State) {
    const id = this.entity, a = s.attributes, on = is_on(s), step = Math.max(1, a.percentage_step ?? 1), can = (f: number) => (a.supported_features & f) !== 0, turns = can(FAN.direction) && can(FAN.oscillate);  // ohne Schwenken ist es ein Deckenventilator, der kehrt damit nur die Drehrichtung um
    const modes = this.modes(s, "preset_mode"), levels = Array.isArray(a.speed_list) && a.speed_list.length > 1 && a.speed_list.length <= 5 ? a.speed_list.length : 0, shown = this.pending.show(a.percentage ?? 0);
    const angle = this.angle ? h_state(this, this.angle) : undefined, heat = this.heater ? h_state(this, this.heater) : undefined;
    const set = (percentage: number) => this.call(id, "fan.set_percentage", { percentage });
    return html`${this.frame(s, !on ? t("aus") : can(FAN.speed) ? percent_text(Math.round(shown)) : t("an"), modes.find((m) => m.value === a.preset_mode)?.label ?? "",
        can(FAN.oscillate) ? html`<div class="turn">
          ${turns ? html`<button type="button" aria-label=${t("Nach links")} @click=${() => this.call(id, "fan.set_direction", { direction: "reverse" })}>${icon("chevron-left")}</button>` : nothing}
          ${html`<button type="button" aria-pressed=${!!a.oscillating} aria-label=${t("Schwenken")} @click=${() => this.call(id, "fan.oscillate", { oscillating: !a.oscillating })}>${icon("arrow-left-right")}</button>`}
          ${turns ? html`<button type="button" aria-label=${t("Nach rechts")} @click=${() => this.call(id, "fan.set_direction", { direction: "forward" })}>${icon("chevron-right")}</button>` : nothing}</div>` : nothing,
        !can(FAN.speed) ? nothing : html`<hearth-slider label=${t("Stärke")} .min=${step} .step=${step} .value=${a.percentage || step} @slide=${(e: CustomEvent<number>) => this.pending.drag(e.detail)} @commit=${(e: CustomEvent<number>) => { this.pending.release(e.detail); set(e.detail); }}></hearth-slider>`)}
      ${on && heat && heat.state === "heat" ? this.target(heat, true) : nothing}
      ${modes.length || levels ? html`<div class="split">
        ${modes.length ? html`<hearth-picks .options=${modes} .value=${on ? a.preset_mode : undefined} @pick=${(e: CustomEvent<string>) => this.call(id, "fan.set_preset_mode", { preset_mode: e.detail })}></hearth-picks>` : nothing}
        ${levels ? html`<hearth-picks .options=${Array.from({ length: levels }, (_, i) => ({ value: String(i + 1), label: String(i + 1) }))} .value=${on ? String(Math.ceil(((a.percentage || 0) * levels) / 100)) : undefined} @pick=${(e: CustomEvent<string>) => set(Math.round((+e.detail * 100) / levels))}></hearth-picks>` : nothing}</div>` : nothing}
      ${angle && !lost(angle) ? html`<h3>${t("Schwenkwinkel")}</h3><hearth-picks .options=${(angle.attributes.options as string[]).map((v) => ({ value: v, label: v.trim() + "°" }))} .value=${angle.state} @pick=${(e: CustomEvent<string>) => this.call(this.angle!, "select.select_option", { option: e.detail })}></hearth-picks>` : nothing}`;
  }
  private target(s: State, tall: boolean) {
    const a = s.attributes; if (!(a.supported_features & TARGET)) return nothing;
    return html`<hearth-slider ?tall=${tall} style=${tall ? "--c:var(--h-heat)" : ""} icon=${tall ? "thermometer" : ""} unit=${tall ? "°" : ""} label=${t("Solltemperatur")} .min=${a.min_temp} .max=${a.max_temp} .step=${a.target_temp_step ?? 0.5} .value=${a.temperature ?? a.min_temp}
      @slide=${(e: CustomEvent<number>) => !tall && this.pending.drag(e.detail)} @commit=${(e: CustomEvent<number>) => { if (!tall) this.pending.release(e.detail); this.call(s.entity_id, "climate.set_temperature", { temperature: e.detail }); }}></hearth-slider>`;
  }
  private climate(s: State) {
    const a = s.attributes, presets = this.modes(s, "preset_mode"), goal = a.temperature == null ? undefined : this.pending.show(a.temperature);
    const now = degrees(this.hass.states[this.room_sensor ?? ""]) || (a.current_temperature != null ? number(a.current_temperature) + "°" : "");
    const picks = presets.length ? presets : this.modes(s, "hvac_mode").filter((m) => m.value !== "off");
    return html`${this.frame(s, !is_on(s) ? t("aus") : goal != null ? number(goal) + "°" : "–", now ? t("im Raum {}", now) : "", nothing, this.target(s, false))}
      ${picks.length > 1 ? html`<hearth-picks captions .options=${picks} .value=${is_on(s) ? (presets.length ? a.preset_mode : s.state) : undefined}
        @pick=${(e: CustomEvent<string>) => (presets.length ? this.call(this.entity, "climate.set_preset_mode", { preset_mode: e.detail }) : this.call(this.entity, "climate.set_hvac_mode", { hvac_mode: e.detail }))}></hearth-picks>` : nothing}`;
  }
  private plan(on: boolean) {
    const id = this.entity, p = plan_of(this.hass, this.timer), back = () => this.dispatchEvent(new CustomEvent("hearth-back", { bubbles: true, composed: true }));
    const o = this.config.options[id], verb = (on: boolean) => o?.verbs?.[on ? 0 : 1] ?? (on ? t("Einschalten") : t("Ausschalten")), careful = o?.confirm === "always";  // dann braucht auch das Planen zwei Tipps, und „Jetzt an“ gibt es nicht
    const grid = (title: string, run: (minutes: number) => Promise<boolean>) => html`<h3>${title}</h3><div class="minutes">${MINUTES.map((m) => html`<button type="button" class=${this.arm.is(title + m) ? "armed" : ""} @click=${() => this.arm.press(title + m, careful, async () => { if (await run(m)) back(); })}>${this.arm.is(title + m) ? t("wirklich?") : m < 60 ? m + " min" : m / 60 + " h"}</button>`)}</div>`;
    return html`${p ? html`<div class="plan">${icon("timer-outline")}${o?.verbs ? t("{} um {}", verb(p.what === "on"), clock(p.at)) : p.what === "off" ? t("Geht aus um {}", clock(p.at)) : t("Geht an um {}", clock(p.at))}<button type="button" aria-label=${t("Timer löschen")} @click=${() => this.call(id, "run_timer.cancel", { what: p.what })}>${icon("close")}</button></div>` : nothing}
      ${on ? grid(t("{} in", verb(false)), (minutes) => this.call(id, "run_timer.off_in", { minutes }))
        : html`${grid(t("{} in", verb(true)), (minutes) => this.call(id, "run_timer.on_in", { minutes }))}${careful ? nothing : grid(t("Jetzt an, aus nach"), (minutes) => this.call(id, "run_timer.extend", { minutes }))}`}`;
  }
}
const h_state = (e: HearthDevice, id: string): State | undefined => e.hass.states[id];
customElements.define("hearth-device", HearthDevice);
