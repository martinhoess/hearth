import { LitElement, css, html } from "lit";
import { shared } from "../base/style.ts";
import { t } from "../base/text.ts";
import { icon } from "../base/icon.ts";

/** Eingabe am unteren Rand eines Pop-ups. Meldet `send` mit dem Text und leert sich. */
export class HearthCompose extends LitElement {
  static override properties = { hint: {}, action: {}, symbol: {}, busy: { type: Boolean } };
  declare hint: string; declare action: string; declare symbol: string; declare busy: boolean;
  constructor() { super(); this.hint = ""; this.action = t("Senden"); this.symbol = "send"; this.busy = false; }
  private send = (e: Event) => {
    e.preventDefault(); const box = this.renderRoot.querySelector("input")!, text = box.value.trim(); if (!text || this.busy) return;
    box.value = ""; this.dispatchEvent(new CustomEvent("send", { detail: text }));
  };
  static override styles = [shared, css`
    :host { position: sticky; inset-block-end: 0; margin-block-start: auto; padding-block: 8px; background: var(--h-sheet); }
    form { display: flex; gap: 8px; }
    button { flex: none; inline-size: 52px; border-radius: var(--h-r-btn); background: var(--h-ink); color: var(--h-on-light); display: grid; place-items: center; } button:disabled { opacity: .5; }
  `];
  protected override render() {
    return html`<form @submit=${this.send}><input class="field" placeholder=${this.hint} aria-label=${this.hint} autocomplete="off" enterkeyhint="send"><button type="submit" aria-label=${this.action} ?disabled=${this.busy}>${icon(this.symbol)}</button></form>`;
  }
}
customElements.define("hearth-compose", HearthCompose);
