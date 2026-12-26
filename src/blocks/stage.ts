import { css } from "lit";
/** Große Bühne am Desktop: Bild über die ganze Breite, Text links oben, ein zweites Bild klein rechts oben, runde Bedienleisten darunter. Gemeinsam für Kameras und Drucker. */
export const stage_css = css`
  .stage { position: relative; border-radius: 22px; overflow: hidden; background: radial-gradient(70% 80% at 56% 58%, #2c3135, #17191a 75%); }
  .shot, .shot > hearth-embed, .shot > hearth-solid { position: absolute; inset: 0; inline-size: 100%; block-size: 100%; }
  .shot.small { z-index: 2; inset: 22px 22px auto auto; inline-size: 24%; block-size: auto; aspect-ratio: 16 / 9; border-radius: var(--h-r-card); overflow: hidden; background: #1d2022; box-shadow: 0 0 0 1px rgb(255 255 255 / .14), 0 10px 30px rgb(0 0 0 / .4); } .shot.small:hover { box-shadow: 0 0 0 2px var(--c, var(--h-good)), 0 10px 30px rgb(0 0 0 / .4); }
  .small > :is(hearth-embed, hearth-solid) { pointer-events: none; } .small button { position: absolute; inset: 0; inline-size: 100%; } .small em { position: absolute; inset: auto auto 8px 10px; font-style: normal; font-size: var(--h-xs); font-weight: 500; background: rgb(12 13 13 / .7); border-radius: 10px; padding: 2px 9px; }
  .shade { position: absolute; inset: 0; background: linear-gradient(105deg, rgb(12 13 13 / .72), transparent 48%), linear-gradient(0deg, rgb(12 13 13 / .82), transparent 32%); pointer-events: none; }
  .head { position: absolute; inset: 26px auto auto 30px; display: grid; pointer-events: none; text-shadow: 0 1px 8px rgb(12 13 13 / .7); } .head b { font-weight: 300; font-size: 4.5rem; line-height: .95; letter-spacing: -.03em; font-variant-numeric: tabular-nums; } .head.now b { font-size: 3.5rem; }
  .head span { font-size: var(--h-l); line-height: 1.3; margin-block-start: 14px; max-inline-size: 22ch; text-wrap: balance; } .head small { font-size: var(--h-m); color: rgb(255 255 255 / .75); }
  .bar { display: flex; gap: 10px; } .group { display: flex; align-items: center; padding: 4px; border-radius: 26px; background: var(--h-card); } .group button { inline-size: 44px; block-size: 44px; border-radius: 50%; display: grid; place-items: center; } .group button:hover:not(:disabled) { background: var(--h-raised); } .group button:disabled { opacity: .3; }
  .choice { flex: 1; } .choice button { flex: 1; inline-size: auto; border-radius: 22px; display: flex; align-items: center; justify-content: center; gap: 8px; color: var(--h-soft); font-size: var(--h-s); } .choice button[aria-pressed="true"] { background: var(--h-high); color: var(--h-ink); } .choice ha-icon { --mdc-icon-size: 20px; }
`;
