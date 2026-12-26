import { css, html, nothing } from "lit";
import { repeat } from "lit/directives/repeat.js";
import { HearthElement } from "../base/element.ts";
import { shared } from "../base/style.ts";
import { t } from "../base/text.ts";
import { icon } from "../base/icon.ts";
import { type Config, type Hass, type Room, resolve_room } from "../base/ha.ts";
import { slot, slots } from "../blocks/key.ts";

const MOST = 5;
/** Knöpfe einer Karte: eingestellte Plätze oder die ersten Geräte des Raums. */
export const card_keys = (h: HearthElement["hass"], room: Room, c: Config) => (room.keys ?? (h.areas[room.area] ? resolve_room(h, room, c).devices : [])).slice(0, MOST);
/** Raumkarte am Desktop: oben die Kachel des Raums, darunter bis zu fünf Geräte in einer Reihe. Ohne `room` die Karte fürs ganze Haus. */
export class HearthCard extends HearthElement {
  static override properties = { room: { attribute: false }, config: { attribute: false } };
  declare room?: Room; declare config: Config; private ids: (string | null | undefined)[] = []; private drawn = "";
  /** Nur was über den Platz entscheidet. Den Rest zeichnen Kachel und Knöpfe selbst. */
  protected override differs(_: Hass, next: Hass) { return slots(next, this.config, this.ids) !== this.drawn; }
  static override styles = [shared, css`
    :host { container-type: inline-size; } section { position: relative; display: flex; flex-direction: column; justify-content: center; min-block-size: 100%; border-radius: var(--h-r-card); background: var(--h-card); overflow: hidden; --h-key: 62px; --h-key-icon: 24px; }
    .house { display: flex; align-items: center; gap: 10px; block-size: 60px; padding-inline-start: 6px; font-weight: 500; } .house ha-icon { inline-size: 44px; block-size: 44px; padding: 11px; border-radius: var(--h-r-btn); background: var(--h-raised); color: var(--h-soft); }
    .top { --h-key: 48px; --h-key-icon: 20px; position: absolute; inset-inline-end: 8px; inset-block-start: 8px; min-inline-size: 72px; } section:not(:has(.keys)) .top { inset-block: 0; margin-block: auto; block-size: 48px; }
    section:not(:has(.keys)) hearth-tile { flex: 1; }  /* der Balken der Helligkeit füllt die ganze Karte */
    .keys { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 6px; padding: 4px 8px 8px; }
    @container (max-width: 380px) { .keys:not(.many) { grid-template-columns: repeat(3, minmax(0, 1fr)); } .many { --h-key-name: none; } }
  `];
  protected override render() {
    const h = this.hass, c = this.config, r = this.room, keys = r ? card_keys(h, r, c) : c.home!.keys.slice(0, MOST);
    this.ids = [...keys, r?.head]; this.drawn = slots(h, c, this.ids);
    return html`<section>${r ? html`<hearth-tile data-hass plain .room=${r} .config=${c}></hearth-tile>` : html`<div class="house">${icon(c.home!.icon ?? "home")}${c.home!.name ?? t("Haus")}</div>`}
      ${this.drawn.endsWith("1") && r?.head ? html`<div class="top">${slot(h, c, r.head)}</div>` : nothing}
      ${keys.length ? html`<div class="keys ${keys.length > 3 ? "many" : ""}">${repeat(keys, (id, i) => id ?? i, (id) => slot(h, c, id))}</div>` : nothing}</section>`;
  }
}
customElements.define("hearth-card", HearthCard);
