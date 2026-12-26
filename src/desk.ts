import { css, html, nothing } from "lit";
import { HearthPage } from "./page.ts";
import { card_keys } from "./views/card.ts";
import { close_sidebar, hide_sidebar, show_sidebar } from "./base/shell.ts";
import { MORE_DESK } from "./base/pages.ts";
import { t } from "./base/text.ts";
import type { HearthFind } from "./views/find.ts";
import "./views/find.ts";
import "./views/monitor.ts";
import "./views/printer.ts";
import type { Room } from "./base/ha.ts";

const FULL = 1840, HIGH = 1130, MOST = 1.25;
/**
 * Dieselbe Seite für den Schreibtisch: Leiste links, daneben eine Spalte, rechts Kameras und Räume. Pop-ups kommen neben der Leiste herein.
 * Die Anordnung ist in jeder Breite dieselbe. Auf einem großen Monitor wird alles bis zum 1,25-Fachen größer statt breiter.
 */
export class HearthDesk extends HearthPage {
  private watch = new ResizeObserver(() => this.fit());
  private around?: Element;
  /** Nächster Rahmen mit einer Breite. HA steckt die Karte in Elemente, die leer sind, weil die Seite selbst nichts beiträgt. */
  private frame(): Element | undefined { for (let e: Element | null = this; (e = e.parentElement ?? e.assignedSlot ?? (e.getRootNode() as ShadowRoot).host ?? null); ) if (e.getBoundingClientRect().width) return e; return undefined; }
  override connectedCallback() {
    super.connectedCallback(); window.addEventListener("resize", this.fit); this.fit();
    window.addEventListener("keydown", this.find, true); window.addEventListener("location-changed", close_sidebar); this.addEventListener("hearth-find", this.change as EventListener); this.cover();
  }
  override disconnectedCallback() {
    super.disconnectedCallback(); this.watch.disconnect(); this.around = undefined; window.removeEventListener("resize", this.fit);
    window.removeEventListener("keydown", this.find, true); window.removeEventListener("location-changed", close_sidebar); this.removeEventListener("hearth-find", this.change as EventListener); show_sidebar(this);
  }
  protected override updated() { super.updated(); this.cover(); }
  /** Zum Bearbeiten bleibt HA, wie es ist: im Editor und mit `?disable_km`. Mit der Seitenleiste nimmt HA sonst auch den Stift weg. */
  private cover() { if (this.preview || new URLSearchParams(location.search).has("disable_km")) show_sidebar(this); else if (this.isConnected && this.hass) hide_sidebar(this); }
  /** Strg+P öffnet die Suche, mit Umschalt gleich die Aktionen. Wer die Tastenkürzel in HA abgeschaltet hat, behält das Drucken des Browsers. */
  private find = (e: KeyboardEvent) => {
    if (!(e.ctrlKey || e.metaKey) || e.altKey || e.key.toLowerCase() !== "p" || this.preview || !this.hass?.enableShortcuts) return;
    e.preventDefault(); if (e.repeat) return;
    const show = () => this.renderRoot.querySelector<HearthFind>("hearth-find")?.show(e.shiftKey ? ">" : "");
    if (history.state?.dialog) { window.addEventListener("popstate", () => setTimeout(show), { once: true }); history.back(); } else show();  // ein offener Dialog von HA geht erst zu, sonst bliebe er über der neuen Seite stehen
  };
  /** Liegt genau über dem Platz der Ansicht. Eine angedockte Seitenleiste von Home Assistant bleibt so daneben sichtbar. */
  private fit = () => {
    const next = this.frame(); if (next !== this.around) { this.watch.disconnect(); this.around = next; if (next) this.watch.observe(next); }
    const b = next?.getBoundingClientRect(), width = b?.width || innerWidth, zoom = Math.max(1, Math.min(MOST, width / FULL, innerHeight / HIGH));
    this.style.setProperty("--h-left", (b?.width ? b.left : 0) + "px"); this.style.setProperty("--h-width", width + "px"); this.style.setProperty("--h-zoom", String(zoom));
  };
  static override styles = [...HearthPage.styles, css`
    :host { --h-xs: .8125rem; --h-s: .9375rem; --h-gap: 14px; --h-ring: 400px; inset: 0 auto 0 var(--h-left, 0); inline-size: var(--h-width, 100%); }
    :host([preview]) { inline-size: auto; }
    .all { position: absolute; inset: 0; zoom: var(--h-zoom, 1); overflow: hidden; }
    hearth-rail { position: absolute; z-index: 2; inset: 0 auto 0 0; inline-size: 88px; }
    .frame { inset-inline-start: 88px; max-inline-size: 1752px; margin-inline: auto; }  /* die Leiste steht immer am Rand, der Inhalt mittig im übrigen Platz */
    .home { display: grid; grid-template-columns: clamp(320px, 26%, 470px) minmax(0, 1fr); align-content: start; gap: 24px; padding: 18px 18px 18px 20px; container-type: size; }
    .side, .main { display: flex; flex-direction: column; gap: var(--h-gap); } .side > * { flex: none; } .side > hearth-power { flex: 1 0 auto; } .side hearth-strip { margin: 0; }
    .rooms { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--h-gap); }
    .rooms > hearth-sky { grid-column: 3; min-block-size: 168px; } .flat { min-block-size: 64px; }
    .veil { inset-inline-start: 88px; background: rgb(25 23 20 / .76); }
    .sheet { inset: 0 auto 0 88px; block-size: auto; inline-size: min(740px, 100% - 88px); max-inline-size: none; margin: 0; border-radius: 0; translate: -102% 0; box-shadow: 1px 0 0 var(--h-line); }
    .sheet.fit { block-size: auto; max-block-size: none; } .sheet.broad { inline-size: min(1040px, 100% - 88px); }
  `];
  protected override side() { return html`<hearth-rail data-hass .config=${this.config} .current=${this.shut ? undefined : this.stack[0]}></hearth-rail><hearth-find data-hass .config=${this.config}></hearth-find>`; }
  protected override page_name(page: string) { return page === "more" ? MORE_DESK.name : super.page_name(page); }
  protected override broad(path: string) { return path.startsWith("camera/") || path === "page/printer"; }
  protected override front(open: boolean) {
    const c = this.config, h = this.hass, card = (r: Room, flat = false) => html`<hearth-card class=${flat ? "flat" : ""} data-hass .room=${r} .config=${c}></hearth-card>`;
    const rest = c.rooms.filter((r) => !c.column.includes(r.area)), tall = rest.filter((r) => card_keys(h, r, c).length), flat = rest.filter((r) => !tall.includes(r)), rows = Math.ceil((tall.length + (c.home ? 1 : 0)) / 3);
    return html`<main class="home"><div class="side">
        ${c.calendars.length ? html`<hearth-days data-hass .config=${c}></hearth-days>` : nothing}
        ${c.column.map((area) => { const r = c.rooms.find((x) => x.area === area); return r ? card(r) : nothing; })}
        ${c.energy ? html`<hearth-power data-hass .config=${c}></hearth-power>` : nothing}
        ${c.running.length ? html`<hearth-strip data-hass column .config=${c}></hearth-strip>` : nothing}</div>
      <div class="main">${c.cameras.length ? html`<hearth-cams data-hass wide .config=${c} ?still=${open}></hearth-cams>` : nothing}
        <div class="rooms">${c.home ? html`<hearth-card data-hass .config=${c}></hearth-card>` : nothing}${tall.map((r) => card(r))}
          ${c.weather ? html`<hearth-sky data-hass .config=${c} style="grid-row:${rows + 1} / span 2"></hearth-sky>` : nothing}${flat.map((r) => card(r, true))}</div></div></main>`;
  }
  protected override content(kind: string, ref: string) {
    const c = this.config;
    if (kind === "page" && ref === "week") return html`<hearth-days data-hass full .days=${42} .config=${c}></hearth-days>`;
    if (kind === "page" && ref === "more") return html`<hearth-more data-hass bare .config=${c}></hearth-more>`;
    if (kind === "page" && ref === "printer") return c.printer ? html`<hearth-printer data-hass .config=${c}></hearth-printer>` : html`<p>${t("Für den Drucker fehlt „printer“ in der Einstellung der Karte.")}</p>`;
    if (kind === "camera") return html`<hearth-monitor data-hass .entity=${ref} .config=${c}></hearth-monitor>`;
    return super.content(kind, ref);
  }
}
customElements.define("hearth-desk", HearthDesk);
