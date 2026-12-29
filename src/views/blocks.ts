import { css, html, nothing } from "lit";
import { repeat } from "lit/directives/repeat.js";
import { HearthElement } from "../base/element.ts";
import { shared } from "../base/style.ts";
import { line, line_css } from "../blocks/line.ts";
import { type Config, type Hass, lost } from "../base/ha.ts";
import { type Block, type Line, PALETTE, is_shown, value_in } from "../base/layout.ts";
import { distance_text, no_parcels, parcel_lines, stops_text } from "../base/parcels.ts";
import { Templates, answer_of, is_template } from "../base/template.ts";
import { t } from "../base/text.ts";

/** Was hearth selbst weiß, wenn statt eines Templates dieser Name dasteht. */
const OWN: Record<string, { text(h: Hass, c: Config): string; note(h: Hass, c: Config): string; list(h: Hass, c: Config): Line[]; empty(h: Hass, c: Config): string }> = { parcels: { text: stops_text, note: distance_text, list: parcel_lines, empty: no_parcels } };
/** Baustein mit dem, was gerade darin steht. */
interface Ready { at: number; block: Block; text?: string; note?: string; lines?: Line[]; empty?: string; error?: string }

/** Seite aus Bausteinen: Karte, Text, Liste, Geräte und Karten von Home Assistant. */
export class HearthBlocks extends HearthElement {
  static override properties = { blocks: { attribute: false }, config: { attribute: false } };
  declare blocks: Block[]; declare config: Config; private drawn = "";
  constructor() { super(); new Templates(this, () => this.blocks.flatMap((b) => [b.when, b.text, b.note, b.list, b.empty]).filter(is_template), () => { if (this.stale(this.hass)) this.requestUpdate(); }); }
  private stale(h: Hass) { return JSON.stringify(this.ready(h)) !== this.drawn; }
  protected override differs(_: Hass, next: Hass) { return this.stale(next); }
  private text(h: Hass, x: string | undefined, key: "text" | "note" | "empty"): { text: string; error?: string } {
    if (is_template(x)) { const a = answer_of(h, x); return { text: a.value === undefined || a.value === null ? "" : String(a.value), error: a.error }; }
    return { text: x !== undefined && Object.hasOwn(OWN, x) ? OWN[x][key](h, this.config) : x ?? "" };
  }
  private ready(h: Hass): Ready[] {
    return this.blocks.flatMap((block, at): Ready[] => {
      if (!is_shown(h, this.config, block)) return []; const failed = value_in(h, this.config, block.when).error; if (failed) return [{ at, block, error: failed }];
      if (block.map) return block.filter || block.map.some((x) => !lost(h.states[x.entity]) && h.states[x.entity].attributes.latitude !== undefined) ? [{ at, block }] : [];
      if (block.text !== undefined) { const a = this.text(h, block.text, "text"), b = this.text(h, block.note, "note"), error = a.error ?? b.error; return a.text || b.text || error ? [{ at, block, text: a.text, note: b.text, error }] : []; }
      if (block.list !== undefined) {
        const own = OWN[block.list], a = own ? { value: own.list(h, this.config) as unknown } : is_template(block.list) ? answer_of(h, block.list) : { error: "list: " + block.list }; if (a.error === undefined && a.value === undefined) return [];
        const lines = lines_of(a.value), empty = own && block.empty === undefined ? { text: own.empty(h, this.config) } : this.text(h, block.empty, "empty"); return [{ at, block, lines, empty: empty.text, error: a.error ?? (lines ? undefined : "") }];
      }
      return [{ at, block }];
    });
  }
  static override styles = [shared, line_css, css`
    :host { display: flex; flex-direction: column; gap: 8px; } :host > * { flex: none; } hearth-map[filter] { flex: 1 0 auto; }
    .now { display: flex; align-items: baseline; gap: 10px; padding: 4px 6px; } .now b { font-weight: 400; font-size: var(--h-l); } .now span { color: var(--h-soft); font-size: var(--h-s); }
    .line { padding-block: 10px; } .line > span { overflow: hidden; } .item { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  `];
  private piece(r: Ready) {
    const b = r.block; if (r.error !== undefined) return html`<p class="none">${r.error ? t("Fehler im Template: {}", r.error) : t("Das Template ergibt keine Liste.")}</p>`;
    if (b.map) return html`<hearth-map data-hass .trackers=${b.map} .hours=${b.hours} ?filter=${b.filter}></hearth-map>`;
    if (b.text !== undefined) return html`<p class="now">${r.text ? html`<b>${r.text}</b>` : nothing}${r.note ? html`<span>${r.note}</span>` : nothing}</p>`;
    if (r.lines) return r.lines.length ? html`<div class="stack">${r.lines.map((x) => line({ icon: x.icon ?? "circle-small", color: x.color, note: x.note, value: x.value, unit: x.unit, name: [x.name].flat().map((n) => html`<span class="item">${n}</span>`) }))}</div>` : r.empty ? html`<p class="none">${r.empty}</p>` : nothing;
    if (b.devices) return html`<div class="stack">${b.devices.map((id) => html`<hearth-row data-hass .entity=${id} .config=${this.config}></hearth-row>`)}</div>`;
    return html`<hearth-embed data-hass .config=${b.card}></hearth-embed>`;
  }
  protected override render() { const list = this.ready(this.hass); this.drawn = JSON.stringify(list); return html`${repeat(list, (r) => r.at, (r) => this.piece(r))}`; }
}
/** Home Assistant macht aus einer Liste im Template eine echte, aus `to_json` mit `null` darin aber nur Text. */
function lines_of(x: unknown): Line[] | undefined {
  if (typeof x === "string") try { x = x.trim() ? JSON.parse(x) : []; } catch { return undefined; }
  return Array.isArray(x) ? x.map((l) => (l && typeof l === "object" ? { ...l, name: l.name ?? "", icon: l.icon ? String(l.icon) : undefined, color: PALETTE.includes(l.color) ? l.color : undefined, note: l.note ?? undefined, value: l.value ?? undefined } : { name: String(l) })) : undefined;
}
customElements.define("hearth-blocks", HearthBlocks);
