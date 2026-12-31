import { HearthElement, Arm, Hold } from "../base/element.ts";
import { type Config, type Timer, domain, ends_of, is_on, name_of, plan_of, timer_of } from "../base/ha.ts";

export const has_controls = (id: string) => ["fan", "climate"].includes(domain(id));
/** Muss dieser Tipp bestätigt werden? Eine Steckdose ohne Eintrag in `options` kennt niemand, dahinter kann ein Kühlschrank hängen: aus nur mit zwei Tipps. */
export function needs_confirm(c: Pick<Config, "options">, id: string, on: boolean) {
  const o = c.options[id], confirm = o ? o.confirm : domain(id) === "switch" ? "off" : undefined; return confirm === "always" || (confirm === "off" && on);
}
/** Wofür ein Knopf scharf ist: Gerät und Richtung. Wechselt eins davon, ist er es nicht mehr. */
export const what_of = (id: string, on: boolean) => id + (on ? " aus" : " an");

/** Ein schaltbares Gerät, egal ob als Zeile oder Knopf: tippen schaltet, lang drücken öffnet die Geräteseite. */
export abstract class HearthSwitch extends HearthElement {
  static override properties = { entity: {}, config: { attribute: false } };
  declare entity: string; declare config: Config;
  private arm = new Arm(this); private hold = new Hold(); protected timer?: Timer;
  protected override watched() { return [this.entity, this.timer?.off, this.timer?.on, this.option?.active].filter((x): x is string => !!x); }
  protected override willUpdate() { this.timer = timer_of(this.hass, this.entity, this.option); }
  protected get option() { return this.config.options[this.entity]; }
  protected get state() { return this.hass.states[this.entity]; }
  protected get on() { return is_on(this.state); }
  /** Nächste Schaltung, aus run_timer oder vom Schalter selbst. */
  protected get plan() { return plan_of(this.hass, this.timer) ?? ends_of(this.state); }
  protected get label() { return name_of(this.hass, this.entity, this.config); }
  protected get armed() { return this.arm.is(what_of(this.entity, this.on)); }
  /** Gibt es eine Geräteseite? */
  protected get page() { return !!this.timer || has_controls(this.entity); }
  protected details = () => { if (this.page) this.open("device/" + this.entity); };
  protected press = (e: Event) => { const id = this.entity, on = this.on; if (this.hold.tapped(e)) this.arm.press(what_of(id, on), needs_confirm(this.config, id, on), () => this.turn(id, !on)); };
  protected down = (e: PointerEvent) => this.hold.down(e, this.page ? this.details : undefined);
  protected move = this.hold.move; protected up = this.hold.up;
  protected menu = (e: Event) => { if (this.page) this.hold.menu(e, this.details); };
}
