import { css, html, nothing } from "lit";
import { repeat } from "lit/directives/repeat.js";
import { HearthElement } from "../base/element.ts";
import { shared } from "../base/style.ts";
import { t } from "../base/text.ts";
import { icon } from "../base/icon.ts";
import { type Config, type Room, domain, resolve_room } from "../base/ha.ts";
import { key_shown } from "../base/home.ts";
import "../blocks/key.ts";

const MOST = 5;
/** Knöpfe einer Karte: eingestellte Plätze oder die ersten Geräte des Raums. */
export const card_keys = (h: HearthElement["hass"], room: Room, c: Config) => (room.keys ?? (h.areas[room.area] ? resolve_room(h, room, c).devices : [])).slice(0, MOST);
/** Raumkarte am Desktop: oben die Kachel des Raums, darunter bis zu fünf Geräte in einer Reihe. Ohne `room` die Karte fürs ganze Haus. */
export class HearthCard extends HearthElement {
  static override properties = { room: { attribute: false }, config: { attribute: false } };
  declare room?: Room; declare config: Config; private used: string[] = [];
  /** Nur was über den Platz entscheidet. Den Rest zeichnen Kachel und Knöpfe selbst. */
  protected override watched() { return this.used; }
  static override styles = [shared, css`
    :host { container-type: inline-size; } section { position: relative; display: flex; flex-direction: column; justify-content: center; min-block-size: 100%; border-radius: var(--h-r-card); background: var(--h-card); overflow: hidden; --h-key: 62px; --h-key-icon: 24px; }
    .house { display: flex; align-items: center; gap: 10px; block-size: 60px; padding-inline-start: 6px; font-weight: 500; } .house ha-icon { inline-size: 44px; block-size: 44px; padding: 11px; border-radius: var(--h-r-btn); background: var(--h-raised); color: var(--h-soft); }
    .top { --h-key: 48px; --h-key-icon: 20px; position: absolute; inset-inline-end: 8px; inset-block-start: 8px; min-inline-size: 72px; } section:not(:has(.keys)) .top { inset-block: 0; margin-block: auto; block-size: 48px; }
    section:not(:has(.keys)) hearth-tile { flex: 1; }  /* der Balken der Helligkeit füllt die ganze Karte */
    .keys { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 6px; padding: 4px 8px 8px; }
    @container (max-width: 380px) { .keys:not(.many) { grid-template-columns: repeat(3, minmax(0, 1fr)); } .many { --h-key-name: none; } }
  `];
  private key(id: string) { return domain(id) === "sensor" ? html`<hearth-reading data-hass .entity=${id} .config=${this.config}></hearth-reading>` : html`<hearth-key data-hass .entity=${id} .config=${this.config}></hearth-key>`; }
  protected override render() {
    const h = this.hass, c = this.config, r = this.room, keys = r ? card_keys(h, r, c) : c.home!.keys.slice(0, MOST), shows = (id: string) => key_shown(h, id, c.options[id]);
    this.used = [...keys, r?.head].flatMap((id) => (id && c.options[id]?.workday ? [id, ...c.options[id].workday!] : []));
    return html`<section>${r ? html`<hearth-tile data-hass plain .room=${r} .config=${c}></hearth-tile>` : html`<div class="house">${icon(c.home!.icon ?? "home")}${c.home!.name ?? t("Haus")}</div>`}
      ${r?.head && shows(r.head) ? html`<div class="top">${this.key(r.head)}</div>` : nothing}
      ${keys.length ? html`<div class="keys ${keys.length > 3 ? "many" : ""}">${repeat(keys, (id, i) => id ?? i, (id) => (id && shows(id) ? this.key(id) : html`<span></span>`))}</div>` : nothing}</section>`;
  }
}
customElements.define("hearth-card", HearthCard);
