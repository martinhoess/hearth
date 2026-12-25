import { css, html } from "lit";
import { HearthElement } from "../base/element.ts";
import { shared } from "../base/style.ts";
import { icon } from "../base/icon.ts";
import { t } from "../base/text.ts";
import type { Config, Tracker } from "../base/ha.ts";

const KEY = "hearth-map";
/** Karte von HA mit der Spur der letzten 24 Stunden, unten ein Knopf je Gerät. Die Auswahl merkt sich das Telefon. */
export class HearthMap extends HearthElement {
  static override properties = { config: { attribute: false }, kept: { state: true } };
  declare config: Config; declare kept?: Record<string, boolean>;
  private card?: object; private of = "";
  /** Gemerkt wird je Gerät an oder aus. Ein neues Gerät gilt damit nicht als ausgeblendet. */
  private get choice(): Record<string, boolean> {
    if (!this.kept) try { this.kept = JSON.parse(localStorage.getItem(KEY) ?? "{}") ?? {}; } catch { this.kept = {}; }
    return this.kept!;
  }
  private on(t: Tracker) { return this.choice[t.entity] ?? !t.off; }
  private flip(t: Tracker) {
    this.kept = { ...this.choice, [t.entity]: !this.on(t) };
    try { localStorage.setItem(KEY, JSON.stringify(this.kept)); } catch { /* dann eben bis zum Schließen */ }
  }
  /** Dieselbe Auswahl ergibt dasselbe Objekt, sonst baute die Karte bei jedem Zeichnen neu. Sie zeichnet auf eine Leinwand und braucht echte Farbwerte. */
  private setup(list: Tracker[]) {
    const of = list.map((t) => t.entity).join(); if (this.card && of === this.of) return this.card;
    const style = getComputedStyle(this); this.of = of;
    return (this.card = { type: "map", theme_mode: "dark", hours_to_show: 24, default_zoom: 14, entities: [{ entity: "zone.home", focus: false }, ...list.map((t) => ({ entity: t.entity, name: t.name[0].toUpperCase(), color: style.getPropertyValue("--h-" + t.color).trim() }))] });
  }
  static override styles = [shared, css`
    :host { display: flex; flex-direction: column; gap: 8px; }
    hearth-embed { flex: 1; min-block-size: 240px; }
    .filters { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); gap: 7px; }
    button { display: grid; justify-items: center; align-content: center; gap: 3px; block-size: 62px; border-radius: var(--h-r-card); background: var(--h-card); color: var(--h-soft); font-size: var(--h-xs); line-height: 1.3; }
    button[aria-pressed="true"] { background: var(--h-high); color: var(--h-ink); } button[aria-pressed="true"] ha-icon { color: var(--c); }
    button span { max-inline-size: 100%; padding-inline: 4px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  `];
  protected override render() {
    const all = this.config.map!;
    return html`<hearth-embed data-hass fill .config=${this.setup(all.filter((x) => this.on(x)))}></hearth-embed>
      <div class="filters" role="group" aria-label=${t("Auf der Karte zeigen")}>${all.map((x) => html`<button type="button" style="--c:var(--h-${x.color})" aria-pressed=${this.on(x)} @click=${() => this.flip(x)}>${icon(x.icon)}<span>${x.name}</span></button>`)}</div>`;
  }
}
customElements.define("hearth-map", HearthMap);
