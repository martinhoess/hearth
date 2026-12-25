/** Ersatz für die Symbole von Home Assistant, für Testseite und Demo. */
import mdi from "./out/icons.json";

const path_of = (n: string) => (mdi as Record<string, string>)[n.replace(/^mdi:/, "")];
const draw = (el: HTMLElement, name: string) => { el.innerHTML = `<svg viewBox="0 0 24 24" style="display:block;width:var(--mdc-icon-size,24px);height:var(--mdc-icon-size,24px);fill:currentColor"><path d="${path_of(name) ?? ""}"/></svg>`; };
customElements.define("ha-icon", class extends HTMLElement { set icon(n: string) { draw(this, n); } });
customElements.define("ha-state-icon", class extends HTMLElement { set stateObj(s: any) { draw(this, { light: "lightbulb", switch: "power-socket-de", fan: "fan", climate: "thermostat" }[s?.entity_id.split(".")[0] as string] ?? "help"); } });
