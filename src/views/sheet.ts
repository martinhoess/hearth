import { css, html, nothing } from "lit";
import { keyed } from "lit/directives/keyed.js";
import { HearthElement } from "../base/element.ts";
import { type Config, name_of } from "../base/ha.ts";
import { icon } from "../base/icon.ts";
import { board_of } from "../base/layout.ts";
import { forget } from "../base/memory.ts";
import { is_broad, split } from "../base/parts.ts";
import { battery_name } from "../base/problems.ts";
import { next_stack } from "../base/route.ts";
import { shared } from "../base/style.ts";
import { t } from "../base/text.ts";
import { draw_view } from "../blocks/draw.ts";

/** „location-changed“ feuert HA bei seiner eigenen Navigation, etwa der Aktion „navigate“. */
const ROUTE_EVENTS = ["popstate", "hashchange", "location-changed"];

/** Das Pop-up für alles, mit mehreren Ebenen. Auf der Seite von hearth steht es in der Adresse, also geht auch „zurück“ am Gerät. Meldet `hearth-sheet`, wenn es auf- oder zugeht. */
export class HearthSheet extends HearthElement {
  static override properties = { config: { attribute: false }, stack: { state: true }, shut: { state: true }, desk: { type: Boolean, reflect: true }, open_now: { type: Boolean, reflect: true, attribute: "open" } };
  declare config: Config; declare stack: string[]; declare shut: boolean; /** kommt neben der Leiste herein */ declare desk: boolean; declare open_now: boolean;
  private closing = false; private focused?: HTMLElement; /** Wie weit eine Ebene gescrollt war, für „zurück“ */ private scrolled = new Map<string, number>(); private around?: HTMLElement;
  constructor() { super(); this.stack = []; this.shut = true; this.desk = this.open_now = false; }

  /** Karte, in der es steckt. */
  protected get scope(): HTMLElement { return ((this.getRootNode() as ShadowRoot).host as HTMLElement | undefined) ?? this; }
  /** Von hier aus erreicht ein Ereignis den Rahmen von HA. */
  protected get origin(): HTMLElement { return this; }
  /** Nimmt Wünsche aus der ganzen Karte entgegen, in der es steckt. */
  override connectedCallback() {
    super.connectedCallback(); const a = this.around = this.scope;
    for (const e of ROUTE_EVENTS) window.addEventListener(e, this.sync); window.addEventListener("keydown", this.key);
    a.addEventListener("keydown", held, true); a.addEventListener("hearth-open", this.asked as EventListener); a.addEventListener("hearth-swap", this.swap as EventListener); a.addEventListener("hearth-menu", this.menu);
    if (this.config) this.sync();
  }
  override disconnectedCallback() {
    super.disconnectedCallback(); const a = this.around!;
    for (const e of ROUTE_EVENTS) window.removeEventListener(e, this.sync); window.removeEventListener("keydown", this.key);
    a.removeEventListener("keydown", held, true); a.removeEventListener("hearth-open", this.asked as EventListener); a.removeEventListener("hearth-swap", this.swap as EventListener); a.removeEventListener("hearth-menu", this.menu);
  }
  protected override willUpdate(changed: Map<string, unknown>) { if (changed.has("config") && this.isConnected) this.sync(); this.open_now = !this.shut; }

