/** Characters and props, drawn as vectors every frame. Origin = feet / anchor in world units. */
import { TAU, alpha, glow, hash, leaf, lin, mix, rad, type C, type Theme } from "./art";
import type { Boss, Enemy, EnemyKind, ItemKind, Plat } from "./world";

const oval = (c: C, x: number, y: number, a: number, b: number, r = 0) => { c.beginPath(); c.ellipse(x, y, a, b, r, 0, TAU); };
const fur = { dark: "#0d5a63", base: "#1f9a96", light: "#7be3c8", cream: "#fff0cf", paw: "#0b3f4a", scarf: "#ff9d2e", scarfD: "#d9611c" };

export interface Pose { t: number; anim: number; vx: number; vy: number; ground: boolean; gliding: boolean; vine: 0 | 1 | 2; throwing: number; hurt: boolean; blink: boolean; win: boolean; tail: number[]; dandelion: boolean }

function limb(c: C, x0: number, y0: number, x1: number, y1: number, bend: number, w0: number, w1: number, a: string, b: string) {
  const mx = (x0 + x1) / 2 + bend, my = (y0 + y1) / 2;
  c.lineCap = "round"; c.lineJoin = "round";
  c.strokeStyle = lin(c, x0, y0, x1, y1, [[0, a], [1, b]]);
  c.lineWidth = w0; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(mx, my, (mx + x1) / 2, (my + y1) / 2); c.stroke();
  c.lineWidth = w1; c.beginPath(); c.moveTo(mx * 0.7 + x0 * 0.3, my * 0.7 + y0 * 0.3); c.quadraticCurveTo(mx, my, x1, y1); c.stroke();
}

