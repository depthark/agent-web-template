/**
 * All sound is synthesised: original procedural music (one groove per level),
 * jungle ambience and effects. No samples, nothing to download.
 */
import { rng } from "./art";
import type { FxKind } from "./world";

interface Song { bpm: number; root: number; scale: number[]; chords: number[]; seed: number; lead: "kalimba" | "flute" | "marimba" | "bell"; drums: number; ambience: "birds" | "cave" | "wind" | "water" | "night" }
const PENTA = [0, 2, 4, 7, 9], MINOR = [0, 3, 5, 7, 10], DORIAN = [0, 2, 3, 5, 7, 9, 10], LYDIAN = [0, 2, 4, 6, 7, 9, 11], PHRYG = [0, 1, 3, 5, 7, 8, 10];
const SONGS: Song[] = [
  { bpm: 104, root: 50, scale: PENTA, chords: [0, 5, 7, 0], seed: 11, lead: "kalimba", drums: 0.55, ambience: "birds" },
  { bpm: 112, root: 45, scale: DORIAN, chords: [0, 3, 5, 0], seed: 23, lead: "marimba", drums: 0.8, ambience: "birds" },
  { bpm: 92, root: 53, scale: LYDIAN, chords: [0, 2, 7, 5], seed: 37, lead: "bell", drums: 0.15, ambience: "wind" },
  { bpm: 120, root: 48, scale: PENTA, chords: [0, 9, 5, 7], seed: 41, lead: "marimba", drums: 0.75, ambience: "water" },
  { bpm: 100, root: 52, scale: LYDIAN, chords: [0, 7, 2, 5], seed: 59, lead: "flute", drums: 0.5, ambience: "wind" },
  { bpm: 150, root: 43, scale: MINOR, chords: [0, 0, 3, 10], seed: 67, lead: "marimba", drums: 1, ambience: "wind" },
  { bpm: 84, root: 47, scale: DORIAN, chords: [0, 10, 5, 3], seed: 73, lead: "bell", drums: 0.3, ambience: "cave" },
  { bpm: 138, root: 51, scale: PENTA, chords: [0, 5, 9, 7], seed: 83, lead: "kalimba", drums: 0.9, ambience: "cave" },
  { bpm: 96, root: 46, scale: MINOR, chords: [0, 8, 3, 10], seed: 97, lead: "flute", drums: 0.6, ambience: "night" },
  { bpm: 144, root: 41, scale: PHRYG, chords: [0, 1, 0, 8], seed: 101, lead: "marimba", drums: 1, ambience: "wind" },
];
const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);

export class Sound {
  private ac: AudioContext | null = null;
  private master!: GainNode;
  private music!: GainNode;
  private sfx!: GainNode;
  private wet!: GainNode;
  private noise!: AudioBuffer;
  private song: Song | null = null;
  private want = 0;
  private melody: (number | null)[] = [];
  private bass: number[] = [];
  private step = 0;
  private next = 0;
  private timer = 0;
  private amb: AudioNode[] = [];
  private combo = 0;
  private comboT = 0;
  muted = false;

