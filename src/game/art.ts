/** Scenery: themes, parallax layers, terrain chunks. Everything is painted by code and baked into canvases. */
import { groundAt, type Level } from "./world";

export type C = CanvasRenderingContext2D;
export type Cv = HTMLCanvasElement;
export interface Theme {
  sky: [string, string, string]; sun: [number, number, number]; sunC: string; haze: string;
  far: string; mid: string; near: string; leaf: [string, string, string]; earth: [string, string]; rock: string;
  rays: number; fg: string; dust: string; mote: "pollen" | "firefly" | "ash" | "spore" | "mist"; bg: "forest" | "cave" | "ruins" | "hills";
  flower: string[]; water: [string, string]; dark?: number; music: number;
}

export const THEMES: Record<string, Theme> = {
  dawn: { sky: ["#3f8fa8", "#9fd6c2", "#ffe9b0"], sun: [0.7, 0.3, 1], sunC: "#fff3c4", haze: "#cdeccb", far: "#8cc7b4", mid: "#4f9c8a", near: "#1f5f57", leaf: ["#1c6b45", "#46a544", "#c5e65a"], earth: ["#8a5a3a", "#2b1a1c"], rock: "#a58a6c", rays: 0.5, fg: "#0b2f2e", dust: "#fff4b8", mote: "pollen", bg: "forest", flower: ["#ff7f9c", "#ffd24a", "#ffffff"], water: ["#5fd0c8", "#0f5a72"], music: 0 },
  emerald: { sky: ["#1f7d77", "#6cc7a0", "#e4f7b4"], sun: [0.35, 0.18, 0.9], sunC: "#f6ffc9", haze: "#b5e6ae", far: "#74bf96", mid: "#33876a", near: "#12493f", leaf: ["#0f5a3c", "#2f9a48", "#a9dd4e"], earth: ["#75523a", "#20181d"], rock: "#8d9a82", rays: 0.65, fg: "#062824", dust: "#efffb0", mote: "pollen", bg: "forest", flower: ["#ff9a3d", "#f45d7e", "#ffe26b"], water: ["#4fc7b0", "#0b4a5a"], music: 1 },
  meadow: { sky: ["#4a8fd6", "#a7d8ee", "#ffe3cf"], sun: [0.76, 0.24, 1.1], sunC: "#fffbe0", haze: "#e3f1e2", far: "#a5cfd0", mid: "#7dbb8f", near: "#4b9a63", leaf: ["#3c8f4c", "#79c455", "#e2ee76"], earth: ["#9a6b42", "#3a2420"], rock: "#b8a586", rays: 0.35, fg: "#1b5a44", dust: "#ffffff", mote: "pollen", bg: "hills", flower: ["#ff6f91", "#ffc93c", "#fff", "#b47cff"], water: ["#6cd3e0", "#1a6a94"], music: 2 },
  river: { sky: ["#2a86a8", "#8fdcd6", "#fff0c2"], sun: [0.55, 0.22, 1], sunC: "#fffbd8", haze: "#c8f0df", far: "#86cdbd", mid: "#3f9d8b", near: "#175a58", leaf: ["#136650", "#36a864", "#bfe862"], earth: ["#86603f", "#241d22"], rock: "#93a59a", rays: 0.45, fg: "#063236", dust: "#e8fffb", mote: "mist", bg: "forest", flower: ["#ff8fb8", "#ffe26b", "#fff"], water: ["#58d6cf", "#0c4f70"], music: 3 },
  canopy: { sky: ["#3c74c0", "#9fd0e6", "#ffe7a8"], sun: [0.25, 0.25, 1.2], sunC: "#fff6cf", haze: "#e6efcf", far: "#a4cdbd", mid: "#6aa67f", near: "#2f6a4c", leaf: ["#2a7138", "#6ab23f", "#e8e25a"], earth: ["#80573a", "#281a1b"], rock: "#a8987a", rays: 0.55, fg: "#113a2b", dust: "#fff2b0", mote: "mist", bg: "forest", flower: ["#ffb03d", "#ff6f6f", "#fff"], water: ["#5fd0c8", "#0f5a72"], music: 4 },
  storm: { sky: ["#5b2a3a", "#c95f3c", "#ffc46b"], sun: [0.2, 0.42, 1.3], sunC: "#ffe2a0", haze: "#f0a566", far: "#cf7f56", mid: "#8d4a44", near: "#4a2632", leaf: ["#5a4a26", "#9c8a34", "#e9c457"], earth: ["#8f4f34", "#2a1420"], rock: "#a5745a", rays: 0.3, fg: "#260f1c", dust: "#ffd08a", mote: "ash", bg: "forest", flower: ["#ff7a4a", "#ffc93c"], water: ["#c98a5a", "#4a2632"], music: 5 },
  cave: { sky: ["#0a0f2c", "#152a5c", "#2a5f8f"], sun: [0.5, 0.5, 1.4], sunC: "#4fd0ff", haze: "#2d6aa0", far: "#22497f", mid: "#17305f", near: "#0d1b40", leaf: ["#10506a", "#1fa39a", "#7dffd4"], earth: ["#3a3f74", "#0a0b22"], rock: "#6a74b8", rays: 0.2, fg: "#050820", dust: "#8dfff0", mote: "firefly", bg: "cave", flower: ["#66fff0", "#b98cff", "#ff8ef0"], water: ["#3ce0e6", "#0b2a6a"], dark: 0.4, music: 6 },
  gold: { sky: ["#2a0f3f", "#7a2a6a", "#ff9e5a"], sun: [0.5, 0.45, 1.5], sunC: "#ffd27a", haze: "#c25a78", far: "#8a3a78", mid: "#55245f", near: "#2c1240", leaf: ["#5a2a6a", "#c24a86", "#ffc76a"], earth: ["#6a3568", "#1b0a26"], rock: "#b06a9a", rays: 0.4, fg: "#160620", dust: "#ffe08a", mote: "spore", bg: "cave", flower: ["#ffd24a", "#ff8ec0", "#fff0b0"], water: ["#ff9e7a", "#4a1450"], music: 7 },
  ruins: { sky: ["#2b2f63", "#7a6aa8", "#ffc9a0"], sun: [0.62, 0.4, 1.1], sunC: "#ffe6bd", haze: "#c49fb8", far: "#8f84b4", mid: "#54598c", near: "#252d56", leaf: ["#1d5a52", "#3f9a72", "#b6d978"], earth: ["#7a7488", "#1c1a30"], rock: "#b3aabb", rays: 0.4, fg: "#0e1230", dust: "#ffd9a8", mote: "firefly", bg: "ruins", flower: ["#ff9ac0", "#c99cff", "#ffe08a"], water: ["#7a9ad8", "#1c2454"], music: 8 },
  drought: { sky: ["#240d2a", "#7a2338", "#ff7a3d"], sun: [0.5, 0.5, 1.7], sunC: "#ffb066", haze: "#a83a3c", far: "#7a2a40", mid: "#4c1b36", near: "#260e24", leaf: ["#4a2a2a", "#8a5230", "#d99a4a"], earth: ["#7c3f33", "#1c0a16"], rock: "#9a5f50", rays: 0.25, fg: "#14060f", dust: "#ffb066", mote: "ash", bg: "ruins", flower: ["#ff6a3d"], water: ["#c98a5a", "#4a2632"], music: 9 },
};

