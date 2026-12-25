import { css, html, nothing } from "lit";
import { icon } from "../base/icon.ts";

/** Zeile, die nur etwas anzeigt oder als Ganzes angetippt wird. `line_css` gehört in die Karte, die sie benutzt. */
export const line_css = css`
  .line { display: flex; align-items: center; gap: 12px; inline-size: 100%; min-block-size: 52px; padding-inline: 14px; border-radius: var(--h-r-card); background: var(--h-card); text-align: start; font-size: var(--h-m); line-height: 1.25; color: inherit; text-decoration: none; }
  .line > ha-icon { color: var(--c, var(--h-soft)); }
  .line > span { flex: 1; } .line small { display: block; font-size: var(--h-xs); color: var(--h-soft); }
  .line > b { font-weight: 300; white-space: nowrap; font-variant-numeric: tabular-nums; } .line > b i { font-style: normal; font-size: var(--h-s); color: var(--h-soft); }
  .none { color: var(--h-soft); font-size: var(--h-s); padding: 10px 6px; }
  .level { inline-size: 58px; block-size: 6px; border-radius: 3px; background: var(--h-high); overflow: hidden; flex: none; } .level i { display: block; block-size: 100%; background: var(--c); }
`;
export const level = (percent: number) => html`<div class="level"><i style="inline-size:${Math.max(0, Math.min(100, percent))}%"></i></div>`;
export const line = (o: { icon: string; name: unknown; note?: unknown; value?: unknown; unit?: string; color?: string; extra?: unknown }) =>
  html`<div class="line" style=${o.color ? `--c:var(--h-${o.color})` : ""}>${line_parts(o)}</div>`;
export const line_parts = (o: { icon: string; name: unknown; note?: unknown; value?: unknown; unit?: string; extra?: unknown }) =>
  html`${icon(o.icon)}<span>${o.name}${o.note ? html`<small>${o.note}</small>` : nothing}</span>${o.extra ?? nothing}${o.value === undefined ? nothing : html`<b>${o.value}${o.unit ? html` <i>${o.unit}</i>` : nothing}</b>`}`;