/** Tiko, a teal tree marten with an amber scarf and a dew-lit tail. */
export function hero(c: C, p: Pose) {
  const run = p.ground ? Math.min(1, Math.abs(p.vx) / 260) : 0;
  const ph = p.anim * 1.9, idle = Math.sin(p.t * 2.6);
  const bob = run ? Math.abs(Math.sin(ph)) * 4 * run : idle * 0.9;
  const lean = p.vine ? 0 : p.ground ? run * 0.2 : Math.max(-0.25, Math.min(0.3, p.vy / 2600)) + 0.08;
  c.save();
  c.translate(0, -bob);
  c.rotate(lean);

  // Tail: chain of bends that lags behind the body.
  c.save(); c.translate(-9, -20);
  let x = 0, y = 0, a = Math.PI + 0.35;
  const seg: number[][] = [];
  for (let i = 0; i < 9; i++) { a += 0.17 + p.tail[Math.min(i, p.tail.length - 1)] * 0.16 + Math.sin(p.t * 3 - i * 0.55) * 0.05; x += Math.cos(a) * 6.6; y += Math.sin(a) * 6.6; seg.push([x, y]); }
  const wide = [5, 7.5, 10, 12, 13, 12.6, 10.6, 7.6, 4];
  seg.forEach(([sx, sy], i) => { c.fillStyle = fur.dark; oval(c, sx, sy + 1.4, wide[i], wide[i]); c.fill(); });
  seg.forEach(([sx, sy], i) => { c.fillStyle = i > 6 ? fur.cream : i % 3 === 2 ? mix(fur.base, fur.dark, 0.55) : fur.base; oval(c, sx, sy - 0.6, wide[i] * 0.86, wide[i] * 0.84); c.fill(); });
  seg.forEach(([sx, sy], i) => { c.fillStyle = alpha(fur.light, 0.42); oval(c, sx - 1, sy - wide[i] * 0.42, wide[i] * 0.52, wide[i] * 0.26); c.fill(); });
  glow(c, seg[8][0], seg[8][1], 24, "#9ffff0", 0.4);
  c.restore();

  const foot = (o: number): [number, number, number] => {
    if (p.vine === 2) return [2 + Math.sin(ph + o) * 3, -4 + Math.sin(ph + o) * 7, 6];
    if (p.vine) return [-7 - o, -4 + o * 1.4, 7];
    if (!p.ground) return p.vy < 0 ? [o ? 9 : -9, o ? -9 : -1, 7] : [o ? 8 : -6, o ? -3 : 0, 6];
    if (!run) return [o ? 7 : -6, bob, 3];
    const k = ph + o; return [Math.cos(k) * 15 * run, Math.min(0, Math.sin(k) * 11 * run) + bob, 6];
  };
  const arm = (o: number): [number, number] => {
    if (p.dandelion || p.gliding) return [o ? 8 : 3, -64];
    if (p.vine === 2) return [6, -56 + Math.sin(ph + o) * 9];
    if (p.vine) return [o ? 2 : -1, o ? -53 : -46];
    if (p.win) return [o ? 19 : -15, -62 + Math.sin(p.t * 12) * 3];
    if (o && p.throwing > 0) return [22, -44 + (1 - p.throwing) * 16];
    if (!p.ground) return [o ? 17 : -13, p.vy < 0 ? -44 : -50];
    if (!run) return [o ? 9 : -5, -17 + idle];
    return [Math.cos(ph + (o ? Math.PI : 0)) * 15 + 3, -24 - Math.abs(Math.sin(ph + o)) * 5];
  };
  const leg = (o: number, back: boolean) => { const [fx, fy, b] = foot(o); limb(c, o ? 4 : -4, -16, fx, fy - 4, b, back ? 9 : 11, back ? 7 : 8.5, back ? fur.dark : fur.base, fur.paw); c.fillStyle = back ? fur.paw : mix(fur.paw, fur.dark, 0.5); oval(c, fx + 3.4, fy - 3, 7, 4); c.fill(); };
  const hand = (o: number, back: boolean) => { const [hx, hy] = arm(o); limb(c, o ? 4 : -3, -33, hx, hy, p.vine ? 4 : -4, back ? 7 : 8.4, back ? 5.6 : 6.6, back ? fur.dark : fur.base, fur.paw); c.fillStyle = fur.paw; oval(c, hx, hy, 4.3, 4.3); c.fill(); };

  hand(0, true); leg(Math.PI, true);
  // Body
  c.fillStyle = rad(c, -3, -34, 30, [[0, fur.light], [0.35, fur.base], [1, fur.dark]]); oval(c, 0, -25, 12.5, 16, 0.06); c.fill();
  c.fillStyle = lin(c, 0, -38, 0, -10, [[0, fur.cream], [1, "#e6c394"]]); oval(c, 5, -23, 7.4, 12, 0.1); c.fill();
  leg(0, false);

  // Head
  c.save(); c.translate(4, -48); c.rotate(-lean * 0.7 + (p.ground && !run ? idle * 0.025 : 0));
  const ear = (ex: number, r: number, back: boolean) => { c.save(); c.translate(ex, -10); c.rotate(r - Math.min(0.5, Math.abs(p.vx) / 900)); c.fillStyle = back ? fur.dark : fur.base; c.beginPath(); c.moveTo(-7, 4); c.quadraticCurveTo(-8, -15, 1, -23); c.quadraticCurveTo(9, -12, 7, 4); c.fill(); c.fillStyle = back ? mix(fur.dark, "#ff9d8a", 0.3) : "#ffab93"; c.beginPath(); c.moveTo(-3.4, 2); c.quadraticCurveTo(-4, -10, 1, -16); c.quadraticCurveTo(5, -9, 4, 2); c.fill(); c.restore(); };
  ear(7, 0.38, true);
  c.fillStyle = rad(c, -4, -9, 27, [[0, fur.light], [0.4, fur.base], [1, fur.dark]]); oval(c, 0, 0, 17.5, 15); c.fill();
  c.fillStyle = fur.cream; c.beginPath(); c.moveTo(0, 7); c.bezierCurveTo(-2, -3, 9, -6, 12, -2); c.bezierCurveTo(22, 0, 24, 7, 16, 11); c.quadraticCurveTo(7, 16, 0, 7); c.fill();
  c.fillStyle = "#24161c"; oval(c, 20.4, 2.4, 3.1, 2.4, 0.2); c.fill();
  c.strokeStyle = "#5e3a35"; c.lineWidth = 1.3; c.beginPath(); c.moveTo(19, 5.4); c.quadraticCurveTo(15, p.hurt ? 6 : 10.4, 10.5, p.hurt ? 10 : 8); c.stroke();
  if (p.win) { c.fillStyle = "#c2473f"; oval(c, 14, 9, 3.6, 2.8, 0.2); c.fill(); }
  const eye = (ex: number, z: number) => {
    if (p.blink || p.hurt) { c.strokeStyle = "#10262c"; c.lineWidth = 2; c.beginPath(); c.arc(ex, -2.4, z * 0.6, p.hurt ? Math.PI : 0.2, p.hurt ? TAU : Math.PI - 0.2); c.stroke(); return; }
    c.fillStyle = "#fff"; oval(c, ex, -3, z * 0.84, z); c.fill();
    c.fillStyle = lin(c, 0, -9, 0, 3, [[0, "#3a1c08"], [1, "#e88a24"]]); oval(c, ex + 1.3, -2.6, z * 0.6, z * 0.8); c.fill();
    c.fillStyle = "#120a10"; oval(c, ex + 1.6, -2.6, z * 0.34, z * 0.52); c.fill();
    c.fillStyle = "#fff"; oval(c, ex + 0.3, -5.2, z * 0.27, z * 0.27); c.fill();
  };
  eye(12, 4.8); eye(3, 6.1);
  c.fillStyle = alpha("#ff8a7a", 0.4); oval(c, -2, 6, 4, 2.6); c.fill();
  ear(-5, -0.2, false);
  c.fillStyle = fur.light; c.beginPath(); c.moveTo(-3, -14); c.quadraticCurveTo(2, -23, 9, -20); c.quadraticCurveTo(4, -17, 5, -12.5); c.fill();
  c.restore();

  // Scarf, with loose ends trailing the motion.
  const w = Math.sin(p.t * 9) * 3, f = Math.min(1, Math.hypot(p.vx, p.vy) / 420);
  c.fillStyle = fur.scarfD; c.beginPath(); c.moveTo(-6, -38); c.quadraticCurveTo(-18 - f * 8, -36 + w - p.vy * 0.008, -20 - f * 22, -28 + (1 - f) * 10 + w - p.vy * 0.022); c.lineTo(-13 - f * 20, -22 + (1 - f) * 10 - w - p.vy * 0.02); c.quadraticCurveTo(-10, -30, -3, -33); c.fill();
  c.strokeStyle = lin(c, 0, -42, 0, -32, [[0, "#ffc45e"], [1, fur.scarf]]); c.lineWidth = 8; c.lineCap = "round"; c.beginPath(); c.moveTo(-7, -37); c.quadraticCurveTo(3, -31, 12, -37); c.stroke();
  hand(1, false);
  c.restore();
  if (p.gliding && !p.dandelion) {
    c.save(); c.translate(5, -66 - bob); c.rotate(Math.sin(p.t * 5) * 0.06);
    c.fillStyle = lin(c, 0, -30, 0, 6, [[0, "#d8f26a"], [0.5, "#5fbf4a"], [1, "#1f7a44"]]); c.beginPath(); c.moveTo(-46, 6); c.bezierCurveTo(-34, -26, 30, -34, 52, 4); c.bezierCurveTo(28, -8, -20, -8, -46, 6); c.fill();
    c.strokeStyle = "#e9ffa0"; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-43, 4); c.quadraticCurveTo(4, -26, 49, 3); for (let i = -2; i < 3; i++) { c.moveTo(i * 13, -13); c.lineTo(i * 16 - 4, -4); } c.stroke();
    c.restore();
  }
  if (p.dandelion) {
    c.strokeStyle = "#cfe8b0"; c.lineWidth = 2.6; c.beginPath(); c.moveTo(5, -60); c.quadraticCurveTo(10, -90, 4, -118); c.stroke();
    for (let i = 0; i < 26; i++) { const q = (i / 26) * TAU + Math.sin(p.t * 1.5) * 0.08, l = 40 + (i % 3) * 7, ex = 4 + Math.cos(q) * l, ey = -122 + Math.sin(q) * l; c.strokeStyle = "rgba(255,255,255,.75)"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(4, -122); c.lineTo(ex, ey); for (let j = -2; j < 3; j++) { c.moveTo(ex, ey); c.lineTo(ex + Math.cos(q + j * 0.5) * 11, ey + Math.sin(q + j * 0.5) * 11); } c.stroke(); }
    glow(c, 4, -122, 74, "#ffffff", 0.35); c.fillStyle = "#a9793f"; oval(c, 4, -122, 7, 7); c.fill();
  }
}

