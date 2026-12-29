import { css, html, nothing } from "lit";
import { keyed } from "lit/directives/keyed.js";
import { repeat } from "lit/directives/repeat.js";
import { HearthElement } from "./base/element.ts";
import { load_font, shared, tokens } from "./base/style.ts";
import { icon } from "./base/icon.ts";
import { fix_language, t, use_language } from "./base/text.ts";
import { next_stack } from "./base/route.ts";
import { type Config, type Hass, type Room, DEFAULTS, load_timers, name_of, timers_ready } from "./base/ha.ts";
import { type Item, board_of, is_shown, troubles } from "./base/layout.ts";
import { Templates } from "./base/template.ts";
import { line, line_css } from "./blocks/line.ts";
import { battery_name } from "./base/problems.ts";
import { forget } from "./base/memory.ts";

/** „location-changed“ feuert HA bei seiner eigenen Navigation, etwa der Aktion „navigate“. */
const ROUTE_EVENTS = ["popstate", "hashchange", "location-changed"];

/** Die Seite: Startseite, Leiste und ein Pop-up für alles. Das Pop-up steht in der Adresse, also geht auch „zurück“ am Gerät. */
export class HearthPage extends HearthElement {
  static override properties = { stack: { state: true }, shut: { state: true }, preview: { type: Boolean, reflect: true } };
  declare stack: string[]; declare shut: boolean; /** setzt HA beim Bearbeiten */ declare preview: boolean;
  protected config!: Config; private closing = false; private focused?: HTMLElement; /** Wie weit eine Ebene gescrollt war, für „zurück“ */ private scrolled = new Map<string, number>();
  /** Bedingungen und Meldungen, mit denen zuletzt gezeichnet wurde */ private drawn = "";
  constructor() { super(); this.stack = []; this.shut = true; new Templates(this, () => board_of(this.config).templates, () => { this.hass = { ...this.hass }; }); }
  protected get desk() { return false; }
  setConfig(c: Partial<Config>) {
    if (!Array.isArray(c.rooms) || !c.rooms.length) throw new Error("hearth: “rooms” is missing");
    this.config = { ...DEFAULTS, ...c, desk: this.desk, battery_levels: { ...DEFAULTS.battery_levels, ...c.battery_levels }, timers: [c.timers ?? []].flat(), ...(c.energy ? { energy: { ...{ now: [], chart: [], sums: [] }, ...c.energy } } : {}), rooms: c.rooms.map((r: Room | string) => (typeof r === "string" ? { area: r } : r)) };
    this.speak(); if (this.isConnected) this.sync();
  }
  /** Die Sprache gilt für alle Karten. HA hebt Ansichten auf und hängt sie wieder ein, dann zählt wieder die eigene Einstellung. */
  private speak() { fix_language(this.config?.language); if (this.hass) use_language(this.hass); this.requestUpdate(); }
  getCardSize() { return 12; }
  private get device() { const p = this.stack.at(-1); return p?.startsWith("device/") ? p.slice(7) : undefined; }

