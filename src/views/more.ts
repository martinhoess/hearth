import { css, html, nothing } from "lit";
import { repeat } from "lit/directives/repeat.js";
import { HearthElement } from "../base/element.ts";
import { shared } from "../base/style.ts";
import { t } from "../base/text.ts";
import { icon } from "../base/icon.ts";
import { line_css, line_parts } from "../blocks/line.ts";
import { type Config, type Hass, all_devices, name_of } from "../base/ha.ts";
import { Shelf, board_of } from "../base/layout.ts";
import { memory } from "../base/memory.ts";

/** Mehr: Kacheln laut `layout.more`, Suche, alle freigegebenen Geräte nach Raum, unten der Weg in Home Assistant. */
export class HearthMore extends HearthElement {
  static override properties = { config: { attribute: false } };
  declare config: Config; private shelf = new Shelf();
  private get items() { return board_of(this.config).places.more; }
  protected override differs(_: Hass, next: Hass) { return this.shelf.differs(next, this.config, this.items); }
  static override styles = [shared, line_css, css`
    .tiles { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 7px; }
    .tiles.five { grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 5px; }  /* sonst stünde die fünfte allein in einer Zeile */
    .tiles > * { position: relative; display: grid; justify-items: center; align-content: center; gap: 6px; block-size: 80px; border-radius: var(--h-r-card); background: var(--h-card); font-size: var(--h-xs); color: var(--h-ink); text-decoration: none; }
    .tiles ha-icon { --mdc-icon-size: 26px; color: var(--c, var(--h-soft)); }
    .count { inset-block-start: 12px; inset-inline-start: calc(50% + 9px); }
    input { margin-block: 14px 4px; }
    .menu { margin-block-start: 12px; }
  `];
  protected override render() {
    const h = this.hass, c = this.config, tiles = this.shelf.draw(h, c, this.items), q = memory.query.trim().toLowerCase(), hit = (id: string, room: string) => (name_of(h, id, c) + " " + room).toLowerCase().includes(q);
    const groups = all_devices(h, c).map(([room, ids]) => [room, ids.filter((id) => hit(id, room))] as const).filter(([, ids]) => ids.length);
    return html`<div class="stack"><div class="tiles ${(!c.desk || tiles.length) && tiles.length + c.apps.length === 5 ? "five" : ""}">${tiles.map((e) => html`<button type="button" style=${e.color ? `--c:${e.color}` : ""} aria-label=${e.name + e.say + (e.n ? ", " + e.n : "")} @click=${() => this.open(e.path)}>${icon(e.icon)}${e.name}${e.n ? html`<span class="count ${e.alert ? "bad" : ""}">${e.n}</span>` : nothing}</button>`)}
        ${c.apps.map((a) => html`<a href=${a.url} target="_blank" rel="noopener">${icon(a.icon)}${a.name}</a>`)}</div>
      <input class="field" type="search" placeholder=${t("Gerät oder Raum suchen")} aria-label=${t("Suchen")} .value=${memory.query} @input=${(e: InputEvent) => { memory.query = (e.target as HTMLInputElement).value; this.requestUpdate(); }}>
      ${groups.length ? groups.map(([room, ids]) => html`<h3>${room}</h3>${repeat(ids, (id) => id, (id) => html`<hearth-row data-hass .entity=${id} .config=${c}></hearth-row>`)}`) : html`<p class="none">${q ? t("Kein Gerät gefunden.") : t("Kein Gerät trägt das Label „{}“.", c.expose_label)}</p>`}
      <button type="button" class="line menu" @click=${() => this.dispatchEvent(new CustomEvent("hearth-menu", { bubbles: true, composed: true }))}>${line_parts({ icon: "menu", name: t("Menü von Home Assistant") })}</button></div>`;
  }
}
customElements.define("hearth-more", HearthMore);