export function enemy(c: C, kind: EnemyKind, e: Enemy, T: Theme, t: number) {
  c.save(); c.translate(e.x, e.y); c.scale(e.dir, 1);
  const eye = (x: number, y: number, z: number) => { c.fillStyle = "#fff"; oval(c, x, y, z, z * 1.1); c.fill(); c.fillStyle = "#1a0f18"; oval(c, x + z * 0.35, y + z * 0.1, z * 0.5, z * 0.62); c.fill(); };
  if (kind === "beetle" || kind === "spiky") {
    const w = Math.sin(e.t * 13);
    c.strokeStyle = "#1e1524"; c.lineWidth = 4; c.lineCap = "round";
    for (let i = -1; i < 2; i++) { c.beginPath(); c.moveTo(i * 13, -10); c.lineTo(i * 16 + w * 4 * (i ? 1 : -1), 0); c.stroke(); }
    const [a, b, d] = kind === "beetle" ? ["#ffb347", "#e0492f", "#5a1230"] : ["#b7a6ff", "#6a4bc0", "#251448"];
    if (kind === "spiky") for (let i = 0; i < 9; i++) { const q = Math.PI + (i / 8) * Math.PI; c.save(); c.translate(Math.cos(q) * 24, -16 + Math.sin(q) * 20); c.rotate(q + Math.PI / 2); c.fillStyle = lin(c, 0, -17, 0, 2, [[0, "#fff3c9"], [1, "#a0559a"]]); c.beginPath(); c.moveTo(-5.5, 4); c.lineTo(0, -17); c.lineTo(5.5, 4); c.fill(); c.restore(); }
    c.fillStyle = "#2a1830"; oval(c, 24, -14, 11, 10); c.fill();
    c.fillStyle = rad(c, -7, -31, 42, [[0, a], [0.45, b], [1, d]]); c.beginPath(); c.moveTo(-29, -8); c.bezierCurveTo(-31, -47, 25, -49, 27, -8); c.closePath(); c.fill();
    c.strokeStyle = alpha(d, 0.8); c.lineWidth = 2; c.beginPath(); c.moveTo(2, -38); c.quadraticCurveTo(-3, -22, 0, -8); c.stroke();
    if (kind === "beetle") { c.fillStyle = alpha(d, 0.75); oval(c, -13, -22, 5, 6); c.fill(); oval(c, 13, -24, 4, 5); c.fill(); }
    c.fillStyle = "rgba(255,255,255,.5)"; oval(c, -9, -33, 8, 3, -0.4); c.fill();
    eye(28, -18, 5.4); c.strokeStyle = "#2a1830"; c.lineWidth = 2.4; c.beginPath(); c.moveTo(25, -23); c.quadraticCurveTo(30, -36, 39 + w, -35); c.stroke(); c.lineWidth = 3; c.beginPath(); c.moveTo(22, -26); c.lineTo(34, -22); c.stroke();
  } else if (kind === "wasp") {
    const f = Math.sin(t * 70);
    c.fillStyle = "rgba(220,250,255,.55)"; for (const k of [-1, 1]) oval(c, -4 + k * 6, -20, 8, 20, k * 0.5 + f * 0.35), c.fill();
    c.fillStyle = "#3a1c20"; c.beginPath(); c.moveTo(-24, 2); c.lineTo(-40, 9); c.lineTo(-23, 9); c.fill();
    c.fillStyle = rad(c, -4, -8, 32, [[0, "#ffe98a"], [0.5, "#ffb21f"], [1, "#a1470f"]]); oval(c, -6, 2, 21, 14, 0.14); c.fill();
    c.save(); oval(c, -6, 2, 21, 14, 0.14); c.clip(); c.fillStyle = "#3a1c20"; for (const q of [-20, -9, 2]) { c.beginPath(); c.moveTo(q, -20); c.quadraticCurveTo(q + 6, 0, q, 20); c.lineTo(q + 5, 20); c.quadraticCurveTo(q + 11, 0, q + 5, -20); c.fill(); } c.restore();
    c.fillStyle = "#5a2a1c"; oval(c, 17, -2, 11, 10); c.fill(); eye(21, -4, 5.6); c.strokeStyle = "#2a1218"; c.lineWidth = 3; c.beginPath(); c.moveTo(14, -11); c.lineTo(27, -8); c.stroke();
  } else {
    const s = Math.sin(t * 2.4 + e.x) * 3, puff = e.t > 2 ? (e.t - 2) * 2 : 0;
    for (let i = 0; i < 5; i++) leaf(c, 0, -2, 38, 9, -Math.PI / 2 + (i - 2) * 0.72, mix(T.leaf[0], T.leaf[1], i / 5), T.leaf[2]);
    c.strokeStyle = lin(c, -6, 0, 6, 0, [[0, "#8fd052"], [1, "#1f6a3a"]]); c.lineWidth = 9; c.lineCap = "round"; c.beginPath(); c.moveTo(0, -2); c.quadraticCurveTo(-13, -24, s, -44); c.stroke();
    c.translate(s, -52); c.scale(1 + puff * 0.18, 1 + puff * 0.18);
    for (let i = 0; i < 7; i++) leaf(c, -5, 0, 27, 8, Math.PI + (i - 3) * 0.42, i % 2 ? "#ff6f91" : "#c2356f");
    c.fillStyle = rad(c, -3, -7, 25, [[0, "#ff9ab0"], [0.6, "#dd3f74"], [1, "#6a123f"]]); oval(c, 0, 0, 18, 16); c.fill();
    c.fillStyle = "#3a0a26"; oval(c, 15, 2, 6, 7.5 + puff * 2); c.fill(); c.strokeStyle = "#ffc0c8"; c.lineWidth = 3; c.stroke(); eye(3, -8, 5);
  }
  c.restore();
}

