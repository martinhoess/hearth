import { LitElement, css, html, nothing, svg } from "lit";
import { shared } from "../base/style.ts";
import { t } from "../base/text.ts";
import { line_path } from "../base/chart.ts";
import { number } from "../base/ha.ts";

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
customElements.define("hearth-chart", HearthChart);