export const TAU = Math.PI * 2;
export const hash = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export const rng = (seed: number) => { let a = seed | 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const rgb = (h: string) => { const v = h.length === 4 ? h.slice(1).replace(/./g, "$&$&") : h.slice(1); return [0, 2, 4].map((i) => parseInt(v.slice(i, i + 2), 16)); };
export const mix = (a: string, b: string, k: number) => { const x = rgb(a), y = rgb(b); return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * Math.max(0, Math.min(1, k))).toString(16).padStart(2, "0")).join(""); };
export const alpha = (h: string, a: number) => `rgba(${rgb(h).join(",")},${a})`;
export function canvas(w: number, h: number): [Cv, C] {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h));
  return [c, c.getContext("2d")!];
}
export const lin = (c: C, x0: number, y0: number, x1: number, y1: number, stops: [number, string][]) => { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, s]) => g.addColorStop(o, s)); return g; };
export const rad = (c: C, x: number, y: number, r: number, stops: [number, string][]) => { const g = c.createRadialGradient(x, y, 0, x, y, r); stops.forEach(([o, s]) => g.addColorStop(o, s)); return g; };

const glows = new Map<string, Cv>();
/** Soft additive light; one cached sprite per colour. */
export function glow(c: C, x: number, y: number, r: number, color: string, a = 1) {
  let s = glows.get(color);
  if (!s) { const [cv, g] = canvas(128, 128); g.fillStyle = rad(g, 64, 64, 64, [[0, alpha(color, 1)], [0.25, alpha(color, 0.45)], [0.6, alpha(color, 0.1)], [1, alpha(color, 0)]]); g.fillRect(0, 0, 128, 128); glows.set(color, (s = cv)); }
  const old = c.globalAlpha, op = c.globalCompositeOperation;
  c.globalAlpha = old * a; c.globalCompositeOperation = "lighter";
  c.drawImage(s, x - r, y - r, r * 2, r * 2);
  c.globalAlpha = old; c.globalCompositeOperation = op;
}

