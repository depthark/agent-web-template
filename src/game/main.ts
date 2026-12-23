/** Screens, saves and the main loop. Markup lives in src/pages/hra.astro. */
import { Sound } from "./audio";
import { Controls } from "./input";
import { LEVELS } from "./levels";
import { View } from "./render";
import { THEMES } from "./art";
import { DT, newState, step, type Level, type State } from "./world";

interface Best { stars: number; drops: number; ambers: number }
interface Save { best: Record<number, Best>; mute: boolean }
type Screen = "title" | "map" | "play" | "pause" | "result" | "end" | "load";

const KEY = "tiko-v1";
const el = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E;
const root = el("game");
const save: Save = { best: {}, mute: false };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) ?? "{}")); } catch { /* private mode */ }
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* private mode */ } };

const view = new View(el<HTMLCanvasElement>("view"));
const sound = new Sound();
const controls = new Controls(el("stage"), el("stick"), el("jump"), el("fire"));
sound.muted = save.mute;

let L: Level = LEVELS[0];
let S: State = newState(L);
let screen: Screen = "load";
let acc = 0, last = 0, stepPhase = 0, hintI = -1, resultAt = false;

function show(s: Screen) {
  screen = s;
  root.dataset.screen = s;
  for (const p of root.querySelectorAll<HTMLElement>("[data-panel]")) p.inert = p.dataset.panel !== s;
  sound.duck(s === "pause" || s === "result");
  controls.reset();
  if (s !== "play" && s !== "load") root.querySelector<HTMLElement>(`[data-panel="${s}"] [data-main]`)?.focus({ preventScroll: true });
}
const frames = () => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));

async function start(i: number) {
  const next = LEVELS[i];
  el("load-kicker").textContent = next.bonus ? "Bonusový level" : `Level ${next.id}`;
  el("load-name").textContent = next.name;
  el("load-text").textContent = next.blurb;
  show("load");
  await new Promise((r) => setTimeout(r, 260));
  await frames();
  const t0 = performance.now();
  L = next; S = newState(L); resultAt = false; hintI = -2; acc = 0;
  view.load(L, S);
  sound.play(THEMES[L.theme].music);
  root.dataset.mode = L.mode;
  await new Promise((r) => setTimeout(r, Math.max(0, 1300 - (performance.now() - t0))));
  show("play");
}
async function menu(to: "title" | "map") {
  if (L !== LEVELS[0] || screen !== "map") { L = LEVELS[0]; S = newState(L); await frames(); view.load(L, S); sound.play(0); }
  drawMap(); show(to);
}

const starsOf = (n: number) => `<span class="stars" role="img" aria-label="${n} z 3 hviezd">${[1, 2, 3].map((k) => `<i class="${k <= n ? "on" : ""}"></i>`).join("")}</span>`;
function drawMap() {
  const next = LEVELS.findIndex((l) => !save.best[l.id]);
  el("levels").innerHTML = LEVELS.map((l, i) => {
    const T = THEMES[l.theme], b = save.best[l.id];
    return `<li><button type="button" data-level="${i}" class="card${l.bonus ? " bonus" : ""}" ${i === Math.max(0, next) ? "data-main" : ""} style="--a:${T.sky[1]};--b:${T.sky[2]};--c:${T.near};--d:${T.leaf[1]}"><span class="num">${l.id}</span><span class="name">${l.name}</span><span class="tag">${l.bonus ? "Bonus" : i === next ? "Pokračuj" : ""}</span>${starsOf(b?.stars ?? 0)}</button></li>`;
  }).join("");
}

function finish() {
  const total = L.items.filter((i) => i.kind === "drop").length, need = L.mode === "bounce" ? 30 : Math.ceil(total * 0.6);
  const stars = 1 + +(S.drops >= need) + +(S.ambers >= 3), old = save.best[L.id];
  save.best[L.id] = { stars: Math.max(stars, old?.stars ?? 0), drops: Math.max(S.drops, old?.drops ?? 0), ambers: Math.max(S.ambers, old?.ambers ?? 0) };
  store();
  if (L.id === LEVELS.length) {
    el("end-stars").textContent = `${LEVELS.reduce((n, l) => n + (save.best[l.id]?.stars ?? 0), 0)} / ${LEVELS.length * 3}`;
    drawMap(); show("end"); return;
  }
  el("res-name").textContent = L.name;
  el("res-stars").innerHTML = starsOf(stars);
  el("res-drops").textContent = L.mode === "bounce" ? `${S.drops}` : `${S.drops} / ${total}`;
  el("res-amber").textContent = `${S.ambers} / 3`;
  el("res-tip").textContent = S.drops < need ? `Na druhú hviezdu treba ${need} kvapiek.` : S.ambers < 3 ? "Na tretiu hviezdu nájdi všetky 3 jantáre." : "Našiel si všetko!";
  show("result");
}