/** Suchár – a horned stone grub whose cracked shell glows with stolen rain. */
export function boss(c: C, b: Boss, t: number) {
  if (b.st === "dead" && b.t > 0 && b.t > 6) return;
  const stun = b.st === "stun", mad = b.hp <= 2.5, shake = b.st === "tell" ? Math.sin(t * 60) * 2.5 : 0, breath = Math.sin(t * 3) * 2;
  c.save(); c.translate(b.x + shake, b.y); c.scale(b.dir, 1);
  if (b.st === "charge") c.rotate(0.09);
  if (stun) c.rotate(Math.sin(t * 5) * 0.04);
  const w = b.st === "charge" ? t * 26 : t * 3;
  for (let i = 0; i < 4; i++) { const x = -56 + i * 34, y = Math.max(0, Math.sin(w + i * 1.7)) * (b.st === "charge" ? 12 : 1); c.fillStyle = lin(c, 0, -34, 0, 0, [[0, "#5a2c35"], [1, "#1d0c18"]]); c.beginPath(); c.roundRect(x - 13, -32 - y, 27, 32, 9); c.fill(); }
  const col = mad ? ["#d9785a", "#7a2a35", "#2a0c1c"] : ["#c79a7c", "#6d4348", "#241320"];
  for (let i = 3; i >= 0; i--) {
    const x = -52 + i * 26, z = 46 + i * 8 + breath * (i % 2 ? 1 : -1);
    c.fillStyle = rad(c, x - 12, -52 - z * 0.6, z * 1.7, [[0, col[0]], [0.5, col[1]], [1, col[2]]]);
    c.beginPath(); c.moveTo(x - z * 0.7, -20); c.bezierCurveTo(x - z * 0.85, -40 - z * 1.25, x + z * 0.7, -40 - z * 1.25, x + z * 0.78, -20); c.closePath(); c.fill();
    c.fillStyle = lin(c, 0, -z - 62, 0, -z - 22, [[0, "#ffe2b8"], [1, "#6a3038"]]); c.beginPath(); c.moveTo(x - 13, -z - 18); c.quadraticCurveTo(x - 14, -z - 44, x - 24, -z - 54); c.quadraticCurveTo(x + 6, -z - 46, x + 12, -z - 18); c.fill();
    c.strokeStyle = stun ? "#8ff6ff" : alpha("#ff8a4a", 0.6 + Math.sin(t * 6 + i) * 0.25); c.lineWidth = 2.6; c.beginPath(); c.moveTo(x - 14, -42 - hash(i) * 16); c.lineTo(x - 4, -58); c.lineTo(x + 4, -44); c.lineTo(x + 14, -64); c.stroke();
  }
  const core = stun ? 1 : 0.25;
  glow(c, -8, -104, stun ? 120 + Math.sin(t * 12) * 14 : 50, stun ? "#6fe9ff" : "#ff8a3a", core);
  c.fillStyle = rad(c, -11, -110, 24, stun ? [[0, "#ffffff"], [0.4, "#8ff6ff"], [1, "#1f8ac0"]] : [[0, "#a0503a"], [1, "#3a1420"]]); oval(c, -8, -104, stun ? 24 : 14, stun ? 21 : 9); c.fill();
  c.fillStyle = rad(c, 46, -70, 54, [[0, col[0]], [0.6, col[1]], [1, col[2]]]); oval(c, 54, -50, 36, 33); c.fill();
  c.fillStyle = lin(c, 60, 0, 118, 0, [[0, "#8a4a44"], [1, "#ffe9c4"]]); c.beginPath(); c.moveTo(70, -72); c.quadraticCurveTo(104, -72, 116, -104); c.quadraticCurveTo(116, -56, 78, -46); c.fill();
  c.fillStyle = "#1c0912"; c.beginPath(); c.moveTo(58, -34); c.quadraticCurveTo(76, -26 + (b.st === "volley" ? 12 : 0), 88, -38); c.quadraticCurveTo(74, -34, 58, -34); c.fill();
  c.fillStyle = "#fff0d0"; for (const x of [64, 72, 80]) { c.beginPath(); c.moveTo(x - 3, -35); c.lineTo(x, -28); c.lineTo(x + 3, -35); c.fill(); }
  if (stun) { c.strokeStyle = "#ffe9c4"; c.lineWidth = 3; for (let q = 0, r = 0; q < 14; q += 0.5, r += 0.42) { const X = 64 + Math.cos(q + t * 6) * r, Y = -60 + Math.sin(q + t * 6) * r; if (q) c.lineTo(X, Y); else { c.beginPath(); c.moveTo(X, Y); } } c.stroke(); }
  else { glow(c, 64, -60, 28, "#ffcf4a", 0.8); c.fillStyle = "#ffe27a"; oval(c, 64, -60, 9, 8); c.fill(); c.fillStyle = "#3a0a14"; oval(c, 67, -59, 3, 6); c.fill(); c.strokeStyle = col[2]; c.lineWidth = 6; c.lineCap = "round"; c.beginPath(); c.moveTo(52, -73); c.lineTo(76, -65); c.stroke(); }
  c.restore();
}

