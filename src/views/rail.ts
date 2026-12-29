import { css, html, nothing } from "lit";
import { HearthElement } from "../base/element.ts";
import { shared } from "../base/style.ts";
import { t } from "../base/text.ts";
import { icon } from "../base/icon.ts";
import { type Config, type Hass, parcels_of } from "../base/ha.ts";
import { MORE_DESK, PAGES, type Page } from "../base/pages.ts";
import { LOW, batteries_of, offline_devices, pending_updates } from "../base/problems.ts";
import { Repairs } from "../base/repairs.ts";

/** „3D-Drucker“ wäre für die schmale Leiste zu lang. */
const ITEMS: [string, Page][] = [...["shop", "agent", "map", "parcels"].map((p): [string, Page] => [p, PAGES[p]]), ["printer", { ...PAGES.printer, name: "3D-Druck" }], ["batteries", PAGES.batteries], ["system", PAGES.system], ["more", MORE_DESK]];
/** Leiste am Desktop. „Pakete“ steht nur da, wenn heute eins kommt. Bleibt bei offenem Pop-up bedienbar: Ein anderer Eintrag wechselt den Inhalt, derselbe schließt. */
export class HearthRail extends HearthElement {
  static override properties = { config: { attribute: false }, current: {} };
  declare config: Config; declare current?: string; private repairs = new Repairs(this);
  private counts(h: Hass) { const c = this.config; return { parcels: parcels_of(h, c.parcels).length, shop: +(h.states[c.shopping ?? ""]?.state ?? 0) || 0, batteries: batteries_of(h, c).filter((b) => b.level < LOW).length, system: offline_devices(h, c).length, /** dieselbe Zahl wie an „Einstellungen“ in der Seitenleiste von HA, die nur Admins sehen */ menu: h.user?.is_admin ? pending_updates(h, c).length + this.repairs.count : 0 } as Record<string, number>; }
  protected override differs(old: Hass, next: Hass) { return Object.values(this.counts(old)).join() !== Object.values(this.counts(next)).join(); }
  static override styles = [shared, css`
    nav { display: flex; flex-direction: column; gap: 4px; block-size: 100%; padding: 18px 6px; border-inline-end: 1px solid var(--h-line); background: var(--h-ground); }
    button { position: relative; min-block-size: 66px; display: grid; place-items: center; align-content: center; gap: 4px; border-radius: var(--h-r-btn); color: var(--h-soft); font-size: var(--h-xs); }
    button:hover { background: var(--h-card); } button[aria-expanded="true"] { background: var(--h-raised); color: var(--h-ink); }
    .menu { min-block-size: 48px; margin-block-end: 6px; }
    .count { inset-block-start: 9px; inset-inline-start: calc(50% + 8px); } .menu .count { inset-block-start: 12px; }
  `];
  protected override render() {
    const c = this.config, n = this.counts(this.hass), menu = t("Menü von Home Assistant"), badge = (key: string) => (n[key] ? html`<span class="count">${n[key]}</span>` : nothing);
    return html`<nav aria-label=${t("Bereiche")}><button type="button" class="menu" aria-label=${menu + (n.menu ? ", " + n.menu : "")} title=${menu} @click=${() => this.dispatchEvent(new CustomEvent("hass-toggle-menu", { bubbles: true, composed: true }))}>${icon("menu")}${badge("menu")}</button>${ITEMS.filter(([key, p]) => (!p.there || p.there(c)) && (key !== "parcels" || n.parcels)).map(([page, { name: title, icon: symbol }]) => { const name = t(title); return html`<button type="button" aria-haspopup="dialog" aria-expanded=${this.current === "page/" + page} aria-label=${name + (n[page] ? ", " + n[page] : "")}
      @click=${() => this.dispatchEvent(new CustomEvent("hearth-swap", { detail: "page/" + page, bubbles: true, composed: true }))}>${icon(symbol)}${name}${badge(page)}</button>`; })}</nav>`;
  }
}
customElements.define("hearth-rail", HearthRail);
