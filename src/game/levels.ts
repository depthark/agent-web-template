/** The ten levels of "Tiko a posledný dážď" (8 story + 2 bonus), authored with a small cursor builder. */
import { groundAt, type EnemyKind, type Level, type Mode, type Plat, type Vec } from "./world";

interface Meta { name: string; blurb: string; theme: string; mode?: Mode; bonus?: boolean; kill?: number; top?: number; drift?: number; time?: number; chase?: number }

class Build {
  x = 0;
  y = 0;
  L: Level;
  private pts: Vec[] | null = null;
  constructor(id: number, m: Meta) {
    this.L = {
      id, name: m.name, blurb: m.blurb, theme: m.theme, mode: m.mode ?? "run", bonus: m.bonus ?? false, width: 0,
      top: m.top ?? -520, kill: m.kill ?? 460, spans: [], plats: [], vines: [], shrooms: [], thorns: [], enemies: [], items: [],
      checks: [], hints: [], water: [], start: [140, 0], goal: [0, 0], drift: m.drift ?? 0, raftEnd: 0, time: m.time ?? 0, chase: m.chase ?? 0,
    };
  }
  /** Ground: move the cursor by dx, dy along a smooth slope. */
  g(dx: number, dy = 0) {
    if (!this.pts) { this.pts = [[this.x, this.y]]; this.L.spans.push({ pts: this.pts }); }
    this.x += dx; this.y += dy;
    this.pts.push([this.x, this.y]);
    return this;
  }
  cliff(dy: number) { return this.g(8, dy); }
  gap(w: number, dy = 0, water = false) {
    if (water) this.L.water.push({ x0: this.x - 30, x1: this.x + w + 30, y: Math.max(this.y, this.y + dy) + 95 });
    this.pts = null; this.x += w; this.y += dy;
    return this;
  }
  /** Row of drops; `arc` lifts the middle of the row. */
  row(n: number, dx: number, dy: number, arc = 0, step = 46) {
    for (let i = 0; i < n; i++) this.L.items.push({ kind: "drop", x: this.x + dx + i * step, y: this.y + dy - Math.sin((i / Math.max(1, n - 1)) * Math.PI) * arc });
    return this;
  }
  col(n: number, dx: number, dy: number, step = 50) {
    for (let i = 0; i < n; i++) this.L.items.push({ kind: "drop", x: this.x + dx, y: this.y + dy - i * step });
    return this;
  }
  amber(dx: number, dy: number) { this.L.items.push({ kind: "amber", x: this.x + dx, y: this.y + dy }); return this; }
  heart(dx: number, dy = -40) { this.L.items.push({ kind: "heart", x: this.x + dx, y: this.y + dy }); return this; }
  e(kind: EnemyKind, dx: number, range = 110, dy = -90) { this.L.enemies.push({ kind, x: this.x + dx, y: this.y + dy, range }); return this; }
  thorn(dx: number, w: number, dy = 0, h = 34) { this.L.thorns.push({ x: this.x + dx, y: this.y + dy, w, h }); return this; }
  shroom(dx: number, pow = 1080, dy = 0) { this.L.shrooms.push({ x: this.x + dx, y: this.y + dy, pow }); return this; }
  p(kind: Plat["kind"], dx: number, dy: number, w = 170, o: Partial<Plat> = {}) {
    this.L.plats.push({ kind, x: this.x + dx, y: this.y + dy, w, mx: 0, my: 0, per: 0, ph: 0, ...o });
    return this;
  }
  vine(dx: number, dy: number, len: number, climb = false) { this.L.vines.push({ x: this.x + dx, y: this.y + dy, len, climb }); return this; }
  check(dx = 0) { this.L.checks.push([this.x + dx, this.y]); return this; }
  hint(dx: number, touch: string, keys: string) { this.L.hints.push({ x: this.x + dx, touch, keys }); return this; }
  end(goalDx = -160, goalDy = 0) {
    const L = this.L;
    L.width = this.x;
    L.goal = [this.x + goalDx, this.y + goalDy];
    for (const e of L.enemies) if (e.kind !== "wasp") e.y = groundAt(L, e.x) ?? e.y;
    for (const m of [...L.shrooms, ...L.thorns]) { const g = groundAt(L, m.x); if (g !== null && Math.abs(g - m.y) < 60) m.y = g; }
    for (const c of L.checks) c[1] = groundAt(L, c[0]) ?? c[1];
    for (const it of L.items) { const g = groundAt(L, it.x); if (g !== null && it.y > g - 30 && it.y < g + 200) it.y = g - 34; }
    return L;
  }
}

