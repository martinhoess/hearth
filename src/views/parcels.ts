import { css, html, nothing } from "lit";
import { HearthElement } from "../base/element.ts";
import { shared } from "../base/style.ts";
import { line, line_css } from "../blocks/line.ts";
import { clock, digits_of, t } from "../base/text.ts";
import { type Config, type Parcel, lost, parcels_of } from "../base/ha.ts";

/** Was heute kommt, das nächste zuerst, darüber der Fahrer auf der Karte, solange einer unterwegs ist. */
export class HearthParcels extends HearthElement {
  static override properties = { config: { attribute: false } };
  declare config: Config; private card?: object; private of = "";
  protected override watched() { const p = this.config.parcels!; return [p.list, p.driver].filter((x): x is string => !!x); }
  /** Derselbe Fahrer ergibt dasselbe Objekt, sonst baute die Karte bei jedem Zeichnen neu. */
  private map(driver: string) {
    if (this.card && driver === this.of) return this.card; this.of = driver;
    return (this.card = { type: "map", theme_mode: "dark", hours_to_show: 0, auto_fit: true, fit_zones: true, entities: [{ entity: "zone.home" }, { entity: driver, label_mode: "icon", color: getComputedStyle(this).getPropertyValue("--h-light").trim() }] });
  }
  static override styles = [shared, line_css, css`
    hearth-embed { block-size: min(46vh, 380px); border-radius: var(--h-r-card); overflow: hidden; }
    .now { display: flex; align-items: baseline; gap: 10px; padding: 4px 6px; } .now b { font-weight: 400; font-size: var(--h-l); } .now span { color: var(--h-soft); font-size: var(--h-s); }
    .line { padding-block: 10px; } .line > span { overflow: hidden; } .item { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  `];
  /** „15:45–18:45“. Ein ganzer Tag sagt nichts, dann bleibt es leer. Kennt der Dienst nur einen Zeitpunkt, endet sein Fenster um 23:59. */
  private window(p: Parcel) {
    const [from, to] = [p.planned_from, p.planned_to].map((x) => (x ? new Date(x) : undefined));
    if (!from || !to) return ""; if (to.getHours() === 23 && to.getMinutes() === 59 && from.toDateString() === to.toDateString()) return from.getHours() + from.getMinutes() ? t("ab {}", clock(from)) : "";
    return +to - +from > 12 * 36e5 ? "" : clock(from) + "–" + clock(to);
  }
  private stops(n: number, more?: boolean) { return more ? t("noch über {} Stopps", n) : n === 0 ? t("Du bist der nächste Stopp") : n === 1 ? t("noch 1 Stopp") : t("noch {} Stopps", n); }
  protected override render() {
    const c = this.config.parcels!, list = parcels_of(this.hass, c), driver = this.hass.states[c.driver ?? ""], km = driver?.attributes.distance_km as number | undefined;
    if (lost(this.hass.states[c.list])) return html`<p class="none">${t("Gerade nicht erreichbar")}</p>`;
    if (!list.length) return html`<p class="none">${t("Heute kommt kein Paket.")}</p>`;
    const next = list[0], there = !!c.driver && !lost(driver) && driver!.attributes.latitude !== undefined;
    return html`<div class="stack">${there ? html`<hearth-embed data-hass fill .config=${this.map(c.driver!)}></hearth-embed>` : nothing}
      ${typeof next.stops === "number" ? html`<p class="now"><b>${this.stops(next.stops, next.stops_more)}</b>${there && km !== undefined ? html`<span>${t("{} km entfernt", digits_of(km, { maximumFractionDigits: 1 }))}</span>` : nothing}</p>` : nothing}
      ${list.map((p) => line({ icon: p.status === "out_for_delivery" ? "truck-delivery-outline" : "package-variant-closed", color: p === next && typeof p.stops === "number" ? "light" : undefined,
        name: (p.contents ?? t("Paket")).split("; ").map((x) => html`<span class="item">${x}</span>`), note: [p.carrier, this.window(p)].filter(Boolean).join(" · ") }))}</div>`;
  }
}
customElements.define("hearth-parcels", HearthParcels);
