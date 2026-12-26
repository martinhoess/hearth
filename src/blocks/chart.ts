import { LitElement, css, html, nothing, svg } from "lit";
import { shared } from "../base/style.ts";
import { t } from "../base/text.ts";
import { line_path, ticks } from "../base/chart.ts";
import { clock, number } from "../base/ha.ts";

/** Verlauf der letzten 24 Stunden über die ganze Breite, immer dieselbe Spanne, deshalb ohne Zeitangabe. Werte oben rechts per Slot. `values` leer = lädt, null = kein Verlauf. */
export class HearthChart extends LitElement {
  static override properties = { values: { attribute: false }, also: { attribute: false }, unit: {}, corner: { type: Number }, zero: { type: Boolean } };
  declare values?: number[] | null; /** zweite Linie, grün */ declare also?: number[] | null; declare unit: string; declare corner: number; declare zero: boolean;
  constructor() { super(); this.unit = ""; this.corner = 0; this.zero = false; }
  static override styles = [shared, css`
    :host { --c: var(--h-heat); position: relative; background: var(--h-card); border-radius: var(--h-r-card); padding: 14px; }
    svg { display: block; inline-size: 100%; block-size: 124px; }
    .axis { display: flex; justify-content: center; color: var(--h-soft); font-size: var(--h-xs); block-size: 17px; }
    .corner { position: absolute; inset-block-start: 14px; inset-inline-end: 14px; }
  `];
  protected override render() {
    const v = this.values, w = v?.length && this.also?.length ? this.also : undefined, top = Math.max(...(v ?? []), ...(w ?? [])), p = v?.length ? line_path(v, 300, 124, this.corner, this.zero, top) : "", q = w ? line_path(w, 300, 124, 0, this.zero, top) : "";
    const line = (d: string, color: string) => svg`<path d="${d}V124H0Z" fill=${color} opacity=".14"/><path d=${d} fill="none" stroke=${color} stroke-width="2" vector-effect="non-scaling-stroke"/>`;
    return html`<svg viewBox="0 0 300 124" preserveAspectRatio="none" role="img" aria-label=${t("Verlauf der letzten 24 Stunden")}>
        ${p ? line(p, "var(--c)") : nothing}${q ? line(q, "var(--h-good)") : nothing}</svg>
      <div class="axis">${v?.length ? html`<span>${this.zero ? t("höchstens {}", number(top, 0)) : t("{} bis {}", number(Math.min(...v)), number(top))} ${this.unit}</span>` : v === undefined ? nothing : html`<span>${t("Kein Verlauf")}</span>`}</div>
      <div class="corner"><slot></slot></div>`;
  }
}
/** Desktop: derselbe Verlauf mit Werten links und Uhrzeiten unten. Füllt die Höhe, die er bekommt. */
export class HearthPlot extends LitElement {
  static override properties = { lines: { attribute: false } };
  /** Farbe und 48 Werte je Linie, `undefined` lädt noch */ declare lines: { color: string; values?: number[] | null }[];
  constructor() { super(); this.lines = []; }
  static override styles = [shared, css`
    :host { display: grid; grid-template-columns: 2.5rem minmax(0, 1fr); grid-template-rows: minmax(110px, 1fr) auto; gap: 8px; padding-block-start: 8px; font-size: var(--h-xs); color: var(--h-soft); }
    div { position: relative; } .scale span { position: absolute; inset-inline-end: 0; translate: 0 -50%; line-height: 1; font-variant-numeric: tabular-nums; }
    i { position: absolute; inset-inline: 0; block-size: 1px; background: var(--h-line); } svg { position: absolute; inset: 0; inline-size: 100%; block-size: 100%; overflow: visible; }
    .hours { grid-column: 2; display: flex; justify-content: space-between; }
  `];
  protected override render() {
    const known = this.lines.flatMap((l) => l.values ?? []); if (!known.length) return html`<div></div><div>${this.lines.some((l) => l.values === undefined) ? nothing : t("Kein Verlauf")}</div>`;
    const marks = ticks(Math.min(0, ...known), Math.max(...known)), lo = marks[0], hi = marks.at(-1)!, y = (v: number) => 100 - ((v - lo) / (hi - lo)) * 100, now = Date.now(), hour = (back: number) => clock(new Date(Math.round((now - back * 36e5) / 36e5) * 36e5));
    return html`<div class="scale">${marks.map((m) => html`<span style="inset-block-start:${y(m)}%">${number(m)}</span>`)}</div>
      <div>${marks.map((m) => html`<i style="inset-block-start:${y(m)}%"></i>`)}<svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label=${t("Verlauf der letzten 24 Stunden")}>${this.lines.map((l) => (l.values?.length ? svg`<path d=${l.values.map((v, i) => `${i ? "L" : "M"}${((i / (l.values!.length - 1)) * 100).toFixed(2)} ${y(v).toFixed(2)}`).join("")} fill="none" stroke="var(--h-${l.color})" stroke-width="2.5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>` : nothing))}</svg></div>
      <div class="hours">${[24, 18, 12, 6].map((b) => html`<span>${hour(b)}</span>`)}<span>${t("jetzt")}</span></div>`;
  }
}
customElements.define("hearth-chart", HearthChart); customElements.define("hearth-plot", HearthPlot);
