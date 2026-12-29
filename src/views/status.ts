import { css, html, nothing } from "lit";
import { HearthElement, Arm } from "../base/element.ts";
import { shared } from "../base/style.ts";
import { percent_text, t } from "../base/text.ts";
import { icon } from "../base/icon.ts";
import { line, line_css, line_parts, level } from "../blocks/line.ts";
import { type Config, type Hass, lost, number, value_of } from "../base/ha.ts";
import { memory } from "../base/memory.ts";
import { batteries_of, battery_ids, battery_notes, battery_of, offline_devices } from "../base/problems.ts";

type Levels = Config["battery_levels"];
const color = (p: number, l: Levels) => (p < l.empty ? "bad" : p < l.weak ? "warn" : "good");
const symbol = (p: number, l: Levels) => (p < l.empty ? "battery-alert" : p < l.weak ? "battery-30" : p < 70 ? "battery-60" : "battery");

/** Schwache Batterien, die schwächste oben, die übrigen auf Knopfdruck. */
export class HearthBatteries extends HearthElement {
  static override properties = { config: { attribute: false } };
  declare config: Config;
  protected override watched() { return battery_ids(this.hass, this.config); }
  static override styles = [shared, line_css, css`.all { justify-content: center; color: var(--h-soft); font-size: var(--h-s); }`];
  protected override render() {
    const l = this.config.battery_levels, all = batteries_of(this.hass, this.config), low = all.filter((b) => b.level < l.listed), rest = all.length - low.length;
    return html`<div class="stack">${(memory.all_batteries ? all : low).map((b) => html`<button type="button" class="line" style="--c:var(--h-${color(b.level, l)})" @click=${() => this.open("battery/" + b.id)}>${line_parts({ icon: symbol(b.level, l), name: b.name, extra: level(b.level), value: b.level, unit: "%" })}</button>`)}
      ${all.length ? nothing : html`<p class="none">${t("Keine Batterie trägt das Label „{}“.", this.config.battery_label)}</p>`}
      ${rest ? html`<button type="button" class="line all" @click=${() => { memory.all_batteries = !memory.all_batteries; this.requestUpdate(); }}>${memory.all_batteries ? t("Nur unter {} zeigen", percent_text(l.listed)) : low.length ? t("{} weitere ab {}", rest, percent_text(l.listed)) : t("Alle {} ab {}", rest, percent_text(l.listed))}</button>` : nothing}</div>`;
  }
}
/** Eine Batterie: Stand, Typ, letzter Wechsel, Knopf „gewechselt“. */
export class HearthBattery extends HearthElement {
  static override properties = { entity: {}, config: { attribute: false }, done: { state: true } };
  declare entity: string; declare config: Config; declare done: boolean; private arm = new Arm(this);
  constructor() { super(); this.done = false; }
  protected override watched() { return [this.entity]; }
  static override styles = [shared, line_css, css`
    .big { background: var(--h-card); border-radius: var(--h-r-card); display: grid; gap: 12px; padding: 18px 16px; } .big b { font-weight: 300; font-size: 2.5rem; line-height: 1; } .big .level { inline-size: 100%; block-size: 12px; border-radius: 6px; }
    .swap { min-block-size: 52px; border-radius: var(--h-r-card); background: var(--h-raised); display: flex; align-items: center; justify-content: center; gap: 10px; }
    .swap.armed { background: color-mix(in srgb, var(--h-good) 40%, var(--h-raised)); }
  `];
  protected override render() {
    const h = this.hass, b = battery_of(h.states[this.entity]), n = battery_notes(h, this.entity), device_id = h.entities[this.entity]?.device_id, d = n?.replaced, armed = this.arm.is("swap");
    return html`<div class="stack"><div class="big" style="--c:var(--h-${b === undefined ? "soft" : color(b, this.config.battery_levels)})"><b>${b === undefined ? t("unbekannt") : percent_text(b)}</b>${level(b ?? 0)}</div>
      ${n ? html`${line({ icon: "battery", name: t("Batterie"), value: n.type ?? t("unbekannt") })}${line({ icon: "calendar", name: t("Gewechselt"), value: d ? String(d.getMonth() + 1).padStart(2, "0") + "/" + String(d.getFullYear()).slice(2) : t("unbekannt") })}
        ${this.done ? line({ icon: "check", name: t("Wechsel eingetragen"), color: "good" }) : html`<button type="button" class="swap ${armed ? "armed" : ""}" @click=${() => this.arm.press("swap", true, async () => { this.done = await h.callService("battery_notes", "set_battery_replaced", { device_id }).then(() => true, () => false); })}>${icon(armed ? "lock-open-variant" : "battery-sync")}${armed ? t("Wirklich gewechselt?") : t("Batterie gewechselt")}</button>`}` : nothing}</div>`;
  }
}
/** Erreichbarkeit, Updates und die eingestellten Werte. Mehrere Entitäten in einer Zeile ergeben „33 bis 39 °C“. */
export class HearthSystem extends HearthElement {
  static override properties = { config: { attribute: false } };
  declare config: Config;
  protected override watched() { return this.config.system.flatMap((g) => g.rows.flatMap((r) => [...r.entities, r.note?.entity])).filter((x): x is string => !!x); }
  private news(h: Hass) { return Object.keys(h.states).filter((id) => id.startsWith("update.") && h.states[id].state === "on"); }
  protected override differs(old: Hass, next: Hass) { return super.differs(old, next) || offline_devices(old, this.config).join() !== offline_devices(next, this.config).join() || this.news(old).join() !== this.news(next).join(); }
  static override styles = [shared, line_css];
  protected override render() {
    const h = this.hass, s = h.states, off = offline_devices(h, this.config), news = this.news(h);
    return html`<div class="stack">${off.length ? off.map((name) => line({ icon: "lan-disconnect", name, note: t("nicht erreichbar"), color: "warn" })) : line({ icon: "check", name: t("Alles erreichbar"), color: "good" })}
      ${line({ icon: "update", name: t("Updates"), note: news.slice(0, 3).map((id) => s[id].attributes.title || s[id].attributes.friendly_name || id).join(", ") + (news.length > 3 ? " …" : ""), value: news.length || t("keine") })}
      ${this.config.system.map((g) => html`<h3>${g.title}</h3>${g.rows.map((r) => {
        const v = r.entities.map((id) => value_of(s[id])).filter((x): x is number => x !== undefined).map(Math.round), lo = Math.min(...v), hi = Math.max(...v), note = r.note && !lost(s[r.note.entity]) ? `${r.note.name} ${number(value_of(s[r.note.entity]) ?? 0, 0)} ${s[r.note.entity].attributes.unit_of_measurement ?? ""}` : undefined;
        return line({ icon: r.icon, name: r.name, note, value: v.length ? (lo === hi ? lo : t("{} bis {}", lo, hi)) : "–", unit: v.length ? s[r.entities.find((id) => !lost(s[id]))!].attributes.unit_of_measurement : undefined }); })}`)}</div>`;
  }
}
customElements.define("hearth-batteries", HearthBatteries); customElements.define("hearth-battery", HearthBattery); customElements.define("hearth-system", HearthSystem);
