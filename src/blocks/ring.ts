import { LitElement, css, html, nothing, svg } from "lit";
import { Pending } from "../base/element.ts";
import { shared } from "../base/style.ts";
import { type Scale, nearest, ring_path, ring_point, ring_share } from "../base/scale.ts";

const R = 140, FAR = 70, NEAR = 42, STILL = 10;
/**
 * Ring zum Ziehen und Antippen. `slide` beim Ziehen (`null`, wenn es abbricht), `commit` einmal beim Loslassen. Wer weit neben dem Ring loslässt, hat nichts gestellt: Mit dem Finger zieht man nur am Knopf, auf dem übrigen Ring gilt ein Tipp: So verstellt Scrollen nichts. Das `input` darunter bleibt für Tastatur und VoiceOver.
 * In die Mitte kommt der Inhalt des Elements. Ohne `scale` bleibt nur das Bild in der Mitte. `now` markiert einen Messwert auf dem Ring.
 */
export class HearthRing extends LitElement {
  static override properties = { scale: { attribute: false }, value: { type: Number }, now: { type: Number }, on: { type: Boolean }, look: {}, label: {}, text: {}, speed: { type: Number } };
  declare scale?: Scale; declare value: number; declare now?: number; declare on: boolean; /** „fan“ zeigt Flügel, „heat“ Glut */ declare look: "fan" | "heat"; declare label: string; declare text: string; /** Umdrehung der Flügel in Sekunden */ declare speed: number;
  private pending = new Pending(this); private last?: number; private tap?: { x: number; y: number };
  constructor() { super(); Object.assign(this, { value: 0, on: false, look: "heat", label: "", text: "", speed: 1.5 }); }
  private send(type: "slide" | "commit", v: number) {
    if (type === "slide") this.pending.drag(v); else this.pending.release(v);
    this.dispatchEvent(new CustomEvent(type, { detail: v }));
  }
  private at(e: PointerEvent): [number, number] { const b = this.renderRoot.querySelector("svg")!.getBoundingClientRect(), k = b.width / 360; return [(e.clientX - b.left) / k - 180, (e.clientY - b.top) / k - 180]; }
  private share(e: PointerEvent) { return ring_share(...this.at(e)); }
  private far(e: PointerEvent) { return Math.abs(Math.hypot(...this.at(e)) - R) > FAR; }
  private down = (e: PointerEvent) => {
    if (e.button !== 0) return; const [x, y] = this.at(e), s = this.scale!, [a, b] = ring_point(R, s.at(this.pending.show(this.value)));
    if (e.pointerType === "touch" && Math.hypot(x + 180 - a, y + 180 - b) > NEAR) { this.tap = { x: e.clientX, y: e.clientY }; return; } e.preventDefault();
    try { (e.currentTarget as Element).setPointerCapture(e.pointerId); } catch { /* Zeiger schon weg */ }
    this.last = this.share(e); this.send("slide", nearest(this.scale!, this.last));
  };
  private move = (e: PointerEvent) => {
    if (this.tap && Math.hypot(e.clientX - this.tap.x, e.clientY - this.tap.y) > STILL) this.tap = undefined;
    if (this.last === undefined) return; if (this.far(e)) { this.reset(); return; }
    const f = this.share(e); if (Math.abs(f - this.last) > 0.5) return;  // über die Lücke unten springt nichts von voll auf leer
    this.last = f; const v = nearest(this.scale!, f); if (v !== this.pending.show(this.value)) this.send("slide", v);
  };
  private up = (e: PointerEvent) => { if (this.tap) { this.tap = undefined; this.send("commit", nearest(this.scale!, this.share(e))); return; } if (this.last === undefined) return; if (this.far(e)) { this.cancel(); return; } this.last = undefined; this.send("commit", this.pending.show(this.value)); };
  private cancel = () => { this.tap = undefined; if (this.last === undefined) return; this.last = undefined; this.reset(); };
  private reset() { this.pending.clear(); this.dispatchEvent(new CustomEvent("slide", { detail: null })); }
  private keyed = (e: Event, type: "slide" | "commit") => { e.stopPropagation(); this.send(type, this.scale!.values[+(e.target as HTMLInputElement).value]); };
  /** Safari scrollt sonst das Pop-up, während der Finger auf dem Ring liegt. */
  protected override firstUpdated() { this.renderRoot.addEventListener("touchmove", (e) => { if (this.last !== undefined) e.preventDefault(); }, { passive: false }); }
  static override styles = [shared, css`
    :host { position: relative; inline-size: min(100%, var(--h-ring, 340px)); margin-inline: auto; aspect-ratio: 360 / 326; min-block-size: 0; overflow: clip; overflow-clip-margin: 8px; }
    svg { display: block; inline-size: 100%; aspect-ratio: 1; overflow: visible; user-select: none; -webkit-user-select: none; }
    .track, .value { fill: none; stroke-width: 20; stroke-linecap: round; pointer-events: none; }
    .track { stroke: var(--h-raised); } .value { stroke: color-mix(in srgb, var(--c) 45%, var(--h-raised)); } :host([on]) .value { stroke: var(--c); }
    .grip { fill: none; stroke: transparent; stroke-width: 48; pointer-events: stroke; touch-action: pan-y; cursor: pointer; } .grab { fill: transparent; touch-action: none; cursor: grab; }
    .knob { fill: var(--h-soft); stroke: var(--h-sheet); stroke-width: 4; pointer-events: none; } :host([on]) .knob { fill: var(--h-grip, #fff); }
    .now { fill: var(--h-ink); opacity: .85; pointer-events: none; }
    text { fill: var(--h-soft); font-size: 13px; text-anchor: middle; dominant-baseline: central; pointer-events: none; }
    input { position: absolute; inset: 0; inline-size: 100%; block-size: 100%; margin: 0; opacity: 0; pointer-events: none; }
    input:focus-visible ~ svg .knob { stroke: var(--h-light); stroke-width: 6; }
    .cage { fill: none; stroke: var(--h-line); stroke-width: 1.5; }
    .blades { fill: var(--h-raised); stroke: var(--h-sheet); stroke-width: 2; transform-origin: 180px 180px; } :host([on]) .blades { fill: color-mix(in srgb, var(--c) 32%, var(--h-card)); animation: turn var(--turn) linear infinite; }
    .glow { opacity: .12; } :host([on]) .glow { opacity: 1; }
    ::slotted(*) { position: absolute; inset-inline-start: 50%; inset-block-start: 55.2%; translate: -50% -50%; }
    @keyframes turn { to { rotate: 360deg; } }
    @media (prefers-reduced-motion: reduce) { :host([on]) .blades { animation: none; } }
  `];
  protected override render() {
    const s = this.scale, v = this.pending.show(this.value), f = s ? s.at(v) : 0, [x, y] = ring_point(R, f), near = s ? s.values.indexOf(nearest(s, f)) : 0, here = s && this.now !== undefined && this.now >= s.values[0] && this.now <= s.values.at(-1)! ? ring_point(R, s.at(this.now)) : undefined;
    return html`${s ? html`<input type="range" min="0" max=${s.values.length - 1} step="1" .value=${String(near)} aria-label=${this.label} aria-valuetext=${this.text} @input=${(e: Event) => this.keyed(e, "slide")} @change=${(e: Event) => this.keyed(e, "commit")}>` : nothing}
      <svg viewBox="0 0 360 360" aria-hidden="true">
        ${this.look === "fan" ? svg`${[112, 92, 72].map((r) => svg`<circle class="cage" cx="180" cy="180" r=${r}/>`)}<g class="blades" style="--turn:${this.speed}s">${[0, 72, 144, 216, 288].map((a) => svg`<path d="M180 180C158 160 132 116 150 76C176 66 214 70 236 98C222 112 198 136 180 180Z" transform="rotate(${a} 180 180)"/>`)}</g>`
          : svg`<defs><radialGradient id="glow"><stop offset=".35" stop-color="var(--c)" stop-opacity=".34"/><stop offset="1" stop-color="var(--c)" stop-opacity="0"/></radialGradient></defs><circle class="glow" cx="180" cy="180" r="118" fill="url(#glow)"/>`}
        ${s ? svg`<path class="track" d=${ring_path(R, 1)}/><path class="value" d=${ring_path(R, f)}/>${here ? svg`<circle class="now" cx=${here[0]} cy=${here[1]} r="4"/>` : nothing}
          ${s.marks.map((m) => { const [a, b] = ring_point(167, s.at(m.v)); return svg`<text x=${a} y=${b}>${m.text}</text>`; })}<circle class="knob" cx=${x} cy=${y} r="13"/>
          <path class="grip" d=${ring_path(R, 1)} @pointerdown=${this.down} @pointermove=${this.move} @pointerup=${this.up} @pointercancel=${this.cancel}/><circle class="grab" cx=${x} cy=${y} r=${NEAR} @pointerdown=${this.down} @pointermove=${this.move} @pointerup=${this.up} @pointercancel=${this.cancel}/>` : nothing}</svg><slot></slot>`;
  }
}
customElements.define("hearth-ring", HearthRing);
