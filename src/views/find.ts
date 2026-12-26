import { css, html, nothing } from "lit";
import { repeat } from "lit/directives/repeat.js";
import { Arm, HearthElement } from "../base/element.ts";
import { shared } from "../base/style.ts";
import { t } from "../base/text.ts";
import { icon, state_icon } from "../base/icon.ts";
import { type Config, type Hass, domain, lost } from "../base/ha.ts";
import { type Item, deeds_of, keep_recent, places_of, recent_keys, search } from "../base/find.ts";

/** Suche am Desktop, bedient wie in VS Code: tippen, Pfeile, Enter. Ein „>“ am Anfang sucht Aktionen. Liegt als Dialog über allem, auch über dem Vollbild. */
export class HearthFind extends HearthElement {
  static override properties = { config: { attribute: false }, query: { state: true }, at: { state: true }, shown: { state: true } };
  declare config: Config; declare query: string; declare at: number; declare shown: boolean;
  private arm = new Arm(this); private places?: ReturnType<typeof places_of>; private deeds?: Item[]; private recent: string[] = []; private hits: Item[] = [];
  constructor() { super(); this.query = ""; this.at = 0; this.shown = false; }
  /** Ausgehängt verliert der Dialog seinen Platz über der Seite, bliebe aber „offen“. */
  override disconnectedCallback() { super.disconnectedCallback(); this.close(); }
  private get dialog() { return this.renderRoot.querySelector("dialog"); }
  private get field() { return this.renderRoot.querySelector("input"); }
  /** Noch einmal dieselbe Taste geht zum nächsten Treffer, die andere wechselt zwischen Dingen und Aktionen. */
  show(start: "" | ">") {
    const d = this.dialog; if (!d) return;
    if (d.open && this.query.startsWith(">") === (start === ">")) return this.step(1);
    this.recent = recent_keys(); this.places = this.deeds = undefined; this.type(start); this.shown = true; if (!d.open) d.showModal();
    this.updateComplete.then(() => { const f = this.field!; f.value = start; f.focus(); });
  }
  private close = () => { this.dialog?.close(); this.closed(); };
  /** Geschlossen soll nichts mehr auf das Haus hören. Das Ereignis des Browsers kommt verspätet, da kann die Suche schon wieder offen sein. */
  private closed = () => { if (this.dialog?.open) return; this.arm.reset(); this.places = this.deeds = undefined; this.hits = []; this.query = ""; this.shown = false; };
  /** Das Feld behält den Fokus, solange die Suche offen ist. Ein Dialog von HA gibt ihn beim Zugehen verspätet an die Seite zurück. */
  private stay = () => { setTimeout(() => { if (this.dialog?.open) this.field?.focus(); }); };
  /** Der Zeiger nimmt dem Suchfeld nie den Fokus, sonst gingen Enter und Escape daneben. Auf dem Hintergrund schließt er. */
  private press = (e: MouseEvent) => {
    if (e.target === this.field) return; const d = this.dialog!, b = d.getBoundingClientRect(), list = this.renderRoot.querySelector("ul")!;
    if (e.target === d && (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)) this.close();
    if (e.target !== list) e.preventDefault();  // an der Liste hängt die Bildlaufleiste
  };
  private type(q: string) { this.query = q; this.at = 0; this.arm.reset(); this.renderRoot.querySelector("ul")?.scrollTo(0, 0); }
  private step(n: number) { const all = this.hits.length; if (!all) return; this.arm.reset(); this.at = (this.at + n + all) % all; this.updateComplete.then(() => this.renderRoot.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" })); }
  protected override differs(old: Hass, next: Hass) { return this.hits.some((i) => i.entity && old.states[i.entity] !== next.states[i.entity]); }
  private key = (e: KeyboardEvent) => {
    e.stopPropagation(); const n = { ArrowDown: 1, ArrowUp: -1, PageDown: 8, PageUp: -8 }[e.key];
    if (n !== undefined) { e.preventDefault(); this.step(Math.abs(n) === 1 ? n : Math.max(-this.at, Math.min(this.hits.length - 1 - this.at, n))); }
    else if (e.key === "Enter") { e.preventDefault(); if (!e.repeat && !e.isComposing) this.run(this.hits[this.at]); } else if (e.key === "Tab") e.preventDefault();
  };
  private run(i?: Item) {
    if (!i) return; const d = i.deed, careful = "service" in d && !!d.careful;
    this.at = this.hits.indexOf(i); this.arm.press(i.key, careful, () => {
      if (!careful) keep_recent(i.key); this.close();
      if ("open" in d) this.dispatchEvent(new CustomEvent("hearth-find", { detail: d.open, bubbles: true, composed: true }));
      else if ("info" in d) this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId: d.info }, bubbles: true, composed: true }));
      else if ("path" in d) { history.pushState({ from: location.pathname }, "", d.path); window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: false } })); }
      else { const [domain, service] = d.service.split("."); this.hass.callService(domain, service, {}).then(() => this.dispatchEvent(new CustomEvent("hass-notification", { detail: { message: d.done }, bubbles: true, composed: true })), () => {}); }
    });
  }
  static override styles = [shared, css`
    dialog { inline-size: min(700px, 100vw - 32px); max-block-size: none; margin: 11vh auto auto; padding: 0; border: 1px solid var(--h-line); border-radius: 22px; background: var(--h-sheet); color: var(--h-ink); overflow: hidden; box-shadow: 0 24px 70px rgb(0 0 0 / .55); }
    dialog::backdrop { background: rgb(12 11 9 / .6); }
    dialog[open] { animation: in var(--h-quick) ease-out; } @keyframes in { from { opacity: 0; translate: 0 -8px; } }
    label { display: flex; align-items: center; gap: 12px; padding: 0 20px; border-block-end: 1px solid var(--h-line); color: var(--h-soft); }
    input { flex: 1; block-size: 62px; border: 0; background: none; font-size: var(--h-l); color: var(--h-ink); } input:focus-visible { outline: none; } input::placeholder { color: var(--h-soft); opacity: 1; }
    ul { list-style: none; margin: 0; padding: 8px; block-size: min(456px, 55vh); overflow-y: auto; scrollbar-width: thin; scrollbar-color: var(--h-high) transparent; }
    li { display: flex; align-items: center; gap: 14px; block-size: 44px; padding-inline: 12px; border-radius: var(--h-r-btn); cursor: pointer; } li > :is(ha-icon, ha-state-icon) { color: var(--h-soft); }
    li[aria-selected="true"] { background: var(--h-raised); } li.armed { background: var(--h-bad); color: var(--h-on-light); } li.armed * { color: inherit; }
    .name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .detail { flex: 1 9999 auto; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: var(--h-s); color: var(--h-soft); } .state { flex: none; max-inline-size: 40%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: var(--h-s); font-variant-numeric: tabular-nums; }
    .none { padding: 14px 12px; color: var(--h-soft); }
    footer { display: flex; gap: 20px; padding: 11px 20px; border-block-start: 1px solid var(--h-line); font-size: var(--h-xs); color: var(--h-soft); } kbd { font: inherit; color: var(--h-ink); margin-inline-end: 5px; }
  `];
  private state(id: string) {
    const s = this.hass.states[id]; if (!s) return ""; if (lost(s)) return s.state === "unavailable" ? t("nicht erreichbar") : "–";
    const plain = domain(id) !== "binary_sensor";  // dort heißt „an“ etwa „offen“, das weiß HA
    return plain && s.state === "on" ? t("an") : plain && s.state === "off" ? t("aus") : this.hass.formatEntityState?.(s) ?? s.state;
  }
  protected override render() {
    const h = this.hass, deeds = this.query.startsWith(">"), q = deeds ? this.query.slice(1) : this.query;
    if (this.shown) this.hits = deeds ? search((this.deeds ??= deeds_of(h)), q, this.recent) : search((this.places ??= places_of(h, this.config)).items, q, this.recent, this.places.first);
    const all = this.hits;
    return html`<dialog aria-label=${t("Suchen")} @keydown=${this.key} @close=${this.closed} @mousedown=${this.press}>
      <label>${icon(deeds ? "flash-outline" : "magnify")}<input type="text" role="combobox" aria-expanded="true" aria-controls="hits" aria-activedescendant=${all.length ? "hit" + this.at : nothing} aria-label=${t("Suchen")} autocomplete="off" autocapitalize="off" spellcheck="false" placeholder=${t("Gerät, Raum oder Seite suchen")} @blur=${this.stay} @input=${(e: Event) => this.type((e.target as HTMLInputElement).value)}></label>
      <ul id="hits" role="listbox" aria-label=${t("Treffer")}>${repeat(all, (i) => i.key, (i, n) => { const armed = this.arm.is(i.key); return html`<li id=${"hit" + n} role="option" aria-selected=${n === this.at} class=${armed ? "armed" : ""} title=${i.entity ?? nothing} @pointermove=${() => { if (this.at !== n) { this.arm.reset(); this.at = n; } }} @click=${(e: MouseEvent) => { if (e.detail < 2) this.run(i); }}>
          ${i.entity ? state_icon(h, h.states[i.entity], i.icon) : icon(i.icon!)}<span class="name">${i.name}</span><span class="detail">${armed ? t("wirklich? Noch einmal Enter") : i.detail}</span>${i.entity ? html`<span class="state">${this.state(i.entity)}</span>` : nothing}</li>`; })}
        ${all.length ? nothing : html`<li class="none" role="presentation">${t("Nichts gefunden.")}</li>`}</ul>
      <footer aria-hidden="true"><span><kbd>↑ ↓</kbd>${t("wählen")}</span><span><kbd>Enter</kbd>${t("öffnen")}</span><span><kbd>&gt;</kbd>${t("Aktionen")}</span><span><kbd>Esc</kbd>${t("zu")}</span></footer></dialog>`;
  }
}
customElements.define("hearth-find", HearthFind);
