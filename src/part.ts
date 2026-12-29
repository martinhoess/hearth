import { type CSSResult, css, html, nothing } from "lit";
import { HearthElement } from "./base/element.ts";
import type { Config, Hass } from "./base/ha.ts";
import { board_of, troubles } from "./base/layout.ts";
import { type Grid, PARTS, type Size, VIEWS, missing, split } from "./base/parts.ts";
import { source_of } from "./base/source.ts";
import { shared, themed, tokens } from "./base/style.ts";
import { Supply, prepare } from "./base/supply.ts";
import { t, use_language } from "./base/text.ts";
import { draw_part, draw_view, grid_css } from "./blocks/draw.ts";
import { line, line_css } from "./blocks/line.ts";
import { HearthSheet, held } from "./views/sheet.ts";

/** Einstellung der Karte. Alles andere heißt wie auf der Seite von hearth und geht dem aus `from` vor. */
export interface PartConfig extends Partial<Config> { /** „calendar“, „room“ oder „page/week“ */ part: string; /** Bereich für `room` */ area?: string; /** Dashboard, aus dessen hearth-Karte der Rest kommt */ from?: string; size?: Size; /** „hearth“ behält dessen Farben, sonst gelten die des Themas */ look?: "theme" | "hearth" }
const WIDE: Grid = { columns: 12, min_columns: 9 };
/** Farben und Ecken, die das Pop-up von der Karte übernimmt. Ein Theme kann auch nur für eine Ansicht gelten. */
const COLORS = [...new Set([tokens, themed].map((x: CSSResult) => x.cssText).join().match(/--h-[a-z-]+(?=: var\(--hearth-)/g))];

/** Ein Teil von hearth als Karte in einem beliebigen Dashboard. Ein Tipp öffnet dasselbe Pop-up wie auf der Seite. */
export class HearthPart extends HearthElement {
  static override properties = { still: { state: true }, look: { reflect: true }, light: { type: Boolean, reflect: true } };
  /** ein Pop-up liegt darüber */ declare still: boolean; declare look: string; /** Das Thema ist hell. */ declare light: boolean;
  private own!: PartConfig; private config?: Config; private path = ""; private problem?: string; private drawn = "";
  private supply = new Supply(this, () => this.config);
  constructor() { super(); this.still = this.light = false; this.look = "theme"; }
  setConfig(own: PartConfig) {
    const [kind, ref] = split(String(own.part ?? "")), path = kind === "room" ? `room/${own.area ?? ref}` : own.part;
    if (own.rooms !== undefined && !Array.isArray(own.rooms)) throw new Error("hearth: “rooms” must be a list");
    if (!own.part) throw new Error("hearth: “part” is missing"); if (path === "room/") throw new Error("hearth: “area” is missing");
    if (kind === "page" ? !ref : !Object.hasOwn(PARTS, kind) || (ref && kind !== "room")) throw new Error(`hearth: unknown part “${own.part}”`);
    if (kind === "page" && !own.from && !Object.hasOwn(board_of(prepare(own, false)).pages, ref)) throw new Error(`hearth: unknown part “${own.part}”`);
    this.own = own; this.path = path; this.look = own.look === "hearth" ? "hearth" : "theme"; this.problem = undefined;
    if (!own.from) this.config = prepare(own, false); else if (this.hass) void this.load();
    this.supply.speak();
  }
  override connectedCallback() { super.connectedCallback(); document.addEventListener("hearth-popup", this.covered as EventListener); this.addEventListener("hearth-open", this.tapped as EventListener); this.addEventListener("hearth-menu", this.menu); this.addEventListener("keydown", held, true); if (this.problem && this.hass) void this.load(); }
  override disconnectedCallback() { super.disconnectedCallback(); document.removeEventListener("hearth-popup", this.covered as EventListener); this.removeEventListener("hearth-open", this.tapped as EventListener); this.removeEventListener("hearth-menu", this.menu); this.removeEventListener("keydown", held, true); queueMicrotask(() => { if (!this.isConnected && popup?.owner === this) popup.remove(); }); }  // HA hängt Karten beim Sortieren nur um
  private covered = (e: CustomEvent<boolean>) => { this.still = e.detail && (this.entry ? !!this.entry.live : true); };
  private menu = () => this.dispatchEvent(new CustomEvent("hass-toggle-menu", { bubbles: true, composed: true }));
  private tapped = (e: CustomEvent<string>) => { e.stopPropagation(); open_popup(this, this.config!, e.detail); };

  override get hass(): Hass { return super.hass; }
  override set hass(h: Hass) {
    const first = !super.hass; super.hass = h; this.light = h.themes?.darkMode === false;
    if (first && this.own?.from) void this.load(); if (popup?.owner === this) popup.hass = super.hass;
  }
  private async load() {
    const own = this.own; let config: Config | undefined, problem: string | undefined;
    try { const got = await source_of(this.hass, own.from!); if (got) config = prepare({ ...got, ...own }, false); else problem = t("Auf „{}“ ist keine Karte von hearth.", own.from); } catch { problem = t("Das Dashboard „{}“ ist nicht zu lesen.", own.from); }
    if (own !== this.own) return;
    this.problem = problem; if (config) this.config = config; this.supply.speak();
  }

  private get entry() { return PARTS[split(this.path)[0]]; }
  private get grid(): Grid { const g = this.entry?.grid; return g?.[this.own.size ?? "flat"] ?? g?.flat ?? WIDE; }
  getGridOptions() { return this.grid; }
  getCardSize() { return this.grid.rows ?? 4; }
  static getStubConfig(h: Hass) { return { part: "room", area: Object.keys(h.areas).find((a) => h.areas[a].temperature_entity_id) ?? Object.keys(h.areas)[0] ?? "" }; }
  static getConfigForm() {
    const parts = [...Object.entries(PARTS).map(([value, p]) => ({ value, label: t(p.name) })), ...Object.entries(VIEWS).filter(([, v]) => v.phone || !v.desk).map(([k, v]) => ({ value: "page/" + k, label: `${t("Seite")}: ${t(v.name)}` }))], choose = (options: object[], more = {}) => ({ select: { mode: "dropdown", options, ...more } });
    const names: Record<string, () => string> = { part: () => t("Teil"), area: () => t("Raum"), from: () => t("Einstellung von Dashboard"), size: () => t("Größe"), look: () => t("Farben") }, help: Record<string, () => string> = { area: () => t("Nur für das Teil „Raum“."), from: () => t("Räume, Geräte und alles andere kommen von der hearth-Karte dort.") };
    return { schema: [{ name: "part", required: true, selector: choose(parts, { custom_value: true }) }, { name: "area", selector: { area: {} } }, { name: "from", selector: { navigation: {} } }, { name: "size", selector: choose([{ value: "flat", label: t("flach") }, { value: "tall", label: t("hoch") }]) }, { name: "look", selector: choose([{ value: "theme", label: t("wie das Thema") }, { value: "hearth", label: "hearth" }]) }],
      computeLabel: (s: { name: string }, localize?: unknown) => (void localize, names[s.name]?.() ?? s.name), computeHelper: (s: { name: string }) => help[s.name]?.() };
  }

  static override styles = [tokens, themed, shared, line_css, grid_css, css`
    :host { --h-row: 56px; block-size: 100%; }
    .part { display: grid; gap: 8px; block-size: 100%; } .part > :not(.line) { min-block-size: 100%; }
    p { padding: 14px; border-radius: var(--h-r-card); background: var(--h-card); color: var(--h-soft); font-size: var(--h-s); }
  `];
  /** Ein einzelnes Teil betrifft nur `limits`, eine Seite auch die Anordnung und ihre Templates. */
  private notes(h: Hass) { const c = this.config; return !c ? [] : split(this.path)[0] === "page" ? troubles(h, c) : board_of(c).wrong.filter((x) => x.startsWith("limits")).map((x) => t("Unbekannt in {}", x)); }
  protected override differs(_: Hass, next: Hass) { return this.notes(next).join() !== this.drawn; }
  protected override render() {
    const c = this.config, h = this.hass, p = this.entry, notes = this.notes(h); this.drawn = notes.join(); use_language(h);
    if (this.problem) return html`<p>${this.problem}</p>`; if (!c) return nothing;
    const need = p && missing(c, p.needs), page = !p && split(this.path)[1];
    if (page && !board_of(c).pages[page]) return html`<p>${t("Die Seite „{}“ gibt es nicht.", page)}</p>`;
    return html`<div class="part">${notes.map((name) => line({ icon: "alert-circle-outline", name, color: "warn" }))}${need ? html`<p>${t("Für „{}“ fehlt „{}“ in der Einstellung der Karte.", t(p.name), need)}</p>` : p ? draw_part(h, c, this.path, this.own.size ?? "flat", { still: this.still }) : draw_view(c, this.path, { still: this.still })}</div>`;
  }
}
customElements.define("hearth-part", HearthPart);

/**
 * Das Pop-up für einzelne Karten, höchstens eins im Dokument. Es hängt dort, wo HA seine eigenen Dialoge hinhängt: Ein Vorfahr mit `transform` oder `contain`
 * schnitte es sonst ab, und Ereignisse der Teile kommen trotzdem bei HA an. Die Adresse gehört keiner Karte, der Stapel steht deshalb nur im Verlauf.
 */
class HearthPopup extends HearthSheet {
  owner?: HearthPart;
  protected override get scope() { return this; }
  protected override get origin(): HTMLElement { return this.owner ?? this; }
  protected override get mark() { return history.state?.hearth_part; }
  protected override wanted() { return this.mark?.stack ?? []; }
  protected override write(how: "pushState" | "replaceState", stack: string[], depth: number) { history[how]({ ...history.state, hearth_part: { stack, depth } }, ""); }
  override wipe() { if (!this.mark) return; const { hearth_part: _, ...rest } = history.state; history.replaceState(rest, ""); }
  protected override linked() { return false; }
  protected override emptied() { this.remove(); }
  protected override tell(open = !this.shut) { document.dispatchEvent(new CustomEvent("hearth-popup", { detail: open })); }
  override disconnectedCallback() { super.disconnectedCallback(); if (popup === this) popup = undefined; this.tell(false); }
  static override styles = [tokens, ...[HearthSheet.styles].flat(), css`:host { display: block; position: fixed; inset: 0; z-index: 7; overflow: hidden; } :host(:not([open])) { pointer-events: none; }
    @starting-style { :host([open]) .veil { opacity: 0; } :host([open]) .sheet { translate: 0 102%; } }  /* es entsteht erst beim Öffnen */`];
}
customElements.define("hearth-popup", HearthPopup);
let popup: HearthPopup | undefined;
function open_popup(owner: HearthPart, config: Config, path: string) {
  const fresh = !popup, p = (popup ??= document.createElement("hearth-popup") as HearthPopup), look = getComputedStyle(owner);
  for (const x of COLORS) p.style.setProperty(x, look.getPropertyValue(x)); p.style.colorScheme = look.colorScheme;
  p.owner = owner; p.config = config; p.hass = owner.hass;
  if (fresh) { p.wipe(); (document.querySelector("home-assistant")?.shadowRoot ?? document.body).append(p); }  // ein Rest im Verlauf stammt von vor dem Neuladen
  p.push(path);
}
