/**
 * Game simulation – no DOM, no drawing. `Level` is static, `State` is plain
 * data (cloneable), so scripts/game-check.ts can prove levels are finishable.
 */
export type Mode = "run" | "fly" | "raft" | "chase" | "bounce" | "boss";
export type Vec = [number, number];
export interface Span { pts: Vec[] }
export interface Plat { x: number; y: number; w: number; kind: "branch" | "leaf" | "stone" | "raft"; mx: number; my: number; per: number; ph: number }
export interface Vine { x: number; y: number; len: number; climb: boolean }
export interface Shroom { x: number; y: number; pow: number }
export interface Thorn { x: number; y: number; w: number; h: number }
export type EnemyKind = "beetle" | "spiky" | "wasp" | "spitter";
export interface EnemyDef { kind: EnemyKind; x: number; y: number; range: number }
export type ItemKind = "drop" | "amber" | "heart";
export interface Item { kind: ItemKind; x: number; y: number }
export interface Hint { x: number; touch: string; keys: string }
export interface Water { x0: number; x1: number; y: number }
export interface Level {
  id: number; name: string; blurb: string; theme: string; mode: Mode; bonus: boolean;
  width: number; top: number; kill: number;
  spans: Span[]; plats: Plat[]; vines: Vine[]; shrooms: Shroom[]; thorns: Thorn[];
  enemies: EnemyDef[]; items: Item[]; checks: Vec[]; hints: Hint[]; water: Water[];
  start: Vec; goal: Vec; drift: number; raftEnd: number; time: number; chase: number;
}
export interface Input { x: number; y: number; jump: boolean; jumpP: boolean; throwP: boolean }

export interface Player {
  x: number; y: number; vx: number; vy: number; face: number; ground: boolean; plat: number;
  coyote: number; buf: number; vine: number; r: number; regrab: number; glide: number; gliding: boolean;
  inv: number; hearts: number; cd: number; drop: number; wall: boolean; anim: number;
}
export interface Enemy { x: number; y: number; dir: number; alive: boolean; t: number }
export interface Shot { x: number; y: number; vx: number; vy: number; g: number; own: boolean; life: number; wave: boolean }
export interface Boss { x: number; y: number; vy: number; dir: number; hp: number; st: "wait" | "tell" | "charge" | "stun" | "volley" | "leap" | "dead"; t: number; n: number }
export type FxKind =
  | "jump" | "land" | "drop" | "amber" | "heart" | "stomp" | "kill" | "throw" | "hurt" | "fall" | "respawn" | "grab"
  | "bounce" | "check" | "goal" | "roar" | "slam" | "bosshit" | "bossdead" | "spit" | "leaf" | "tick";
export interface Fx { k: FxKind; x: number; y: number }
export interface State {
  t: number; p: Player; enemies: Enemy[]; taken: boolean[]; plat: { dx: number; dy: number; fall: number }[];
  vine: { a: number; w: number }[]; bump: number[]; shots: Shot[]; ck: number; safe: Vec; raftT: number; raftOn: boolean;
  chaseX: number; time: number; drops: number; ambers: number; done: boolean; doneT: number; fx: Fx[]; boss: Boss | null; deaths: number;
}

export const DT = 1 / 120;
export const RUN = 310;
const GRAV = 2100;
const JUMP = 780;
const HAND = 50;

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const toward = (v: number, to: number, d: number) => (v < to ? Math.min(v + d, to) : Math.max(v - d, to));

/** Ground height at x (cosine-smoothed profile) or null over a gap. */
export function groundAt(L: Level, x: number): number | null {
  for (const { pts } of L.spans) {
    if (x < pts[0][0] || x > pts[pts.length - 1][0]) continue;
    for (let i = 1; i < pts.length; i++) {
      const [bx, by] = pts[i];
      if (x > bx) continue;
      const [ax, ay] = pts[i - 1];
      const k = (x - ax) / (bx - ax || 1);
      return ay + (by - ay) * (0.5 - Math.cos(k * Math.PI) / 2);
    }
  }
  return null;
}

