import { css, html, nothing } from "lit";
import { HearthElement } from "../base/element.ts";
import { shared } from "../base/style.ts";
import { icon } from "../base/icon.ts";
import { t } from "../base/text.ts";
import type { Tracker } from "../base/ha.ts";

const KEY = "hearth-map";
/** Karte von HA. Mit `filter` füllt sie das Pop-up, zeigt die Spur der letzten 24 Stunden und unten einen Knopf je Gerät, die Auswahl merkt sich das Telefon. Ohne steht sie über anderem und zeigt Zuhause und alle Geräte im Ausschnitt. */
export class HearthMap extends HearthElement {
  static override properties = { trackers: { attribute: false }, filter: { type: Boolean, reflect: true }, hours: { type: Number }, kept: { state: true } };
  declare trackers: Tracker[]; declare filter: boolean; declare hours?: number; declare kept?: Record<string, boolean>;
  private card?: object; private of = "";
  /** Gemerkt wird je Gerät an oder aus. Ein neues Gerät gilt damit nicht als ausgeblendet. */
  private get choice(): Record<string, boolean> {
    if (!this.kept) try { this.kept = JSON.parse(localStorage.getItem(KEY) ?? "{}") ?? {}; } catch { this.kept = {}; }
    return this.kept!;
  }
  private name(t: Tracker): string { return t.name ?? this.hass.states[t.entity]?.attributes.friendly_name ?? t.entity; }
  private on(t: Tracker) { return this.choice[t.entity] ?? !t.off; }
  private flip(t: Tracker) {
    this.kept = { ...this.choice, [t.entity]: !this.on(t) };
    try { localStorage.setItem(KEY, JSON.stringify(this.kept)); } catch { /* dann eben bis zum Schließen */ }
  }
  /** Dieselbe Auswahl ergibt dasselbe Objekt, sonst baute die Karte bei jedem Zeichnen neu. Sie zeichnet auf eine Leinwand und braucht echte Farbwerte. */
  private setup(list: Tracker[]) {
    const of = JSON.stringify([list, this.hours]); if (this.card && of === this.of) return this.card;
    const style = getComputedStyle(this), color = (t: Tracker) => style.getPropertyValue("--h-" + (t.color ?? "light")).trim(); this.of = of;
    return (this.card = { type: "map", theme_mode: "dark", ...(this.filter
      ? { hours_to_show: this.hours ?? 24, default_zoom: 14, entities: [{ entity: "zone.home", focus: false }, ...list.map((t) => ({ entity: t.entity, name: this.name(t)[0]?.toUpperCase(), color: color(t) }))] }
      : { hours_to_show: this.hours ?? 0, auto_fit: true, fit_zones: true, entities: [{ entity: "zone.home" }, ...list.map((t) => ({ entity: t.entity, label_mode: "icon", color: color(t) }))] }) });
  }
  static override styles = [shared, css`
    :host { display: flex; flex-direction: column; gap: 8px; }
    hearth-embed { block-size: min(46vh, 380px); border-radius: var(--h-r-card); overflow: hidden; } :host([filter]) hearth-embed { flex: 1; block-size: auto; min-block-size: 240px; border-radius: 0; overflow: visible; }
    .filters { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); gap: 7px; }
    button { display: grid; justify-items: center; align-content: center; gap: 3px; block-size: 62px; border-radius: var(--h-r-card); background: var(--h-card); color: var(--h-soft); font-size: var(--h-xs); line-height: 1.3; }
    button[aria-pressed="true"] { background: var(--h-high); color: var(--h-ink); } button[aria-pressed="true"] ha-icon { color: var(--c); }
    button span { max-inline-size: 100%; padding-inline: 4px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  `];
  protected override render() {
    const all = this.trackers, shown = this.filter ? all.filter((x) => this.on(x)) : all;
    return html`<hearth-embed data-hass fill .config=${this.setup(shown)}></hearth-embed>
      ${this.filter ? html`<div class="filters" role="group" aria-label=${t("Auf der Karte zeigen")}>${all.map((x) => html`<button type="button" style="--c:var(--h-${x.color ?? "light"})" aria-pressed=${this.on(x)} @click=${() => this.flip(x)}>${icon(x.icon ?? "map-marker")}<span>${this.name(x)}</span></button>`)}</div>` : nothing}`;
  }
}
customElements.define("hearth-map", HearthMap);
