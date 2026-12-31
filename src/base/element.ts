import { LitElement, type ReactiveController } from "lit";
import type { Hass } from "./ha.ts";
import { use_language } from "./text.ts";

/** Zählt Zeichenvorgänge, damit der Dauertest sie messen kann. */
export const stats = { renders: 0 };

/**
 * Gemeinsame Grundlage. HA reicht `hass` bei jeder Zustandsänderung im Haus herein, das sind Hunderte je Minute.
 * Gezeichnet wird nur, wenn sich eine Entität aus `watched()` geändert hat. Kinder mit `data-hass` bekommen `hass`
 * immer weitergereicht und entscheiden selbst. (Lehre aus wall-panel-card bis v60.)
 */
export abstract class HearthElement extends LitElement {
  private _hass?: Hass;
  private _kids: { hass?: Hass }[] = [];
  get hass(): Hass { return this._hass!; }
  set hass(next: Hass) {
    const old = this._hass; if (old === next) return;
    this._hass = next; use_language(next);
    const own = !!old && this.differs(old, next);  // immer fragen: Manche beenden dabei ein totes Abo
    if (!old || own || old.language !== next.language || old.locale !== next.locale || old.entities !== next.entities || old.devices !== next.devices || old.areas !== next.areas) this.requestUpdate();
    for (const kid of this._kids) kid.hass = next;
  }
  /** Entitäten, bei deren Änderung neu gezeichnet wird. */
  protected watched(): string[] { return []; }
  /** Strenger als „irgendwie geändert“, wenn nur ein Teil des Werts zu sehen ist. */
  protected differs(old: Hass, next: Hass): boolean { return this.watched().some((id) => old.states[id] !== next.states[id]); }
  protected override shouldUpdate() { return !!this._hass; }
  protected override updated() {
    stats.renders++;
    this._kids = [...this.renderRoot.querySelectorAll<HTMLElement & { hass?: Hass }>("[data-hass]")];
    for (const kid of this._kids) kid.hass = this._hass;
  }
  /** Ruft einen Dienst, meldet Erfolg. Den Fehler zeigt HA selbst an. */
  protected call(id: string, service: string, data: object = {}): Promise<boolean> {
    const [d, s] = service.split(".");
    return this.hass.callService(d, s, data, { entity_id: id }).then(() => true, () => false);
  }
  protected turn(id: string, on: boolean) { return this.call(id, `homeassistant.turn_${on ? "on" : "off"}`); }
  /** Pop-up öffnen, etwa „room/living_room“. */
  protected open(path: string) { this.dispatchEvent(new CustomEvent("hearth-open", { detail: path, bubbles: true, composed: true })); }
}

/** Regelmäßige Arbeit. Ruht ohne Wecker, solange die Seite verdeckt ist oder `pause` gilt, und holt beim Einblenden oder nächsten Zeichnen nach. */
export class Every implements ReactiveController {
  private timer = 0; private last = 0;
  private host: LitElement; private ms: number; private run: () => void; private pause: () => boolean;
  constructor(host: LitElement, ms: number, run: () => void, pause: () => boolean = () => false) { this.host = host; this.ms = ms; this.run = run; this.pause = pause; host.addController(this); }
  hostConnected() { document.addEventListener("visibilitychange", this.check); if (this.host.hasUpdated) this.check(); }
  hostDisconnected() { document.removeEventListener("visibilitychange", this.check); clearTimeout(this.timer); }
  hostUpdated() { this.check(); }
  private check = () => {
    clearTimeout(this.timer); if (!this.host.isConnected || document.hidden || this.pause()) return;  // Lit zeichnet auch, was schon entfernt ist
    const rest = this.last + this.ms - Date.now();
    this.timer = window.setTimeout(this.check, rest > 0 ? rest : this.ms);
    if (rest <= 0) { this.last = Date.now(); this.run(); }
  };
}

const ARMED_FOR = 4000;
/** Zweiter Tipp: Der erste macht nur scharf, und zwar für genau eine Sache (`what`). Nach vier Sekunden ist es vergessen. */
export class Arm implements ReactiveController {
  private what?: string; private at = 0; private timer = 0;
  private host: LitElement;
  constructor(host: LitElement) { this.host = host; host.addController(this); }
  hostDisconnected() { this.reset(); }
  reset() { clearTimeout(this.timer); this.what = undefined; }
  /** Die Uhr zählt, nicht der Wecker: Der bleibt stehen, wenn iOS die App anhält. */
  is(what: string) { return this.what === what && Date.now() - this.at < ARMED_FOR; }
  press(what: string, needed: boolean, run: () => void) {
    const go = !needed || this.is(what); this.reset();
    if (go) run(); else { this.what = what; this.at = Date.now(); this.timer = window.setTimeout(() => { this.reset(); this.host.requestUpdate(); }, ARMED_FOR); }
    this.host.requestUpdate();
  }
}

