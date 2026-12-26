import { t } from "../base/text.ts";
import type { Shape } from "../base/gcode.ts";

const VERTEX = "attribute vec3 p,n;uniform mat3 R;uniform vec2 s;uniform vec3 o;varying float l;void main(){vec3 q=R*(p-vec3(0,0,o.z)),m=R*n;if(m.z<0.)m=-m;l=.42+.58*max(0.,dot(m,normalize(vec3(-.35,.55,.75))));gl_Position=vec4(q.xy*s+o.xy,-q.z*.002,1);}";
const FRAGMENT = "precision mediump float;varying float l;uniform vec4 c;void main(){gl_FragColor=vec4(c.rgb*l*c.a,c.a);}";
let drawable: boolean | undefined;
/** Ohne WebGL, etwa ohne Hardwarebeschleunigung, bleibt die Kamera groß. */
export const can_draw = () => { if (drawable === undefined) { const gl = document.createElement("canvas").getContext("webgl"); drawable = !!gl; gl?.getExtension("WEBGL_lose_context")?.loseContext(); } return drawable; };
/** Farbe des Filaments. Fast Schwarzes wird aufgehellt, sonst verschwindet das Teil vor dem dunklen Grund. */
export function tint(hex: string | undefined): [number, number, number] { const v = parseInt((hex ?? "#f98c36").slice(1), 16), c = [v >> 16, (v >> 8) & 255, v & 255].map((x) => x / 255), light = 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2], lift = Math.max(0, 0.32 - light); return c.map((x) => x + lift) as [number, number, number]; }
/** Das Teil in 3D: gedruckte Schichten deckend, der Rest als Schatten. Ziehen oder Pfeiltasten drehen. Gezeichnet wird nur, wenn sich etwas ändert. */
export class HearthSolid extends HTMLElement {
  private canvas = document.createElement("canvas"); private gl?: WebGLRenderingContext | null; private at: Record<string, WebGLUniformLocation | null> = {}; private _shape?: Shape; private _layer = 0; private _color?: string;
  private grid = { from: 0, count: 0 }; private tilt = -1.12; private turn = 0.5; private from?: { x: number; y: number }; private frame = 0; private size = new ResizeObserver(() => this.soon());
  set shape(s: Shape | undefined) { if (s === this._shape) return; this._shape = s; this.fill(); this.soon(); }
  set layer(n: number) { if (n === this._layer) return; this._layer = n; this.soon(); }
  set color(c: string | undefined) { if (c === this._color) return; this._color = c; this.soon(); }
  connectedCallback() {
    this.style.cssText = "display:block;touch-action:none;cursor:grab"; this.tabIndex = 0; this.setAttribute("role", "img"); this.setAttribute("aria-label", t("Das Teil in 3D, Ziehen dreht es")); this.canvas = document.createElement("canvas"); this.canvas.style.cssText = "display:block;inline-size:100%;block-size:100%"; this.replaceChildren(this.canvas);
    this.gl = this.canvas.getContext("webgl", { antialias: true, alpha: true }); this.setup(); this.fill(); this.size.observe(this);
    this.canvas.addEventListener("webglcontextlost", (e) => e.preventDefault()); this.canvas.addEventListener("webglcontextrestored", () => { this.setup(); this.fill(); this.soon(); }); this.soon();
    this.onpointerdown = (e) => { this.from = { x: e.clientX, y: e.clientY }; try { this.setPointerCapture(e.pointerId); } catch { /* Zeiger schon weg */ } };
    this.onpointermove = (e) => { if (!this.from) return; this.rotate((e.clientX - this.from.x) * 0.01, (e.clientY - this.from.y) * 0.01); this.from = { x: e.clientX, y: e.clientY }; };
    this.onpointerup = this.onpointercancel = () => { this.from = undefined; };
    this.onkeydown = (e) => { const by = ({ ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0], ArrowUp: [0, -0.15], ArrowDown: [0, 0.15] } as Record<string, [number, number]>)[e.key]; if (by) { e.preventDefault(); this.rotate(...by); } };
  }
  /** Browser erlauben nur wenige WebGL-Flächen zugleich, deshalb gleich zurückgeben. */
  disconnectedCallback() { cancelAnimationFrame(this.frame); this.frame = 0; this.size.disconnect(); this.gl?.getExtension("WEBGL_lose_context")?.loseContext(); this.gl = undefined; }
  private rotate(turn: number, tilt: number) { this.turn += turn; this.tilt = Math.min(-0.15, Math.max(-Math.PI / 2, this.tilt + tilt)); this.soon(); }
  private soon() { if (!this.frame && this.gl) this.frame = requestAnimationFrame(() => { this.frame = 0; this.draw(); }); }
  private setup() {
    const gl = this.gl; if (!gl) return; const program = gl.createProgram()!;
    for (const [type, code] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) { const s = gl.createShader(type)!; gl.shaderSource(s, code); gl.compileShader(s); gl.attachShader(program, s); }
    gl.linkProgram(program); gl.useProgram(program); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); ["p", "n"].forEach((name, k) => { const at = gl.getAttribLocation(program, name); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 3, gl.FLOAT, false, 24, k * 12); });
    for (const name of ["R", "s", "o", "c"]) this.at[name] = gl.getUniformLocation(program, name); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 0);
  }
  private fill() {
    const gl = this.gl, s = this._shape; if (!gl || !s) return; const r = Math.ceil(s.radius / 15) * 15 + 15, lines: number[] = [];
    for (let k = -r; k <= r; k += 15) lines.push(k, -r, 0, 0, 0, 1, k, r, 0, 0, 0, 1, -r, k, 0, 0, 0, 1, r, k, 0, 0, 0, 1);
    gl.bufferData(gl.ARRAY_BUFFER, s.corners.byteLength + lines.length * 4, gl.STATIC_DRAW); gl.bufferSubData(gl.ARRAY_BUFFER, 0, s.corners); gl.bufferSubData(gl.ARRAY_BUFFER, s.corners.byteLength, new Float32Array(lines)); this.grid = { from: s.corners.length / 6, count: lines.length / 6 };
  }
  private draw() {
    const gl = this.gl, s = this._shape, box = this.getBoundingClientRect(); if (!gl || !s || !box.width) return; const w = Math.round(box.width * devicePixelRatio), h = Math.round(box.height * devicePixelRatio); if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; }
    gl.viewport(0, 0, w, h); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const ca = Math.cos(this.tilt), sa = Math.sin(this.tilt), cb = Math.cos(this.turn), sb = Math.sin(this.turn), scale = 1.35 / Math.max(s.height + s.radius * 0.9, (s.radius * 2.1 * h) / w), all = s.ends.at(-1)!, done = this._layer > 0 ? s.ends[Math.min(this._layer, s.ends.length) - 1] : 0;
    gl.uniformMatrix3fv(this.at.R, false, [cb, ca * sb, sa * sb, -sb, ca * cb, sa * cb, 0, -sa, ca]); gl.uniform2f(this.at.s, (scale * h) / w, scale); gl.uniform3f(this.at.o, w > 500 * devicePixelRatio ? 0.1 : 0, 0, s.height * 0.45);
    const paint = (mode: number, from: number, count: number, r: number, g: number, b: number, a: number) => { gl.uniform4f(this.at.c, r, g, b, a); gl.drawArrays(mode, from, count); };
    gl.depthMask(false); paint(gl.LINES, this.grid.from, this.grid.count, 0.62, 0.66, 0.7, 0.2); gl.depthMask(true); paint(gl.TRIANGLES, 0, done, ...tint(this._color), 1); gl.depthMask(false); paint(gl.TRIANGLES, done, all - done, 0.8, 0.76, 0.7, 0.13);
  }
}
customElements.define("hearth-solid", HearthSolid);