  /** Stapel und Zahl der eigenen Schritte stehen im Verlauf selbst, dann stimmen sie auch nach „vorwärts“ und Neuladen. */
  protected get mark(): { stack: string[]; depth: number } | undefined { return history.state?.hearth; }
  /** Was laut Adresse offen sein soll. */
  protected wanted(): string[] { const fresh = next_stack(this.stack, location.hash, Object.keys(board_of(this.config).pages)), known = this.mark?.stack; return fresh.length && known?.at(-1) === fresh.at(-1) ? known! : fresh; }
  protected write(how: "pushState" | "replaceState", stack: string[], depth: number) { history[how]({ hearth: { stack, depth } }, "", "#" + stack.at(-1)); }
  protected wipe() { history.replaceState(null, "", location.pathname + location.search); }
  protected sync = () => {
    const id = /^#press[/](.+)$/.exec(location.hash)?.[1]; if (id && this.linked(id)) return;
    const stack = this.wanted(); if (this.closing && stack.length) { this.leave(); return; }  // der erste Eintrag war schon ein Pop-up (Adresse direkt geöffnet)
    this.closing = false; if (stack.join() !== (this.shut ? [] : this.stack).join()) this.show(stack);
  };
  /** Verweis von außen, etwa aus einer Live Activity: „#press/button.x“ drückt die Taste sofort. Es gehen nur Tasten, die als `press` im Laufbalken stehen. */
  protected linked(id: string) { history.replaceState(history.state, "", location.pathname + location.search); void this.press_link(id); return true; }
  /** Nach dem Aufwachen fehlt der App oft noch die Verbindung, deshalb mehrere Versuche. */
  private async press_link(id: string) {
    if (!this.config.running.some((r) => r.press === id)) return;
    for (let i = 0; i < 10; i++) try { await this.hass.callWS({ type: "call_service", domain: "button", service: "press", target: { entity_id: id } }); return; } catch { await new Promise((r) => setTimeout(r, 1000)); }
  }
  protected tell() { this.dispatchEvent(new CustomEvent("hearth-sheet", { detail: this.shut ? undefined : this.stack[0] })); }
  private show(stack: string[]) {
    const body = this.renderRoot?.querySelector(".body"), from = this.stack.at(-1), back = !this.shut && stack.length < this.stack.length;
    if (body && from) this.scrolled.set(from, body.scrollTop);
    if (!stack.length) { this.scrolled.clear(); forget(); }
    const top = back ? this.scrolled.get(stack.at(-1)!) ?? 0 : 0;
    if (stack.length) { this.stack = stack; this.shut = false; }
    else if (!this.shut) { this.shut = true; window.setTimeout(() => { if (this.shut) { this.stack = []; this.emptied(); } }, 280); }  // Inhalt erst nach dem Zuschieben entfernen
    this.tell();
    this.updateComplete.then(() => (stack.length ? this.renderRoot.querySelector<HTMLElement>("h2") : this.focused)?.focus({ preventScroll: true }));
    if (stack.length && stack.at(-1) !== from) window.setTimeout(() => { const b = this.renderRoot.querySelector(".body"); if (b && this.stack.at(-1) === stack.at(-1)) b.scrollTop = top; });  // erst wenn auch die Zeilen gezeichnet sind
  }
  /** Zugeschoben und leer. */
  protected emptied() {}
  private asked = (e: CustomEvent<string>) => { e.stopPropagation(); this.push(e.detail); };
  push(path: string) {
    if (this.stack.at(-1) === path && !this.shut) return;
    if (this.shut) this.focused = deep_active();
    const stack = [...(this.shut ? [] : this.stack), path]; this.write("pushState", stack, (this.shut ? 0 : this.mark?.depth ?? 0) + 1); this.show(stack);
  }
  /** Aus der Leiste am Desktop: Ein anderer Eintrag ersetzt den Inhalt, derselbe schließt. */
  private swap = (e: CustomEvent<string>) => { if (!this.shut && this.stack[0] === e.detail) this.close(); else this.change(e.detail); };
  /** Ersetzt ein offenes Pop-up, ohne den Weg zurück zu verlängern. */
  change(path: string) {
    if (this.shut) return this.push(path); if (this.stack.join() === path) return;
    this.write("replaceState", [path], this.mark?.depth ?? 0); this.show([path]);
  }
  private back = () => { if (this.mark?.depth) history.back(); else this.leave(); };
  close = () => { const n = this.mark?.depth; if (n) { this.closing = true; history.go(-n); } else this.leave(); };
  /** Direkt per Adresse geöffnet: Es gibt nichts zum Zurückgehen. */
  private leave() { this.closing = false; this.wipe(); this.show([]); }
  private menu = () => { this.close(); this.origin.dispatchEvent(new CustomEvent("hass-toggle-menu", { bubbles: true, composed: true })); };
  private key = (e: KeyboardEvent) => { if (e.key === "Escape" && !this.shut && !document.fullscreenElement) this.close(); };

