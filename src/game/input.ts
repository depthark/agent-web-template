/** Keyboard, gamepad and touch (floating stick on the left, tap-to-jump on the right). */
import type { Input } from "./world";

export class Controls {
  private keys = new Set<string>();
  private stick: { id: number; x: number; y: number } | null = null;
  private jumps = new Set<number>();
  private sx = 0;
  private sy = 0;
  private jumpQ = false;
  private throwQ = false;
  private pad = { jump: false, fire: false, pause: false };
  onPause: () => void = () => {};
  onTouch: () => void = () => {};
  private base: HTMLElement;
  private jumpEl: HTMLElement;

  constructor(stage: HTMLElement, base: HTMLElement, jumpEl: HTMLElement, fireEl: HTMLElement) {
    this.base = base; this.jumpEl = jumpEl;
    addEventListener("keydown", (e) => {
      if (/^(Arrow|Space)/.test(e.code) && !(e.target instanceof HTMLButtonElement)) e.preventDefault();
      if (e.repeat) return;
      this.keys.add(e.code);
      if (e.code === "Space" || e.code === "KeyK") this.jumpQ = true;
      if (e.code === "KeyX" || e.code === "KeyJ") this.throwQ = true;
      if (e.code === "Escape" || e.code === "KeyP") this.onPause();
    });
    addEventListener("keyup", (e) => this.keys.delete(e.code));
    addEventListener("blur", () => this.reset());
    fireEl.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); this.throwQ = true; this.note(e); });
    stage.addEventListener("pointerdown", (e) => {
      e.preventDefault(); this.note(e);
      stage.setPointerCapture(e.pointerId);
      if (e.clientX < innerWidth * 0.46 && !this.stick) { this.stick = { id: e.pointerId, x: e.clientX, y: e.clientY }; this.place(e.clientX, e.clientY); }
      else { this.jumps.add(e.pointerId); this.jumpQ = true; jumpEl.classList.add("on"); }
    });
    stage.addEventListener("pointermove", (e) => {
      const s = this.stick;
      if (!s || s.id !== e.pointerId) return;
      let dx = e.clientX - s.x, dy = e.clientY - s.y;
      const d = Math.hypot(dx, dy), R = 52;
      // The base follows a thumb that wanders off, so turning back is instant.
      if (d > R) { s.x += dx * (1 - R / d); s.y += dy * (1 - R / d); dx *= R / d; dy *= R / d; }
      this.sx = Math.abs(dx) < 9 ? 0 : Math.max(-1, Math.min(1, dx / 30));
      this.sy = Math.abs(dy) < 18 ? 0 : Math.max(-1, Math.min(1, dy / 40));
      this.place(s.x, s.y, dx, dy);
    });
    const up = (e: PointerEvent) => {
      if (this.stick?.id === e.pointerId) { this.stick = null; this.sx = this.sy = 0; base.classList.remove("on"); base.removeAttribute("style"); }
      if (this.jumps.delete(e.pointerId) && !this.jumps.size) jumpEl.classList.remove("on");
    };
    for (const n of ["pointerup", "pointercancel", "lostpointercapture"] as const) stage.addEventListener(n, up);
    for (const n of ["contextmenu", "gesturestart", "dblclick"]) document.addEventListener(n, (e) => e.preventDefault());
    // iOS Safari ignores touch-action in places: stop scroll and zoom by hand.
    stage.addEventListener("touchstart", (e) => e.preventDefault(), { passive: false });
    stage.addEventListener("touchmove", (e) => e.preventDefault(), { passive: false });
  }
  private note(e: PointerEvent) { if (e.pointerType === "touch") this.onTouch(); }
  private place(x: number, y: number, dx = 0, dy = 0) {
    this.base.classList.add("on");
    this.base.style.cssText = `left:${x}px;top:${y}px;bottom:auto;--dx:${dx}px;--dy:${dy}px`;
  }
  reset() { this.keys.clear(); this.jumps.clear(); this.stick = null; this.sx = this.sy = 0; this.jumpQ = this.throwQ = false; this.base.classList.remove("on"); this.base.removeAttribute("style"); this.jumpEl.classList.remove("on"); }

  /** One frame of input; presses are consumed. */
  read(): Input {
    const k = (...c: string[]) => c.some((x) => this.keys.has(x));
    let x = this.sx + (k("ArrowRight", "KeyD") ? 1 : 0) - (k("ArrowLeft", "KeyA") ? 1 : 0);
    let y = this.sy + (k("ArrowDown", "KeyS") ? 1 : 0) - (k("ArrowUp", "KeyW") ? 1 : 0);
    const g = navigator.getGamepads?.().find(Boolean);
    let padJump = false;
    if (g) {
      const b = (i: number) => g.buttons[i]?.pressed ?? false;
      if (Math.abs(g.axes[0]) > 0.2) x += g.axes[0]; if (Math.abs(g.axes[1]) > 0.35) y += g.axes[1];
      x += +b(15) - +b(14); y += +b(13) - +b(12);
      padJump = b(0);
      if (padJump && !this.pad.jump) this.jumpQ = true;
      if (b(2) && !this.pad.fire) this.throwQ = true;
      if (b(9) && !this.pad.pause) this.onPause();
      this.pad = { jump: padJump, fire: b(2), pause: b(9) };
    }
    const r: Input = { x: Math.max(-1, Math.min(1, x)), y: Math.max(-1, Math.min(1, y)), jump: k("Space", "KeyK") || this.jumps.size > 0 || padJump, jumpP: this.jumpQ, throwP: this.throwQ };
    this.jumpQ = this.throwQ = false;
    return r;
  }
}
