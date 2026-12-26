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
export const transform = (v: View) => (v.zoom === 1 ? "none" : `translate(${(v.x * 100).toFixed(3)}%, ${(v.y * 100).toFixed(3)}%) scale(${v.zoom.toFixed(3)})`);