  override connectedCallback() {
    super.connectedCallback(); load_font(); this.speak();
    for (const e of ROUTE_EVENTS) window.addEventListener(e, this.sync);
    window.addEventListener("keydown", this.key);
    this.addEventListener("keydown", this.held, true); this.addEventListener("hearth-open", this.push as EventListener); this.addEventListener("hearth-swap", this.swap as EventListener); this.addEventListener("hearth-menu", this.menu);
    this.sync();
  }
  override disconnectedCallback() {
    super.disconnectedCallback();
    for (const e of ROUTE_EVENTS) window.removeEventListener(e, this.sync);
    window.removeEventListener("keydown", this.key);
    this.removeEventListener("keydown", this.held, true); this.removeEventListener("hearth-open", this.push as EventListener); this.removeEventListener("hearth-swap", this.swap as EventListener); this.removeEventListener("hearth-menu", this.menu);
  }
  /** Stapel und Zahl der eigenen Schritte stehen im Verlauf selbst, dann stimmen sie auch nach „vorwärts“ und Neuladen. */
  private get mark(): { stack: string[]; depth: number } | undefined { return history.state?.hearth; }
  private sync = () => {
    const id = /^#press[/](.+)$/.exec(location.hash)?.[1]; if (id) { history.replaceState(history.state, "", location.pathname + location.search); void this.press_link(id); return; }
    const fresh = next_stack(this.stack, location.hash, Object.keys(board_of(this.config).pages)), known = this.mark?.stack, stack = fresh.length && known?.at(-1) === fresh.at(-1) ? known! : fresh;
    if (this.closing && stack.length) { this.leave(); return; }  // der erste Eintrag war schon ein Pop-up (Adresse direkt geöffnet)
    this.closing = false;
    if (stack.join() !== (this.shut ? [] : this.stack).join()) this.show(stack);
  };
  /** Verweis von außen, etwa aus einer Live Activity: „#press/button.x“ drückt die Taste sofort. Es gehen nur Tasten, die als `press` im Laufbalken stehen. Nach dem Aufwachen fehlt der App oft noch die Verbindung, deshalb mehrere Versuche. */
  private async press_link(id: string) {
    if (!this.config.running.some((r) => r.press === id)) return;
    for (let i = 0; i < 10; i++) try { await this.hass.callWS({ type: "call_service", domain: "button", service: "press", target: { entity_id: id } }); return; } catch { await new Promise((r) => setTimeout(r, 1000)); }
  }
  private show(stack: string[]) {
    const body = this.renderRoot.querySelector(".body"), from = this.stack.at(-1), back = !this.shut && stack.length < this.stack.length;
    if (body && from) this.scrolled.set(from, body.scrollTop);
    if (!stack.length) { this.scrolled.clear(); forget(); }
    const top = back ? this.scrolled.get(stack.at(-1)!) ?? 0 : 0;
    if (stack.length) { this.stack = stack; this.shut = false; }
    else if (!this.shut) { this.shut = true; window.setTimeout(() => { if (this.shut) this.stack = []; }, 280); }  // Inhalt erst nach dem Zuschieben entfernen
    this.updateComplete.then(() => (stack.length ? this.renderRoot.querySelector<HTMLElement>("h2") : this.focused)?.focus({ preventScroll: true }));
    if (stack.length && stack.at(-1) !== from) window.setTimeout(() => { const b = this.renderRoot.querySelector(".body"); if (b && this.stack.at(-1) === stack.at(-1)) b.scrollTop = top; });  // erst wenn auch die Zeilen gezeichnet sind
  }
  private push = (e: CustomEvent<string>) => {
    if (this.stack.at(-1) === e.detail && !this.shut) return;
    if (this.shut) this.focused = deep_active();
    const stack = [...(this.shut ? [] : this.stack), e.detail];
    history.pushState({ hearth: { stack, depth: (this.shut ? 0 : this.mark?.depth ?? 0) + 1 } }, "", "#" + e.detail);
    this.show(stack);
  };
  /** Aus der Leiste am Desktop: Ein anderer Eintrag ersetzt den Inhalt, derselbe schließt. */
  private swap = (e: CustomEvent<string>) => { if (!this.shut && this.stack[0] === e.detail) this.close(); else this.change(e); };
  /** Ersetzt ein offenes Pop-up, ohne den Weg zurück zu verlängern. */
  protected change = (e: CustomEvent<string>) => {
    if (this.shut) return this.push(e); if (this.stack.join() === e.detail) return;
    history.replaceState({ hearth: { stack: [e.detail], depth: this.mark?.depth ?? 0 } }, "", "#" + e.detail); this.show([e.detail]);
  };
  private back = () => { if (this.mark?.depth) history.back(); else this.leave(); };
  private close = () => { const n = this.mark?.depth; if (n) { this.closing = true; history.go(-n); } else this.leave(); };
  /** Direkt per Adresse geöffnet: Es gibt nichts zum Zurückgehen. */
  private leave() { this.closing = false; history.replaceState(null, "", location.pathname + location.search); this.show([]); }
  private menu = () => { this.close(); this.dispatchEvent(new CustomEvent("hass-toggle-menu", { bubbles: true, composed: true })); };
  /** Gehaltenes Enter tippt sonst immer weiter und wäre damit sein eigener zweiter Tipp. */
  private held = (e: KeyboardEvent) => { if (e.repeat && e.key === "Enter") e.preventDefault(); };
  private key = (e: KeyboardEvent) => { if (e.key === "Escape" && !this.shut && !document.fullscreenElement) this.close(); };

