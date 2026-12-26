import { css, html, nothing } from "lit";
import { shared } from "../base/style.ts";
import { percent_text, t } from "../base/text.ts";
import { icon, state_icon } from "../base/icon.ts";
import { HearthElement } from "../base/element.ts";
import { key_shown } from "../base/home.ts";
import { type Config, type Hass, color_of, domain, is_active, lost, name_of, number, value_of } from "../base/ha.ts";
import { HearthSwitch } from "./switch.ts";

const key_css = css`
    button { position: relative; inline-size: 100%; block-size: var(--h-key, 74px); display: grid; justify-items: center; align-content: center; gap: 4px; border-radius: var(--h-r-btn); background: var(--h-raised); color: var(--h-soft); font-size: var(--h-xs); line-height: 1.5; transition: scale var(--h-quick) ease-out; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }
    button > :is(ha-icon, ha-state-icon) { --mdc-icon-size: var(--h-key-icon, 30px); } @media (hover: hover) { button:not(:disabled, .armed):hover { background: var(--h-high); } }
    button:active { scale: .95; }
    button:is([aria-pressed="true"], .on) { background: var(--h-high); color: var(--h-ink); }
    :is([aria-pressed="true"], .on, .tint, .armed) > :is(ha-icon, ha-state-icon) { color: var(--c); }
    button.armed { background: color-mix(in srgb, var(--c) 28%, var(--h-raised)); color: var(--h-ink); }
    button:disabled { opacity: .45; }
    .name { display: var(--h-key-name, block); max-inline-size: 100%; padding-inline: 4px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .plan { position: absolute; inset-block-start: 5px; inset-inline-end: 6px; }
    .plan ha-icon { --mdc-icon-size: 14px; color: var(--h-light); }
`;
/** Knopf im Raumkasten. Eine Uhr heißt, dass eine Schaltung geplant ist. */
export class HearthKey extends HearthSwitch {
  static override styles = [shared, key_css];
  protected override render() {
    const h = this.hass, id = this.entity, s = this.state, o = this.option, on = this.on, armed = this.armed, name = o?.verbs?.[on ? 1 : 0] ?? o?.short ?? this.label;
    const color = armed || o?.verbs ? (on ? "bad" : "good") : on && !is_active(h, id, o) ? "ink" : color_of(id, o);  // Steckdose an, Gerät steht: hell statt farbig
    return html`<button type="button" class=${armed ? "armed" : o?.verbs ? "tint" : ""} style="--c:var(--h-${color})" aria-pressed=${on} title=${this.label} aria-label=${armed ? t("{}, zum Bestätigen noch einmal tippen", name) : name} ?disabled=${lost(s)}
        @pointerdown=${this.down} @pointermove=${this.move} @pointerup=${this.up} @pointercancel=${this.up} @contextmenu=${this.menu} @click=${this.press}>
      ${armed ? icon("lock-open-variant") : state_icon(h, s, o?.icon)}<span class="name">${name}</span>${this.plan ? html`<span class="plan">${icon("timer-outline")}</span>` : nothing}</button>`;
  }
}
/** Messwert auf einem Platz im Raumkasten, etwa der Ofen. Antippen zeigt den Verlauf in Home Assistant. */
export class HearthReading extends HearthElement {
  static override properties = { entity: {}, config: { attribute: false } };
  declare entity: string; declare config: Config;
  protected override watched() { return [this.entity]; }
  private more = () => this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId: this.entity }, bubbles: true, composed: true }));
  static override styles = [shared, key_css, css`.name { display: var(--h-key-name, flex); gap: 4px; } .name i { font-style: normal; overflow: hidden; text-overflow: ellipsis; } .name b { flex: none; font-weight: 500; font-variant-numeric: tabular-nums; }`];
  protected override render() {
    const id = this.entity, s = this.hass.states[id], o = this.config.options[id], v = value_of(s), unit = s?.attributes.unit_of_measurement ?? "", name = o?.short ?? name_of(this.hass, id, this.config), degree = /^°[CF]$/.test(unit);
    const text = v === undefined ? (lost(s) ? "–" : s!.state) : unit === "%" ? percent_text(Math.round(v)) : number(v, !degree && Math.abs(v) < 10 ? 1 : 0) + (degree ? "°" : unit && " " + unit), low = v !== undefined && o?.low !== undefined && v < o.low, on = low || (v !== undefined && o?.high !== undefined && v >= o.high);
    return html`<button type="button" class=${on ? "on" : ""} style="--c:var(--h-${low ? "warn" : o?.color ?? "warn"})" aria-label="${name}, ${text}" @click=${this.more}>${state_icon(this.hass, s, o?.icon ?? "gauge")}<span class="name"><i>${name}</i><b>${text}</b></span></button>`;
  }
}
customElements.define("hearth-key", HearthKey); customElements.define("hearth-reading", HearthReading);

/** Welche der Plätze gerade etwas zeigen. Das hängt auch an Tag, Monat und daran, ob HA die Entität schon kennt: Wer Plätze zeichnet, vergleicht es in `differs`. */
export const slots = (h: Hass, c: Config, ids: (string | null | undefined)[]) => ids.map((id) => (id && key_shown(h, id, c.options[id]) ? 1 : 0)).join("");
/** Ein Platz: Messwert, Knopf oder leer. */
export const slot = (h: Hass, c: Config, id?: string | null) => !id || !key_shown(h, id, c.options[id]) ? html`<span></span>` : domain(id) === "sensor" ? html`<hearth-reading data-hass .entity=${id} .config=${c}></hearth-reading>` : html`<hearth-key data-hass .entity=${id} .config=${c}></hearth-key>`;
