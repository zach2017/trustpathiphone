// ─────────────────────────────────────────────────────────────────────────────
// INPUT — keyboard, mouse and touch, turned into one simple state.
//
//   Phone     left stick moves · drag anywhere to look · buttons jump and shoot
//             · tap an orb to shoot it directly
//   Computer  WASD or arrows move · mouse looks · Space jumps · click or F shoots
//
// Mouse look uses the Pointer Lock API (the same thing Three.js's
// PointerLockControls wraps). Where the browser refuses pointer lock, for
// example inside some embedded frames, it falls back to hold-and-drag.
// ─────────────────────────────────────────────────────────────────────────────

export class Input {
  constructor({ canvas, joy, knob, btnJump, btnFire }) {
    this.canvas = canvas;
    this.enabled = true;          // false while a card or menu is open
    this.touch = false;
    this.locked = false;          // pointer lock is active
    this.lockFailed = false;      // browser refused; use drag to look
    this.keys = new Set();
    this.joyVec = { x: 0, y: 0 };
    this.lookX = 0; this.lookY = 0;
    this.jumpEdge = false; this.jumpHeld = false;
    this.fire = null;             // { ndc: null } = at the crosshair, { ndc: {x, y} } = at a tap
    this.onKey = null;            // (code, event) for interface shortcuts
    this.onTouchMode = null;
    this.onAnyPress = null;       // first interaction (used to start audio)

    const stop = (e) => { e.preventDefault(); e.stopPropagation(); };
    const typing = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || "");