export function platPos(L: Level, S: State, i: number): Vec {
  const d = L.plats[i];
  if (d.kind === "raft") return [Math.min(d.x + S.raftT * L.drift, L.raftEnd), d.y + Math.sin(S.t * 1.8) * 3];
  const s = d.per ? Math.sin((S.t / d.per) * Math.PI * 2 + d.ph) : 0;
  const f = S.plat[i].fall;
  const drop = f > 0.65 ? (f - 0.65) ** 2 * 900 : 0;
  return [d.x + d.mx * s, d.y + d.my * s + drop];
}

export function vineHand(L: Level, S: State, i: number, r: number): Vec {
  const v = L.vines[i];
  const a = S.vine[i].a;
  return [v.x + Math.sin(a) * r, v.y + Math.cos(a) * r];
}

export function newState(L: Level): State {
  const S: State = {
    t: 0,
    p: {
      x: L.start[0], y: L.start[1], vx: 0, vy: 0, face: 1, ground: false, plat: -1, coyote: 0, buf: 0, vine: -1, r: 0,
      regrab: 0, glide: 1, gliding: false, inv: 0, hearts: 3, cd: 0, drop: 0, wall: false, anim: 0,
    },
    enemies: L.enemies.map((e, i) => ({ x: e.x, y: e.y, dir: i % 2 ? 1 : -1, alive: true, t: i * 0.7 })),
    taken: L.items.map(() => false),
    plat: L.plats.map(() => ({ dx: 0, dy: 0, fall: 0 })),
    vine: L.vines.map(() => ({ a: 0, w: 0 })),
    bump: L.shrooms.map(() => 0),
    shots: [], ck: -1, safe: [...L.start], raftT: 0, raftOn: false, chaseX: L.start[0] - 620, time: L.time,
    drops: 0, ambers: 0, done: false, doneT: 0, fx: [], boss: null, deaths: 0,
  };
  if (L.mode === "boss") S.boss = { x: L.width - 260, y: 0, vy: 0, dir: -1, hp: 5, st: "wait", t: 0, n: 0 };
  return S;
}

const fx = (S: State, k: FxKind, x: number, y: number) => { S.fx.push({ k, x, y }); };

function respawn(L: Level, S: State, hard: boolean) {
  const p = S.p;
  let [x, y] = hard || L.mode === "chase" ? (S.ck >= 0 ? L.checks[S.ck] : L.start) : S.safe;
  if (L.mode === "raft" && S.raftOn) {
    const i = L.plats.findIndex((q) => q.kind === "raft");
    [x, y] = platPos(L, S, i);
    x += L.plats[i].w / 2;
  }
  Object.assign(p, { x, y: y - 6, vx: 0, vy: 0, vine: -1, inv: 1.6, plat: -1, gliding: false });
  if (L.mode === "chase") S.chaseX = x - 620;
  if (hard) {
    p.hearts = 3;
    S.deaths++;
    if (S.boss && S.boss.st !== "dead") { S.boss.hp = Math.min(5, S.boss.hp + 1); S.boss.st = "tell"; S.boss.t = 0; }
  }
  fx(S, "respawn", x, y);
}

export function hurt(L: Level, S: State, fromX: number) {
  const p = S.p;
  if (p.inv > 0 || S.done) return;
  fx(S, "hurt", p.x, p.y - 30);
  p.inv = 1.6;
  if (L.mode === "fly" || L.mode === "bounce") { S.drops = Math.max(0, S.drops - 5); return; }
  p.hearts--;
  p.vine = -1;
  p.regrab = 0.4;
  if (p.hearts <= 0) { respawn(L, S, true); return; }
  p.vy = -430;
  if (L.mode !== "raft") p.vx = Math.sign(p.x - fromX || -p.face) * 260;
  p.ground = false;
}

