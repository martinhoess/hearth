import { css, html, nothing } from "lit";
import { HearthElement, Pending, Swipe } from "../base/element.ts";
import { shared } from "../base/style.ts";
import { t } from "../base/text.ts";
import { icon, state_icon } from "../base/icon.ts";
import { phase_in, phase_text, run_color } from "../base/home.ts";
import { type Config, type Room, color_of, degrees, is_active, is_damp, is_on, lost, percent, resolve_room, temperature_color } from "../base/ha.ts";

/** Raumkachel: Lampe tippen schaltet, wischen dimmt, der Rest öffnet den Raum. Rechts, was gerade an ist. */
export class HearthTile extends HearthElement {
  static override properties = { room: { attribute: false }, config: { attribute: false } };
  declare room: Room; declare config: Config;
  private light?: string; private devices: string[] = [];
  private swipe = new Swipe(); private pending = new Pending(this); private start = 0; private level = 0; private usable = false;
  protected override watched() { const a = this.hass.areas[this.room.area]; return [this.light, a?.temperature_entity_id, a?.humidity_entity_id, ...this.devices, ...this.devices.map((id) => this.config.options[id]?.active), ...this.config.running.flatMap((r) => (r.room === this.room.area ? [r.entity, r.phase] : []))].filter((x): x is string => !!x); }
  static override styles = [shared, css`
    .room { position: relative; block-size: var(--h-row); border-radius: var(--h-r-card); background: var(--h-card); overflow: hidden; display: flex; align-items: center; touch-action: pan-y; user-select: none; -webkit-user-select: none; }
    .fill { position: absolute; inset-block: 0; inset-inline-start: 0; background: color-mix(in srgb, var(--h-lamp) var(--h-fill), transparent); }
    .lamp { position: relative; flex: none; inline-size: 44px; block-size: 44px; margin-inline-start: 6px; border-radius: var(--h-r-btn); background: var(--h-raised); display: grid; place-items: center; color: var(--h-soft); transition: scale var(--h-quick) ease-out; }
    .lamp:active { scale: .95; }
    .lamp[aria-pressed="true"] { color: var(--h-lamp); }
    .lamp:disabled { background: none; opacity: .55; }
    .go { position: relative; flex: 1; block-size: 100%; text-align: start; padding-inline: 9px 6px; display: grid; align-content: center; gap: 3px; line-height: 1.25; }
    .go b { font-weight: 500; font-size: var(--h-s); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .go small { font-size: var(--h-xs); color: var(--h-soft); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-inline-end: calc(var(--n, 0) * 20px); font-variant-numeric: tabular-nums; }  /* nicht unter die Symbole rechts */
    .temp { color: var(--c); }
    .dot { font-style: normal; margin-inline: 2px; }  /* eng, sonst stößt die Zeile auf schmalen Telefonen an die Symbole */
    .damp { color: var(--h-warn); }
    .phase { color: oklch(from var(--c) max(l, var(--h-bright, .77)) c h); }  /* als Text muss es heller sein als das Symbol im Laufbalken */ .phase ha-icon { --mdc-icon-size: 14px; display: inline-block; vertical-align: -2px; margin-inline: 6px 3px; }
    .lit small { color: color-mix(in srgb, var(--h-ink) 90%, transparent); } .lit :is(.temp, .phase) { color: oklch(from var(--c) max(l, var(--h-bright, .88)) c h); } .lit .damp { color: oklch(from var(--h-warn) max(l, var(--h-bright, .88)) c h); }  /* auf dem Balken der Lampe wäre es sonst zu dunkel */
    :host([plain]) { display: flex; } :host([plain]) .room { flex: 1; block-size: auto; min-block-size: 60px; background: none; border-radius: 0; cursor: ew-resize; } :host([plain]) .active { display: none; } :host([plain]) .go small { margin-inline-end: 0; } :host([plain]) .go { gap: 5px; block-size: auto; align-self: stretch; } :host([plain]) .go b { font-size: 1rem; } :host([plain]) .go small { font-size: var(--h-s); display: flex; align-items: baseline; }
    :host([plain]) .phase { margin-inline: auto var(--h-aside, 9px); padding-inline-start: 6px; min-inline-size: 0; overflow: hidden; text-overflow: ellipsis; }  /* am rechten Rand, neben der Temperatur sah sie nach dem Balken der Lampe aus */
    .active { position: absolute; inset-inline-end: 8px; inset-block-end: 9px; inline-size: 37px; display: flex; flex-flow: row-reverse wrap-reverse; gap: 3px; pointer-events: none; }  /* zwei nebeneinander, von unten rechts aufgefüllt, so bleibt oben Platz für den Namen */
    .active.slim { inline-size: 17px; }  /* neben einer Phase untereinander, die braucht den Platz */
    .active :is(ha-icon, ha-state-icon) { --mdc-icon-size: 17px; color: var(--c); } .lit .active :is(ha-icon, ha-state-icon) { color: oklch(from var(--c) max(l, var(--h-bright, .88)) c h); }
  `];
  private down(e: PointerEvent, value: number, usable: boolean) { this.swipe.down(e); this.usable = usable; this.start = value; }
  private move(e: PointerEvent) { const d = this.swipe.move(e); if (d === null) this.pending.clear(); else if (d !== undefined && this.usable) this.pending.drag(this.level = Math.round(Math.max(0, Math.min(100, this.start + d)))); }
  private async up() {
    if (!this.swipe.up() || !this.swipe.moved || !this.usable) return;
    const v = this.level; this.pending.release(v);
    if (!(await (v ? this.call(this.light!, "light.turn_on", { brightness_pct: v }) : this.call(this.light!, "light.turn_off")))) this.pending.clear();
  }
  protected override render() {
    const h = this.hass, a = h.areas[this.room.area]; if (!a) return html`<div class="room"><span class="go"><b>${this.room.area}</b><small>${t("Bereich fehlt in HA")}</small></span></div>`;
    const { light, devices } = resolve_room(h, this.room, this.config); this.light = light; this.devices = devices;
    const l = light ? h.states[light] : undefined, temp = h.states[a.temperature_entity_id ?? ""], f = h.states[a.humidity_entity_id ?? ""], run = phase_in(h, this.config.running, this.room.area), busy = devices.filter((id) => is_active(h, id, this.config.options[id]) && !(run && this.config.options[id]?.active === run.entity)).slice(0, run ? 2 : 4), level = this.pending.show(is_on(l) ? Math.round((l!.attributes.brightness ?? 255) / 2.55) : 0);
    return html`<div class="room ${level > 0 ? "lit" : ""}" @pointerdown=${(e: PointerEvent) => this.down(e, level, !lost(l))} @pointermove=${this.move} @pointerup=${this.up} @pointercancel=${() => { this.swipe.up(); this.pending.clear(); }}>
      <i class="fill" style="inline-size:${level}%"></i>
      <button type="button" class="lamp" aria-pressed=${level > 0} aria-label=${t("Licht {}", a.name)} ?disabled=${lost(l)} @click=${(e: Event) => this.swipe.tapped(e) && this.call(light!, "light.toggle")}>${icon(this.room.icon ?? a.icon ?? "home")}</button>
      <button type="button" class="go" @click=${(e: Event) => this.swipe.tapped(e) && this.open("room/" + this.room.area)}><b>${a.name}</b><small style="--n:${run && busy.length ? 1 : 0}">${lost(temp) ? "–" : html`<span class="temp" style="--c:var(--h-${temperature_color(temp, this.config)})">${degrees(temp)}</span>`}${run ? html`<span class="phase" role="img" aria-label="${run.name}, ${phase_text(h, run)}" style="--c:${run_color(run)}">${icon(run.icon)}${phase_text(h, run)}</span>` : f ? html`<i class="dot">·</i><span class=${is_damp(this.room, f, this.config) ? "damp" : ""}>${percent(f)}</span>` : nothing}</small></button>
      <span class="active ${run ? "slim" : ""}">${busy.map((id) => html`<span style="--c:var(--h-${color_of(id, this.config.options[id])})">${state_icon(h, h.states[id], this.config.options[id]?.icon)}</span>`)}</span>
    </div>`;
  }
}
customElements.define("hearth-tile", HearthTile);
