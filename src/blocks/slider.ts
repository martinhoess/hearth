import { LitElement, css, html, nothing } from "lit";
import { Pending, Swipe } from "../base/element.ts";
import { shared } from "../base/style.ts";
import { digits_of } from "../base/text.ts";
import { icon } from "../base/icon.ts";

/**
 * Regler. `slide` beim Ziehen, `commit` beim Loslassen. Gezogen wird überall auf dem Balken: Safari am iPhone ließe sonst nur den
 * 6 px breiten Griff zu. Das `input` darunter bleibt für Tastatur und VoiceOver.
 */
export class HearthSlider extends LitElement {
  static override properties = { value: { type: Number }, min: { type: Number }, max: { type: Number }, step: { type: Number }, label: {}, text: {}, icon: {}, unit: {}, tall: { type: Boolean }, thin: { type: Boolean }, disabled: { type: Boolean } };
  declare value: number; declare min: number; declare max: number; declare step: number; declare label: string; /** Wert in Worten, wenn die Zahl allein nichts sagt */ declare text?: string; declare icon?: string; declare unit?: string; declare tall: boolean; /** schmale Linie mit rundem Griff, über einem Bild */ declare thin: boolean; declare disabled: boolean;
  private pending = new Pending(this); private swipe = new Swipe(); private start = 0; private shown = 0;
  constructor() { super(); Object.assign(this, { value: 0, min: 0, max: 100, step: 1, label: "", tall: false, thin: false, disabled: false }); }
  private send(type: "slide" | "commit", value: number) {
    const v = Math.min(this.max, Math.max(this.min, this.min + Math.round((value - this.min) / this.step) * this.step));
    if (type === "slide") this.pending.drag(v); else this.pending.release(v);
    this.dispatchEvent(new CustomEvent(type, { detail: v }));
  }
  private down = (e: PointerEvent) => { if (!this.disabled) { this.swipe.down(e); this.start = this.shown; } };
  private move = (e: PointerEvent) => { const d = this.swipe.move(e); if (d === null) this.pending.clear(); else if (d !== undefined) this.send("slide", this.start + (d / 100) * (this.max - this.min)); };
  private up = (e: PointerEvent) => {
    if (!this.swipe.up()) return;
    const box = (e.currentTarget as HTMLElement).getBoundingClientRect();
    this.send("commit", this.swipe.moved ? this.shown : this.min + ((e.clientX - box.left) / box.width) * (this.max - this.min));  // Tipp springt an die Stelle
  };
  private cancel = () => { this.swipe.up(); this.pending.clear(); };
  static override styles = [shared, css`
    .bar { position: relative; touch-action: pan-y; cursor: ew-resize; user-select: none; -webkit-user-select: none; }
    input { appearance: none; -webkit-appearance: none; display: block; inline-size: 100%; block-size: 48px; margin: 0; border-radius: var(--h-r-btn); pointer-events: none;
      background: linear-gradient(90deg, color-mix(in srgb, var(--c, var(--h-soft)) 75%, #5a4a30) var(--p), var(--h-raised) 0); }
    :host([tall]) input { block-size: var(--h-row); border-radius: var(--h-r-card); }
    input::-webkit-slider-thumb { -webkit-appearance: none; inline-size: 6px; block-size: 26px; border-radius: 3px; background: var(--h-grip, #fff); margin-inline: 6px; }
    input::-moz-range-thumb { inline-size: 6px; block-size: 26px; border: 0; border-radius: 3px; background: var(--h-grip, #fff); }
    :host([thin]) input { block-size: 32px; border-radius: 0; background: linear-gradient(90deg, var(--c) var(--p), rgb(255 255 255 / .16) 0) center / 100% 6px no-repeat; }
    :host([thin]) input::-webkit-slider-thumb { inline-size: 18px; block-size: 18px; border-radius: 50%; margin: 0; background: #fff; box-shadow: 0 0 0 5px color-mix(in srgb, var(--c) 45%, transparent); }
    :host([thin]) input::-moz-range-thumb { inline-size: 18px; block-size: 18px; border-radius: 50%; background: #fff; }
    input:disabled { opacity: .45; }
    ha-icon, output { position: absolute; inset-block: 0; margin-block: auto; pointer-events: none; }
    ha-icon { inset-inline-start: 16px; }
    output { inset-inline-end: 16px; block-size: fit-content; font-variant-numeric: tabular-nums; }
  `];
  protected override render() {
    const v = (this.shown = this.pending.show(this.value));
    return html`<div class="bar" @pointerdown=${this.down} @pointermove=${this.move} @pointerup=${this.up} @pointercancel=${this.cancel}>
      <input type="range" min=${this.min} max=${this.max} step=${this.step} .value=${String(v)} ?disabled=${this.disabled} aria-label=${this.label} aria-valuetext=${this.text ?? nothing}
        style="--p:${this.max > this.min ? ((v - this.min) / (this.max - this.min)) * 100 : 100}%" @input=${(e: Event) => { e.stopPropagation(); this.send("slide", +(e.target as HTMLInputElement).value); }} @change=${(e: Event) => { e.stopPropagation(); this.send("commit", +(e.target as HTMLInputElement).value); }}>
      ${this.icon ? icon(this.icon) : nothing}${this.unit ? html`<output>${digits_of(v)}${this.unit}</output>` : nothing}</div>`;
  }
}
customElements.define("hearth-slider", HearthSlider);
