/** Draws one frame: parallax, terrain, props, characters, particles, light. */
import { CHUNK, TAU, THEMES, alpha, bakeScene, bakeTerrain, canvas, glow, leaf, lin, type C, type Chunk, type Cv, type Scene, type Theme } from "./art";
import * as draw from "./sprites";
import { RUN, groundAt, type Fx, type Level, type State } from "./world";

interface Bit { x: number; y: number; vx: number; vy: number; g: number; life: number; max: number; size: number; color: string; kind: "glow" | "leaf" | "dust" | "ring" }
const LIMIT = 220;

export class View {
  w = 0; h = 0; z = 1; dpr = 1; quality = 1;
  camX = 0; camY = 0;
  private c: C;
  private cv: Cv;
  private T: Theme = THEMES.dawn;
  private L!: Level;
  private scene: Scene | null = null;
  private chunks: Chunk[] = [];
  private bits: Bit[] = [];
  private motes: { x: number; y: number; s: number; p: number }[] = [];
  private tail = [0, 0, 0, 0, 0, 0];
  private baseY = 0;
  private shake = 0;
  private throwT = 0;
  private open: number[] = [];
  private dark: [Cv, C] | null = null;
  private slow = 0;
  private flash = 0;
  private rain = 0;
  calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  constructor(cv: Cv) { this.cv = cv; this.c = cv.getContext("2d", { alpha: false })!; this.resize(); }

  resize() {
    const cw = innerWidth, ch = innerHeight;
    // Always at least ~560 units wide (portrait) and 600 tall (landscape).
    // The boss arena needs more width to read his moves.
    this.z = Math.min(ch / 600, cw / (this.L?.mode === "boss" ? 780 : 560));
    this.dpr = Math.min(devicePixelRatio || 1, 2.2 / this.z, 2.5) * this.quality;
    this.w = cw / this.z; this.h = ch / this.z;
    this.cv.width = Math.round(cw * this.dpr); this.cv.height = Math.round(ch * this.dpr);
  }
  private free() {
    const s = this.scene;
    for (const c of [...this.chunks.map((k) => k.cv), ...(s ? [s.sky, s.rays, s.fg.cv, ...s.layers.map((l) => l.cv)] : [])]) c.width = c.height = 0;
    this.chunks = []; this.scene = null;
  }
  bakeBackdrop() { const s = this.scene; if (s) for (const c of [s.sky, s.rays, s.fg.cv, ...s.layers.map((l) => l.cv)]) c.width = c.height = 0; this.scene = bakeScene(this.T, this.w, this.h, this.z * this.dpr, this.L.id * 17); }
  load(L: Level, S: State) {
    this.free();
    this.L = L; this.T = THEMES[L.theme];
    this.resize();
    this.bakeBackdrop();
    this.chunks = bakeTerrain(L, this.T, this.z * this.dpr);
    this.bits = []; this.open = L.checks.map(() => 0); this.shake = this.flash = this.rain = 0;
    this.motes = Array.from({ length: 46 }, () => ({ x: Math.random(), y: Math.random(), s: 0.4 + Math.random(), p: Math.random() * TAU }));
    this.dark = this.T.dark ? canvas(160, 100) : null;
    this.aim(L, S, 1);
    this.baseY = this.camY;
  }

  private aim(L: Level, S: State, k: number, dt = 0) {
    const p = S.p, tall = this.h > this.w;
    let tx = p.x - this.w * (L.mode === "boss" ? 0.5 : L.mode === "fly" ? 0.26 : 0.4) + (L.mode === "fly" || L.mode === "boss" ? 0 : p.face * this.w * 0.05 + (p.vx / RUN) * this.w * 0.07);
    if (L.mode === "boss" && S.boss && this.w < L.width) tx = (p.x * 0.65 + S.boss.x * 0.35) - this.w / 2, tx = Math.max(p.x - this.w * 0.8, Math.min(p.x - this.w * 0.2, tx));
    tx = Math.max(0, Math.min(L.width - this.w, tx));
    if (this.w > L.width) tx = (L.width - this.w) / 2;
    const low = Math.min(p.y, S.safe[1] + 150);
    const ty = L.mode === "fly" ? -250 - this.h * (tall ? 0.46 : 0.5) + Math.max(-140, Math.min(60, (p.y + 250) * 0.5)) : low - this.h * (tall ? 0.6 : 0.68);
    this.camX += (tx - this.camX) * (k || 1 - Math.exp(-dt * 6.5));
    this.camY += (ty - this.camY) * (k || 1 - Math.exp(-dt * (p.vy > 500 ? 9 : 4.2)));
  }