    // ── keyboard ──
    window.addEventListener("keydown", (e) => {
      if (typing(e)) return;
      if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) e.preventDefault();
      if (!e.repeat) {
        if (e.code === "Space") { this.jumpEdge = true; this.jumpHeld = true; }
        if (e.code === "KeyF") this.fire = { ndc: null };
        this.onKey?.(e.code, e);
      }
      this.keys.add(e.code);
    });
    window.addEventListener("keyup", (e) => {
      this.keys.delete(e.code);
      if (e.code === "Space") this.jumpHeld = false;
    });
    window.addEventListener("blur", () => { this.keys.clear(); this.jumpHeld = false; });

    // ── pointer lock ──
    document.addEventListener("pointerlockchange", () => { this.locked = document.pointerLockElement === canvas; });
    document.addEventListener("pointerlockerror", () => { this.lockFailed = true; });

    // ── mouse and touch on the 3D view ──
    let look = null;   // touch finger that is looking around
    let drag = null;   // mouse button held down
    canvas.addEventListener("pointerdown", (e) => {
      this.onAnyPress?.();
      if (e.pointerType === "touch") {
        this.setTouch(true);
        e.preventDefault();
        if (look) return;
        look = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0, t: performance.now() };
        try { canvas.setPointerCapture(e.pointerId); } catch {}
        return;
      }
      if (e.button !== 0) return;
      if (this.locked) { this.fire = { ndc: null }; return; }
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0, t: performance.now() };
      try { canvas.setPointerCapture(e.pointerId); } catch {}
    });
    canvas.addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch") {
        if (!look || e.pointerId !== look.id) return;
        const dx = e.clientX - look.x, dy = e.clientY - look.y;
        look.x = e.clientX; look.y = e.clientY; look.moved += Math.abs(dx) + Math.abs(dy);
        this.lookX += dx * this.touchScale; this.lookY += dy * this.touchScale;
        return;
      }
      if (this.locked) { this.lookX += e.movementX || 0; this.lookY += e.movementY || 0; return; }
      if (drag && e.pointerId === drag.id) {
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy);
        this.lookX += dx * 1.5; this.lookY += dy * 1.5;
      }
    });
    const up = (e) => {
      if (e.pointerType === "touch") {
        if (!look || e.pointerId !== look.id) return;
        // A quick tap that did not travel is a shot at that spot.
        if (look.moved < 14 && performance.now() - look.t < 320) this.fire = { ndc: this.toNdc(e.clientX, e.clientY) };
        look = null;
        return;
      }
      if (!drag || e.pointerId !== drag.id) return;
      const wasClick = drag.moved < 6 && performance.now() - drag.t < 400;
      const at = this.toNdc(e.clientX, e.clientY);
      drag = null;
      if (!wasClick) return;
      // A plain click captures the mouse when the browser allows it. Otherwise it shoots where you clicked.
      if (this.enabled && !this.lockFailed) this.requestLock();
      else this.fire = { ndc: at };
    };
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", () => { look = null; drag = null; });
    canvas.addEventListener("contextmenu", (e) => e.preventDefault());

    // ── on-screen stick ──
    let joyId = null;
    const moveJoy = (e) => {
      const r = joy.getBoundingClientRect();
      const max = r.width * 0.34;
      let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      const d = Math.hypot(dx, dy);
      if (d > max) { dx *= max / d; dy *= max / d; }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      const dead = d / max < 0.16;
      this.joyVec.x = dead ? 0 : dx / max; this.joyVec.y = dead ? 0 : -dy / max;
    };
    const endJoy = (e) => {
      if (e.pointerId !== joyId) return;
      joyId = null; this.joyVec.x = 0; this.joyVec.y = 0; knob.style.transform = "";
    };
    joy.addEventListener("pointerdown", (e) => {
      stop(e); this.onAnyPress?.(); this.setTouch(true);
      joyId = e.pointerId;
      try { joy.setPointerCapture(e.pointerId); } catch {}
      moveJoy(e);
    });
    joy.addEventListener("pointermove", (e) => { if (e.pointerId === joyId) { stop(e); moveJoy(e); } });
    joy.addEventListener("pointerup", endJoy);
    joy.addEventListener("pointercancel", endJoy);

    // ── on-screen buttons ──
    btnJump.addEventListener("pointerdown", (e) => { stop(e); this.onAnyPress?.(); this.jumpEdge = true; this.jumpHeld = true; });
    const jumpUp = (e) => { stop(e); this.jumpHeld = false; };
    btnJump.addEventListener("pointerup", jumpUp);
    btnJump.addEventListener("pointercancel", jumpUp);
    btnJump.addEventListener("pointerleave", () => { this.jumpHeld = false; });
    btnFire.addEventListener("pointerdown", (e) => { stop(e); this.onAnyPress?.(); this.fire = { ndc: null }; });

    this.touchScale = 1;
    if (window.matchMedia?.("(pointer: coarse)").matches) this.setTouch(true);
  }

  setTouch(v) {
    if (this.touch === v) return;
    this.touch = v;
    this.onTouchMode?.(v);
  }

  requestLock() {
    const c = this.canvas;
    if (!c.requestPointerLock) { this.lockFailed = true; return; }
    try {
      const p = c.requestPointerLock();
      if (p && p.catch) p.catch(() => { this.lockFailed = true; });
    } catch { this.lockFailed = true; }
  }

  releaseLock() { if (this.locked) document.exitPointerLock?.(); }

  toNdc(clientX, clientY) {
    const r = this.canvas.getBoundingClientRect();
    return { x: ((clientX - r.left) / r.width) * 2 - 1, y: -(((clientY - r.top) / r.height) * 2 - 1) };
  }

  /** Movement wanted this frame: x is right, y is forward. */
  moveVector() {
    if (!this.enabled) return { x: 0, y: 0 };
    const k = this.keys;
    let x = this.joyVec.x, y = this.joyVec.y;
    if (k.has("KeyA") || k.has("ArrowLeft")) x -= 1;
    if (k.has("KeyD") || k.has("ArrowRight")) x += 1;
    if (k.has("KeyW") || k.has("ArrowUp")) y += 1;
    if (k.has("KeyS") || k.has("ArrowDown")) y -= 1;
    return { x, y };
  }

  takeLook() { const d = { dx: this.lookX, dy: this.lookY }; this.lookX = 0; this.lookY = 0; return d; }
  takeJump() { const j = this.jumpEdge; this.jumpEdge = false; return j; }
  takeFire() { const f = this.fire; this.fire = null; return f; }
}
