import { css, html } from "lit";
import { HearthPage } from "./page.ts";
import { close_sidebar, hide_sidebar, show_sidebar } from "./base/shell.ts";
import type { Place } from "./base/layout.ts";
import type { HearthFind } from "./views/find.ts";
import "./views/find.ts";
import "./views/monitor.ts";
import "./views/printer.ts";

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
    window.addEventListener("keydown", this.find, true); window.addEventListener("location-changed", close_sidebar); this.addEventListener("hearth-find", this.found as EventListener); this.cover();
  }
  override disconnectedCallback() {
    super.disconnectedCallback(); this.watch.disconnect(); this.around = undefined; window.removeEventListener("resize", this.fit);
    window.removeEventListener("keydown", this.find, true); window.removeEventListener("location-changed", close_sidebar); this.removeEventListener("hearth-find", this.found as EventListener); show_sidebar(this);
  }
  protected override updated() { super.updated(); this.cover(); }
  /** Zum Bearbeiten bleibt HA, wie es ist: im Editor und mit `?disable_km`. Mit der Seitenleiste nimmt HA sonst auch den Stift weg. */
  private cover() { if (this.preview || new URLSearchParams(location.search).has("disable_km")) show_sidebar(this); else if (this.isConnected && this.hass) hide_sidebar(this); }
  private found = (e: CustomEvent<string>) => this.sheet?.change(e.detail);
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
    .side, .main { display: flex; flex-direction: column; gap: var(--h-gap); } .side > * { flex: none; } .side > hearth-power { flex: 1 0 auto; } 
  `];
  protected override side() { return html`<hearth-rail data-hass .config=${this.config} .current=${this.current}></hearth-rail><hearth-find data-hass .config=${this.config}></hearth-find>`; }
  protected override get desk() { return true; }
  protected override get starts(): Place[] { return ["column", "main"]; }
  protected override front() { return html`<main class="home"><div class="side">${this.notes()}${this.zone("column", 1)}</div><div class="main">${this.zone("main", 3)}</div></main>`; }
}
customElements.define("hearth-desk", HearthDesk);