export function leaf(c: C, x: number, y: number, len: number, w: number, rot: number, color: string, vein?: string) {
  c.save(); c.translate(x, y); c.rotate(rot);
  c.fillStyle = color; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(len * 0.45, -w, len, 0); c.quadraticCurveTo(len * 0.45, w, 0, 0); c.fill();
  if (vein) { c.strokeStyle = vein; c.lineWidth = Math.max(0.6, w * 0.09); c.beginPath(); c.moveTo(0, 0); c.lineTo(len * 0.92, 0); c.stroke(); }
  c.restore();
}

/** Foliage mass: leaves from shadow at the bottom to lit tips at the top-left. */
function clump(c: C, x: number, y: number, rx: number, ry: number, col: [string, string, string], r: () => number, n: number, size: number) {
  c.fillStyle = col[0]; c.beginPath(); c.ellipse(x, y, rx * 0.66, ry * 0.6, 0, 0, TAU); c.fill();
  n = Math.round(n * 1.6);
  const spots = Array.from({ length: n }, () => { const a = r() * TAU, d = r() ** 0.42; return [Math.cos(a) * d, Math.sin(a) * d]; }).sort((p, q) => q[1] - p[1]);
  for (const [u, v] of spots) {
    const light = Math.max(0, Math.min(1, 0.5 - v * 0.55 - u * 0.15 + (r() - 0.5) * 0.5));
    const color = light < 0.5 ? mix(col[0], col[1], light * 2) : mix(col[1], col[2], (light - 0.5) * 1.5);
    leaf(c, x + u * rx, y + v * ry, size * (0.7 + r() * 0.8), size * 0.34, Math.atan2(v + 0.35, u) + (r() - 0.5) * 1.5, color);
  }
}

function trunk(c: C, x: number, y0: number, y1: number, w: number, dark: string, lit: string, r: () => number) {
  const bend = (r() - 0.5) * w * 1.6;
  const path = () => { c.beginPath(); c.moveTo(x - w * 0.42 + bend, y0); c.bezierCurveTo(x - w * 0.4 + bend * 0.4, y0 + (y1 - y0) * 0.4, x - w * 0.5, y1 - w * 1.6, x - w * 1.25, y1); c.lineTo(x + w * 1.25, y1); c.bezierCurveTo(x + w * 0.5, y1 - w * 1.6, x + w * 0.4 + bend * 0.4, y0 + (y1 - y0) * 0.4, x + w * 0.42 + bend, y0); c.closePath(); };
  path(); c.fillStyle = lin(c, x - w * 0.6, 0, x + w * 0.7, 0, [[0, mix(dark, lit, 0.3)], [0.22, lit], [0.55, mix(dark, lit, 0.35)], [1, dark]]); c.fill();
  c.save(); path(); c.clip();
  for (let i = 0; i < 16; i++) {
    const u = (r() - 0.5) * w, v = y0 + r() * (y1 - y0), l = 40 + r() * 150;
    c.strokeStyle = alpha(r() < 0.6 ? dark : lit, 0.35); c.lineWidth = 1 + r() * w * 0.05;
    c.beginPath(); c.moveTo(x + u + bend * 0.5, v); c.quadraticCurveTo(x + u * 0.9 + 4, v + l / 2, x + u, v + l); c.stroke();
  }
  c.restore();
}

function hang(c: C, x: number, y: number, len: number, color: string, r: () => number) {
  c.strokeStyle = color; c.lineWidth = 1.5 + r() * 2; const s = (r() - 0.5) * 40;
  c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + s, y + len * 0.6, x + s * 0.4, y + len); c.stroke();
  for (let k = 0.2; k < 1; k += 0.12) leaf(c, x + s * k * 0.8, y + len * k, 11, 4, r() * TAU, color);
}

export interface Layer { cv: Cv; w: number; h: number; f: number; m: number }
export interface Scene { sky: Cv; layers: Layer[]; fg: Layer; rays: Cv }

