import { css, html, nothing } from "lit";
import { HearthElement } from "../base/element.ts";
import { shared } from "../base/style.ts";
import { t } from "../base/text.ts";
import { icon } from "../base/icon.ts";
import type { Config, Hass } from "../base/ha.ts";
import { Shelf, board_of } from "../base/layout.ts";

/** Leiste unten. Was darin steht, sagt `layout.bar`. */
export class HearthNav extends HearthElement {
  static override properties = { config: { attribute: false }, current: {} };
  declare config: Config; declare current?: string; private shelf = new Shelf();
  private get items() { return board_of(this.config).places.bar; }
  /** Der Netzwert ändert sich alle paar Sekunden, zu sehen ist nur sein Vorzeichen. */
  protected override differs(_: Hass, next: Hass) { return this.shelf.differs(next, this.config, this.items); }
  static override styles = [shared, css`
    nav { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); padding: 16px 10px max(16px, calc(var(--safe-area-inset-bottom, env(safe-area-inset-bottom)) - 6px));  /* mittig zwischen Oberkante und Wischleiste */ border-block-start: 1px solid var(--h-line); background: var(--h-bar); }
    button { position: relative; min-block-size: 50px; display: grid; place-items: center; align-content: center; gap: 4px; color: var(--h-soft); font-size: var(--h-xs); border-radius: var(--h-r-btn); }
    button[aria-expanded="true"] { color: var(--h-ink); }
    ha-icon { --mdc-icon-size: 25px; }
    .tinted ha-icon { color: var(--c); }
    .count { inset-block-start: 3px; inset-inline-start: calc(50% + 7px); }
  `];
  protected override render() {
    return html`<nav aria-label=${t("Bereiche")}>${this.shelf.draw(this.hass, this.config, this.items).map((e) => html`<button type="button" class=${e.color ? "tinted" : ""} style=${e.color ? `--c:${e.color}` : ""} aria-haspopup="dialog" aria-expanded=${this.current === e.path} aria-label=${e.short + (e.say || (e.n ? ", " + e.n : ""))} @click=${() => this.open(e.path)}>
        ${icon(e.icon)}${e.short}${e.n ? html`<span class="count ${e.alert ? "bad" : ""}">${e.n}</span>` : nothing}</button>`)}</nav>`;
  }
}
customElements.define("hearth-nav", HearthNav);
