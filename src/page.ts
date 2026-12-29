import { css, html, nothing } from "lit";
import { repeat } from "lit/directives/repeat.js";
import { HearthElement } from "./base/element.ts";
import type { Config, Hass } from "./base/ha.ts";
import { type Item, type Place, board_of, is_shown, parts_in, troubles } from "./base/layout.ts";
import { PARTS, has, split } from "./base/parts.ts";
import { shared, tokens } from "./base/style.ts";
import { Supply, prepare } from "./base/supply.ts";
import { draw_grid, draw_part, grid_css, make } from "./blocks/draw.ts";
import { line, line_css } from "./blocks/line.ts";
import type { HearthSheet } from "./views/sheet.ts";
import "./views/sheet.ts";

/** Die Seite: ordnet Teile an, dazu Leiste und ein Pop-up für alles. Was die Teile zeigen, wissen nur sie selbst. */
export class HearthPage extends HearthElement {
  static override properties = { current: { state: true }, preview: { type: Boolean, reflect: true } };
  /** unterste Ebene des offenen Pop-ups */ declare current?: string; /** setzt HA beim Bearbeiten */ declare preview: boolean;
  protected config!: Config; private supply = new Supply(this, () => this.config);
  /** Bedingungen und Meldungen, mit denen zuletzt gezeichnet wurde */ private drawn = "";
  protected get desk() { return false; }
  setConfig(c: Partial<Config>) {
    if (!Array.isArray(c.rooms) || !c.rooms.length) throw new Error("hearth: “rooms” is missing");
    this.config = prepare(c, this.desk); this.supply.speak();
  }
  getCardSize() { return 12; }
  protected get sheet() { return this.renderRoot.querySelector<HearthSheet>("hearth-sheet"); }

  static override styles = [tokens, shared, line_css, grid_css, css`
    :host { position: fixed; inset: 0; z-index: 1; background: var(--h-ground); overflow: hidden; }
    :host([preview]) { position: relative; inset: auto; block-size: 640px; }  /* sonst läge die Seite über dem Editor von HA */
    .frame { position: absolute; inset: 0; display: flex; flex-direction: column; max-inline-size: 480px; margin-inline: auto; }
    .home { flex: 1; overflow-y: auto; scrollbar-width: none; display: flex; flex-direction: column; gap: 8px; padding: max(10px, var(--safe-area-inset-top, env(safe-area-inset-top))) 12px 10px; }
    .frame > hearth-strip { margin: 0 12px 10px; }
    .home::-webkit-scrollbar { display: none; }
    .home > * { flex: none; } .home > hearth-cams:not([wide]) { flex: 1 1 0; }
  `];
  protected override render() {
    return html`<div class="all ${this.current ? "open" : ""}">${this.side()}<div class="frame" ?inert=${!!this.current}>${this.front()}</div><hearth-sheet data-hass ?desk=${this.desk} .config=${this.config} @hearth-sheet=${(e: CustomEvent<string | undefined>) => { this.current = e.detail; }}></hearth-sheet></div>`;
  }
  protected override updated() { super.updated(); this.drawn = this.sign(this.hass); }
  /** Neben allem anderen, am Desktop die Leiste. */
  protected side(): unknown { return nothing; }
  /** Listen der Startseite. */
  protected get starts(): Place[] { return ["home"]; }
  private sign(h: Hass) { const c = this.config, b = board_of(c); return JSON.stringify([troubles(h, c), this.starts.flatMap((p) => b.places[p]).map((i) => i.when === undefined || is_shown(h, c, i))]); }
  protected override differs(_: Hass, next: Hass) { return this.sign(next) !== this.drawn; }
  protected notes() { return troubles(this.hass, this.config).map((name) => line({ icon: "alert-circle-outline", name, color: "warn" })); }

  /** Eine Liste der Startseite. Was im Raster steht, bleibt beisammen, alles andere bekommt die ganze Breite. */
  protected zone(place: Place, columns: number) {
    const h = this.hass, c = this.config, own = new Set(this.starts.flatMap((p) => board_of(c).places[p]).flatMap((i) => [i.path, ...parts_in(i.blocks)])), around = { still: !!this.current, rest: c.rooms.filter((r) => !own.has("room/" + r.area)), ...(columns === 1 ? { columns } : {}) };
    const cell = (i: Item) => { const [name] = split(i.path); return columns === 3 ? !!PARTS[name]?.cell : columns === 2 && ["room", "rooms"].includes(name) && i.size === "flat"; };
    const runs: Item[][] = []; for (const i of board_of(c).places[place]) if (is_shown(h, c, i)) { if (cell(i) && runs.length && cell(runs.at(-1)![0])) runs.at(-1)!.push(i); else runs.push([i]); }
    return repeat(runs, ([i], n) => (cell(i) ? "grid" + runs.slice(0, n).filter(([x]) => cell(x)).length : i.path), (run) => {  // mit Schlüssel: Kommt oben etwas dazu, bauen die Kameras darunter nicht neu
      const [i] = run; return cell(i) ? draw_grid(h, c, run, columns, around) : i.blocks ? make({ tag: "hearth-blocks" }, c, "", { props: { blocks: i.blocks, still: around.still } }) : PARTS[split(i.path)[0]] ? draw_part(h, c, i.path, i.size!, around) : html`<hearth-entry data-hass .item=${i} .config=${c}></hearth-entry>`; });
  }
  protected front(): unknown {
    const c = this.config, pinned = has(c, PARTS.running.needs) && !board_of(c).places.home.some((i) => i.path === "running");  // sonst steht er, wo die Einstellung ihn haben will
    return html`<main class="home">${this.notes()}${this.zone("home", 2)}</main>${pinned ? draw_part(this.hass, c, "running", "flat") : nothing}<hearth-nav data-hass .config=${c} .current=${this.current}></hearth-nav>`;
  }
}
customElements.define("hearth-page", HearthPage);