function fall(L: Level, S: State) {
  const p = S.p;
  fx(S, "fall", p.x, p.y);
  p.hearts--;
  respawn(L, S, p.hearts <= 0);
}

export function step(L: Level, S: State, I: Input) {
  const p = S.p;
  S.t += DT;
  if (S.done) { S.doneT += DT; if (L.mode !== "fly") { I = { x: 0, y: 0, jump: false, jumpP: false, throwP: false }; } }
  p.inv = Math.max(0, p.inv - DT);
  p.cd = Math.max(0, p.cd - DT);
  p.regrab = Math.max(0, p.regrab - DT);
  p.drop = Math.max(0, p.drop - DT);
  p.buf = I.jumpP ? 0.13 : Math.max(0, p.buf - DT);

  // Moving platforms first, so the player can be carried by them.
  const carry: Vec = [0, 0];
  for (let i = 0; i < L.plats.length; i++) {
    const s = S.plat[i];
    const q = platPos(L, S, i);
    if (i === p.plat) { carry[0] = s.dx ? q[0] - s.dx : 0; carry[1] = s.dy ? q[1] - s.dy : 0; }
    s.dx = q[0]; s.dy = q[1];
    if (L.plats[i].kind === "leaf" && (s.fall > 0 || i === p.plat)) {
      if (s.fall === 0) fx(S, "leaf", q[0] + 40, q[1]);
      s.fall += DT;
      if (s.fall > 3.4) s.fall = 0;
    }
  }
  for (let i = 0; i < L.vines.length; i++) {
    const v = S.vine[i], d = L.vines[i];
    if (d.climb) { v.a = Math.sin(S.t * 0.9 + i) * 0.012; continue; }
    if (p.vine === i) {
      v.w += ((-GRAV * 0.62) / d.len * Math.sin(v.a) + I.x * 3.1) * DT;
      v.w *= 1 - 0.12 * DT;
    } else {
      // Idle vines keep a gentle sway: a timing cue for the next grab.
      const target = Math.sin(S.t * 1.7 + i * 1.3) * 0.3;
      v.w += ((target - v.a) * 9 - v.w * 2.2) * DT;
    }
    v.a += v.w * DT;
    if (Math.abs(v.a) > 1.1) { v.a = Math.sign(v.a) * 1.1; v.w *= -0.1; }
  }
  for (let i = 0; i < S.bump.length; i++) S.bump[i] = Math.max(0, S.bump[i] - DT);

  if (L.mode === "fly") stepFly(L, S, I);
  else if (p.vine >= 0) stepVine(L, S, I);
  else stepRun(L, S, I, carry);

  // Throwing with a light aim assist – friendly to thumbs.
  if (I.throwP && p.cd <= 0) {
    p.cd = 0.3;
    let vy = -110, best = 460;
    const vx = p.face * 640;
    const aim = (x: number, y: number) => {
      const dx = (x - p.x) * p.face;
      if (dx > 20 && dx < best) { best = dx; const tt = dx / 640; vy = clamp((y - (p.y - 34)) / tt - 250 * tt, -520, 420); }
    };
    S.enemies.forEach((e, i) => e.alive && aim(e.x, e.y - (L.enemies[i].kind === "wasp" ? 0 : 20)));
    if (S.boss && S.boss.st !== "dead") aim(S.boss.x, S.boss.y - 60);
    S.shots.push({ x: p.x + p.face * 18, y: p.y - 34, vx, vy, g: 500, own: true, life: 1.3, wave: false });
    fx(S, "throw", p.x, p.y - 34);
  }

  stepEnemies(L, S);
  stepShots(L, S);
  if (S.boss) stepBoss(L, S, S.boss);

  L.items.forEach((it, i) => {
    if (S.taken[i] || Math.abs(it.x - p.x) > 38 || Math.abs(it.y - (p.y - 28)) > 46) return;
    if (it.kind === "heart" && p.hearts >= 3) return;
    S.taken[i] = true;
    if (it.kind === "drop") S.drops++;
    else if (it.kind === "amber") S.ambers++;
    else p.hearts++;
    fx(S, it.kind, it.x, it.y);
  });
  for (const h of L.thorns) if (p.x > h.x - 8 && p.x < h.x + h.w + 8 && p.y > h.y - h.h + 8 && p.y - 50 < h.y) hurt(L, S, h.x + h.w / 2);
  L.checks.forEach((c, i) => {
    if (i > S.ck && p.x > c[0] - 20 && Math.abs(p.y - c[1]) < 260) { S.ck = i; S.safe = c; p.hearts = Math.min(3, p.hearts + 1); fx(S, "check", c[0], c[1]); }
  });

  if (S.done) return;
  if (L.mode === "chase") {
    // The dust front speeds up when far behind, so it always feels close.
    S.chaseX += (L.chase + Math.max(0, p.x - S.chaseX - 560) * 0.9) * DT;
    if (p.x < S.chaseX + 40) { hurt(L, S, S.chaseX); if (p.inv > 0) { fall(L, S); return; } }
  }
  if (L.mode === "bounce") {
    const before = Math.ceil(S.time);
    S.time -= DT;
    if (Math.ceil(S.time) !== before && S.time < 6) fx(S, "tick", p.x, p.y);
    if (L.items.every((it, i) => it.kind !== "drop" || S.taken[i])) L.items.forEach((it, i) => { if (it.kind === "drop") S.taken[i] = false; });
    if (S.time <= 0) { S.time = 0; S.done = true; fx(S, "goal", p.x, p.y); }
  } else if (L.mode === "boss") {
    if (S.boss?.st === "dead" && S.boss.t > 2.4) { S.done = true; fx(S, "goal", p.x, p.y); }
  } else if (Math.abs(p.x - L.goal[0]) < 46 && (L.mode === "fly" || Math.abs(p.y - L.goal[1]) < 130)) {
    S.done = true;
    fx(S, "goal", L.goal[0], L.goal[1]);
  }
  if (p.y > L.kill && L.mode !== "fly") fall(L, S);
}