/**
 * Wert, den der Finger gerade einstellt. Er gilt beim Ziehen immer, danach bis das Gerät etwas Neues meldet, höchstens drei
 * Sekunden. So springt nichts zurück, und nach einer Ablehnung stimmt die Anzeige trotzdem wieder.
 */
export class Pending implements ReactiveController {
  private value?: number; private actual?: number; private dragging = false; private timer = 0;
  private host: LitElement;
  constructor(host: LitElement) { this.host = host; host.addController(this); }
  hostDisconnected() { this.clear(); }
  drag(value: number) { clearTimeout(this.timer); this.dragging = true; this.value = value; this.host.requestUpdate(); }
  release(value: number) { this.drag(value); this.dragging = false; this.timer = window.setTimeout(() => this.clear(), 3000); }
  clear() { clearTimeout(this.timer); this.dragging = false; this.value = undefined; this.host.requestUpdate(); }
  /** Was angezeigt wird. */
  show(actual: number): number {
    if (actual !== this.actual) { this.actual = actual; if (!this.dragging) { clearTimeout(this.timer); this.value = undefined; } }
    return this.value ?? actual;
  }
}

/** Enter oder Leertaste auf einem Knopf. Dann gilt nicht, was der Zeiger davor getan hat. */
const by_key = (e: Event) => (e as MouseEvent).detail === 0;

/** Waagrechtes Wischen, getrennt von Tipp und Scrollen. */
export class Swipe {
  moved = false;
  private from?: { x: number; y: number };
  down(e: PointerEvent) { this.moved = false; this.from = e.button === 0 ? { x: e.clientX, y: e.clientY } : undefined; }
  /** Weg in Prozent der Breite, `undefined`, solange es kein Wischen ist, `null`, wenn die Taste außerhalb losgelassen wurde. */
  move(e: PointerEvent): number | undefined | null {
    const f = this.from, el = e.currentTarget as HTMLElement; if (!f) return undefined;
    if (!e.buttons) { this.from = undefined; this.moved = false; return null; }
    const dx = e.clientX - f.x;
    if (!this.moved) {
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - f.y)) return undefined;
      this.moved = true; try { el.setPointerCapture(e.pointerId); } catch { /* Zeiger schon weg */ }
    }
    return (dx / el.getBoundingClientRect().width) * 100;  // auch unter „zoom“ dieselbe Einheit wie clientX
  }
  /** Ob dieser Klick ein Tipp ist und nicht das Ende des Wischens. */
  tapped(e: Event) { return !this.moved || by_key(e); }
  /** Beendet das Wischen. `true`, wenn überhaupt eins begonnen hatte (nicht abgebrochen). */
  up(): boolean { const active = !!this.from; this.from = undefined; return active; }
}

/**
 * Verschluckt den Tipp, der beim Loslassen nach einem langen Druck kommt. Er landet nicht auf dem gedrückten Knopf, sondern auf dem, was
 * inzwischen darunter liegt: Der Hintergrund schlösse das Pop-up gleich wieder, ein Knopf darin schaltete. Der nächste echte Fingerdruck gilt.
 */
function swallow_click() {
  const w = window, eat = (e: Event) => { e.preventDefault(); e.stopImmediatePropagation(); end(); }, up = () => setTimeout(end, 400);
  const end = () => { w.removeEventListener("click", eat, true); w.removeEventListener("pointerdown", end, true); for (const t of UP) w.removeEventListener(t, up, true); };
  w.addEventListener("click", eat, true); w.addEventListener("pointerdown", end, true); for (const t of UP) w.addEventListener(t, up, true);
}
const UP = ["pointerup", "pointercancel", "touchend"];

/** Langer Druck oder Rechtsklick. Danach folgt kein Tipp mehr. */
export class Hold {
  private timer = 0; private x = 0; private y = 0; fired = false;
  down = (e: PointerEvent, run?: () => void) => {
    this.fired = false; this.x = e.clientX; this.y = e.clientY; clearTimeout(this.timer);
    if (run && e.button === 0) this.timer = window.setTimeout(() => { this.fired = true; swallow_click(); run(); }, 450);
  };
  move = (e: PointerEvent) => { if (Math.hypot(e.clientX - this.x, e.clientY - this.y) > 10) clearTimeout(this.timer); };
  up = () => clearTimeout(this.timer);
  /** Ob dieser Klick ein Tipp ist und nicht das Ende des langen Drucks. */
  tapped(e: Event) { return !this.fired || by_key(e); }
  menu = (e: Event, run: () => void) => { e.preventDefault(); clearTimeout(this.timer); if (!this.fired) run(); };
}