  private emit(n: number, b: Partial<Bit> & { x: number; y: number }, spread: number, up = 0) {
    for (let i = 0; i < n && this.bits.length < LIMIT; i++) {
      const a = Math.random() * TAU, v = spread * (0.3 + Math.random() * 0.7), life = (b.life ?? 0.7) * (0.6 + Math.random() * 0.6);
      this.bits.push({ vx: Math.cos(a) * v, vy: Math.sin(a) * v - up, g: 500, size: 5, color: "#fff", kind: "glow", ...b, life, max: life });
    }
  }
  effect(f: Fx) {
    const { x, y, k } = f, T = this.T;
    const dust = { x, y: y - 3, color: T.earth[0], kind: "dust" as const, g: -20, life: 0.5, size: 9 };
    if (k === "jump") this.emit(5, dust, 60);
    else if (k === "land") this.emit(8, dust, 100, 10);
    else if (k === "drop") { this.emit(7, { x, y, color: "#9ff4ff", size: 7, life: 0.45, g: 300 }, 160); this.emit(1, { x, y, color: "#c8fbff", kind: "ring", g: 0, size: 26, life: 0.35 }, 0); }
    else if (k === "amber") { this.emit(26, { x, y, color: "#ffc94a", size: 10, life: 0.9, g: 120 }, 260); this.emit(1, { x, y, color: "#ffe08a", kind: "ring", g: 0, size: 90, life: 0.6 }, 0); }
    else if (k === "heart") this.emit(14, { x, y, color: "#ff7a96", size: 9, g: -80 }, 120);
    else if (k === "stomp" || k === "kill") { this.emit(12, { x, y, color: "#ffd26a", size: 9, life: 0.5 }, 260); this.emit(8, { x, y, color: T.leaf[1], kind: "leaf", size: 13, life: 0.9 }, 220, 120); this.shake = Math.max(this.shake, 4); }
    else if (k === "hurt") { this.emit(12, { x, y, color: "#ff6a5a", size: 9 }, 260); this.shake = 9; this.flash = 0.35; }
    else if (k === "throw") this.throwT = 1;
    else if (k === "grab" || k === "leaf") this.emit(7, { x, y, color: T.leaf[1], kind: "leaf", size: 12, g: 260, life: 1 }, 90);
    else if (k === "bounce") { this.emit(14, { x, y, color: T.flower[0], size: 8, g: 200 }, 220, 90); this.emit(1, { x, y, color: "#ffd0c0", kind: "ring", g: 0, size: 70, life: 0.4 }, 0); }
    else if (k === "check") this.emit(26, { x, y: y - 68, color: "#ffd86a", size: 9, g: -60, life: 1.1 }, 180);
    else if (k === "goal") { this.emit(60, { x, y: y - 100, color: "#8ff6ff", size: 12, g: 120, life: 1.6 }, 420, 120); this.rain = 1; }
    else if (k === "respawn") this.emit(16, { x, y: y - 30, color: "#9ffff0", size: 9, g: -40 }, 130);
    else if (k === "roar") this.shake = 9;
    else if (k === "slam") { this.shake = 18; this.emit(24, { ...dust, size: 17, life: 0.9 }, 300, 60); }
    else if (k === "bosshit") { this.shake = 10; this.emit(22, { x, y, color: "#8ff6ff", size: 12 }, 360, 60); }
    else if (k === "bossdead") { this.shake = 26; this.flash = 0.8; this.rain = 1; this.emit(110, { x, y, color: "#8ff6ff", size: 16, life: 1.9, g: 160 }, 620, 200); }
  }

