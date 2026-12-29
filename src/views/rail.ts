import { css, html, nothing } from "lit";
import { HearthElement } from "../base/element.ts";
import { shared } from "../base/style.ts";
import { t } from "../base/text.ts";
import { icon } from "../base/icon.ts";
import type { Config, Hass } from "../base/ha.ts";
import { Shelf, board_of } from "../base/layout.ts";
import { pending_updates } from "../base/problems.ts";
import { Repairs } from "../base/repairs.ts";

/** Leiste am Desktop. Was darin steht, sagt `layout.bar`. Bleibt bei offenem Pop-up bedienbar: Ein anderer Eintrag wechselt den Inhalt, derselbe schließt. */
export class HearthRail extends HearthElement {
  static override properties = { config: { attribute: false }, current: {} };
  declare config: Config; declare current?: string; private repairs = new Repairs(this); private shelf = new Shelf(); private asked = 0;
  private get items() { return board_of(this.config).places.bar; }
  /** Dieselbe Zahl wie an „Einstellungen“ in der Seitenleiste von HA, die nur Admins sehen. */
  private menu(h: Hass) { return h.user?.is_admin ? pending_updates(h, this.config).length + this.repairs.count : 0; }
  protected override differs(_: Hass, next: Hass) { return this.menu(next) !== this.asked || this.shelf.differs(next, this.config, this.items); }
  static override styles = [shared, css`
    nav { display: flex; flex-direction: column; gap: 4px; block-size: 100%; padding: 18px 6px; border-inline-end: 1px solid var(--h-line); background: var(--h-ground); }
    button { position: relative; min-block-size: 66px; display: grid; place-items: center; align-content: center; gap: 4px; border-radius: var(--h-r-btn); color: var(--h-soft); font-size: var(--h-xs); }
    button:hover { background: var(--h-card); } button[aria-expanded="true"] { background: var(--h-raised); color: var(--h-ink); }
    .menu { min-block-size: 48px; margin-block-end: 6px; }
    .count { inset-block-start: 9px; inset-inline-start: calc(50% + 8px); } .menu .count { inset-block-start: 12px; } .tinted ha-icon { color: var(--c); }
  `];
  protected override render() {
    const n = this.asked = this.menu(this.hass), menu = t("Menü von Home Assistant");
    return html`<nav aria-label=${t("Bereiche")}><button type="button" class="menu" aria-label=${menu + (n ? ", " + n : "")} title=${menu} @click=${() => this.dispatchEvent(new CustomEvent("hass-toggle-menu", { bubbles: true, composed: true }))}>${icon("menu")}${n ? html`<span class="count">${n}</span>` : nothing}</button>${this.shelf.draw(this.hass, this.config, this.items).map((e) => html`<button type="button" class=${e.color ? "tinted" : ""} style=${e.color ? `--c:${e.color}` : ""} aria-haspopup="dialog" aria-expanded=${this.current === e.path} aria-label=${e.short + e.say + (e.n ? ", " + e.n : "")}
      @click=${() => this.dispatchEvent(new CustomEvent("hearth-swap", { detail: e.path, bubbles: true, composed: true }))}>${icon(e.icon)}${e.short}${e.n ? html`<span class="count ${e.alert ? "bad" : ""}">${e.n}</span>` : nothing}</button>`)}</nav>`;
  }
}
customElements.define("hearth-rail", HearthRail);
