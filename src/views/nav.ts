import { css, html, nothing } from "lit";
import { HearthElement } from "../base/element.ts";
import { shared } from "../base/style.ts";
import { t } from "../base/text.ts";
import { icon } from "../base/icon.ts";
import type { Config, Hass } from "../base/ha.ts";
import { type Flow, flow_of } from "../base/home.ts";
import { problem_count } from "../base/problems.ts";

const ITEMS = [["energy", "Energie", "lightning-bolt"], ["shop", "Einkauf", "cart-outline"], ["agent", "Agent", "creation"], ["more", "Mehr", "dots-horizontal"]] as const;
const SAY: Record<Flow, string> = { bad: ", Netzbezug", good: ", Einspeisung", soft: "" };
/** Leiste unten. Der Blitz ist rot bei Netzbezug und grün bei Einspeisung. */
export class HearthNav extends HearthElement {
  static override properties = { config: { attribute: false }, current: {} };
  declare config: Config; declare current?: string; private flow: Flow = "soft";
  /** Der Netzwert ändert sich alle paar Sekunden, zu sehen ist nur sein Vorzeichen. */
  protected override differs(old: Hass, next: Hass) {
    return flow_of(next.states[this.config.grid ?? ""], this.flow) !== this.flow || problem_count(old, this.config) !== problem_count(next, this.config) || old.states[this.config.shopping ?? ""]?.state !== next.states[this.config.shopping ?? ""]?.state;
  }
  static override styles = [shared, css`
    nav { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); padding: 16px 10px max(16px, calc(var(--safe-area-inset-bottom, env(safe-area-inset-bottom)) - 6px));  /* mittig zwischen Oberkante und Wischleiste */ border-block-start: 1px solid var(--h-line); background: var(--h-bar); }
    button { position: relative; min-block-size: 50px; display: grid; place-items: center; align-content: center; gap: 4px; color: var(--h-soft); font-size: var(--h-xs); border-radius: var(--h-r-btn); }
    button[aria-expanded="true"] { color: var(--h-ink); }
    ha-icon { --mdc-icon-size: 25px; }
    .flash ha-icon { color: var(--c); }
    .count { inset-block-start: 3px; inset-inline-start: calc(50% + 7px); }
  `];
  protected override render() {
    const h = this.hass; this.flow = flow_of(h.states[this.config.grid ?? ""], this.flow);
    return html`<nav aria-label=${t("Bereiche")}>${ITEMS.map(([page, name, symbol]) => {
      const n = page === "more" ? problem_count(h, this.config) : page === "shop" ? +(h.states[this.config.shopping ?? ""]?.state ?? 0) || 0 : 0, energy = page === "energy";
      return html`<button type="button" class=${energy ? "flash" : ""} style=${energy ? `--c:var(--h-${this.flow})` : ""} aria-haspopup="dialog" aria-expanded=${this.current === "page/" + page} aria-label=${t(name) + (energy ? t(SAY[this.flow]) : n ? ", " + n : "")} @click=${() => this.open("page/" + page)}>
        ${icon(symbol)}${t(name)}${n ? html`<span class="count">${n}</span>` : nothing}</button>`; })}</nav>`;
  }
}
customElements.define("hearth-nav", HearthNav);