export function item(c: C, k: ItemKind, x: number, y: number, t: number) {
  const b = Math.sin(t * 3 + x * 0.02) * 4;
  c.save(); c.translate(x, y + b);
  if (k === "drop") {
    glow(c, 0, 0, 30, "#7fe9ff", 0.55);
    c.fillStyle = lin(c, -8, -14, 8, 12, [[0, "#ffffff"], [0.35, "#8ff0ff"], [1, "#1c86d8"]]); c.beginPath(); c.moveTo(0, -17); c.bezierCurveTo(5, -7, 11, -2, 11, 4.5); c.arc(0, 4.5, 11, 0, Math.PI); c.bezierCurveTo(-11, -2, -5, -7, 0, -17); c.fill();
    c.fillStyle = "rgba(255,255,255,.95)"; oval(c, -4, 2, 2.4, 4.4, 0.4); c.fill(); c.fillStyle = "rgba(255,255,255,.35)"; oval(c, 3, 9, 4, 2, -0.4); c.fill();
  } else if (k === "amber") {
    glow(c, 0, 0, 60 + Math.sin(t * 5) * 6, "#ffb52e", 0.85); c.rotate(Math.sin(t * 1.6) * 0.16);
    c.fillStyle = lin(c, -14, -20, 14, 20, [[0, "#fff2a8"], [0.4, "#ffb52e"], [1, "#b34a0c"]]); c.beginPath(); c.moveTo(0, -23); c.lineTo(16, -8); c.lineTo(12, 14); c.lineTo(0, 23); c.lineTo(-12, 14); c.lineTo(-16, -8); c.closePath(); c.fill();
    c.fillStyle = "rgba(255,255,255,.4)"; c.beginPath(); c.moveTo(0, -23); c.lineTo(-16, -8); c.lineTo(-3, -3); c.fill(); c.strokeStyle = "rgba(255,248,200,.8)"; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-16, -8); c.lineTo(-3, -3); c.lineTo(16, -8); c.moveTo(-3, -3); c.lineTo(0, 23); c.stroke();
    leaf(c, -3, 7, 13, 4, -1, alpha("#7a2c08", 0.65));
  } else {
    glow(c, 0, 0, 44, "#ff6f8a", 0.7); const s = 1 + Math.max(0, Math.sin(t * 6)) * 0.1; c.scale(s, s);
    c.fillStyle = rad(c, -6, -9, 30, [[0, "#ffd0d6"], [0.35, "#ff5a78"], [1, "#b0143f"]]); c.beginPath(); c.moveTo(0, 16); c.bezierCurveTo(-27, -3, -14, -23, 0, -9); c.bezierCurveTo(14, -23, 27, -3, 0, 16); c.fill();
  }
  c.restore();
}

