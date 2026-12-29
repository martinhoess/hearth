/** Macht aus dem Verzeichnis Elemente. Seite, Bausteine, Pop-up und einzelne Karte zeichnen Teile nur hierüber. */
import { css, html, noChange, nothing } from "lit";
import { Directive, type ElementPart, directive } from "lit/directive.js";
import { repeat } from "lit/directives/repeat.js";
import { html as with_tag, unsafeStatic } from "lit/static-html.js";
import { type Config, type Hass, type Room, resolve_room } from "../base/ha.ts";
import { type Item, board_of } from "../base/layout.ts";
import { DETAILS, type Look, PARTS, type Size, VIEWS, has, look_of, room_of, split } from "../base/parts.ts";
import { t } from "../base/text.ts";

/** Setzt Eigenschaften und Attribute, die erst das Verzeichnis nennt. */
const assign = directive(class extends Directive {
  private attrs: string[] = [];
  render(_props: Record<string, unknown>, _attrs: string[]) { return noChange; }
  override update(part: ElementPart, [props, attrs]: [Record<string, unknown>, string[]]) {
    Object.assign(part.element, props);
    for (const a of this.attrs) if (!attrs.includes(a)) part.element.removeAttribute(a); for (const a of attrs) part.element.setAttribute(a, ""); this.attrs = attrs; return noChange;
  }
});
interface More { props?: Record<string, unknown>; cls?: string; style?: string }
/** Ein Element aus dem Verzeichnis, ohne Hülle: Die würde bei jeder Änderung mitzeichnen. */
export function make(look: Look, c: Config, ref = "", { props, cls, style }: More = {}) {
  const tag = unsafeStatic(look.tag); return with_tag`<${tag} data-hass class=${cls ?? nothing} style=${style ?? nothing} .config=${c} ${assign({ ...look.props?.(c, ref), ...props }, look.attrs ?? [])}></${tag}>`;
}

export const MOST_KEYS = 5;
/** Knöpfe einer Raumkarte: eingestellte Plätze oder die ersten Geräte des Raums. */
export const card_keys = (h: Hass, room: Room, c: Config) => (room.keys ?? (h.areas[room.area] ? resolve_room(h, room, c).devices : [])).slice(0, MOST_KEYS);

export interface Around { /** ein Pop-up liegt darüber */ still?: boolean; /** Räume für „rooms“ */ rest?: Room[]; /** Spalten für „rooms“ */ columns?: number }
/** Ein Teil in voller Breite. Ohne die nötige Einstellung bleibt es weg. */
export function draw_part(h: Hass, c: Config, path: string, size: Size, around: Around = {}): unknown {
  const [name, ref] = split(path), p = PARTS[name]; if (!p || !has(c, p.needs)) return nothing;
  if (name === "rooms") return draw_grid(h, c, [{ path, size }], around.columns ?? (size === "flat" || c.desk ? 2 : 1), around);
  return make((size === "tall" && p.tall) || p.flat, c, ref, p.live ? { props: { still: !!around.still } } : {});
}
/** Räume und andere Zellen nebeneinander: erst Karten mit Knöpfen, dann flache. In drei Spalten steht das Wetter rechts neben den flachen. */
export function draw_grid(h: Hass, c: Config, items: Pick<Item, "path" | "size">[], columns: number, { rest = c.rooms }: Around = {}) {
  const cells = items.flatMap((i) => { const [name, ref] = split(i.path), size = i.size ?? "flat"; return name === "rooms" ? rest.map((r) => ({ name: "room", ref: r.area, size })) : has(c, PARTS[name]?.needs) ? [{ name, ref, size }] : []; });
  const tall = cells.filter((x) => x.name === "house" || (x.name === "room" && x.size === "tall" && card_keys(h, room_of(c, x.ref), c).length)), others = cells.filter((x) => !tall.includes(x)), pinned = columns === 3 ? others.filter((x) => x.name === "sky") : [], flat = others.filter((x) => !pinned.includes(x));
  const cell = (x: (typeof cells)[number], low: boolean, style?: string) => { const p = PARTS[x.name]; return make((x.size === "tall" && p.tall) || p.flat, c, x.ref, { cls: low && x.size === "tall" ? "low" : undefined, style }); };
  return html`<div class="rooms" style="--n:${columns}">${repeat([...tall.map((x) => ({ x, low: false, style: undefined as string | undefined })), ...pinned.map((x) => ({ x, low: false, style: `grid-column:3;grid-row:${Math.ceil(tall.length / 3) + 1} / span 2` })), ...flat.map((x) => ({ x, low: true, style: undefined }))], ({ x }) => x.name + "/" + x.ref, ({ x, low, style }) => cell(x, low, style))}</div>`;
}
export const grid_css = css`.rooms { display: grid; grid-template-columns: repeat(var(--n, 2), minmax(0, 1fr)); gap: var(--h-gap, 8px); } .low { min-block-size: 64px; } hearth-sky { min-block-size: 168px; }`;

/** Inhalt einer Seite, eines Raums, eines Geräts. Fehlt die Einstellung dafür, steht das da. */
export function draw_view(c: Config, path: string, { still = false }: Around = {}): unknown {
  const [kind, ref] = split(path); if (kind !== "page") { const x = DETAILS[kind] ?? DETAILS.device; return make(look_of(c, x)!, c, ref); }
  const page = board_of(c).pages[ref], view = VIEWS[ref], look = view && look_of(c, view), say = (text: string) => html`<p>${text}</p>`;
  if (page?.blocks) return make({ tag: "hearth-blocks" }, c, "", { props: { blocks: page.blocks, still } });
  if (!view) return say(t("Diese Seite hat noch keine Bausteine."));
  return !look && view.desk ? say(t("Die Seite „{}“ gibt es nur am Desktop.", t(view.name))) : !has(c, view.needs) || !look ? say(t("Für „{}“ fehlt „{}“ in der Einstellung der Karte.", t(view.name), view.needs)) : make(look, c);
}
