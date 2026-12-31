import type { Hass } from "../base/ha.ts";
import { t } from "../base/text.ts";

type Card = HTMLElement & { hass?: Hass; layout?: string; setConfig?(c: object): void };
/** Livebild einer Kamera als HA-Karte. */
export const live_card = (entity: string, action = "none") => ({ type: "picture-entity", entity, camera_view: "live", show_name: false, show_state: false, fit_mode: "cover", tap_action: { action } });
/** Fertige HA-Karte in den Farben von hearth. Mit `fill` füllt sie den Platz, den sie bekommt. HA-Karten entscheiden selbst, wann sie zeichnen, also bekommen sie jeden Stand. */
export class HearthEmbed extends HTMLElement {
  private _hass?: Hass; private _config?: object; private card?: Card;
  set hass(h: Hass) { this._hass = h; if (this.card) this.card.hass = h; }
  set config(c: object) { if (c === this._config) return; this._config = c;
    if (this.card?.setConfig) this.card.setConfig(c); else this.build(c);  // neue Einstellung, gleiche Karte: nicht neu aufbauen
  }
  private async build(c: object) {
    let card: Card;
    try {
      const helpers = await (window as unknown as { loadCardHelpers(): Promise<{ createCardElement(c: object): Card }> }).loadCardHelpers();
      card = helpers.createCardElement(c);
    } catch { card = document.createElement("p"); card.textContent = t("Die Karte lässt sich nicht laden."); }
    if (c !== this._config) return;  // inzwischen eine andere, die baut sich selbst
    if (this.hasAttribute("fill")) card.layout = "grid";  // dann nimmt HA die Höhe des Rahmens statt eines Seitenverhältnisses
    card.addEventListener("ll-rebuild", (e) => { e.stopPropagation(); if (this.card === card) void this.build(this._config!); }, { once: true });  // HA hält eine Karte versteckt, bis ihr Code geladen ist, und meldet sich dann
    card.hass = this._hass; this.card = card; this.replaceChildren(card);
  }
}
customElements.define("hearth-embed", HearthEmbed);