/** A jungle canyon crossed on n swinging vines. */
function swings(b: Build, n: number, stepX = 270, len = 300, dy = 0) {
  const first = 120;
  for (let i = 0; i < n; i++) {
    b.vine(first + i * stepX, -400, len).row(3, first + i * stepX - 50, -60, -24, 50);
  }
  return b.gap(first * 2 + (n - 1) * stepX, dy, true);
}

const L1 = () => new Build(1, { name: "Ranná rosa", blurb: "Dážď zmizol z pralesa. Tiko vyráža po stope poslednej rosy.", theme: "dawn" })
  .g(420).hint(260, "Ťahaj palcom vľavo a bež", "Bež šípkami alebo A / D").row(5, -40, -40)
  .g(340, -70).g(300, 50).hint(-120, "Ťukni vpravo a skoč", "Skoč medzerníkom")
  .row(5, 10, -90, 70).gap(170, 0, true).g(380).e("beetle", -140)
  .hint(-330, "Skoč chrobákovi na chrbát", "Skoč chrobákovi na chrbát")
  .g(260, -90).p("branch", -40, -110, 200).row(4, -10, -160).p("branch", 240, -215, 180).amber(330, -270)
  .g(420, 60).check(-60).hint(40, "Podrž skok a kĺž sa na liste", "Podrž medzerník a kĺž sa na liste")
  .row(6, 20, -110, 60, 50).gap(290, 40, true).g(360).thorn(-150, 70).row(3, -190, -120, 30, 60)
  .g(300, -60).hint(-60, "Semienka hádžeš menším tlačidlom", "Semienka hádžeš klávesom X").e("spiky", 190, 90).g(420, 20)
  .shroom(-60).col(5, -60, -140, 55).amber(-60, -450).p("branch", 60, -240, 220).row(4, 90, -290)
  .g(360, 40).check(-120).hint(40, "Doskoč na lianu, rozhojdaj sa a skoč", "Doskoč na lianu, rozhojdaj sa a skoč")
  .g(120).vine(140, -380, 290).row(3, 90, -60, -20, 50).gap(330, 0, true)
  .g(320).e("beetle", 0, 130).g(380, -90).row(6, -330, -50).e("wasp", -60, 100, -120)
  .p("branch", 40, -110, 170).p("branch", 230, -210, 160).amber(310, -262)
  .g(500, 70).heart(-260).g(300, -40).row(5, -260, -40).g(420).end();

const L2 = () => {
  const b = new Build(2, { name: "Lianový kaňon", blurb: "Ponad priepasť vedú len staré liany.", theme: "emerald" });
  b.g(480, -40).row(5, -260, -40).g(200);
  swings(b, 2).g(420, -40).e("beetle", -160).row(4, -300, -45).g(160).check(-80);
  swings(b, 3, 275).amber(-400, -210).g(260).e("spitter", -60).g(300, 60).row(5, -260, -40).heart(-60, -40).g(180).check(-100);
  b.p("branch", 130, -40, 130).p("leaf", 380, -90, 120).p("leaf", 600, -120, 120).p("branch", 820, -80, 150).row(4, 140, -90).row(3, 390, -140).row(3, 610, -170)
    .vine(700, -480, 200, true).amber(700, -520).gap(1080, -20, true);
  b.g(380).e("wasp", -200, 120, -130).e("beetle", -80).g(240, -80).g(240, 60).check(-120);
  swings(b, 2, 280, 310).p("stone", 60, -40, 150, { my: 70, per: 3.4 }).row(3, 90, -110).gap(270, -60, true);
  b.g(300).e("spiky", -40, 80).g(280, -40).shroom(-80, 1150).col(4, -80, -160).p("branch", 30, -300, 200).amber(130, -352);
  b.g(300).check(-60);
  swings(b, 4, 270).g(380, -30).row(6, -330, -40).g(420).end();
  return b.L;
};

