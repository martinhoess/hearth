import { css, html, nothing } from "lit";
import { HearthElement } from "../base/element.ts";
import { shared } from "../base/style.ts";
import { t } from "../base/text.ts";
import { line_css } from "../blocks/line.ts";
import "../blocks/compose.ts";
import type { Config } from "../base/ha.ts";

type Say = { who: "me" | "bot"; text: string };
interface Answer { response: { speech?: { plain?: { speech?: string } } }; conversation_id?: string | null }
/** Das Gespräch bleibt, solange die Seite offen ist, auch wenn das Pop-up zugeht. */
const chat = { said: [] as Say[], id: undefined as string | undefined, busy: false };
const WAIT = 90e3;
/** Was das Gespräch gerade zeigt, Pop-up und Karten. Die Antwort kommt oft erst, wenn die Seite zu und wieder auf ist. */
const shown = new Set<HearthAgent>();

/** Gespräch mit einem Agenten von Home Assistant. */
export class HearthAgent extends HearthElement {
  static override properties = { config: { attribute: false } };
  declare config: Config;
  override connectedCallback() { super.connectedCallback(); shown.add(this); }
  override disconnectedCallback() { super.disconnectedCallback(); shown.delete(this); }
  private ask(text: string) {
    const agent = this.config.agent; if (!agent || !text || chat.busy) return;
    const say = (who: Say["who"], text: string) => { chat.said.push({ who, text }); for (const x of shown) x.scroll_down(); }, silent = () => { if (!waiting) return; waiting = chat.busy = false; say("bot", t("Keine Antwort bekommen. Ein Befehl kann trotzdem ausgeführt sein.")); };
    let waiting = chat.busy = true; say("me", text);
    const late = window.setTimeout(silent, WAIT);
    this.hass.callWS<Answer>({ type: "conversation/process", agent_id: agent, text, language: this.config.language ?? this.hass.language, ...(chat.id ? { conversation_id: chat.id } : {}) }).then((a) => {
      if (waiting) waiting = chat.busy = false;  // kommt sie doch noch später, steht sie trotzdem da
      chat.id = a.conversation_id ?? chat.id; say("bot", a.response.speech?.plain?.speech || t("Fertig, ohne Antworttext."));
    }).catch(silent).finally(() => clearTimeout(late));
  }
  /** Nur dort wird gerollt, als Karte risse es das ganze Dashboard mit. */
  private get in_sheet() { for (let e: Element | undefined = this; (e = (e.getRootNode() as ShadowRoot).host); ) if (/^hearth-(sheet|popup)$/.test(e.localName)) return true; return false; }
  /** Ein Element hinter dem Eingabefeld: Das Feld selbst klebt am Rand und gilt in Safari deshalb immer als sichtbar. */
  scroll_down() { this.requestUpdate(); if (this.in_sheet) this.updateComplete.then(() => this.renderRoot.querySelector(".end")?.scrollIntoView({ block: "end" })); }
  protected override firstUpdated() { if (chat.said.length) window.setTimeout(() => this.scroll_down(), 60); }  // nachdem die Seite oben angefangen hat
  static override styles = [shared, line_css, css`
    .said { padding: 10px 14px; border-radius: var(--h-r-card); max-inline-size: 85%; inline-size: fit-content; background: var(--h-card); white-space: pre-line; overflow-wrap: anywhere; user-select: text; -webkit-user-select: text; }
    .me { justify-self: end; background: var(--h-raised); } .wait { color: var(--h-soft); }
    .end { scroll-margin-block-end: 120px; }  /* bis ganz ans Ende, auch über den Rand darunter */
    :host { display: flex; flex-direction: column; }
  `];
  protected override render() {
    const agent = this.config.agent; if (!agent) return nothing;
    return html`<div class="stack" role="log">${chat.said.map((x) => html`<p class="said ${x.who}">${x.text}</p>`)}${chat.busy ? html`<p class="said wait">${t("denkt nach …")}</p>` : nothing}</div>
      <hearth-compose hint=${t("Frage oder Befehl")} ?busy=${chat.busy} @send=${(e: CustomEvent<string>) => this.ask(e.detail)}></hearth-compose><i class="end"></i>`;
  }
}
customElements.define("hearth-agent", HearthAgent);