  static override styles = [shared, css`
    :host { display: contents; }  /* Lage und Stapelung kommen vom Rahmen der Seite */
    .veil { position: absolute; inset: 0; background: rgb(12 11 9 / .6); opacity: 0; pointer-events: none; transition: opacity var(--h-move) ease-out; }
    .sheet { position: absolute; inset-inline: 0; inset-block-end: 0; block-size: 86%; max-inline-size: 480px; margin-inline: auto; background: var(--h-sheet); border-start-start-radius: 26px; border-start-end-radius: 26px; translate: 0 102%; visibility: hidden; transition: translate var(--h-move) cubic-bezier(.22, 1, .36, 1), visibility 0s var(--h-move); display: flex; flex-direction: column; box-shadow: 0 -1px 0 var(--h-line); }
    .sheet.fit { block-size: auto; max-block-size: 86%; }
    :host([desk]) .veil { inset-inline-start: 88px; background: rgb(25 23 20 / .76); }
    :host([desk]) .sheet { inset: 0 auto 0 88px; block-size: auto; inline-size: min(740px, 100% - 88px); max-inline-size: none; margin: 0; border-radius: 0; translate: -102% 0; box-shadow: 1px 0 0 var(--h-line); }
    :host([desk]) .sheet.fit { max-block-size: none; } :host([desk]) .sheet.broad { inline-size: min(1040px, 100% - 88px); }
    :host([open]) .veil { opacity: 1; pointer-events: auto; }
    :host([open]) .sheet { translate: 0 0; visibility: visible; transition-delay: 0s; }
    header { display: flex; align-items: center; gap: 10px; padding: 18px 12px 8px 20px; flex: none; }
    h2 { font-size: var(--h-l); font-weight: 500; flex: 1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    h2:focus-visible { outline: none; }
    .key { inline-size: 44px; block-size: 44px; border-radius: var(--h-r-btn); display: grid; place-items: center; flex: none; color: var(--h-soft); }
    .back { margin-inline: -14px -8px; color: var(--h-ink); } .back ha-icon { --mdc-icon-size: 30px; }
    .app { display: flex; align-items: center; gap: 7px; min-block-size: 40px; padding-inline: 12px; border-radius: var(--h-r-btn); background: var(--h-card); color: var(--h-soft); font-size: var(--h-s); text-decoration: none; } .app ha-icon { --mdc-icon-size: 16px; }
    .body { flex: 1; display: flex; flex-direction: column; overflow-y: auto; overscroll-behavior: contain; scrollbar-width: none; padding: 4px 14px max(34px, calc(var(--safe-area-inset-bottom, env(safe-area-inset-bottom)) + 8px)); }
    .body > * { flex: 1 0 auto; }  /* füllt das Pop-up, damit eine Eingabe unten steht */
    .body::-webkit-scrollbar { display: none; }
  `];
  private heading(path: string) {
    const h = this.hass, c = this.config, [kind, ref] = split(path);
    return kind === "room" ? h.areas[ref]?.name ?? ref : kind === "page" ? t(board_of(c).pages[ref]?.name ?? ref) : kind === "battery" ? battery_name(h, ref) : kind === "camera" ? t("Kameras") : name_of(h, ref, c);
  }
  protected override render() {
    const path = this.stack.at(-1), link = path && this.config.links[path.replace(/^page\//, "")];
    return html`<div class="veil" @click=${this.close}></div>
      <section class="sheet ${path?.startsWith("device/") ? "fit" : ""} ${path && is_broad(path) ? "broad" : ""}" role="dialog" aria-modal="true" aria-labelledby="title">${path ? html`<header>${this.stack.length > 1 ? html`<button type="button" class="key back" aria-label=${t("Zurück")} @click=${this.back}>${icon("chevron-left")}</button>` : nothing}
        <h2 id="title" tabindex="-1">${this.heading(path)}</h2>
        ${link ? html`<a class="app" href=${link.url} target="_blank" rel="noopener">${icon(link.icon)}${link.name}</a>` : nothing}
        <button type="button" class="key" aria-label=${t("Schließen")} @click=${this.close}>${icon("close")}</button></header>
      <div class="body">${keyed(path, draw_view(this.config, path))}</div>` : nothing}</section>`;
  }
}
/** Gehaltenes Enter tippt sonst immer weiter und wäre damit sein eigener zweiter Tipp. */
export const held = (e: KeyboardEvent) => { if (e.repeat && e.key === "Enter") e.preventDefault(); };
/** Das wirklich angetippte Element, auch hinter mehreren Shadow DOMs. */
function deep_active(): HTMLElement | undefined {
  let a = document.activeElement; while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement;
  return (a as HTMLElement) ?? undefined;
}
customElements.define("hearth-sheet", HearthSheet);