function stepFly(L: Level, S: State, I: Input) {
  const p = S.p;
  const lift = I.jump ? -1 : I.y;
  p.vx = toward(p.vx, 250 + I.x * 110, 500 * DT);
  p.vy = toward(p.vy, lift < -0.15 ? lift * 300 : lift > 0.15 ? 120 + lift * 220 : 120, 1100 * DT);
  p.x += p.vx * DT;
  p.y += p.vy * DT;
  p.face = 1;
  p.gliding = true;
  const g = groundAt(L, p.x) ?? 200;
  if (p.y > g - 24) { p.y = g - 24; p.vy = Math.min(p.vy, 0); }
  if (p.y < L.top + 90) { p.y = L.top + 90; p.vy = Math.max(p.vy, 0); }
}

function stepVine(L: Level, S: State, I: Input) {
  const p = S.p, d = L.vines[p.vine], v = S.vine[p.vine];
  if (Math.abs(I.y) > 0.35) p.r = clamp(p.r + I.y * (d.climb ? 230 : 130) * DT, 34, d.len);
  if (I.y < -0.3 && d.climb) p.anim += DT * 9;
  const [hx, hy] = vineHand(L, S, p.vine, p.r);
  p.x = hx; p.y = hy + HAND;
  p.vx = Math.cos(v.a) * p.r * v.w;
  p.vy = -Math.sin(v.a) * p.r * v.w;
  if (Math.abs(I.x) > 0.3) p.face = Math.sign(I.x);
  if (p.buf > 0) {
    p.buf = 0;
    if (d.climb) { p.vx = I.x * 330; p.vy = I.y > 0.6 ? 0 : -640; }
    else { p.vx = p.vx * 1.12 + I.x * 130; p.vy = Math.min(p.vy, 60) * 0.8 - 520; }
    p.vine = -1; p.regrab = 0.32; p.glide = 1;
    fx(S, "jump", p.x, p.y);
  }
}

