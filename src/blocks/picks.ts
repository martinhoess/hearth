import { LitElement, css, html, nothing } from "lit";
import { shared } from "../base/style.ts";
import { icon } from "../base/icon.ts";

export interface Pick { value: string; label: string; icon?: string }

/** Auswahl nebeneinander. Mit Symbol steht der Text nur dabei, wenn `captions` gesetzt ist: bis drei daneben, sonst darunter. Meldet `pick`. */
export class HearthPicks extends LitElement {
  static override properties = { options: { attribute: false }, value: {}, captions: { type: Boolean } };
  declare options: Pick[]; declare value?: string; declare captions: boolean;
  constructor() { super(); this.options = []; this.captions = false; }
  static override styles = [shared, css`
    div { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); gap: 4px; block-size: var(--h-row); padding: 4px; border-radius: var(--h-r-card); background: var(--h-card); }
    button { border-radius: var(--h-r-btn); display: grid; place-items: center; align-content: center; gap: 3px; font-weight: 500; color: var(--h-soft); }
    .few button { grid-auto-flow: column; justify-content: center; gap: 7px; } .few ha-icon { --mdc-icon-size: 20px; } .few small { font-size: var(--h-s); }
    small { font-size: var(--h-xs); font-weight: 400; line-height: 1.2; }
    button[aria-pressed="true"] { background: var(--h-ink); color: var(--h-on-light); }
  `];
  protected override render() {
    return html`<div class=${this.options.length <= 3 ? "few" : ""}>${this.options.map((o) => html`<button type="button" aria-pressed=${o.value === this.value} aria-label=${o.label}
      @click=${() => this.dispatchEvent(new CustomEvent("pick", { detail: o.value }))}>${o.icon ? icon(o.icon) : o.label}${o.icon && this.captions ? html`<small>${o.label}</small>` : nothing}</button>`)}</div>`;
  }
}
customElements.define("hearth-picks", HearthPicks);