export function platform(c: C, d: Plat, x: number, y: number, fall: number, T: Theme, t: number) {
  const w = d.w, cx = x + w / 2;
  if (d.kind === "raft") {
    c.save(); c.translate(cx, y); c.rotate(Math.sin(t * 1.8) * 0.018);
    c.fillStyle = alpha(T.water[1], 0.6); oval(c, 0, 14, w * 0.54, 12); c.fill();
    c.fillStyle = lin(c, 0, -6, 0, 16, [[0, "#c5ee62"], [0.35, "#4fae48"], [1, "#0f5a3e"]]); c.beginPath(); c.moveTo(-w * 0.53, -9); c.quadraticCurveTo(-w * 0.45, 17, 0, 18); c.quadraticCurveTo(w * 0.45, 17, w * 0.53, -9); c.quadraticCurveTo(w * 0.4, 3, 0, 3); c.quadraticCurveTo(-w * 0.4, 3, -w * 0.53, -9); c.fill();
    c.strokeStyle = "rgba(235,255,170,.7)"; c.lineWidth = 2; c.beginPath(); for (let i = -4; i < 5; i++) { c.moveTo(i * 5, 3); c.lineTo(i * w * 0.11, 14); } c.stroke();
    for (let i = 0; i < 6; i++) leaf(c, -w * 0.45, -8, 23, 7, -Math.PI / 2 + (i - 2.5) * 0.42, i % 2 ? "#ffc0dc" : "#ff7fb0"); c.restore(); return;
  }
  if (d.kind === "leaf") {
    c.save(); c.translate(cx + (fall > 0 && fall < 0.65 ? Math.sin(t * 60) * 2.5 : 0), y); c.globalAlpha *= fall > 2.6 ? 0 : 1; if (fall > 0.65) c.rotate((fall - 0.65) * 0.4);
    c.fillStyle = lin(c, 0, -5, 0, 22, [[0, "#fff29a"], [0.3, "#f0b53c"], [1, "#a8481f"]]); c.beginPath(); c.moveTo(-w * 0.56, 5); c.bezierCurveTo(-w * 0.3, -6, w * 0.3, -6, w * 0.6, -5); c.bezierCurveTo(w * 0.35, 25, -w * 0.3, 25, -w * 0.56, 5); c.fill();
    c.strokeStyle = "rgba(120,46,20,.6)"; c.lineWidth = 2; c.beginPath(); c.moveTo(-w * 0.62, 8); c.quadraticCurveTo(0, 6, w * 0.57, -4); for (let i = -3; i < 4; i++) { c.moveTo(i * w * 0.13, 6); c.lineTo(i * w * 0.13 - 8, 16); } c.stroke(); c.restore(); return;
  }
  if (d.kind === "stone") {
    glow(c, cx, y + 26, w * 0.7, T.dust, 0.25);
    c.fillStyle = lin(c, 0, y, 0, y + 46, [[0, mix(T.rock, "#ffffff", 0.2)], [0.4, T.rock], [1, T.near]]); c.beginPath(); c.moveTo(x - 4, y + 2); c.lineTo(x + w + 4, y + 2); c.lineTo(x + w - 14, y + 26); c.lineTo(cx + 16, y + 46); c.lineTo(cx - 20, y + 42); c.lineTo(x + 12, y + 24); c.closePath(); c.fill();
    c.strokeStyle = alpha(T.dust, 0.75); c.lineWidth = 2.4; oval(c, cx, y + 20, 9, 9); c.stroke(); c.beginPath(); c.moveTo(cx - 34, y + 18); c.lineTo(cx - 16, y + 20); c.moveTo(cx + 34, y + 18); c.lineTo(cx + 16, y + 20); c.stroke();
  } else {
    c.fillStyle = lin(c, 0, y, 0, y + 28, [[0, mix(T.earth[0], "#ffffff", 0.18)], [0.4, T.earth[0]], [1, T.earth[1]]]);
    c.beginPath(); c.moveTo(x - 8, y + 3); c.lineTo(x + w + 6, y + 2); c.quadraticCurveTo(x + w + 15, y + 13, x + w + 2, y + 21); c.quadraticCurveTo(cx, y + 30, x + 2, y + 24); c.quadraticCurveTo(x - 17, y + 15, x - 8, y + 3); c.fill();
    c.fillStyle = mix(T.earth[0], "#ffe9c0", 0.45); oval(c, x + w + 5, y + 12, 5.5, 9.5); c.fill(); c.strokeStyle = alpha(T.earth[1], 0.6); c.lineWidth = 1.4; oval(c, x + w + 5, y + 12, 2.8, 5.4); c.stroke();
    c.beginPath(); c.moveTo(x + 8, y + 17); c.quadraticCurveTo(cx, y + 22, x + w - 12, y + 16); c.stroke();
  }
  // Moss cap
  c.fillStyle = T.leaf[0]; c.beginPath(); c.moveTo(x - 9, y + 5); for (let i = 0; i <= w + 16; i += 11) c.quadraticCurveTo(x - 9 + i + 3, y + 11 + hash(i + d.x) * 13, x - 9 + i + 11, y + 6); c.lineTo(x + w + 9, y - 3); c.lineTo(x - 9, y - 3); c.fill();
  c.strokeStyle = T.leaf[1]; c.lineWidth = 7; c.lineCap = "round"; c.beginPath(); c.moveTo(x - 5, y); c.lineTo(x + w + 5, y); c.stroke();
  c.fillStyle = T.leaf[2]; for (let i = 0; i < w; i += 9) { const h = 5 + hash(i + d.x) * 9; c.beginPath(); c.moveTo(x + i - 2, y); c.lineTo(x + i + (hash(i) - 0.5) * 8, y - h); c.lineTo(x + i + 2.5, y); c.fill(); }
}