function stepRun(L: Level, S: State, I: Input, carry: Vec) {
  const p = S.p;
  if (L.mode === "raft" && S.raftOn && L.plats[0].x + S.raftT * L.drift < L.raftEnd) S.raftT += DT;
  const drifting = L.mode === "raft" && S.raftOn && L.plats[0].x + S.raftT * L.drift < L.raftEnd;
  // While the raft floats, the air moves with it: a jump in place lands on it.
  const wind = drifting ? L.drift * DT : p.plat >= 0 ? carry[0] : 0;

  const want = I.x * RUN;
  p.vx = toward(p.vx, want, (p.ground ? (want ? 2500 : 3000) : 1500) * DT);
  if (Math.abs(I.x) > 0.15) p.face = Math.sign(I.x);
  if (p.ground) { p.coyote = 0.11; p.glide = 1; } else p.coyote = Math.max(0, p.coyote - DT);

  if (p.buf > 0 && I.y > 0.7 && p.plat >= 0) { p.drop = 0.22; p.buf = 0; p.ground = false; p.coyote = 0; p.plat = -1; }
  if (p.buf > 0 && p.coyote > 0) {
    p.vy = -JUMP; p.buf = 0; p.coyote = 0; p.ground = false; p.plat = -1;
    fx(S, "jump", p.x, p.y);
  }
  p.gliding = I.jump && p.vy > 0 && p.glide > 0 && !p.ground;
  p.vy += GRAV * (p.vy < 0 && !I.jump ? 2.1 : 1) * DT;
  if (p.gliding) { p.glide -= DT; p.vy = Math.min(p.vy, 165); }
  p.vy = Math.min(p.vy, 980);

  // Horizontal, blocked by cliffs (anything steeper than a step).
  const nx = clamp(p.x + p.vx * DT + wind, 24, L.width - 24);
  const dir = Math.sign(nx - p.x);
  const front = dir ? groundAt(L, nx + dir * 15) : null;
  p.wall = front !== null && p.y > front + 24;
  if (p.wall) p.vx = 0; else p.x = nx;

  const y0 = p.y;
  const wasGround = p.ground, wasPlat = p.plat, vy0 = p.vy;
  p.y += p.vy * DT;
  p.ground = false;
  p.plat = -1;
  if (p.vy >= 0) {
    const g = groundAt(L, p.x);
    if (g !== null && ((p.y >= g && y0 <= g + 26) || (wasGround && wasPlat < 0 && g - p.y < 12 && g - p.y > 0))) { p.y = g; p.vy = 0; p.ground = true; }
    if (!p.ground && p.drop <= 0) {
      for (let i = 0; i < L.plats.length; i++) {
        const { dx, dy, fall: f } = S.plat[i];
        if (p.x < dx - 12 || p.x > dx + L.plats[i].w + 12 || f > 1.1) continue;
        const stick = wasPlat === i && Math.abs(dy - y0) < 12;
        if (stick || (y0 <= dy + 7 && p.y >= dy)) {
          p.y = dy; p.vy = 0; p.ground = true; p.plat = i;
          if (L.plats[i].kind === "raft") S.raftOn = true;
          break;
        }
      }
    }
    if (p.ground && !wasGround && vy0 > 260) fx(S, "land", p.x, p.y);
  }
  if (p.ground) {
    p.anim += Math.abs(p.vx) * DT * 0.052;
    if (p.plat < 0 && !L.thorns.some((h) => p.x > h.x - 110 && p.x < h.x + h.w + 110) && groundAt(L, p.x - 60) !== null && groundAt(L, p.x + 60) !== null
      && !S.enemies.some((e) => e.alive && Math.abs(e.x - p.x) < 130)) S.safe = [p.x, p.y];
  }

  L.shrooms.forEach((m, i) => {
    if (p.vy > 0 || p.ground) if (Math.abs(p.x - m.x) < 48 && p.y > m.y - 46 && p.y < m.y + 8) {
      p.vy = -m.pow; p.ground = false; p.plat = -1; p.coyote = 0; p.glide = 1; p.y = m.y - 46; S.bump[i] = 0.45;
      fx(S, "bounce", m.x, m.y - 40);
    }
  });

  if (p.regrab <= 0 && (!p.ground || I.y < -0.5)) {
    for (let i = 0; i < L.vines.length; i++) {
      const d = L.vines[i];
      if (p.ground && !d.climb) continue;
      if (Math.abs(d.x - p.x) > d.len + 30) continue;
      const r = clamp((p.y - HAND - d.y) / Math.cos(S.vine[i].a), 0, d.len + 12);
      const [hx, hy] = vineHand(L, S, i, r);
      if (r < 34 || Math.abs(hx - p.x) > 26 || Math.abs(hy - (p.y - HAND)) > 16) continue;
      p.vine = i; p.r = Math.min(r, d.len); p.ground = false; p.plat = -1; p.buf = 0; p.gliding = false;
      if (!d.climb) S.vine[i].w = clamp((p.vx / p.r) * 0.95, -2.6, 2.6);
      fx(S, "grab", hx, hy);
      break;
    }
  }
}