const cache: Record<string, string> = {};
const put = (id: string, v: string) => { if (cache[id] !== v) { cache[id] = v; el(id).textContent = v; } };
function hud() {
  put("drops", `${S.drops}`); put("ambers", `${S.ambers}/3`);
  const h = L.mode === "fly" || L.mode === "bounce" ? -1 : S.p.hearts;
  if (cache.hearts !== `${h}`) { cache.hearts = `${h}`; el("hearts").innerHTML = h < 0 ? "" : [1, 2, 3].map((k) => `<i class="${k <= h ? "on" : ""}"></i>`).join(""); el("hearts").setAttribute("aria-label", `Srdcia: ${h} z 3`); }
  put("clock", L.mode === "bounce" ? `${Math.ceil(S.time)} s` : "");
  const b = S.boss, bar = el("boss");
  bar.hidden = !b || b.st === "wait";
  if (b) bar.style.setProperty("--hp", `${Math.max(0, b.hp / 5) * 100}%`);
  else el("bar").style.setProperty("--p", `${Math.min(100, (L.goal[1] < -2000 ? S.p.y / L.goal[1] : S.p.x / Math.max(1, L.goal[0])) * 100).toFixed(1)}%`);
  let n = -1;
  L.hints.forEach((q, i) => { if (S.p.x > q.x && S.p.x < q.x + 420) n = i; });
  if (n !== hintI) { hintI = n; const box = el("hint"); box.classList.toggle("on", n >= 0); if (n >= 0) box.textContent = root.classList.contains("touch") ? L.hints[n].touch : L.hints[n].keys; }
}

function loop(now: number) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
  if (screen === "play") {
    const I = controls.read();
    acc += dt;
    while (acc >= DT) { step(L, S, I); I.jumpP = I.throwP = false; acc -= DT; }
    for (const f of S.fx) {
      view.effect(f); sound.fx(f.k);
      if (root.classList.contains("touch")) { if (f.k === "hurt" || f.k === "slam") navigator.vibrate?.(45); else if (f.k === "stomp" || f.k === "bounce") navigator.vibrate?.(14); }
    }
    S.fx.length = 0;
    if (S.p.ground && Math.floor(S.p.anim * 0.6) !== stepPhase) { stepPhase = Math.floor(S.p.anim * 0.6); sound.footstep(L.theme === "cave" || L.theme === "ruins"); }
    hud();
    if (S.done && S.doneT > (L.mode === "boss" ? 3.6 : 2) && !resultAt) { resultAt = true; finish(); }
  } else if (screen === "title" || screen === "map") { S.t += dt; S.p.ground = true; S.p.face = 1; }
  else if (screen === "end" || screen === "result") S.t += dt;
  if (screen !== "load") view.frame(S, screen === "pause" ? 0 : dt, screen === "title" || screen === "map");
}

const pause = () => { if (screen === "play") show("pause"); else if (screen === "pause") show("play"); };
controls.onPause = pause;
controls.onTouch = () => root.classList.add("touch");
if (matchMedia("(pointer: coarse)").matches) root.classList.add("touch");
addEventListener("keydown", () => root.classList.remove("touch"));

const muteUi = () => { for (const b of root.querySelectorAll<HTMLElement>('[data-do="mute"]')) { b.setAttribute("aria-pressed", String(save.mute)); b.setAttribute("aria-label", save.mute ? "Zapnúť zvuk" : "Vypnúť zvuk"); } };
const actions: Record<string, () => void> = {
  play: () => { const i = LEVELS.findIndex((l) => !save.best[l.id]); void start(Math.max(0, i)); },
  map: () => void menu("map"), title: () => void menu("title"), pause, resume: pause,
  retry: () => void start(L.id - 1), next: () => void start(Math.min(LEVELS.length - 1, L.id)),
  mute: () => { save.mute = !save.mute; sound.mute(save.mute); muteUi(); store(); },
  full: () => { const d = document; if (d.fullscreenElement) void d.exitFullscreen(); else d.documentElement.requestFullscreen?.({ navigationUI: "hide" }).then(() => (screen_orientation()?.lock?.("landscape"))).catch(() => {}); },
};
const screen_orientation = () => window.screen.orientation as (ScreenOrientation & { lock?: (o: string) => Promise<void> }) | undefined;
if (!document.documentElement.requestFullscreen) root.classList.add("nofull");
root.addEventListener("click", (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>("[data-do],[data-level]");
  if (!b || screen === "load") return;
  sound.unlock(); sound.ui();
  if (b.dataset.level) void start(Number(b.dataset.level)); else actions[b.dataset.do ?? ""]?.();
});
for (const n of ["pointerup", "keydown", "touchend"]) addEventListener(n, () => sound.unlock());
document.addEventListener("visibilitychange", () => { if (document.hidden && screen === "play") show("pause"); sound.sleep(document.hidden); });

let timer = 0;
addEventListener("resize", () => { view.resize(); clearTimeout(timer); timer = window.setTimeout(() => { if (screen !== "load") view.bakeBackdrop(); }, 300); });

muteUi();
void frames().then(() => { view.load(L, S); drawMap(); show("title"); last = performance.now(); requestAnimationFrame(loop); });

// Lets automated checks look at any moment of any level.
Object.assign(window, { __tiko: { start, get S() { return S; }, get L() { return L; }, view, get screen() { return screen; } } });