/** Bake the parallax for a view of w×h world units; `s` = device pixels per unit. */
export function bakeScene(T: Theme, w: number, h: number, s: number, seed: number): Scene {
  const [sky, k] = canvas(w * s * 0.5, h * s * 0.5);
  k.scale(s * 0.5, s * 0.5);
  k.fillStyle = lin(k, 0, 0, 0, h, [[0, T.sky[0]], [0.45, T.sky[1]], [0.85, T.sky[2]]]); k.fillRect(0, 0, w, h);
  const [sx, sy, sr] = T.sun, R = Math.min(w, h) * 0.75 * sr;
  k.globalCompositeOperation = "lighter";
  k.fillStyle = rad(k, sx * w, sy * h, R, [[0, alpha(T.sunC, 0.9)], [0.08, alpha(T.sunC, 0.5)], [0.35, alpha(T.sunC, 0.15)], [1, alpha(T.sunC, 0)]]); k.fillRect(0, 0, w, h);
  k.globalCompositeOperation = "source-over";
  const q = rng(seed);
  if (T.bg !== "cave") for (let i = 0; i < 9; i++) {
    const cx = q() * w, cy = q() * h * 0.42, cr = 50 + q() * 90;
    for (let j = 0; j < 9; j++) { const px = cx + (q() - 0.5) * cr * 4, py = cy + (q() - 0.5) * cr * 0.4, pr = cr * (0.4 + q() * 0.6); k.fillStyle = rad(k, px, py, pr, [[0, alpha(mix(T.sky[2], "#ffffff", 0.4), 0.13)], [1, alpha(T.sky[2], 0)]]); k.fillRect(px - pr, py - pr, pr * 2, pr * 2); }
  }

  const W = 1500;
  const bake = (f: number, res: number, m: number, paint: (c: C, r: () => number, H: number, wrap: (x: number, r: number, fn: (x: number) => void) => void) => void): Layer => {
    const H = h + m * 2, [cv, c] = canvas(W * s * res, H * s * res);
    c.scale(cv.width / W, cv.height / H);
    paint(c, rng(seed + f * 1000), H, (x, r, fn) => { fn(x); if (x - r < 0) fn(x + W); if (x + r > W) fn(x - W); });
    return { cv, w: W, h: H, f, m };
  };
  const mist = (c: C, H: number, from: number, a: number) => { c.globalCompositeOperation = "source-atop"; c.fillStyle = lin(c, 0, H * from, 0, H, [[0, alpha(T.haze, 0)], [1, alpha(T.haze, a)]]); c.fillRect(0, 0, W, H); c.globalCompositeOperation = "source-over"; };
  const layers: Layer[] = [];

  const ridge = (c: C, H: number, base: number, amp: number, color: string, r: () => number, spiky: boolean) => {
    const p = [r() * TAU, r() * TAU, r() * TAU];
    c.fillStyle = lin(c, 0, base - amp, 0, H, [[0, color], [1, mix(color, T.haze, 0.7)]]);
    c.beginPath(); c.moveTo(0, H);
    for (let x = 0; x <= W; x += 6) { const u = (x / W) * TAU; let y = Math.sin(u * 2 + p[0]) * 0.5 + Math.sin(u * 5 + p[1]) * 0.3 + Math.sin(u * 9 + p[2]) * 0.16; if (spiky) y += (hash(Math.floor(x / 6) % (W / 6)) - 0.5) * 0.22; c.lineTo(x, base + y * amp); }
    c.lineTo(W, H); c.fill();
  };
  const spire = (c: C, x: number, y: number, len: number, w: number, up: boolean, a: string, b: string) => {
    const d = up ? -1 : 1;
    c.fillStyle = lin(c, x - w, 0, x + w, 0, [[0, mix(a, b, 0.5)], [0.3, a], [1, b]]);
    c.beginPath(); c.moveTo(x - w, y); c.quadraticCurveTo(x - w * 0.25, y + d * len * 0.35, x, y + d * len); c.quadraticCurveTo(x + w * 0.35, y + d * len * 0.3, x + w, y); c.fill();
  };
  const bigShroom = (c: C, x: number, y: number, z: number, cap: string, stem: string) => {
    c.fillStyle = lin(c, x - z * 0.15, 0, x + z * 0.15, 0, [[0, mix(stem, "#ffffff", 0.2)], [1, stem]]);
    c.beginPath(); c.moveTo(x - z * 0.1, y - z); c.quadraticCurveTo(x - z * 0.04, y - z * 0.4, x - z * 0.17, y); c.lineTo(x + z * 0.17, y); c.quadraticCurveTo(x + z * 0.06, y - z * 0.4, x + z * 0.1, y - z); c.fill();
    c.fillStyle = lin(c, 0, y - z * 1.5, 0, y - z * 0.9, [[0, mix(cap, "#ffffff", 0.3)], [1, cap]]);
    c.beginPath(); c.moveTo(x - z * 0.62, y - z * 0.92); c.bezierCurveTo(x - z * 0.55, y - z * 1.65, x + z * 0.55, y - z * 1.65, x + z * 0.62, y - z * 0.92); c.quadraticCurveTo(x, y - z * 1.12, x - z * 0.62, y - z * 0.92); c.fill();
    c.globalCompositeOperation = "lighter"; c.fillStyle = rad(c, x, y - z, z, [[0, alpha(cap, 0.45)], [1, alpha(cap, 0)]]); c.fillRect(x - z, y - z * 2, z * 2, z * 2); c.globalCompositeOperation = "source-over";
  };
  const column = (c: C, x: number, top: number, bottom: number, w: number, a: string, b: string, r: () => number) => {
    c.fillStyle = lin(c, x - w / 2, 0, x + w / 2, 0, [[0, mix(a, b, 0.35)], [0.28, a], [1, b]]); c.fillRect(x - w / 2, top, w, bottom - top);
    c.fillStyle = a; c.fillRect(x - w * 0.72, top - w * 0.22, w * 1.44, w * 0.26); c.fillStyle = b; c.fillRect(x - w * 0.62, top + w * 0.04, w * 1.24, w * 0.14);
    c.strokeStyle = alpha(b, 0.6); c.lineWidth = 2;
    for (let y = top + w; y < bottom; y += w * 0.9) { c.beginPath(); c.moveTo(x - w / 2, y); c.lineTo(x + w / 2, y + 3); c.stroke(); }
    for (let i = 0; i < 3; i++) hang(c, x + (r() - 0.5) * w * 1.2, top, 60 + r() * 180, T.leaf[0], r);
  };
  const ramp = (base: string, k: number): [string, string, string] => [mix(T.leaf[0], base, k), mix(T.leaf[1], base, k), mix(T.leaf[2], base, k * 0.9)];

  layers.push(bake(0.08, 0.5, 60, (c, r, H) => {
    if (T.bg === "cave") { ridge(c, H, H * 0.62, 70, T.far, r, false); c.save(); c.scale(1, -1); c.translate(0, -H); ridge(c, H, H * 0.74, 60, T.far, r, false); c.restore(); return; }
    ridge(c, H, H * 0.45, 110, mix(T.far, T.sky[1], 0.55), r, false); ridge(c, H, H * 0.56, 70, T.far, r, true); mist(c, H, 0.4, 0.75);
  }));
  layers.push(bake(0.2, 0.6, 80, (c, r, H, wrap) => {
    const col = ramp(T.mid, 0.72), base = H * 0.72;
    if (T.bg === "cave") {
      for (let i = 0; i < 16; i++) { const x = r() * W, l = 90 + r() * 260, z = 24 + r() * 46; wrap(x, z, (q) => spire(c, q, i % 2 ? 0 : H, l * (i % 2 ? 1 : 1.3), z, !(i % 2), mix(T.mid, T.haze, 0.35), T.mid)); }
      for (let i = 0; i < 6; i++) { const x = (i + r() * 0.8) * (W / 6), z = 60 + r() * 100; wrap(x, z, (q) => bigShroom(c, q, H * 0.84 + r() * 30, z, mix(T.flower[i % 3], T.mid, 0.45), T.mid)); }
      ridge(c, H, H * 0.84, 24, T.mid, r, false); mist(c, H, 0.4, 0.5); return;
    }
    if (T.bg !== "hills") for (let i = 0; i < 13; i++) { const x = (i + r() * 0.7) * (W / 13), w = 14 + r() * 20, sd = r() * 1e6; wrap(x, 60, (q) => trunk(c, q, -20, base + 90, w, T.mid, mix(T.mid, T.haze, 0.4), rng(sd))); }
    if (T.bg === "ruins") for (let i = 0; i < 5; i++) { const x = (i + 0.2 + r() * 0.5) * (W / 5), w = 30 + r() * 24, t = H * (0.28 + r() * 0.25), sd = r() * 1e6; wrap(x, 60, (q) => column(c, q, t, base + 90, w, mix(T.rock, T.mid, 0.55), T.mid, rng(sd))); }
    for (let i = 0; i < 22; i++) { const x = (i + r()) * (W / 22), z = 50 + r() * 60, y = T.bg === "hills" ? base + 10 + r() * 60 : r() * H * 0.14 - 10, sd = r() * 1e6; wrap(x, z * 1.6, (q) => clump(c, q, y, z * 1.4, z, col, rng(sd), 80, 20)); }
    for (let i = 0; i < 24; i++) { const x = (i + r()) * (W / 24), z = 40 + r() * 40, sd = r() * 1e6; wrap(x, z * 1.6, (q) => clump(c, q, base + 70 + r() * 30, z * 1.5, z, col, rng(sd), 60, 18)); }
    c.fillStyle = col[0]; c.fillRect(0, base + 90, W, H); mist(c, H, 0.25, 0.85);
  }));
  layers.push(bake(0.45, 0.85, 110, (c, r, H, wrap) => {
    const col = ramp(T.near, 0.45), base = H * 0.83;
    if (T.bg === "cave") {
      for (let i = 0; i < 11; i++) { const x = r() * W, z = 40 + r() * 60; wrap(x, z, (q) => spire(c, q, i % 3 ? 0 : H, 120 + r() * 260, z, !(i % 3), mix(T.near, T.haze, 0.3), T.near)); }
      for (let i = 0; i < 4; i++) { const x = (i + 0.3 + r() * 0.5) * (W / 4), z = 80 + r() * 110; wrap(x, z, (q) => bigShroom(c, q, base + 30, z, mix(T.flower[i % T.flower.length], T.near, 0.25), mix(T.near, T.rock, 0.3))); }
      for (let i = 0; i < 9; i++) { const x = r() * W, z = 30 + r() * 50; wrap(x, z, (q) => { for (let j = -2; j <= 2; j++) { c.save(); c.translate(q, base + 40); c.rotate(j * 0.32); spire(c, 0, 0, z * (2 - Math.abs(j) * 0.4), z * 0.22, true, mix(T.dust, T.near, 0.35), mix(T.haze, T.near, 0.5)); c.restore(); } }); }
      ridge(c, H, base + 26, 20, T.near, r, false); mist(c, H, 0.6, 0.35); return;
    }
    const n = T.bg === "hills" ? 2 : 5;
    for (let i = 0; i < n; i++) {
      const x = (i + 0.2 + r() * 0.6) * (W / n), w = 40 + r() * 42, sd = r() * 1e6;
      wrap(x, 190, (q) => { const o = rng(sd); if (T.bg === "ruins" && i % 2) column(c, q, H * (0.2 + o() * 0.2), base + 60, w * 1.3, mix(T.rock, T.near, 0.45), T.near, o); else { trunk(c, q, -20, base + 70, w, T.near, mix(T.near, T.sunC, 0.28), o); for (let j = 0; j < 4; j++) clump(c, q + (o() - 0.5) * w, H * (0.25 + o() * 0.45), 26, 12, col, o, 22, 15); } });
    }
    if (T.bg !== "hills") for (let i = 0; i < 15; i++) { const x = (i + r()) * (W / 15), z = 55 + r() * 60, sd = r() * 1e6; wrap(x, z * 1.7, (q) => { const o = rng(sd); if (i % 2) hang(c, q, 20, 160 + o() * 240, col[0], o); clump(c, q, o() * 50 - 14, z * 1.4, z, col, o, 110, 24); }); }
    for (let i = 0; i < 20; i++) { const x = (i + r()) * (W / 20), z = 36 + r() * 46, sd = r() * 1e6; wrap(x, z * 1.8, (q) => clump(c, q, base + 50 + r() * 20, z * 1.6, z, col, rng(sd), 80, 22)); }
    c.fillStyle = col[0]; c.fillRect(0, base + 70, W, H); mist(c, H, 0.55, 0.4);
  }));

  // Foreground leaves: baked tiny and scaled up, which blurs them like a close-up lens.
  const fg = bake(1.35, 0.13, 40, (c, r, H, wrap) => {
    for (let i = 0; i < 7; i++) {
      const x = (i + r() * 0.7) * (W / 7), low = i % 2 === 0, sd = r() * 1e6;
      wrap(x, 200, (q) => { const o = rng(sd); for (let j = 0; j < 8; j++) leaf(c, q + (o() - 0.5) * 60, low ? H + 10 : -10, 90 + o() * 90, 24 + o() * 14, (low ? -Math.PI / 2 : Math.PI / 2) + (o() - 0.5) * 2, mix(T.fg, T.near, o() * 0.4)); });
    }
  });

  const [rays, y] = canvas(w * 0.35, h * 0.35);
  y.scale(0.35, 0.35); y.globalCompositeOperation = "lighter";
  for (let i = 0; i < 9; i++) {
    const a = (T.sun[0] < 0.5 ? -1 : 1) * (0.25 + q() * 0.25), x = q() * w * 1.2 - w * 0.1, z = 20 + q() * 90;
    y.save(); y.translate(x, -40); y.rotate(a); y.fillStyle = lin(y, 0, 0, 0, h * 1.1, [[0, alpha(T.sunC, 0.32)], [1, alpha(T.sunC, 0)]]);
    y.beginPath(); y.moveTo(-z * 0.3, 0); y.lineTo(z * 0.3, 0); y.lineTo(z, h * 1.2); y.lineTo(-z, h * 1.2); y.fill(); y.restore();
  }
  return { sky, layers, fg, rays };
}

