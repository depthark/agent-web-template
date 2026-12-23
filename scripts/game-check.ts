/**
 * Proves every game level can be finished: a beam search plays the real
 * simulation with real inputs. Usage: bun scripts/game-check.ts [levelId …]
 */
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { LEVELS } from "../src/game/levels";
import { DT, groundAt, newState, step, type Input, type Level, type State } from "../src/game/world";

const only = process.argv.slice(2).map(Number);
const CHUNK = 14;
type Act = [x: number, y: number, jump: boolean, press: boolean, shoot: boolean];
const ACTS: Act[] = [
  [1, 0, false, false, false], [1, 0, true, true, false], [1, 0, true, false, false], [0, 0, false, false, false], [0, 0, true, true, false],
  [-1, 0, false, false, false], [-1, 0, true, true, false], [-1, 0, true, false, false], [0, -1, false, false, false], [1, 0, false, false, true], [1, -1, true, true, false],
];

const sim = (L: Level, s: State, [x, y, jump, press, shoot]: Act) => {
  const n = structuredClone(s);
  for (let i = 0; i < CHUNK; i++) {
    const input: Input = { x, y, jump, jumpP: press && i === 0, throwP: shoot && i === 0 };
    step(L, n, input);
    if (n.fx.some((f) => f.k === "fall" || f.k === "respawn")) return null;
    n.fx.length = 0;
    if (n.done) break;
  }
  return n;
};

/** The boss needs reactions, not foresight: jump the charge, stomp the exposed core. */
function fight(L: Level) {
  const S = newState(L);
  let held = 0;
  while (S.t < 240 && !S.done && S.deaths === 0) {
    const { p } = S, b = S.boss!, dx = b.x - p.x, gap = Math.abs(dx), to = Math.sign(dx) || 1;
    let x = 0, press = false;
    if (b.st === "wait") x = 1;
    else if (b.st === "stun") { x = gap > 12 ? to : 0; press = p.ground && gap < 190; }
    else if (b.st === "charge") { x = p.ground && gap > 250 ? 0 : to; press = p.ground && gap < 250; }
    else if (b.st === "volley" || b.st === "leap") x = p.x < 300 ? 1 : p.x > L.width - 300 ? -1 : -to;
    else if (b.st === "tell") x = gap < 420 ? (p.x < 200 || p.x > L.width - 200 ? to : -to) : 0;
    if (b.st === "tell" && gap < 260 && p.ground && x === to) press = true;
    if (p.ground && S.shots.some((q) => q.wave && Math.abs(q.x - p.x) < 110)) press = true;
    const rock = S.shots.find((q) => !q.own && !q.wave && q.y > p.y - 330 && Math.abs(q.x + q.vx * 0.25 - p.x) < 75);
    if (rock && b.st !== "charge") x = p.x < 120 ? 1 : p.x > L.width - 120 ? -1 : Math.sign(p.x - rock.x - rock.vx * 0.25) || 1;
    if (press) held = 90; else held--;
    step(L, S, { x, y: 0, jump: held > 0, jumpP: press, throwP: false });
    S.fx.length = 0;
  }
  return { ok: S.done, t: S.t, hearts: S.p.hearts, x: S.p.x, y: S.p.y };
}

function solve(L: Level) {
  const vertical = L.goal[1] < -1500;
  const score = (s: State) => {
    const { p } = s;
    const hearts = p.hearts * 25;
    if (L.mode === "raft" && s.raftOn && s.plat[0].dx < L.raftEnd - 5) return s.plat[0].dx - Math.abs(p.x - s.plat[0].dx - L.plats[0].w / 2) + hearts * 6;
    return (vertical ? -p.y : p.x) + hearts;
  };
  let beam = [newState(L)];
  const seen = new Set<string>();
  let best = -Infinity, bestState = beam[0];
  for (let depth = 0; depth < 1600 && beam.length; depth++) {
    const next = new Map<string, State>();
    for (const s of beam) for (const a of ACTS) {
      const n = sim(L, s, a);
      if (!n) continue;
      if (n.done) return { ok: true, t: n.t, hearts: n.p.hearts, x: n.p.x, y: n.p.y };
      const key = L.mode === "raft"
        ? `${Math.round(n.p.x / 60)},${Math.round(n.p.y / 60)},${n.p.hearts},${n.boss?.hp},${n.boss?.st},${depth}`
        : `${Math.round(n.p.x / 22)},${Math.round(n.p.y / 22)},${n.p.vine},${Math.sign(Math.round(n.p.vy / 250))},${Math.round(n.p.vx / 200)},${Math.floor(n.t / 0.7)}`;
      if (seen.has(key)) continue;
      const old = next.get(key);
      if (!old || score(old) < score(n)) next.set(key, n);
    }
    for (const k of next.keys()) seen.add(k);
    beam = [...next.values()].sort((a, b) => score(b) - score(a)).slice(0, L.mode === "raft" ? 50 : 110);
    if (beam[0] && score(beam[0]) > best) { best = score(beam[0]); bestState = beam[0]; }
  }
  return { ok: false, t: bestState.t, hearts: bestState.p.hearts, x: bestState.p.x, y: bestState.p.y };
}

// Without arguments every level runs in its own process, all in parallel.
if (!only.length) {
  const runs = LEVELS.map((L) => new Promise<number>((done) => spawn(process.execPath, [fileURLToPath(import.meta.url), String(L.id)], { stdio: "inherit" }).on("exit", (code) => done(code ?? 1))));
  process.exit((await Promise.all(runs)).some(Boolean) ? 1 : 0);
}
let failed = false;
for (const L of LEVELS) {
  if (only.length && !only.includes(L.id)) continue;
  const drops = L.items.filter((i) => i.kind === "drop").length, ambers = L.items.filter((i) => i.kind === "amber").length;
  const buried = L.items.filter((i) => { const g = groundAt(L, i.x); return g !== null && i.y > g - 10; }).length;
  const r = L.mode === "boss" ? fight(L) : solve(L);
  if (!r.ok || ambers !== 3 || buried) failed = true;
  console.log(`${r.ok ? "OK  " : "FAIL"} ${L.id} ${L.name}: ${r.t.toFixed(1)} s, x=${r.x | 0}/${L.width} y=${r.y | 0}, hearts ${r.hearts}, drops ${drops}, amber ${ambers}, buried ${buried} (dt ${DT.toFixed(4)})`);
}
process.exit(failed ? 1 : 0);