/** Bonus 1 – gliding on a dandelion seed. */
const L3 = () => {
  const b = new Build(3, { name: "Púpavový let", blurb: "Bonus! Chyť sa páperia a nazbieraj čo najviac rosy.", theme: "meadow", mode: "fly", bonus: true, top: -560 });
  b.L.start = [140, -260];
  b.hint(120, "Drž vpravo a stúpaj, pusti a klesaj", "Drž medzerník a stúpaj, pusti a klesaj").g(700);
  for (let i = 0; i < 9; i++) {
    const up = i % 2 ? -1 : 1;
    b.row(9, -300, -250 - up * 40, up * 110, 52);
    if (i % 3 === 0) b.col(4, 260, -140, 70); else b.row(5, 210, -200 - (i % 3) * 90, 0, 44);
    if (i > 0) b.e("wasp", 330, 40, -130 - ((i * 137) % 270));
    if (i > 3) b.e("wasp", 60, 60, -180 - ((i * 91) % 250));
    if (i === 2) b.amber(80, -480);
    if (i === 5) b.amber(170, -90);
    if (i === 7) b.amber(80, -470);
    b.g(380, i % 2 ? 60 : -50).g(330, i % 2 ? -10 : 0);
  }
  b.g(700).end(-300, -120);
  return b.L;
};

/** River – the leaf raft floats by itself, jump over whatever comes. */
const L4 = () => {
  const b = new Build(4, { name: "Splav na lekne", blurb: "Naskoč na lekno a nechaj sa unášať prúdom.", theme: "river", mode: "raft", drift: 175 });
  b.g(560, 0).row(4, -300, -40).hint(-260, "Skoč na lekno a preskakuj tŕne", "Skoč na lekno a preskakuj tŕne");
  const x0 = b.x, len = 5900;
  b.p("raft", 40, 24, 230);
  const at = (dx: number) => dx;
  [900, 1500, 2050, 2950, 3400, 4300, 4680, 5250].forEach((d, i) => b.thorn(at(d), 44 + (i % 3) * 12, 40, 62).row(5, d - 80, -80, 60));
  [650, 1250, 1800, 2400, 3150, 3800, 4950].forEach((d, i) => b.row(4, d, i % 2 ? -60 : -110, 20));
  b.e("wasp", 1900, 60, -110).e("wasp", 2650, 90, -70).e("wasp", 3700, 70, -120).e("wasp", 4050, 70, -60).e("wasp", 5000, 80, -110);
  b.p("branch", 2250, -110, 220).p("branch", 2520, -200, 180).amber(2610, -255);
  b.vine(1330, -420, 250, true).amber(1330, -330);
  b.p("branch", 4420, -120, 180).heart(4510, -165).p("branch", 5480, -115, 180).p("branch", 5690, -210, 150).amber(5765, -262);
  b.L.water.push({ x0: x0 - 30, x1: x0 + len + 30, y: 34 });
  b.L.raftEnd = x0 + len - 260;
  b.gap(len).g(300, -20).row(5, -240, -40).g(420).end();
  b.L.kill = 150;
  return b.L;
};

/** Vertical climb up the giant tree. */
const L5 = () => {
  const b = new Build(5, { name: "Koruna velikána", blurb: "Hore, vysoko nad oblaky, kde ešte ostala hmla.", theme: "canopy", top: -3500 });
  b.g(1500).hint(-1320, "Po rovných lianach lez palcom hore a dole", "Po rovných lianach lez šípkami hore a dole");
  b.x = 0;
  const br = (x: number, y: number, w = 200) => b.p("branch", x, y, w);
  br(330, -110).row(3, 370, -155); br(600, -220).row(3, 640, -265); br(880, -330, 240); b.e("wasp", 1000, 90, -430);
  b.vine(1230, -800, 440, true).col(7, 1230, -400); br(960, -760, 210).amber(1390, -640).p("branch", 1320, -590, 150);
  br(660, -850).row(3, 700, -895); b.p("leaf", 430, -950, 140).p("leaf", 220, -1050, 140).row(2, 270, -1095);
  br(60, -1160, 230); b.shroom(130, 1240, -1160).col(5, 130, -1330, 60); br(230, -1500, 230).row(3, 280, -1545); b.e("wasp", 560, 80, -1580);
  b.p("stone", 640, -1530, 150, { mx: 130, per: 4.2 }); br(980, -1600, 260).heart(1180, -1645);
  b.vine(1330, -2150, 520, true).col(8, 1330, -1720); br(1040, -2110, 210); b.amber(1440, -2110);
  br(760, -2200).row(3, 800, -2245); b.e("wasp", 700, 100, -2330); b.p("stone", 520, -2290, 150, { my: 80, per: 3.6 });
  br(230, -2390, 220).row(3, 270, -2435); b.p("leaf", 60, -2500, 130).amber(125, -2560); b.p("leaf", 330, -2590, 130);
  br(560, -2680, 230); b.shroom(720, 1220, -2680).col(5, 720, -2850, 60); br(850, -3000, 420).row(4, 880, -3050);
  b.L.start = [160, 0];
  b.x = 1500;
  b.end();
  b.L.goal = [1180, -3000];
  b.L.checks = [[1080, -1600], [1140, -2110]];
  return b.L;
};