/* ---------- terrain ---------- */

export const CHUNK = 600;
const HEAD = 190, DEPTH = 430;
export interface Chunk { cv: Cv; x: number; y: number; h: number }

function fern(c: C, x: number, y: number, z: number, col: string, tip: string, r: () => number) {
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI / 2 + (i - 3) * 0.36 + (r() - 0.5) * 0.2, l = z * (0.7 + r() * 0.4);
    let px = x, py = y, d = a;
    for (let k = 0; k < 9; k++) { const s = l / 9; px += Math.cos(d) * s; py += Math.sin(d) * s; d += (a > -Math.PI / 2 ? 1 : -1) * 0.12; const q = (1 - k / 10) * z * 0.2; const cc = mix(col, tip, k / 9); leaf(c, px, py, q, q * 0.26, d + 1.1, cc); leaf(c, px, py, q, q * 0.26, d - 1.1, cc); }
  }
}
function broad(c: C, x: number, y: number, z: number, col: string, tip: string, r: () => number) {
  for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.5 + (r() - 0.5) * 0.3; leaf(c, x, y, z * (0.7 + r() * 0.5), z * 0.2, a, mix(col, tip, r() * 0.7), alpha(tip, 0.6)); }
}
function flower(c: C, x: number, y: number, z: number, color: string, stem: string, r: () => number) {
  const tx = x + (r() - 0.5) * 12; c.strokeStyle = stem; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x, y - z * 0.6, tx, y - z); c.stroke();
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; c.fillStyle = i % 2 ? color : mix(color, "#ffffff", 0.25); c.beginPath(); c.ellipse(tx + Math.cos(a) * 4.6, y - z + Math.sin(a) * 4.6, 4.6, 2.9, a, 0, TAU); c.fill(); }
  c.fillStyle = "#ffe9a0"; c.beginPath(); c.arc(tx, y - z, 2.8, 0, TAU); c.fill();
}

