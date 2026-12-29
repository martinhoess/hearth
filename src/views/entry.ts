import { css, html, nothing } from "lit";
import { HearthElement } from "../base/element.ts";
import { shared } from "../base/style.ts";
import { line_css, line_parts } from "../blocks/line.ts";
import type { Config, Hass } from "../base/ha.ts";
import { type Item, Shelf } from "../base/layout.ts";

/** Eine Seite als Zeile auf der Startseite. */
export class HearthEntry extends HearthElement {
  static override properties = { item: { attribute: false }, config: { attribute: false } };
  declare item: Item; declare config: Config; private shelf = new Shelf();
  protected override differs(_: Hass, next: Hass) { return this.shelf.differs(next, this.config, [this.item]); }
  static override styles = [shared, line_css, css`.count { position: static; }`];
  protected override render() {
    const [e] = this.shelf.draw(this.hass, this.config, [this.item]); if (!e) return nothing;
    return html`<button type="button" class="line" style=${e.color ? `--c:${e.color}` : ""} aria-haspopup="dialog" aria-label=${e.name + e.say + (e.n ? ", " + e.n : "")} @click=${() => this.open(e.path)}>${line_parts({ icon: e.icon, name: e.name, extra: e.n ? html`<i class="count ${e.alert ? "bad" : ""}">${e.n}</i>` : undefined })}</button>`;
  }
}
customElements.define("hearth-entry", HearthEntry);
