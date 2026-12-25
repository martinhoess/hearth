import { css, html, nothing } from "lit";
import { repeat } from "lit/directives/repeat.js";
import { HearthElement, Arm } from "../base/element.ts";
import { type Hass, lost } from "../base/ha.ts";
import { shared } from "../base/style.ts";
import { t } from "../base/text.ts";
import { line_css, line_parts } from "../blocks/line.ts";
import "../blocks/compose.ts";

interface Item { uid: string; summary: string; status: "needs_action" | "completed" }
/** Was HA nicht angenommen hat. Bleibt stehen, auch wenn das Pop-up inzwischen zu war. */
let rejected: string[] = [];
/** Eine Liste aus Home Assistant, etwa der Einkauf. Antippen hakt ab, noch einmal holt zurück. */
export class HearthList extends HearthElement {
  static override properties = { entity: {}, items: { state: true } };
  declare entity: string; declare items?: Item[] | null;
  private arm = new Arm(this); private stop?: Promise<() => void>;
  /** HA nimmt die Seite nach fünf Minuten im Hintergrund aus dem Dokument und hängt sie später wieder ein. */
  override connectedCallback() { super.connectedCallback(); this.requestUpdate(); }
  override disconnectedCallback() { super.disconnectedCallback(); this.end(); }
  private end() { this.stop?.then((stop) => stop(), () => {}); this.stop = undefined; }
  /** Nach einem Neustart von HA gibt es die Liste kurz nicht, das alte Abo ist dann tot. */
  protected override differs(old: Hass, next: Hass) { const back = lost(old.states[this.entity]) && !lost(next.states[this.entity]); if (back) this.end(); return back; }
  protected override updated() {
    super.updated(); if (this.stop || !this.isConnected) return;
    this.stop = this.hass.connection.subscribeMessage<{ items: Item[] | null }>((e) => { this.items = e.items ?? []; }, { type: "todo/item/subscribe", entity_id: this.entity });
    this.stop.catch(() => { this.items = null; });
  }
  private async add(item: string) { rejected = rejected.filter((x) => x !== item); this.requestUpdate(); if (!(await this.call(this.entity, "todo.add_item", { item }))) { rejected = [...rejected, item]; this.requestUpdate(); } }
  static override styles = [shared, line_css, css`
    :host { display: flex; flex-direction: column; }
    .done { color: var(--h-soft); } .done > span { text-decoration: line-through; }
    .clear { justify-content: center; color: var(--h-soft); font-size: var(--h-s); } .clear.armed { background: color-mix(in srgb, var(--h-bad) 28%, var(--h-raised)); color: var(--h-ink); }
  `];
  protected override render() {
    const all = this.items ?? [], done = all.filter((i) => i.status === "completed"), open = all.filter((i) => i.status !== "completed"), armed = this.arm.is("clear");
    const rows = (list: Item[], checked: boolean) => repeat(list, (i) => i.uid, (i) => html`<button type="button" class="line ${checked ? "done" : ""}" aria-pressed=${checked} @click=${() => this.call(this.entity, "todo.update_item", { item: i.uid, status: checked ? "needs_action" : "completed" })}>${line_parts({ icon: checked ? "check-circle" : "checkbox-blank-circle-outline", name: i.summary })}</button>`);
    return html`<div class="stack">${rows(open, false)}${rejected.map((x) => html`<button type="button" class="line" style="--c:var(--h-bad)" @click=${() => this.add(x)}>${line_parts({ icon: "alert-circle-outline", name: x, note: t("nicht gespeichert, antippen versucht es noch einmal") })}</button>`)}${open.length || rejected.length ? nothing : html`<p class="none">${this.items === undefined ? t("wird geladen …") : this.items === null ? t("Die Liste ist nicht erreichbar.") : t("Die Liste ist leer.")}</p>`}
        ${done.length ? html`<h3>${t("Erledigt")}</h3>${rows(done, true)}<button type="button" class="line clear ${armed ? "armed" : ""}" @click=${() => this.arm.press("clear", true, () => this.call(this.entity, "todo.remove_completed_items"))}>${armed ? t("Wirklich löschen?") : t("Erledigte löschen")}</button>` : nothing}</div>
      <hearth-compose hint=${t("Was fehlt?")} action=${t("Dazu")} symbol="plus" @send=${(e: CustomEvent<string>) => this.add(e.detail)}></hearth-compose>`;
  }
}
customElements.define("hearth-list", HearthList);