export function bakeTerrain(L: Level, T: Theme, s: number): Chunk[] {
  const out: Chunk[] = [];
  const cave = T.bg === "cave", dry = T.mote === "ash";
  for (let x0 = -CHUNK * 3; x0 < L.width + CHUNK * 2; x0 += CHUNK) {
    const x1 = x0 + CHUNK;
    let lo = Infinity, hi = -Infinity;
    const at = (x: number) => (x < 0 ? groundAt(L, 0) : x > L.width ? groundAt(L, L.width) : groundAt(L, x));
    for (let x = x0 - 60; x <= x1 + 60; x += 8) { const g = at(x); if (g !== null) { lo = Math.min(lo, g); hi = Math.max(hi, g); } }
    if (lo === Infinity) continue;
    const top = lo - HEAD, H = hi - lo + HEAD + DEPTH;
    const [cv, c] = canvas((CHUNK + 2) * s, H * s);
    c.scale(s, s); c.translate(-x0, -top);
    for (const sp of L.spans) {
      const first = sp === L.spans[0], last = sp === L.spans[L.spans.length - 1];
      const a = first ? -CHUNK * 5 : sp.pts[0][0], b = last ? L.width + CHUNK * 5 : sp.pts[sp.pts.length - 1][0];
      if (b < x0 - 80 || a > x1 + 80) continue;
      const from = Math.max(a, Math.floor((x0 - 80) / 4) * 4), to = Math.min(b, x1 + 80);
      const surf: [number, number][] = [];
      for (let x = from; x < to; x += 4) surf.push([x, at(x) ?? 0]);
      surf.push([to, at(to) ?? surf[surf.length - 1][1]]);
      const seed = Math.round(a) + 7;
      // Plants behind the player.
      for (let i = Math.floor((from - 90) / 34); i * 34 < to + 90; i++) {
        const x = i * 34 + hash(i + seed) * 26, g = at(x), o = rng(i * 977 + seed);
        if (g === null || x < a + 14 || x > b - 14 || L.thorns.some((h) => x > h.x - 30 && x < h.x + h.w + 30)) continue;
        const kind = o(), z = 34 + o() * 58, d = mix(T.leaf[0], T.near, 0.25), t = mix(T.leaf[1], T.leaf[2], 0.25);
        if (cave && kind < 0.35) for (let j = -1; j < 2; j++) { c.save(); c.translate(x, g + 6); c.rotate(j * 0.4 + (o() - 0.5) * 0.2); const l = z * (1 - Math.abs(j) * 0.4), col = T.flower[i & 1]; c.fillStyle = lin(c, -6, 0, 7, 0, [[0, mix(col, "#ffffff", 0.5)], [0.45, col], [1, mix(col, T.near, 0.6)]]); c.beginPath(); c.moveTo(-7, 0); c.lineTo(-6, -l * 0.75); c.lineTo(0, -l); c.lineTo(7, -l * 0.7); c.lineTo(7, 0); c.fill(); c.restore(); }
        else if (kind < 0.55) fern(c, x, g + 6, z, d, t, o); else if (kind < 0.8) broad(c, x, g + 6, z * 0.9, d, t, o); else clump(c, x, g - 4, z * 0.7, z * 0.42, [d, T.leaf[1], T.leaf[2]], o, 40, 15);
      }
      const jag = (y: number) => Math.sin(y * 0.031 + seed) * 9 + Math.sin(y * 0.083 + seed) * 4;
      const body = () => {
        c.beginPath(); c.moveTo(surf[0][0], surf[0][1]); for (const [x, y] of surf) c.lineTo(x, y);
        const yb = top + H + 5;
        if (to === b) for (let y = surf[surf.length - 1][1]; y < yb; y += 9) c.lineTo(b - 6 - Math.min(26, (y - surf[surf.length - 1][1]) * 0.12) + jag(y), y); c.lineTo(to, yb);
        c.lineTo(from, yb);
        if (from === a) for (let y = yb; y > surf[0][1]; y -= 9) c.lineTo(a + 6 + Math.min(26, (y - surf[0][1]) * 0.12) + jag(y + 50), y);
        c.closePath();
      };
      body(); c.fillStyle = lin(c, 0, lo, 0, hi + DEPTH * 0.92, [[0, T.earth[0]], [0.45, mix(T.earth[0], T.earth[1], 0.6)], [1, T.earth[1]]]); c.fill();
      c.save(); body(); c.clip();
      for (let i = Math.floor((x0 - 60) / 26); i * 26 < x1 + 60; i++) for (let j = 0; j < 9; j++) {
        const o = rng(i * 131 + j * 7919 + seed), x = i * 26 + o() * 26, g = at(x); if (g === null) continue;
        const y = g + 34 + j * 40 + o() * 34, z = 4 + o() ** 2 * 22, shade = Math.min(0.85, j * 0.11);
        if (T.bg === "ruins" && j < 7) { const bw = 52, by = Math.floor(y / 30) * 30, bx = Math.floor(x / bw) * bw + (Math.floor(y / 30) & 1) * 26; c.fillStyle = mix(mix(T.rock, T.earth[0], 0.4 + o() * 0.4), T.earth[1], shade); c.beginPath(); c.roundRect(bx + 2, by + 2, bw - 4, 26, 5); c.fill(); c.fillStyle = alpha("#ffffff", 0.1 * (1 - shade)); c.fillRect(bx + 6, by + 3, bw - 14, 2); continue; }
        if (o() < 0.55) { c.fillStyle = mix(mix(T.rock, T.earth[0], 0.35), T.earth[1], shade); c.beginPath(); c.ellipse(x, y, z, z * 0.68, o() * 0.8 - 0.4, 0, TAU); c.fill(); c.fillStyle = alpha("#ffffff", 0.13 * (1 - shade)); c.beginPath(); c.ellipse(x - z * 0.2, y - z * 0.22, z * 0.55, z * 0.26, 0, 0, TAU); c.fill(); }
        else if (j < 4) { c.strokeStyle = alpha(T.earth[1], 0.5); c.lineWidth = 2 + o() * 3; c.beginPath(); c.moveTo(x, y - 30); c.bezierCurveTo(x + 20, y, x - 24, y + 22, x + (o() - 0.5) * 60, y + 60); c.stroke(); }
      }
      const line = (dy: number) => { c.beginPath(); surf.forEach(([x, y], i) => (i ? c.lineTo(x, y + dy) : c.moveTo(x, y + dy))); };
      c.lineJoin = "round";
      for (const [w, al] of [[120, 0.1], [84, 0.14], [54, 0.22]]) { line(6); c.strokeStyle = alpha(T.earth[1], al); c.lineWidth = w; c.stroke(); }
      line(2); c.strokeStyle = T.leaf[0]; c.lineWidth = 36; c.stroke();
      line(-3); c.strokeStyle = mix(T.leaf[0], T.leaf[1], 0.6); c.lineWidth = 26; c.stroke();
      line(-4); c.strokeStyle = T.leaf[1]; c.lineWidth = 14; c.stroke();
      c.strokeStyle = alpha(T.sunC, 0.28); c.lineWidth = 7; body(); c.stroke();
      c.restore();
      // Hanging moss and grass blades along the edge.
      for (let i = Math.floor(from / 5); i * 5 < to; i++) {
        const x = i * 5 + hash(i + seed) * 4, g = at(x); if (g === null || x < a || x > b) continue;
        const h1 = hash(i * 3 + 1), h2 = hash(i * 5 + 2);
        if (h1 < 0.5) leaf(c, x, g + 12, 12 + h2 * 16, 4.4, Math.PI / 2 + (h1 - 0.25), mix(T.leaf[0], T.leaf[1], h2 * 0.8));
        if (!dry || h2 < 0.7) { const l = 8 + h2 * 13; c.fillStyle = mix(T.leaf[1], T.leaf[2], h1); c.beginPath(); c.moveTo(x - 2.4, g + 4); c.quadraticCurveTo(x, g - l * 0.5, x + (h1 - 0.5) * 14, g - l); c.quadraticCurveTo(x + 2.4, g - l * 0.4, x + 2.6, g + 4); c.fill(); }
      }
      for (let i = Math.floor(from / 90); i * 90 < to; i++) {
        const o = rng(i * 53 + seed), x = i * 90 + o() * 80, g = at(x); if (g === null || x < a + 8 || x > b - 8) continue;
        for (let k = 0; k < 1 + o() * 2; k++) { const xx = x + k * 13; flower(c, xx, at(xx) ?? g, 15 + o() * 16, T.flower[Math.floor(o() * T.flower.length)], T.leaf[0], o); }
      }
    }
    out.push({ cv, x: x0, y: top, h: H });
  }
  return out;
}