function stepEnemies(L: Level, S: State) {
  const p = S.p;
  S.enemies.forEach((e, i) => {
    const d = L.enemies[i];
    if (!e.alive || Math.abs(e.x - p.x) > 1100) return;
    e.t += DT;
    let top = 40, half = 30;
    if (d.kind === "beetle" || d.kind === "spiky") {
      e.x += e.dir * (d.kind === "beetle" ? 72 : 46) * DT;
      if (Math.abs(e.x - d.x) > d.range) { e.dir = Math.sign(d.x - e.x); e.x = clamp(e.x, d.x - d.range, d.x + d.range); }
      e.y = groundAt(L, e.x) ?? e.y;
    } else if (d.kind === "wasp") {
      e.x = d.x + Math.sin(e.t * 1.1) * d.range;
      e.y = d.y + Math.sin(e.t * 2.7) * 22;
      e.dir = Math.cos(e.t * 1.1) > 0 ? 1 : -1;
      top = 22; half = 26;
    } else {
      e.dir = p.x > e.x ? 1 : -1;
      top = 62; half = 24;
      if (e.t > 2.5 && Math.abs(p.x - e.x) < 560 && !S.done) {
        e.t = 0;
        S.shots.push({ x: e.x + e.dir * 20, y: e.y - 58, vx: clamp((p.x - e.x) * 0.95, -330, 330), vy: -430, g: 900, own: false, life: 3, wave: false });
        fx(S, "spit", e.x, e.y - 58);
      }
    }
    const bottom = d.kind === "wasp" ? e.y + 20 : e.y;
    if (Math.abs(p.x - e.x) > half + 12 || p.y < bottom - (d.kind === "wasp" ? 42 : top) || p.y - 52 > bottom) return;
    const above = p.vy > 60 && p.y < bottom - (d.kind === "wasp" ? 42 : top) + 30;
    if (above && d.kind !== "spiky" && L.mode !== "fly") {
      e.alive = false; p.vy = -560; p.glide = 1;
      fx(S, "stomp", e.x, bottom - 20);
    } else hurt(L, S, e.x);
  });
}