  /** Lower the resolution once or twice on devices that cannot keep up. */
  private adapt(dt: number) {
    this.slow = dt > 0.024 ? this.slow + 1 : Math.max(0, this.slow - 0.5);
    if (this.slow > 70 && this.quality > 0.6) { this.quality *= 0.78; this.slow = 0; this.resize(); }
  }

  frame(S: State, dt: number, menu: boolean) {
    const { c, T, L } = this, sc = this.scene;
    if (!sc) return;
    if (!menu) this.adapt(dt);
    const t = S.t, p = S.p;
    if (menu) { this.camX = p.x - this.w * (this.w > this.h ? 0.7 : 0.5) + Math.sin(t * 0.2) * 14; this.camY = -this.h * 0.74; } else this.aim(L, S, 0, dt);
    this.shake = Math.max(0, this.shake - dt * 32); this.flash = Math.max(0, this.flash - dt); this.throwT = Math.max(0, this.throwT - dt * 6);
    const jx = this.calm ? 0 : Math.sin(t * 71) * this.shake * 0.6, jy = this.calm ? 0 : Math.cos(t * 83) * this.shake * 0.6;
    const X = this.camX + jx, Y = this.camY + jy, W = this.w, H = this.h, s = this.cv.width / W;
    c.setTransform(s, 0, 0, s, 0, 0);
    c.drawImage(sc.sky, 0, 0, W, H);
    const range = Math.max(400, Math.abs(L.goal[1]) + 200);
    const strip = (l: Scene["fg"]) => {
      const k = Math.min(l.f * 0.4, l.m / range), oy = -l.m + Math.max(-l.m, Math.min(l.m, (this.baseY - Y) * k));
      let x = -(((X * l.f) % l.w) + l.w) % l.w;
      for (; x < W; x += l.w) c.drawImage(l.cv, x, oy, l.w + 0.6, H + l.m * 2);
    };
    sc.layers.forEach(strip);
    c.globalCompositeOperation = "lighter"; c.globalAlpha = T.rays * (0.75 + Math.sin(t * 0.5) * 0.25); c.drawImage(sc.rays, Math.sin(t * 0.13) * 40 - 40, 0, W + 80, H); c.globalAlpha = 1; c.globalCompositeOperation = "source-over";

    c.save(); c.translate(-X, -Y);
    const seen = (x: number, m = 160) => x > X - m && x < X + W + m, bottom = Y + H;
    // Gaps fade into deep shade so it is clear where not to fall.
    if (L.mode !== "fly" && bottom > 60) { c.fillStyle = lin(c, 0, S.safe[1] + 110, 0, S.safe[1] + 430, [[0, alpha(T.near, 0)], [1, alpha(T.near, 0.95)]]); c.fillRect(X, S.safe[1] + 110, W, Math.max(0, bottom - S.safe[1] - 110)); }
    L.vines.forEach((v, i) => seen(v.x, 420) && draw.rope(c, v.x, v.y, S.vine[i].a, v.len, v.climb, T, p.vine === i));
    L.thorns.forEach((h) => seen(h.x) && draw.thorns(c, h.x, h.y, h.w, h.h, T));
    for (const w of L.water) {
      const a = Math.max(w.x0, X), b = Math.min(w.x1, X + W); if (b <= a || w.y > bottom) continue;
      c.fillStyle = lin(c, 0, w.y, 0, w.y + 300, [[0, alpha(T.water[0], 0.82)], [0.25, alpha(T.water[1], 0.9)], [1, T.water[1]]]);
      c.beginPath(); c.moveTo(a, bottom); for (let x = a; x < b + 14; x += 14) { const q = Math.min(x, b); c.lineTo(q, w.y + Math.sin(q * 0.022 + t * 2.4) * 4 + Math.sin(q * 0.05 - t * 1.6) * 2); } c.lineTo(b, bottom); c.fill();
      c.lineCap = "round";
      for (let r = 0; r < 5; r++) { c.strokeStyle = `rgba(255,255,255,${0.5 - r * 0.09})`; c.lineWidth = 2.6 - r * 0.3; const gap = 120 + r * 46, sh = t * (70 - r * 9) + r * 57; c.beginPath(); for (let x = Math.floor((a - sh) / gap) * gap + sh; x < b; x += gap) { const l = 34 + r * 15, y = w.y + 7 + r * r * 7 + Math.sin(x * 0.02 + t * 2) * 3; if (x > a && x + l < b) { c.moveTo(x, y); c.quadraticCurveTo(x + l / 2, y - 4, x + l, y); } } c.stroke(); }
    }
    for (const k of this.chunks) if (k.x < X + W && k.x + CHUNK > X) c.drawImage(k.cv, k.x, k.y, CHUNK + 2, k.h);
    for (const { pts } of L.spans) { const a = Math.max(X, pts[0][0] <= 0 ? X : pts[0][0] + 34), end = pts[pts.length - 1][0], b = Math.min(X + W, end >= L.width ? X + W : end - 34), k = this.chunks.filter((q) => q.x < b && q.x + CHUNK > a); if (b > a && k.length) { const y = Math.min(...k.map((q) => q.y + q.h)) - 2; if (bottom > y) { c.fillStyle = T.earth[1]; c.fillRect(a, y, b - a, bottom - y); } } }
    if (menu) this.menuProps(t, p.x);
    L.plats.forEach((d, i) => { const { dx, dy, fall } = S.plat[i]; if (seen(dx, d.w + 60) && (dx || dy)) draw.platform(c, d, dx, dy, fall, T, t); });
    L.shrooms.forEach((m, i) => seen(m.x) && draw.mushroom(c, m.x, m.y, S.bump[i], T));
    L.checks.forEach((k, i) => { if (S.ck >= i) this.open[i] = Math.min(1, this.open[i] + dt * 2.5); if (seen(k[0])) draw.bud(c, k[0], k[1], this.open[i], t); });
    if (L.mode !== "bounce" && L.mode !== "boss" && seen(L.goal[0], 300)) draw.spring(c, L.goal[0], groundAt(L, L.goal[0]) !== null && L.goal[1] > -2000 ? groundAt(L, L.goal[0])! : L.goal[1], t, S.done);
    if (!menu) L.items.forEach((it, i) => !S.taken[i] && seen(it.x, 60) && it.y > Y - 60 && it.y < bottom + 60 && draw.item(c, it.kind, it.x, it.y, t));
    S.enemies.forEach((e, i) => e.alive && seen(e.x) && !menu && draw.enemy(c, L.enemies[i].kind, e, T, t));
    if (S.boss) { c.globalAlpha = S.boss.st === "dead" ? Math.max(0, 1 - S.boss.t * 0.7) : 1; draw.boss(c, S.boss, t); c.globalAlpha = 1; }

    // Hero
    if (p.inv <= 0 || Math.floor(p.inv * 14) % 2 === 0 || p.hearts === 0) {
      const g = groundAt(L, p.x);
      if (g !== null && g - p.y < 320 && p.plat < 0) { c.fillStyle = `rgba(0,0,0,${0.28 * (1 - (g - p.y) / 320)})`; c.beginPath(); c.ellipse(p.x, g + 2, 22 - (g - p.y) * 0.03, 5, 0, 0, TAU); c.fill(); }
      if (T.dark) glow(c, p.x, p.y - 30, 170, T.dust, 0.35);
      let lag = (-p.vy * 0.0016) + (Math.abs(p.vx) / RUN) * 0.5;
      this.tail = this.tail.map((v, i) => { const n = v + ((i ? lag : lag) - v) * Math.min(1, dt * (12 - i * 1.4)); lag = n; return n; });
      const v = p.vine >= 0 ? L.vines[p.vine] : null;
      c.save(); c.translate(p.x, p.y); if (v && !v.climb) c.rotate(-S.vine[p.vine].a * 0.8); c.scale(p.face * 1.12, 1.12);
      draw.hero(c, { t, anim: p.anim, vx: L.mode === "raft" && p.ground && Math.abs(p.vx) < 5 ? 0 : p.vx, vy: p.vine >= 0 ? 0 : p.vy, ground: p.ground, gliding: p.gliding, vine: v ? (v.climb ? 2 : 1) : 0, throwing: this.throwT, hurt: p.inv > 1.15 && S.t > 1.5, blink: t % 3.7 < 0.12, win: S.done, tail: this.tail, dandelion: L.mode === "fly" });
      c.restore();
    }
    for (const q of S.shots) {
      if (q.own) { glow(c, q.x, q.y, 24, "#ffd27a", 0.7); leaf(c, q.x - Math.sign(q.vx) * 10, q.y, 20, 8, q.vx > 0 ? 0 : Math.PI, "#b5682c", "#ffe0a0"); }
      else if (q.wave) { glow(c, q.x, q.y, 46, "#ff8a3a", 0.9); c.fillStyle = "#ffd9a0"; c.beginPath(); c.moveTo(q.x - 22, q.y + 16); c.quadraticCurveTo(q.x, q.y - 42, q.x + 22, q.y + 16); c.fill(); }
      else { glow(c, q.x, q.y, 28, "#ff6a8a", 0.8); c.fillStyle = "#6a123f"; c.beginPath(); c.arc(q.x, q.y, 9, 0, TAU); c.fill(); c.fillStyle = "#ff9ab8"; c.beginPath(); c.arc(q.x - 3, q.y - 3, 3.4, 0, TAU); c.fill(); }
    }
    this.particles(dt);
    if (L.mode === "chase" && !menu) this.storm(S.chaseX, Y, H, t);
    c.restore();

    this.air(t, dt, X, Y);
    if (this.dark) {
      const [dc, d] = this.dark; d.setTransform(160 / W, 0, 0, 100 / H, 0, 0); d.globalCompositeOperation = "source-over"; d.clearRect(0, 0, W, H); d.fillStyle = alpha("#04061c", T.dark!); d.fillRect(0, 0, W, H); d.globalCompositeOperation = "destination-out";
      const hole = (x: number, y: number, r: number) => { const g = d.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, "#000"); g.addColorStop(1, "rgba(0,0,0,0)"); d.fillStyle = g; d.fillRect(x - r, y - r, r * 2, r * 2); };
      hole(p.x - X, p.y - 30 - Y, 330); L.shrooms.forEach((m) => seen(m.x) && hole(m.x - X, m.y - 40 - Y, 170)); L.checks.forEach((k, i) => S.ck >= i && seen(k[0]) && hole(k[0] - X, k[1] - 60 - Y, 190)); if (seen(L.goal[0])) hole(L.goal[0] - X, L.goal[1] - 90 - Y, 330);
      L.items.forEach((it, i) => !S.taken[i] && seen(it.x) && hole(it.x - X, it.y - Y, 62));
      S.enemies.forEach((e) => e.alive && seen(e.x) && hole(e.x - X, e.y - 20 - Y, 110));
      c.drawImage(dc, 0, 0, W, H);
    }
    c.globalAlpha = 0.92; strip(sc.fg); c.globalAlpha = 1;
    if (this.rain && (L.mode === "boss" || L.id === 10)) { c.strokeStyle = "rgba(190,240,255,.55)"; c.lineWidth = 1.6; c.beginPath(); for (let i = 0; i < 130; i++) { const x = ((i * 97.3 + t * 90) % (W + 100)) - 50, y = ((i * 211.7 + t * 1150) % (H + 80)) - 40; c.moveTo(x, y); c.lineTo(x + 3, y + 26); } c.stroke(); }
    if (S.boss && S.boss.st !== "dead" && !seen(S.boss.x, -10)) { const r = S.boss.x > X + W / 2, x = r ? W - 26 : 26, y = Math.min(H - 60, S.boss.y - 60 - Y); glow(c, x, y, 50, "#ff5a3d", 0.7 + Math.sin(t * 9) * 0.3); c.fillStyle = "#fff0d0"; c.beginPath(); c.moveTo(x + (r ? 15 : -15), y); c.lineTo(x + (r ? -9 : 9), y - 15); c.lineTo(x + (r ? -9 : 9), y + 15); c.fill(); }
    if (this.flash) { c.fillStyle = `rgba(255,${L.mode === "boss" && S.boss?.st === "dead" ? "255,255" : "90,70"},${this.flash * 0.6})`; c.fillRect(0, 0, W, H); }
  }

  private menuProps(t: number, x: number) { for (let i = 0; i < 3; i++) draw.item(this.c, "drop", x + 70 + i * 40, -46 - i * 14, t); }

  private particles(dt: number) {
    const c = this.c;
    for (const b of this.bits) {
      b.life -= dt; if (b.life <= 0) continue;
      b.vy += b.g * dt; b.vx *= 1 - 1.4 * dt; b.x += b.vx * dt; b.y += b.vy * dt;
      const k = b.life / b.max;
      if (b.kind === "glow") glow(c, b.x, b.y, b.size * (0.6 + k), b.color, k);
      else if (b.kind === "leaf") leaf(c, b.x, b.y, b.size, b.size * 0.34, b.life * 7, b.color);
      else if (b.kind === "ring") { c.globalAlpha = k; c.strokeStyle = b.color; c.lineWidth = 3 * k; c.beginPath(); c.arc(b.x, b.y, b.size * (1.1 - k), 0, TAU); c.stroke(); c.globalAlpha = 1; }
      else { c.globalAlpha = k * 0.45; c.fillStyle = b.color; c.beginPath(); c.arc(b.x, b.y, b.size * (1.4 - k * 0.7), 0, TAU); c.fill(); c.globalAlpha = 1; }
    }
    this.bits = this.bits.filter((b) => b.life > 0);
  }

  private storm(x: number, Y: number, H: number, t: number) {
    const c = this.c, l = this.camX - 60;
    if (x < l - 260) return;
    c.fillStyle = lin(c, x - 260, 0, x + 110, 0, [[0, "rgba(74,30,28,.98)"], [0.6, "rgba(150,70,40,.85)"], [1, "rgba(240,160,90,0)"]]); c.fillRect(l, Y, Math.max(0, x + 110 - l), H);
    for (let i = 0; i < 26; i++) { const y = Y + (((i * 97 + t * (40 + (i % 5) * 26)) % (H + 160)) - 80), r = 46 + (i % 6) * 15, q = x - 40 + Math.sin(t * 3 + i * 1.9) * 44 - (i % 4) * 34; c.fillStyle = i % 3 ? "rgba(122,56,38,.5)" : "rgba(238,158,88,.3)"; c.beginPath(); c.arc(q, y, r, 0, TAU); c.fill(); }
    for (let i = 0; i < 16; i++) leaf(c, x + Math.sin(t * 4 + i * 2) * 90, Y + ((i * 149 + t * 330) % H), 20, 6, t * 8 + i, i % 2 ? "#e9c457" : "#6a3a24");
  }

  private air(t: number, dt: number, X: number, Y: number) {
    const { c, T, w: W, h: H } = this, k = T.mote;
    for (const m of this.motes) {
      m.x += dt * (k === "ash" ? 0.16 : k === "mist" ? 0.02 : 0.012) * m.s; m.y += dt * (k === "ash" ? 0.04 : k === "spore" ? -0.03 : Math.sin(t + m.p) * 0.02);
      const f = 0.6 + m.s * 0.4, x = ((((m.x * W - X * f) % W) + W) % W), y = ((((m.y * H - Y * f) % H) + H) % H);
      const a = k === "firefly" ? Math.max(0, Math.sin(t * 1.6 + m.p)) : 0.35 + Math.sin(t * 1.3 + m.p) * 0.25;
      glow(c, x, y, (k === "firefly" ? 13 : k === "mist" ? 24 : 7) * m.s, T.dust, a * (k === "mist" ? 0.35 : 0.9));
    }
  }
}