const L6 = () => {
  const b = new Build(6, { name: "Útek pred suchom", blurb: "Suchý vietor sa valí pralesom. Neobzeraj sa!", theme: "storm", mode: "chase", chase: 248 });
  b.L.start = [260, 0];
  b.hint(150, "Bež! Nezastavuj sa", "Bež! Nezastavuj sa").g(700).row(8, -350, -40).g(300, -60).gap(170, 30).row(4, -160, -120, 40);
  b.g(420).thorn(-180, 60).row(3, -200, -130, 30, 55).g(360, -80).gap(190).g(300).p("branch", -120, -110, 210).row(4, -100, -155).g(340, 90).check(-60);
  b.g(300).e("beetle", -60, 60).row(5, -250, -45).gap(180, 20).g(150).gap(180, -20).g(150).gap(190, 20).g(420).amber(-520, -190).thorn(-150, 60);
  b.g(360, -120).g(320, 60).row(6, -300, -45).e("spiky", -60, 50).g(200).check(-120);
  b.vine(140, -390, 300).row(3, 100, -60).gap(320, 0);
  b.g(420).shroom(-90, 1050).amber(30, -330).col(3, -90, -170).g(300).thorn(-160, 70).g(280, -60).gap(210, 40).row(4, -190, -120, 50);
  b.g(500).e("beetle", -200, 80).row(6, -380, -45).check(-40).p("leaf", 110, -20, 130).p("leaf", 330, -60, 130).p("leaf", 550, -30, 130).row(3, 340, -110).gap(790);
  b.g(340, -80).amber(-60, -200).p("branch", -160, -110, 180).g(300, 70).thorn(-130, 60).g(420).row(7, -360, -45).gap(190).g(620, -30).row(5, -450, -40).end();
  return b.L;
};

const L7 = () => {
  const b = new Build(7, { name: "Svietiace jaskyne", blurb: "Pod koreňmi svieti celý druhý prales.", theme: "cave", top: -620 });
  b.g(460).row(4, -220, -40).g(300, 80).g(260, 20).e("beetle", -80).gap(190, 0, true).g(320).e("spitter", -70);
  b.g(200).shroom(-60, 1120).col(4, -60, -160).cliff(-210).row(4, 60, -40).g(420).e("spiky", -170, 110).amber(-40, -190).p("branch", -140, -110, 160).check(-280);
  b.p("stone", 90, 0, 140, { mx: 60, per: 3.8 }).p("stone", 370, -30, 140, { my: 80, per: 3.2 }).row(3, 400, -150).p("stone", 640, 0, 140, { mx: 70, per: 4.1, ph: 2 }).gap(890, 40, true);
  b.g(340, 60).e("wasp", -150, 110, -120).g(300, -40).thorn(-190, 80).row(4, -230, -130, 40).g(200).check(-90);
  b.cliff(-120).g(260).cliff(-120).g(300).e("beetle", -140, 90).row(4, -240, -40).amber(-130, -400).vine(-130, -560, 390, true).g(240, 90).heart(-60);
  swings(b, 2, 270).e("wasp", -260, 60, -250).g(360, 60).e("spitter", -60).g(300).row(5, -240, -40).check(-80);
  b.p("leaf", 90, -30, 130).p("stone", 320, -60, 140, { my: 90, per: 3 }).p("leaf", 560, -60, 130).row(3, 570, -110).gap(780, -30, true);
  b.g(300).shroom(-70, 1200).col(5, -70, -160, 55).p("branch", 40, -330, 220).amber(150, -380).e("beetle", 140, 90).g(380).g(300, -50).row(5, -260, -40).g(420).end();
  return b.L;
};

