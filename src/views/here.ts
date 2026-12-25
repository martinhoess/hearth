import { css, html } from "lit";
import { repeat } from "lit/directives/repeat.js";
import { HearthElement } from "../base/element.ts";
import { shared } from "../base/style.ts";
import { t } from "../base/text.ts";
import { icon } from "../base/icon.ts";
import { type Config, degrees, domain, percent, resolve_room } from "../base/ha.ts";
import { key_shown } from "../base/home.ts";
import "../blocks/key.ts";

/** Der Raum, in dem man gerade ist: Kopf öffnet ihn, darunter vier feste Plätze. */
export class HearthHere extends HearthElement {
  static override properties = { config: { attribute: false } };
  declare config: Config; private known?: string; private used: string[] = [];
  protected override watched() { return this.used; }
  static override styles = [shared, css`
    section { background: var(--h-card); border-radius: var(--h-r-card); padding: 0 10px 10px; }
    .head { display: flex; align-items: center; gap: 8px; inline-size: 100%; min-block-size: 44px; padding-inline-start: 2px; font-size: var(--h-s); text-align: start; }
    .head ha-icon { --mdc-icon-size: 20px; color: var(--h-soft); }
    .head b { font-weight: 500; }
    .head small { margin-inline-start: auto; color: var(--h-soft); font-size: var(--h-s); font-variant-numeric: tabular-nums; }
    .keys { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 7px; block-size: 74px; }
  `];
  protected override render() {
    const h = this.hass, c = this.config, here = c.here!, now = h.states[here.sensor]?.state;
    if (now === here.away || c.rooms.some((r) => r.area === now)) this.known = now;  // sonst bleibt der letzte Raum stehen
    const at = this.known ?? c.rooms[0].area, away = at === here.away, room = c.rooms.find((r) => r.area === at), a = h.areas[at], temp = h.states[a?.temperature_entity_id ?? ""], f = h.states[a?.humidity_entity_id ?? ""];
    const keys = (here.keys?.[at] ?? (room ? resolve_room(h, room, c).devices : [])).slice(0, 4);
    this.used = [here.sensor, a?.temperature_entity_id, a?.humidity_entity_id, ...keys.flatMap((id) => (id && c.options[id]?.workday ? [id, ...c.options[id].workday!] : []))].filter((x): x is string => !!x);
    return html`<section><button type="button" class="head" ?disabled=${away && !c.map} @click=${() => this.open(away ? "page/map" : "room/" + at)}>${icon(away ? "map-marker" : room?.icon ?? a?.icon ?? "home")}<b>${away ? t("Unterwegs") : a?.name ?? at}</b>
        <small>${away ? "" : [degrees(temp), percent(f)].filter(Boolean).join(" · ")}</small>${icon("chevron-right")}</button>
      <div class="keys">${repeat(keys, (id, i) => id ?? i, (id) => (id && key_shown(h, id, c.options[id]) ? domain(id) === "sensor" ? html`<hearth-reading data-hass .entity=${id} .config=${c}></hearth-reading>` : html`<hearth-key data-hass .entity=${id} .config=${c}></hearth-key>` : html`<span></span>`))}</div></section>`;
  }
}
customElements.define("hearth-here", HearthHere);
