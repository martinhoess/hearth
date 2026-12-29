import { css, html, nothing } from "lit";
import { repeat } from "lit/directives/repeat.js";
import { HearthElement } from "../base/element.ts";
import { shared } from "../base/style.ts";
import { t } from "../base/text.ts";
import { icon } from "../base/icon.ts";
import { line_css, line_parts } from "../blocks/line.ts";
import { type Config, type Hass, all_devices, name_of, parcels_of } from "../base/ha.ts";
import { PAGES } from "../base/pages.ts";
import { memory } from "../base/memory.ts";
import { LOW, WEAK, batteries_of, offline_devices } from "../base/problems.ts";

/** Mehr: Kacheln, Suche, alle freigegebenen Geräte nach Raum, unten der Weg in Home Assistant. */
export class HearthMore extends HearthElement {
  static override properties = { config: { attribute: false }, bare: { type: Boolean } };
  declare config: Config; /** Desktop: Die Leiste zeigt Batterien, System, Karte und Pakete schon */ declare bare: boolean;
  /** Zahl an der Kachel. Batterien zählen schon, wenn sie schwach sind; rot wird die Zahl, sobald eine leer ist. */
  private counts(h: Hass): Record<string, { n: number; bad: boolean }> {
    const weak = batteries_of(h, this.config).filter((b) => b.level < WEAK), gone = offline_devices(h, this.config).length;
    return { batteries: { n: weak.length, bad: weak.some((b) => b.level < LOW) }, system: { n: gone, bad: false }, parcels: { n: parcels_of(h, this.config.parcels).length, bad: false } };
  }
  protected override differs(old: Hass, next: Hass) { return JSON.stringify(this.counts(old)) !== JSON.stringify(this.counts(next)); }
  static override styles = [shared, line_css, css`
    .tiles { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 7px; }
    .tiles.five { grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 5px; }  /* sonst stünde die fünfte allein in einer Zeile */
    .tiles > * { position: relative; display: grid; justify-items: center; align-content: center; gap: 6px; block-size: 80px; border-radius: var(--h-r-card); background: var(--h-card); font-size: var(--h-xs); color: var(--h-ink); text-decoration: none; }
    .tiles ha-icon { --mdc-icon-size: 26px; color: var(--h-soft); }
    .count { inset-block-start: 12px; inset-inline-start: calc(50% + 9px); }
    .count.bad { background: var(--h-bad); }
    input { margin-block: 14px 4px; }
    .menu { margin-block-start: 12px; }
  `];
  protected override render() {
    const h = this.hass, c = this.config, n = this.counts(h), q = memory.query.trim().toLowerCase(), hit = (id: string, room: string) => (name_of(h, id, c) + " " + room).toLowerCase().includes(q);
    const tile = (page: string) => { const name = t(PAGES[page].name); return html`<button type="button" aria-label=${name + (n[page]?.n ? ", " + n[page].n : "")} @click=${() => this.open("page/" + page)}>${icon(PAGES[page].icon)}${name}${n[page]?.n ? html`<span class="count ${n[page].bad ? "bad" : ""}">${n[page].n}</span>` : nothing}</button>`; };
    const groups = all_devices(h, c).map(([room, ids]) => [room, ids.filter((id) => hit(id, room))] as const).filter(([, ids]) => ids.length);
    const five = !this.bare && 2 + +!!c.timers.length + +!!c.map + +!!n.parcels.n + c.apps.length === 5;
    return html`<div class="stack"><div class="tiles ${five ? "five" : ""}">${this.bare ? nothing : html`${c.timers.length ? tile("timers") : nothing}${tile("batteries")}${tile("system")}${c.map ? tile("map") : nothing}${n.parcels.n ? tile("parcels") : nothing}`}
        ${c.apps.map((a) => html`<a href=${a.url} target="_blank" rel="noopener">${icon(a.icon)}${a.name}</a>`)}</div>
      <input class="field" type="search" placeholder=${t("Gerät oder Raum suchen")} aria-label=${t("Suchen")} .value=${memory.query} @input=${(e: InputEvent) => { memory.query = (e.target as HTMLInputElement).value; this.requestUpdate(); }}>
      ${groups.length ? groups.map(([room, ids]) => html`<h3>${room}</h3>${repeat(ids, (id) => id, (id) => html`<hearth-row data-hass .entity=${id} .config=${c}></hearth-row>`)}`) : html`<p class="none">${q ? t("Kein Gerät gefunden.") : t("Kein Gerät trägt das Label „{}“.", c.expose_label)}</p>`}
      <button type="button" class="line menu" @click=${() => this.dispatchEvent(new CustomEvent("hearth-menu", { bubbles: true, composed: true }))}>${line_parts({ icon: "menu", name: t("Menü von Home Assistant") })}</button></div>`;
  }
}
customElements.define("hearth-more", HearthMore);