/** Bonus 2 – trampoline cave against the clock. */
const L8 = () => {
  const b = new Build(8, { name: "Hubí tanec", blurb: "Bonus! Skáč po hubách 45 sekúnd, kým zlatá rosa steká.", theme: "gold", mode: "bounce", bonus: true, time: 45, top: -900 });
  b.hint(60, "Skáč z huby na hubu", "Skáč z huby na hubu").g(2300);
  b.x = 0;
  [330, 620, 930, 1240, 1560, 1880].forEach((x, i) => {
    const pow = [1080, 1240, 1380, 1160, 1380, 1200][i];
    b.shroom(x, pow).col(Math.floor((pow * pow) / 4200 / 62) - 1, x, -110, 62);
  });
  b.p("branch", 420, -300, 150).p("branch", 720, -430, 160).p("branch", 1040, -390, 150).p("stone", 1330, -360, 150, { mx: 60, per: 4 }).p("branch", 1660, -440, 150);
  b.shroom(800, 1150, -430).col(4, 800, -570, 58).row(3, 440, -345).row(3, 1060, -435).row(3, 1680, -485).row(8, 1960, -40, 0, 34);
  b.amber(800, -800).amber(495, -520).amber(1735, -690);
  b.L.start = [160, 0];
  b.x = 2300;
  b.end();
  b.L.goal = [-999, 0];
  return b.L;
};

const L9 = () => {
  const b = new Build(9, { name: "Koreňové ruiny", blurb: "Zabudnuté mesto, ktoré prales zadržal v objatí.", theme: "ruins", top: -760 });
  b.g(480).row(5, -260, -40).cliff(-110).g(220).cliff(-110).g(260).e("spitter", -70).row(4, -220, -40).g(8, 110).g(240).thorn(-160, 70).row(3, -180, -130, 30, 55).g(8, 110).g(200).check(-90);
  b.p("stone", 70, -20, 130, { my: 90, per: 2.9 }).p("stone", 300, -60, 130, { my: 90, per: 2.9, ph: 2 }).p("stone", 530, -20, 130, { my: 90, per: 2.9, ph: 4 }).row(3, 320, -200).gap(740);
  b.g(320).e("spiky", -110, 90).g(160).vine(-60, -520, 480, true).col(6, -60, -90, 60).cliff(-380).g(120).amber(60, -170).p("branch", -20, -110, 160).g(280).e("beetle", -130, 90).row(5, -240, -40).check(-40);
  swings(b, 3, 275).e("wasp", -240, 60, -260).g(240).thorn(-110, 60).g(320, 60).e("beetle", -200, 80).e("spitter", -40).heart(-120);
  b.g(200).check(-110).p("leaf", 90, -40, 120).p("leaf", 290, -110, 120).p("leaf", 490, -180, 120).p("stone", 690, -200, 140, { mx: 50, per: 3.3 }).row(2, 320, -160).row(2, 520, -230).amber(760, -330).gap(930, -120);
  b.g(360, 60).e("wasp", -200, 120, -130).e("spiky", -90, 70).g(260).shroom(-60, 1260).col(5, -60, -170, 58).cliff(-310).g(300).row(5, -240, -40).check(-130);
  b.vine(140, -400, 300).p("stone", 330, -20, 130, { mx: 60, per: 3 }).vine(640, -420, 310).row(3, 590, -70).gap(780, 40);
  b.g(340).e("spitter", -80).amber(-20, -260).p("branch", -260, -110, 150).p("branch", -80, -205, 130).g(320, -60).e("beetle", -170, 100).g(300, 40).row(6, -270, -40).g(420).end();
  return b.L;
};

const L10 = () => {
  const b = new Build(10, { name: "Srdce sucha", blurb: "Starý Suchár drží dážď vo svojom pancieri. Vylákaj ho do steny!", theme: "drought", mode: "boss" });
  b.hint(80, "Nechaj ho naraziť, potom mu skoč na jadro", "Nechaj ho naraziť, potom mu skoč na jadro").g(1700);
  b.x = 0;
  b.p("branch", 330, -135, 190).p("branch", 1180, -135, 190).p("branch", 755, -235, 190).row(4, 355, -180).row(4, 1205, -180).row(4, 780, -280);
  b.amber(850, -350).amber(60, -230).amber(1640, -230).heart(850, -40);
  b.x = 1700;
  b.end();
  return b.L;
};

export const LEVELS: Level[] = [L1(), L2(), L3(), L4(), L5(), L6(), L7(), L8(), L9(), L10()];