  private known?: unknown; private again?: number;
  /** Beim Start von HA kommen die Einträge von run_timer nach und nach: fünf Minuten lang nachfragen, bis alle da sind. */
  private async ask_timers(left = 10) {
    clearTimeout(this.again); const changed = await load_timers(this.hass); if (left && !timers_ready(this.hass)) { clearTimeout(this.again); this.again = window.setTimeout(() => void this.ask_timers(left - 1), 30e3); }
    if (changed) this.hass = { ...this.hass, entities: { ...this.hass.entities } };
  }
  /** Wem ein Timer gehört, weiß nur run_timer. Gefragt wird, wenn sich die Entitäten ändern, auch nach einem Neustart. Eine neue Antwort geht einmal an alle Teile. */
  protected override updated() {
    super.updated(); const h = this.hass; this.drawn = this.sign(h); if (!h || h.entities === this.known) return; this.known = h.entities;
    void this.ask_timers();
  }
  static override styles = [tokens, shared, line_css, css`
    :host { position: fixed; inset: 0; z-index: 1; background: var(--h-ground); overflow: hidden; }
    :host([preview]) { position: relative; inset: auto; block-size: 640px; }  /* sonst läge die Seite über dem Editor von HA */
    .frame { position: absolute; inset: 0; display: flex; flex-direction: column; max-inline-size: 480px; margin-inline: auto; }
    .home { flex: 1; overflow-y: auto; scrollbar-width: none; display: flex; flex-direction: column; gap: 8px; padding: max(10px, var(--safe-area-inset-top, env(safe-area-inset-top))) 12px 10px; }
    hearth-strip { margin: 0 12px 10px; }
    .home::-webkit-scrollbar { display: none; }
    .home > * { flex: none; } .home > hearth-cams { flex: 1 1 0; }
    .rooms { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
    .veil { position: absolute; inset: 0; background: rgb(12 11 9 / .6); opacity: 0; pointer-events: none; transition: opacity var(--h-move) ease-out; }
    .sheet { position: absolute; inset-inline: 0; inset-block-end: 0; block-size: 86%; max-inline-size: 480px; margin-inline: auto; background: var(--h-sheet); border-start-start-radius: 26px; border-start-end-radius: 26px; translate: 0 102%; visibility: hidden; transition: translate var(--h-move) cubic-bezier(.22, 1, .36, 1), visibility 0s var(--h-move); display: flex; flex-direction: column; box-shadow: 0 -1px 0 var(--h-line); }
    .sheet.fit { block-size: auto; max-block-size: 86%; }
    .open .veil { opacity: 1; pointer-events: auto; }
    .open .sheet { translate: 0 0; visibility: visible; transition-delay: 0s; }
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
  protected override render() {
    const open = !this.shut;
    return html`<div class="all ${open ? "open" : ""}">${this.side()}
      <div class="frame" ?inert=${open}>${this.front(open)}</div>
      <div class="veil" @click=${this.close}></div>
      <section class="sheet ${this.device ? "fit" : ""} ${this.stack.length && this.broad(this.stack.at(-1)!) ? "broad" : ""}" role="dialog" aria-modal="true" aria-labelledby="title">${this.stack.length ? this.sheet(this.stack.at(-1)!) : nothing}</section>
    </div>`;
  }
  /** Am Desktop: Leiste neben allem, breite Seiten, eigene Startseite. */
  protected side(): unknown { return nothing; }
  /** Teile der Startseite, die gerade dastehen. */
  protected parts(place: "home" | "column" | "main") { return board_of(this.config).places[place].filter((i) => is_shown(this.hass, this.config, i)); }
  protected get starts(): ("home" | "column" | "main")[] { return ["home"]; }
  private sign(h: Hass) { const c = this.config, b = board_of(c); return JSON.stringify([troubles(h, c), this.starts.flatMap((p) => b.places[p]).map((i) => i.when === undefined || is_shown(h, c, i))]); }
  protected override differs(_: Hass, next: Hass) { return this.sign(next) !== this.drawn; }
  /** Räume, die nicht schon einzeln auf der Startseite stehen. */
  protected get others() { const own = new Set(this.starts.flatMap((p) => board_of(this.config).places[p]).map((i) => i.path)); return this.config.rooms.filter((r) => !own.has("room/" + r.area)); }
  protected notes() { return troubles(this.hass, this.config).map((name) => line({ icon: "alert-circle-outline", name, color: "warn" })); }
  /** Was nebeneinander im Raster steht, bleibt beisammen, alles andere bekommt die ganze Breite. */
  protected flow(list: Item[], in_grid: (path: string) => boolean, grid: (items: Item[]) => unknown, open: boolean) {
    const runs: Item[][] = []; for (const i of list) if (in_grid(i.path) && runs.length && in_grid(runs.at(-1)![0].path)) runs.at(-1)!.push(i); else runs.push([i]);
    return repeat(runs, ([i], n) => (in_grid(i.path) ? "grid" + runs.slice(0, n).filter(([x]) => in_grid(x.path)).length : i.path), (run) => (in_grid(run[0].path) ? grid(run) : this.piece(run[0], open)));  // mit Schlüssel: Kommt oben etwas dazu, bauen die Kameras darunter nicht neu
  }
  protected broad(_path: string) { return false; }
  protected front(open: boolean): unknown {
    const c = this.config, tiles = (items: Item[]) => html`<div class="rooms">${items.flatMap((i) => (i.path === "rooms" ? this.others : c.rooms.filter((r) => "room/" + r.area === i.path))).map((r) => html`<hearth-tile data-hass .room=${r} .config=${c}></hearth-tile>`)}</div>`;
    return html`<main class="home">${this.notes()}${this.flow(this.parts("home"), (p) => p === "rooms" || p.startsWith("room/"), tiles, open)}</main>${c.running.length ? html`<hearth-strip data-hass .config=${c}></hearth-strip>` : nothing}<hearth-nav data-hass .config=${c} .current=${open ? this.stack[0] : undefined}></hearth-nav>`;
  }
  /** Ein Teil in voller Breite. Ohne Einstellung bleibt er weg. */
  protected piece(i: Item, open: boolean): unknown {
    const c = this.config;
    switch (i.path) {
      case "calendar": return c.calendars.length ? html`<hearth-agenda data-hass .config=${c}></hearth-agenda>` : nothing;
      case "here": return c.here ? html`<hearth-here data-hass .config=${c}></hearth-here>` : nothing;
      case "cameras": return c.cameras.length ? html`<hearth-cams data-hass .config=${c} ?still=${open}></hearth-cams>` : nothing;
      default: return html`<hearth-entry data-hass .item=${i} .config=${c}></hearth-entry>`;
    }
  }
  private sheet(path: string) {
    const h = this.hass, c = this.config, [kind, ref] = [path.slice(0, path.indexOf("/")), path.slice(path.indexOf("/") + 1)];
    const link = c.links[kind === "page" ? ref : path];
    return html`<header>${this.stack.length > 1 ? html`<button type="button" class="key back" aria-label=${t("Zurück")} @click=${this.back}>${icon("chevron-left")}</button>` : nothing}
        <h2 id="title" tabindex="-1">${kind === "room" ? h.areas[ref]?.name ?? ref : kind === "page" ? t(board_of(c).pages[ref]?.name ?? ref) : kind === "battery" ? battery_name(h, ref) : kind === "camera" ? t("Kameras") : name_of(h, ref, c)}</h2>
        ${link ? html`<a class="app" href=${link.url} target="_blank" rel="noopener">${icon(link.icon)}${link.name}</a>` : nothing}
        <button type="button" class="key" aria-label=${t("Schließen")} @click=${this.close}>${icon("close")}</button></header>
      <div class="body">${keyed(path, this.content(kind, ref))}</div>`;
  }
  protected content(kind: string, ref: string): unknown {
    const c = this.config;
    switch (kind) {
      case "room": return html`<hearth-room data-hass .room=${c.rooms.find((r) => r.area === ref) ?? { area: ref }} .config=${c}></hearth-room>`;
      case "page": return this.page(ref);
      case "camera": return html`<hearth-cameras data-hass .entity=${ref} .config=${c}></hearth-cameras>`;
      case "battery": return html`<hearth-battery data-hass .entity=${ref} .config=${c}></hearth-battery>`;
      default: return html`<hearth-device data-hass .entity=${ref} .config=${c}></hearth-device>`;
    }
  }
  private page(name: string) {
    const c = this.config, { blocks } = board_of(c).pages[name] ?? {};
    if (blocks) return html`<hearth-blocks data-hass .blocks=${blocks} .config=${c}></hearth-blocks>`;
    switch (name) {
      case "week": return html`<hearth-week data-hass .config=${c}></hearth-week>`;
      case "energy": return html`<hearth-energy data-hass .config=${c}></hearth-energy>`;
      case "map": return html`<p>${t("Für die Karte fehlt „map“ in der Einstellung.")}</p>`;
      case "parcels": return html`<p>${t("Für Pakete fehlt „parcels“ in der Einstellung der Karte.")}</p>`;
      case "shop": return c.shopping ? html`<hearth-list data-hass .entity=${c.shopping}></hearth-list>` : html`<p>${t("Für den Einkauf fehlt „shopping“ in der Einstellung der Karte.")}</p>`;
      case "timers": return c.timers.length ? html`<hearth-timers data-hass .lists=${c.timers}></hearth-timers>` : html`<p>${t("Für Timer fehlt „timers“ in der Einstellung der Karte.")}</p>`;
      case "agent": return html`<hearth-agent data-hass .config=${c}></hearth-agent>`;
      case "batteries": return html`<hearth-batteries data-hass .config=${c}></hearth-batteries>`;
      case "system": return html`<hearth-system data-hass .config=${c}></hearth-system>`;
      case "weather": return c.weather ? html`<hearth-weather data-hass .config=${c}></hearth-weather>` : html`<p>${t("Für das Wetter fehlt „weather“ in der Einstellung der Karte.")}</p>`;
      case "printer": return html`<p>${t("Die Druckerseite gibt es nur am Desktop.")}</p>`;
      case "more": return html`<hearth-more data-hass .config=${c}></hearth-more>`;
      default: return html`<p>${t("Diese Seite hat noch keine Bausteine.")}</p>`;
    }
  }
}
/** Das wirklich angetippte Element, auch hinter mehreren Shadow DOMs. */
function deep_active(): HTMLElement | undefined {
  let a = document.activeElement; while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement;
  return (a as HTMLElement) ?? undefined;
}
customElements.define("hearth-page", HearthPage);
