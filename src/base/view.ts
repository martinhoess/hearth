/** Ausschnitt eines Bildes: Vergrößerung und linke obere Ecke, in Teilen der Bühne. Das Bild deckt die Bühne immer ganz. */
export interface View { zoom: number; x: number; y: number }
export const WHOLE: View = { zoom: 1, x: 0, y: 0 }, CLOSEST = 8;
const keep = (v: number, zoom: number) => Math.min(0, Math.max(1 - zoom, v)) || 0;
/** Vergrößert um `by`. Der Punkt `px`, `py` (Teile der Bühne) bleibt unter dem Zeiger. */
export function zoomed(v: View, by: number, px = 0.5, py = 0.5): View {
  const raw = Math.min(CLOSEST, Math.max(1, v.zoom * by)), zoom = by < 1 && raw < 1.02 ? 1 : raw, f = zoom / v.zoom;
  return { zoom, x: keep(px - (px - v.x) * f, zoom), y: keep(py - (py - v.y) * f, zoom) };
}
export const moved = (v: View, dx: number, dy: number): View => ({ zoom: v.zoom, x: keep(v.x + dx, v.zoom), y: keep(v.y + dy, v.zoom) });
/** Wie weit das Nächste gescrollt ist, worin ein Element steckt, auch durch mehrere Shadow DOMs. Was hinter einem Pop-up gescrollt ist, zählt nicht. */
export function rolled_of(el: Element): number {
  for (let n: Node | null = el; n; n = n instanceof ShadowRoot ? n.host : n.parentNode) if (n instanceof Element && /auto|scroll/.test(getComputedStyle(n).overflowY)) return n.scrollTop;
  return document.scrollingElement?.scrollTop ?? 0;
}
/** Mausrad oder Trackpad: vergrößert an der Stelle des Zeigers. Beim Ganzen rollt es nach unten die Seite, und nach oben erst einmal bis zu deren Anfang. */
export class Wheel {
  private passed = 0;
  /** `undefined` heißt, das Rad gehört der Seite. `rolled` ist, wie weit sie gescrollt ist, `alone` gilt im Vollbild. */
  turn(v: View, e: WheelEvent, box: DOMRect, rolled: number, alone = false): View | undefined {
    const pinch = e.ctrlKey; if (v.zoom === 1 && !pinch && !alone && (e.deltaY > 0 || rolled > 0 || Date.now() - this.passed < 300)) { this.passed = Date.now(); return undefined; }
    e.preventDefault(); return zoomed(v, Math.exp(-e.deltaY * (e.deltaMode ? 33 : 1) * (pinch ? 0.01 : 0.002)), (e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height);
  }
}
export const transform = (v: View) => (v.zoom === 1 ? "none" : `translate(${(v.x * 100).toFixed(3)}%, ${(v.y * 100).toFixed(3)}%) scale(${v.zoom.toFixed(3)})`);