export function rope(c: C, x: number, y: number, a: number, len: number, climb: boolean, T: Theme, held: boolean) {
  c.save(); c.translate(x, y); c.rotate(-a);
  c.lineCap = "round"; c.strokeStyle = mix(T.leaf[0], "#1a0f12", 0.35); c.lineWidth = climb ? 13 : 9; c.beginPath(); c.moveTo(0, -500); c.lineTo(0, len); c.stroke();
  c.strokeStyle = mix(T.leaf[1], "#c79a54", 0.45); c.lineWidth = climb ? 7 : 5; c.beginPath(); c.moveTo(-1, -500); c.lineTo(-1, len); c.stroke();
  c.strokeStyle = alpha(T.leaf[2], 0.8); c.lineWidth = 1.8; c.beginPath(); for (let i = -480; i < len; i += 17) { c.moveTo(-4, i); c.lineTo(4, i + 9); } c.stroke();
  for (let i = 24; i < len; i += climb ? 40 : 58) { const s = hash(i + x) > 0.5 ? 1 : -1; leaf(c, 0, i, 21, 7, s > 0 ? 0.5 : Math.PI - 0.5, mix(T.leaf[1], T.leaf[2], hash(i)), T.leaf[0]); }
  c.fillStyle = T.leaf[1]; oval(c, 0, len + 4, 8, 11); c.fill();
  if (!held) glow(c, 0, len - 12, 38, T.dust, 0.4);
  c.restore();
}

export function mushroom(c: C, x: number, y: number, bump: number, T: Theme) {
  const k = bump > 0 ? Math.sin((bump / 0.45) * Math.PI * 3) * bump * 0.85 : 0;
  c.save(); c.translate(x, y + 4); c.scale(1 + k * 0.5, 1 - k);
  glow(c, 0, -34, 88, T.flower[0], 0.35);
  c.fillStyle = lin(c, -15, 0, 15, 0, [[0, "#fff6e0"], [1, "#b98a78"]]); c.beginPath(); c.moveTo(-12, -30); c.quadraticCurveTo(-9, -12, -18, 0); c.lineTo(18, 0); c.quadraticCurveTo(9, -12, 12, -30); c.fill();
  c.fillStyle = "#e8bfa4"; oval(c, 0, -28, 38, 8); c.fill();
  c.fillStyle = rad(c, -14, -52, 74, [[0, "#ffd0c0"], [0.25, "#ff6a5a"], [0.75, "#d22a5a"], [1, "#6a0f3f"]]); c.beginPath(); c.moveTo(-50, -27); c.bezierCurveTo(-46, -68, 46, -68, 50, -27); c.quadraticCurveTo(0, -37, -50, -27); c.fill();
  c.fillStyle = "rgba(255,246,224,.95)"; for (const [a, b, z] of [[-26, -40, 6], [-4, -50, 8], [22, -43, 6.5], [38, -33, 3.6], [-40, -31, 3.4]]) { oval(c, a, b, z, z * 0.66); c.fill(); }
  c.restore();
}

