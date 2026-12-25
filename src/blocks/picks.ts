import { LitElement, css, html, nothing } from "lit";
import { shared } from "../base/style.ts";
import { icon } from "../base/icon.ts";

export interface Pick { value: string; label: string; icon?: string }

/** Auswahl nebeneinander. Mit Symbol steht der Text nur dabei, wenn `captions` gesetzt ist. Meldet `pick`. */
export class HearthPicks extends LitElement {
  static override properties = { options: { attribute: false }, value: {}, captions: { type: Boolean }, disabled: { type: Boolean } };
  declare options: Pick[]; declare value?: string; declare captions: boolean; declare disabled: boolean;
  constructor() { super(); this.options = []; this.captions = false; this.disabled = false; }
  static override styles = [shared, css`
    div { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); gap: 4px; padding: 4px; border-radius: var(--h-r-card); background: var(--h-card); }
    button { min-block-size: 48px; border-radius: var(--h-r-btn); display: grid; place-items: center; align-content: center; gap: 3px; font-weight: 500; color: var(--h-soft); }
    small { font-size: var(--h-xs); font-weight: 400; line-height: 1.2; }
    button[aria-pressed="true"] { background: var(--h-ink); color: var(--h-on-light); }
    button:disabled { opacity: .45; }
  `];
  protected override render() {
    return html`<div>${this.options.map((o) => html`<button type="button" ?disabled=${this.disabled} aria-pressed=${o.value === this.value} aria-label=${o.label}
      @click=${() => this.dispatchEvent(new CustomEvent("pick", { detail: o.value }))}>${o.icon ? icon(o.icon) : o.label}${o.icon && this.captions ? html`<small>${o.label}</small>` : nothing}</button>`)}</div>`;
  }
}
customElements.define("hearth-picks", HearthPicks);
