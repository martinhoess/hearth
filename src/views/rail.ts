import { css, html, nothing } from "lit";
import { HearthElement } from "../base/element.ts";
import { shared } from "../base/style.ts";
import { t } from "../base/text.ts";
import { icon } from "../base/icon.ts";
import type { Config, Hass } from "../base/ha.ts";
import { LOW, batteries_of, offline_devices } from "../base/problems.ts";

/** Leiste am Desktop. Bleibt bei offenem Pop-up bedienbar: Ein anderer Eintrag wechselt den Inhalt, derselbe schließt. */
export class HearthRail extends HearthElement {
  static override properties = { config: { attribute: false }, current: {} };
  declare config: Config; declare current?: string;
  private counts(h: Hass) { const c = this.config; return { shop: +(h.states[c.shopping ?? ""]?.state ?? 0) || 0, batteries: batteries_of(h, c).filter((b) => b.level < LOW).length, system: offline_devices(h, c).length } as Record<string, number>; }
  protected override differs(old: Hass, next: Hass) { return Object.values(this.counts(old)).join() !== Object.values(this.counts(next)).join(); }
  static override styles = [shared, css`
    nav { display: flex; flex-direction: column; gap: 4px; block-size: 100%; padding: 18px 6px; border-inline-end: 1px solid var(--h-line); background: var(--h-ground); }
    button { position: relative; min-block-size: 66px; display: grid; place-items: center; align-content: center; gap: 4px; border-radius: var(--h-r-btn); color: var(--h-soft); font-size: var(--h-xs); }
    button:hover { background: var(--h-card); } button[aria-expanded="true"] { background: var(--h-raised); color: var(--h-ink); }
    .menu { min-block-size: 48px; margin-block-end: 6px; }
    .count { inset-block-start: 9px; inset-inline-start: calc(50% + 8px); }
  `];
  protected override render() {
    const c = this.config, n = this.counts(this.hass), items: [string, string, string, unknown][] = [["shop", t("Einkauf"), "cart-outline", c.shopping], ["agent", t("Agent"), "creation", c.agent], ["map", t("Karte"), "map-outline", c.map], ["printer", t("3D-Druck"), "printer-3d", c.printer], ["batteries", t("Batterien"), "battery-60", true], ["system", t("System"), "server", true], ["more", t("Geräte"), "view-grid-outline", true]];
    return html`<nav aria-label=${t("Bereiche")}><button type="button" class="menu" aria-label=${t("Menü von Home Assistant")} title=${t("Menü von Home Assistant")} @click=${() => this.dispatchEvent(new CustomEvent("hass-toggle-menu", { bubbles: true, composed: true }))}>${icon("menu")}</button>${items.filter((i) => i[3]).map(([page, name, symbol]) => html`<button type="button" aria-haspopup="dialog" aria-expanded=${this.current === "page/" + page} aria-label=${name + (n[page] ? ", " + n[page] : "")}
      @click=${() => this.dispatchEvent(new CustomEvent("hearth-swap", { detail: "page/" + page, bubbles: true, composed: true }))}>${icon(symbol)}${name}${n[page] ? html`<span class="count">${n[page]}</span>` : nothing}</button>`)}</nav>`;
  }
}
customElements.define("hearth-rail", HearthRail);