export function thorns(c: C, x: number, y: number, w: number, h: number, T: Theme) {
  const n = Math.max(3, Math.round(w / 17));
  for (let i = 0; i < n; i++) {
    const q = x + (i + 0.5) * (w / n), l = h * (0.8 + hash(i + x) * 0.45), s = (hash(i * 3 + x) - 0.5) * 18;
    c.fillStyle = lin(c, 0, y - l, 0, y + 6, [[0, "#ffd9b0"], [0.25, "#d8486a"], [1, "#3a1030"]]); c.beginPath(); c.moveTo(q - 9, y + 8); c.quadraticCurveTo(q - 3, y - l * 0.5, q + s, y - l); c.quadraticCurveTo(q + 6, y - l * 0.4, q + 9, y + 8); c.fill();
  }
  c.strokeStyle = mix(T.leaf[0], "#3a1030", 0.6); c.lineWidth = 7; c.lineCap = "round"; c.beginPath(); c.moveTo(x - 6, y + 4); for (let i = 0; i < n; i++) c.quadraticCurveTo(x + (i + 0.5) * (w / n), y - 15, x + (i + 1) * (w / n), y + 3); c.stroke();
}

/** Checkpoint: a bud that opens. */
export function bud(c: C, x: number, y: number, open: number, t: number) {
  c.save(); c.translate(x, y); c.strokeStyle = "#2f8a48"; c.lineWidth = 6; c.lineCap = "round"; c.beginPath(); c.moveTo(0, 2); c.quadraticCurveTo(9, -34, 0, -66); c.stroke(); leaf(c, 3, -20, 32, 9, -0.5, "#5fbf4a", "#c5ee62"); leaf(c, 3, -26, 30, 9, Math.PI + 0.5, "#3a9a48", "#c5ee62");
  c.translate(0, -68); if (open) glow(c, 0, 0, 70 + Math.sin(t * 3) * 6, "#ffd86a", 0.8 * open);
  for (let i = 0; i < 7; i++) leaf(c, 0, 4, 27, 8.5, -Math.PI / 2 + (i - 3) * (0.1 + open * 0.42), open ? (i % 2 ? "#ffe07a" : "#ffb03a") : i % 2 ? "#8a78b0" : "#6a5a94");
  if (open) { c.fillStyle = "#fff8d0"; oval(c, 0, 0, 7, 7); c.fill(); } c.restore();
}

/** Goal: the spring stone; dew gathers above it and lights up. */
export function spring(c: C, x: number, y: number, t: number, done: boolean) {
  c.save(); c.translate(x, y); glow(c, 0, -80, done ? 260 : 170 + Math.sin(t * 2) * 12, "#8ff6ff", 0.7);
  c.fillStyle = lin(c, -50, 0, 50, 0, [[0, "#c9d6d0"], [0.5, "#7f948f"], [1, "#3a4a52"]]); c.beginPath(); c.moveTo(-54, 4); c.quadraticCurveTo(-60, -26, -44, -34); c.lineTo(44, -34); c.quadraticCurveTo(60, -26, 54, 4); c.fill();
  c.fillStyle = "#e6fbff"; oval(c, 0, -34, 44, 9); c.fill(); c.fillStyle = "#3fc0e8"; oval(c, 0, -33, 38, 6.4); c.fill();
  c.strokeStyle = "rgba(143,246,255,.9)"; c.lineWidth = 3; oval(c, 0, -14, 10, 10); c.stroke(); c.beginPath(); c.moveTo(-32, -14); c.quadraticCurveTo(-22, -22, -14, -14); c.moveTo(14, -14); c.quadraticCurveTo(22, -6, 32, -14); c.stroke();
  for (let i = 0; i < 12; i++) { const k = (t * 0.4 + i / 12) % 1, q = i * 2.4 + t * 1.4; c.globalAlpha = Math.sin(k * Math.PI); glow(c, Math.cos(q) * 34 * (1 - k * 0.6), -40 - k * 130, 13, "#d8ffff", 1); }
  c.globalAlpha = 1; c.translate(0, -122 + Math.sin(t * 2) * 6); c.scale(2.1, 2.1); item(c, "drop", 0, 0, 0); c.restore();
}