function stepShots(L: Level, S: State) {
  const p = S.p;
  for (const s of S.shots) {
    s.life -= DT;
    s.vy += s.g * DT;
    s.x += s.vx * DT;
    s.y += s.vy * DT;
    const g = groundAt(L, s.x);
    if (s.wave) { if (g === null || s.x < 20 || s.x > L.width - 20) s.life = 0; else s.y = g - 16; }
    else if (g !== null && s.y > g) { s.life = 0; fx(S, "land", s.x, g); }
    if (s.own) {
      S.enemies.forEach((e, i) => {
        const wasp = L.enemies[i].kind === "wasp";
        if (s.life > 0 && e.alive && Math.abs(s.x - e.x) < 36 && Math.abs(s.y - (e.y - (wasp ? 0 : 24))) < 34) { e.alive = false; s.life = 0; fx(S, "kill", e.x, e.y - 20); }
      });
      const b = S.boss;
      if (b && b.st !== "dead" && s.life > 0 && Math.abs(s.x - b.x) < 84 && s.y > b.y - 130 && s.y < b.y) {
        s.life = 0;
        if (b.st === "stun") { b.hp -= 0.25; fx(S, "bosshit", s.x, s.y); if (b.hp <= 0) killBoss(S, b); } else fx(S, "land", s.x, s.y);
      }
    } else if (Math.abs(s.x - p.x) < 24 && s.y > p.y - 58 && s.y < p.y + 6 && p.inv <= 0) { s.life = 0; hurt(L, S, s.x); }
  }
  S.shots = S.shots.filter((s) => s.life > 0);
}

function killBoss(S: State, b: Boss) {
  b.st = "dead"; b.t = 0; S.shots = [];
  fx(S, "bossdead", b.x, b.y - 60);
}

/** Old Suchár: charge → crash → exposed core; volleys and leaps in between. */
function stepBoss(L: Level, S: State, b: Boss) {
  const p = S.p;
  b.t += DT;
  const mad = b.hp <= 2.5;
  const next = (st: Boss["st"]) => { b.st = st; b.t = 0; };
  if (b.st === "dead") return;
  if (b.st === "wait") { if (p.x > 420) { next("tell"); fx(S, "roar", b.x, b.y); } return; }
  if (b.st === "tell") {
    b.dir = p.x > b.x ? 1 : -1;
    if (b.t > (mad ? 0.7 : 1.05)) {
      b.n++;
      const k = b.n % 3;
      if (k === 2) next("volley"); else if (k === 0 && mad) { b.vy = -900; next("leap"); } else { next("charge"); fx(S, "roar", b.x, b.y); }
    }
  } else if (b.st === "charge") {
    b.x += b.dir * (mad ? 610 : 500) * Math.min(1, b.t * 2.5) * DT;
    if (b.x < 130 || b.x > L.width - 130) { b.x = clamp(b.x, 130, L.width - 130); fx(S, "slam", b.x, b.y); next("stun"); }
  } else if (b.st === "volley") {
    const n = mad ? 6 : 4, k = Math.floor((b.t - DT) / 0.22);
    if (Math.floor(b.t / 0.22) > k && k < n) {
      const tt = 1.25;
      S.shots.push({ x: b.x, y: b.y - 120, vx: (p.x + (k - n / 2 + 0.5) * 130 - b.x) / tt, vy: -620, g: 1080, own: false, life: 4, wave: false });
      fx(S, "spit", b.x, b.y - 120);
    }
    if (b.t > 2.3) next("tell");
  } else if (b.st === "leap") {
    b.vy += 1700 * DT; b.y += b.vy * DT; b.x = clamp(b.x + clamp(p.x - b.x, -1, 1) * 260 * DT, 130, L.width - 130);
    if (b.y >= 0) {
      b.y = 0; fx(S, "slam", b.x, 0);
      for (const d of [-1, 1]) S.shots.push({ x: b.x + d * 70, y: -16, vx: d * 380, vy: 0, g: 0, own: false, life: 3, wave: true });
      next("stun");
    }
  } else if (b.st === "stun" && b.t > (mad ? 2.9 : 3.1)) next("tell");

  if (Math.abs(p.x - b.x) < 84 && p.y > b.y - 112 && p.y - 50 < b.y) {
    if (b.st === "stun") {
      if (p.vy > 60 && p.y < b.y - 70) {
        b.hp -= 1; p.inv = 1; p.vy = -680; p.vx = Math.sign(p.x - b.x || 1) * 300; p.glide = 1;
        fx(S, "bosshit", p.x, p.y);
        if (b.hp <= 0) killBoss(S, b); else next("tell");
      }
    } else hurt(L, S, b.x);
  }
}
