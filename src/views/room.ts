import { css, html, nothing } from "lit";
import { HearthElement, Every } from "../base/element.ts";
import { shared } from "../base/style.ts";
import { t } from "../base/text.ts";
import { load_day } from "../base/history.ts";
import { level, line, line_css } from "../blocks/line.ts";
import { type Config, type Room, degrees, group_of, is_damp, is_on, lost, name_of, number, percent, resolve_room, temperature_color, value_of } from "../base/ha.ts";

/** Inhalt des Raum-Pop-ups: Verlauf mit Temperatur und Feuchte, Licht, dann die Geräte und Messwerte nach Gruppen. Baut sich aus dem Bereich. */
export class HearthRoom extends HearthElement {
  static override properties = { room: { attribute: false }, config: { attribute: false }, day: { state: true } };
  declare room: Room; declare config: Config; declare day?: number[] | null;
  private light?: string; private sensors: string[] = [];
  private get area() { return this.hass.areas[this.room.area]; }
  protected override watched() { return [this.area?.temperature_entity_id, this.area?.humidity_entity_id, this.light, ...this.sensors].filter((x): x is string => !!x); }
  constructor() { super(); new Every(this, 5 * 60e3, () => this.load()); }
  private async load() {
    const id = this.area?.temperature_entity_id;
    this.day = id ? await load_day(this.hass, id).then((v) => (v.length ? v : null), () => null) : null;
  }
  static override styles = [shared, line_css, css`
    .values { display: grid; justify-items: end; gap: 8px; font-weight: 300; font-size: var(--h-l); line-height: 1; color: var(--h-soft); font-variant-numeric: tabular-nums; }
    .values b { font-weight: 300; font-size: 2.25rem; }
    .damp { color: var(--h-warn); }
  `];
  protected override render() {
    const h = this.hass, a = this.area; if (!a) return html`<p>${t("Den Bereich „{}“ gibt es in Home Assistant nicht.", this.room.area)}</p>`;
    const { light, devices, sensors } = resolve_room(h, this.room, this.config); this.light = light; this.sensors = sensors;
    const temp = h.states[a.temperature_entity_id ?? ""], f = h.states[a.humidity_entity_id ?? ""], l = light ? h.states[light] : undefined;
    const tone = lost(temp) ? "soft" : temperature_color(temp, this.config);  // Zahl und Kurve in derselben Farbe
    const values = Map.groupBy(sensors, (id) => group_of(id, this.config.options[id]));
    const groups = Map.groupBy(devices, (id) => group_of(id, this.config.options[id]));
    return html`<div class="stack">
      ${a.temperature_entity_id ? html`<hearth-chart style="--c:var(--h-${tone})" .values=${this.day} unit=${temp?.attributes.unit_of_measurement ?? "°C"} .corner=${f ? 72 : 48}><div class="values"><b style="color:var(--h-${tone})">${degrees(temp) || "–"}</b>
        ${f ? html`<span class=${is_damp(this.room, f, this.config) ? "damp" : ""}>${percent(f)}</span>` : nothing}</div></hearth-chart>` : nothing}
      ${light ? html`<hearth-slider tall style="--c:var(--h-light)" icon="ceiling-light" label=${t("Helligkeit, ganz links ist aus")} .value=${is_on(l) ? Math.round((l!.attributes.brightness ?? 255) / 2.55) : 0} ?disabled=${lost(l)}
        @commit=${(e: CustomEvent<number>) => (e.detail ? this.call(light, "light.turn_on", { brightness_pct: e.detail }) : this.call(light, "light.turn_off"))}></hearth-slider>` : nothing}
      ${[...groups].map(([name, ids]) => html`<h3>${name}</h3>${ids.map((id) => html`<hearth-row data-hass .entity=${id} .config=${this.config}></hearth-row>`)}`)}
      ${[...values].map(([name, ids]) => html`<h3>${name}</h3>${ids.map((id) => this.value(id))}`)}
    </div>`;
  }
  /** Zeile mit Messwert, bei Prozent mit Balken. */
  private value(id: string) {
    const s = this.hass.states[id], v = value_of(s), o = this.config.options[id], unit = s?.attributes.unit_of_measurement;
    return line({ icon: o?.icon ?? "gauge", name: name_of(this.hass, id, this.config), note: v === undefined && lost(s) ? t("nicht erreichbar") : undefined, color: v === undefined ? "soft" : o?.low !== undefined && v < o.low ? "warn" : o?.color ?? "cool",
      extra: unit === "%" && v !== undefined ? level(v) : undefined, value: v === undefined ? (lost(s) ? undefined : s!.state) : number(v), unit });
  }
}
customElements.define("hearth-room", HearthRoom);