  /** Must run inside a tap or key press (iOS). */
  unlock() {
    if (!this.ac) {
      const ac = (this.ac = new AudioContext({ latencyHint: "interactive" }));
      const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; comp.connect(ac.destination);
      this.master = ac.createGain(); this.master.gain.value = this.muted ? 0 : 0.9; this.master.connect(comp);
      this.music = ac.createGain(); this.music.gain.value = 0.5; this.music.connect(this.master);
      this.sfx = ac.createGain(); this.sfx.gain.value = 0.8; this.sfx.connect(this.master);
      const r = rng(5);
      this.noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const n = this.noise.getChannelData(0); for (let i = 0; i < n.length; i++) n[i] = r() * 2 - 1;
      const ir = ac.createBuffer(2, ac.sampleRate * 2, ac.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); for (let i = 0; i < d.length; i++) d[i] = (r() * 2 - 1) * (1 - i / d.length) ** 3.2; }
      const rev = ac.createConvolver(); rev.buffer = ir; this.wet = ac.createGain(); this.wet.gain.value = 0.26; this.wet.connect(rev); rev.connect(this.master);
      this.music.connect(this.wet); this.sfx.connect(this.wet);
      this.timer = window.setInterval(() => this.schedule(), 60);
      this.play(this.want);
    }
    if (this.ac.state !== "running") void this.ac.resume();
  }
  mute(m: boolean) { this.muted = m; if (this.ac) this.master.gain.setTargetAtTime(m ? 0 : 0.9, this.ac.currentTime, 0.03); }
  sleep(s: boolean) { if (this.ac) void (s ? this.ac.suspend() : this.ac.resume()); }
  duck(d: boolean) { if (this.ac) this.music.gain.setTargetAtTime(d ? 0.2 : 0.5, this.ac.currentTime, 0.2); }

  play(i: number) {
    this.want = i;
    const s = SONGS[i];
    if (!this.ac || this.song === s) return;
    this.song = s; this.step = 0; this.next = this.ac.currentTime + 0.1;
    // Melody: a two-bar motif, its variation, the motif again and a cadence.
    const r = rng(s.seed), n = s.scale.length;
    const motif = (): (number | null)[] => { let d = n + Math.floor(r() * 3); return Array.from({ length: 32 }, (_, k) => { if (r() > (k % 4 === 0 ? 0.82 : k % 2 === 0 ? 0.52 : 0.14)) return null; d = Math.max(2, Math.min(n * 2 + 2, d + Math.round((r() - 0.5) * 4))); return d; }); };
    const A = motif(), B = motif(), A2 = A.map((v, k) => (v !== null && k > 20 ? v + (k % 3) - 1 : v)), E = B.map((v, k) => (k > 24 ? (k === 28 ? n : null) : v));
    this.melody = [...A, ...A2, ...B, ...E];
    this.bass = Array.from({ length: 16 }, (_, k) => (k === 0 ? 1 : k % 2 === 0 && r() < 0.38 ? (r() < 0.7 ? 1 : 2) : 0));
    this.ambience(s.ambience);
  }

  private env(t: number, a: number, peak: number, d: number, out: AudioNode) {
    const g = this.ac!.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); g.connect(out); return g;
  }
  private tone(t: number, f: number, type: OscillatorType, peak: number, d: number, out: AudioNode = this.sfx, to?: number, a = 0.004) {
    const o = this.ac!.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
    o.connect(this.env(t, a, peak, d, out)); o.start(t); o.stop(t + a + d + 0.05); return o;
  }
  private hiss(t: number, f: number, q: number, peak: number, d: number, type: BiquadFilterType = "bandpass", out: AudioNode = this.sfx, to?: number, a = 0.003) {
    const s = this.ac!.createBufferSource(); s.buffer = this.noise; s.loop = true;
    const b = this.ac!.createBiquadFilter(); b.type = type; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + d); b.Q.value = q;
    s.connect(b); b.connect(this.env(t, a, peak, d, out)); s.start(t, Math.random()); s.stop(t + a + d + 0.05);
  }
  private note(t: number, m: number, kind: Song["lead"], v: number) {
    const f = hz(m), o = this.music;
    if (kind === "kalimba") { this.tone(t, f, "sine", v, 0.9, o); this.tone(t, f * 3.01, "sine", v * 0.22, 0.25, o); this.hiss(t, 2600, 3, v * 0.2, 0.03, "bandpass", o); }
    else if (kind === "marimba") { this.tone(t, f, "sine", v * 1.1, 0.45, o); this.tone(t, f * 3.98, "sine", v * 0.28, 0.1, o); this.tone(t, f * 0.5, "triangle", v * 0.2, 0.2, o); }
    else if (kind === "bell") { this.tone(t, f, "sine", v * 0.8, 1.8, o); this.tone(t, f * 2.76, "sine", v * 0.16, 0.9, o); this.tone(t, f * 2, "sine", v * 0.24, 1.2, o); }
    else { const n = this.tone(t, f, "triangle", v * 0.75, 0.62, o, undefined, 0.05), l = this.ac!.createOscillator(), g = this.ac!.createGain(); l.frequency.value = 5.4; g.gain.value = f * 0.009; l.connect(g); g.connect(n.frequency); l.start(t + 0.12); l.stop(t + 0.75); this.hiss(t, f * 2, 6, v * 0.16, 0.3, "bandpass", o, undefined, 0.04); }
  }

  private schedule() {
    const ac = this.ac, s = this.song;
    if (!ac || !s || ac.state !== "running") return;
    const six = 60 / s.bpm / 4;
    if (this.next < ac.currentTime - 0.3) this.next = ac.currentTime + 0.05;
    while (this.next < ac.currentTime + 0.22) {
      const k = this.step++, i = k % 16, bar = Math.floor(k / 16), t = this.next + (i % 2 ? six * 0.12 : 0), n = s.scale.length;
      const chord = s.chords[Math.floor(bar / 2) % 4], phrase = Math.floor(bar / 8);
      const deg = (d: number) => s.root + 12 * Math.floor(d / n) + s.scale[((d % n) + n) % n];
      const m = this.melody[k % 128];
      if (m !== null && m !== undefined && bar >= 2 && phrase % 4 !== 3) this.note(t, deg(m) + 12, s.lead, i % 4 === 0 ? 0.24 : 0.17);
      if (phrase % 2 === 1 && i % 4 === 2) this.note(t, deg(((k / 2) | 0) % n) + chord + 12, "kalimba", 0.07);
      if (i % 16 === 0 && bar % 2 === 0) for (const x of [0, 7, 12]) { const f = hz(s.root + chord + x + (chord > 6 ? 0 : 12)); this.tone(t, f, "triangle", 0.045, six * 34, this.music, undefined, 0.9); this.tone(t, f * 1.004, "sine", 0.05, six * 34, this.music, undefined, 1.1); }
      const b = this.bass[i]; if (b) this.tone(t, hz(s.root - 12 + chord + (b === 2 ? 12 : 0)), "triangle", 0.3, six * 3.2, this.music);
      if (s.drums > 0.2) {
        const low = i === 0 || i === 10 || (s.drums > 0.9 && i === 6), high = i === 4 || i === 12 || (s.drums > 0.7 && (i === 7 || i === 15));
        if (low) { this.tone(t, 118, "sine", 0.62 * s.drums, 0.24, this.music, 48); this.hiss(t, 300, 1, 0.12 * s.drums, 0.04, "lowpass", this.music); }
        if (high) { this.tone(t, i % 8 === 4 ? 290 : 350, "sine", 0.25 * s.drums, 0.13, this.music, 170); this.hiss(t, 1300, 1.4, 0.12 * s.drums, 0.06, "bandpass", this.music); }
        if (i % 2 === 0) this.hiss(t, 7200, 1, (i % 4 ? 0.075 : 0.04) * s.drums, 0.045, "highpass", this.music);
        if (s.drums > 0.7 && (i === 3 || i === 11)) this.tone(t, 780, "square", 0.03, 0.05, this.music, 690);
      }
      if (i % 8 === 0) this.critter(t + Math.random() * six * 6, s.ambience);
      this.next += six;
    }
  }

  private critter(t: number, a: Song["ambience"]) {
    if (a === "birds" && Math.random() < 0.4) { const f = 1900 + Math.random() * 1900, n = 2 + Math.floor(Math.random() * 4); for (let i = 0; i < n; i++) this.tone(t + i * 0.11, f * (1 + (i % 2) * 0.16), "sine", 0.028, 0.08, this.sfx, f * (0.8 + Math.random() * 0.6)); }
    else if (a === "cave" && Math.random() < 0.45) { const f = 900 + Math.random() * 1100; this.tone(t, f, "sine", 0.05, 0.12, this.sfx, f * 1.7); }
    else if (a === "night" && Math.random() < 0.6) for (let i = 0; i < 5; i++) this.tone(t + i * 0.055, 4300, "sine", 0.012, 0.035);
    else if (a === "water" && Math.random() < 0.4) { const f = 380 + Math.random() * 500; this.tone(t, f, "sine", 0.05, 0.09, this.sfx, f * 1.9); }
  }
  private ambience(a: Song["ambience"]) {
    const ac = this.ac!;
    this.amb.forEach((n) => { if (n instanceof AudioScheduledSourceNode) n.stop(); n.disconnect(); });
    const [f, q, v] = ({ birds: [900, 0.4, 0.014], cave: [180, 0.7, 0.07], wind: [420, 0.8, 0.055], water: [720, 0.5, 0.06], night: [600, 0.4, 0.016] } as const)[a];
    const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain();
    s.buffer = this.noise; s.loop = true; b.type = "bandpass"; b.frequency.value = f; b.Q.value = q; g.gain.value = v; l.frequency.value = 0.13; lg.gain.value = f * 0.35;
    l.connect(lg); lg.connect(b.frequency); s.connect(b); b.connect(g); g.connect(this.master); s.start(); l.start(); this.amb = [s, l, b, g, lg];
  }

  footstep(hard: boolean) { if (this.ac) this.hiss(this.ac.currentTime, hard ? 900 : 420, 1.2, 0.1, 0.05, "bandpass"); }
  ui() { if (this.ac) { this.tone(this.ac.currentTime, 520, "sine", 0.14, 0.08, this.sfx, 780); } }

  fx(k: FxKind) {
    if (!this.ac) return;
    const t = this.ac.currentTime + 0.002, T = this.tone.bind(this), N = this.hiss.bind(this);
    const seq = (notes: number[], gap: number, type: OscillatorType, v: number, d: number) => notes.forEach((m, i) => { T(t + i * gap, hz(m), type, v, d); T(t + i * gap, hz(m) * 2, "sine", v * 0.3, d * 0.7); });
    switch (k) {
      case "jump": T(t, 230, "sine", 0.24, 0.15, this.sfx, 560); N(t, 700, 0.8, 0.07, 0.12, "bandpass", this.sfx, 1900); break;
      case "land": N(t, 240, 0.8, 0.26, 0.08, "lowpass"); T(t, 110, "sine", 0.18, 0.08, this.sfx, 60); break;
      case "drop": { const now = this.ac.currentTime; this.combo = now - this.comboT < 0.9 ? Math.min(this.combo + 1, 14) : 0; this.comboT = now; const m = 74 + PENTA[this.combo % 5] + 12 * Math.floor(this.combo / 5); T(t, hz(m) * 0.7, "sine", 0.2, 0.05, this.sfx, hz(m)); T(t + 0.03, hz(m), "sine", 0.2, 0.3); break; }
      case "amber": seq([69, 73, 76, 81, 85], 0.07, "triangle", 0.17, 0.5); break;
      case "heart": seq([65, 69, 72, 77], 0.08, "sine", 0.22, 0.4); break;
      case "stomp": T(t, 190, "sine", 0.45, 0.14, this.sfx, 55); N(t, 800, 1, 0.3, 0.09); T(t + 0.04, 420, "triangle", 0.14, 0.16, this.sfx, 880); break;
      case "kill": N(t, 1500, 1.4, 0.28, 0.12); T(t, 520, "triangle", 0.2, 0.18, this.sfx, 130); break;
      case "throw": N(t, 900, 1.6, 0.18, 0.13, "bandpass", this.sfx, 2800); break;
      case "hurt": T(t, 540, "triangle", 0.32, 0.24, this.sfx, 170); T(t + 0.05, 380, "square", 0.05, 0.2, this.sfx, 120); break;
      case "fall": T(t, 640, "sine", 0.26, 0.55, this.sfx, 110); break;
      case "respawn": seq([60, 67, 72], 0.06, "sine", 0.12, 0.25); break;
      case "grab": N(t, 1100, 3, 0.2, 0.08); T(t, 170, "triangle", 0.16, 0.2, this.sfx, 120); break;
      case "bounce": T(t, 140, "sine", 0.45, 0.3, this.sfx, 620); T(t, 280, "triangle", 0.1, 0.25, this.sfx, 1100); break;
      case "check": seq([67, 71, 74, 79], 0.09, "triangle", 0.16, 0.6); break;
      case "goal": seq([62, 66, 69, 74, 69, 74, 78, 81], 0.11, "triangle", 0.2, 0.7); seq([50, 57, 62], 0.3, "sine", 0.25, 1.2); break;
      case "roar": T(t, 95, "sawtooth", 0.3, 0.8, this.sfx, 42, 0.05); N(t, 340, 1.2, 0.42, 0.8, "bandpass", this.sfx, 120, 0.05); break;
      case "slam": T(t, 95, "sine", 0.8, 0.45, this.sfx, 28); N(t, 380, 0.6, 0.55, 0.38, "lowpass"); break;
      case "bosshit": T(t, 760, "triangle", 0.28, 0.3, this.sfx, 190); N(t, 2600, 2, 0.24, 0.2); T(t, 1500, "sine", 0.14, 0.5, this.sfx, 1900); break;
      case "bossdead": T(t, 130, "sawtooth", 0.3, 1.3, this.sfx, 28); N(t, 1400, 0.5, 0.5, 1.4, "lowpass", this.sfx, 90); seq([62, 69, 74, 78, 81, 86], 0.14, "sine", 0.2, 1.3); break;
      case "spit": T(t, 210, "square", 0.08, 0.1, this.sfx, 430); N(t, 1100, 2, 0.15, 0.08); break;
      case "leaf": N(t, 2100, 1.5, 0.13, 0.25, "bandpass", this.sfx, 800); break;
      case "tick": T(t, 1180, "sine", 0.16, 0.05); break;
    }
  }
  dispose() { clearInterval(this.timer); void this.ac?.close(); this.ac = null; }
}
