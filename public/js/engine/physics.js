// ─────────────────────────────────────────────────────────────────────────────
// SIMPLE PLATFORMER PHYSICS — no library, no Three.js, just numbers.
//
// The world is a list of Colliders. Each is a flat-topped cylinder or box:
//   walk  — you can land and stand on its top
//   sides — it blocks you from walking through it
// Platforms and stepping stones only have a top, so you can jump up through
// them and land on them. Islands, tree trunks and rocks also have sides.
//
// A collider can move (answer platforms rise and sink). Call moveTo() each
// frame and whoever stands on it is carried along.
// ─────────────────────────────────────────────────────────────────────────────

export class Collider {
  constructor(o) {
    this.kind = o.kind || "cyl";          // "cyl" or "box"
    this.x = o.x; this.z = o.z;
    this.r = o.r ?? 1;                     // cylinder radius
    this.hx = o.hx ?? 1; this.hz = o.hz ?? 1; // box half sizes
    this.top = o.top;
    this.bottom = o.bottom ?? o.top - 0.6;
    this.walk = o.walk !== false;
    this.sides = !!o.sides;
    this.enabled = o.enabled !== false;
    this.terrace = o.terrace;              // which terrace this is (for respawning)
    this.owner = o.owner || null;          // the game object this belongs to
    this.dx = 0; this.dy = 0; this.dz = 0; // movement during the current frame
  }

  moveTo(x, top, z) {
    this.dx += x - this.x; this.dy += top - this.top; this.dz += z - this.z;
    const h = this.top - this.bottom;
    this.x = x; this.z = z; this.top = top; this.bottom = top - h;
  }

  /** Is the point (x, z) over this collider, give or take a margin? */
  contains(x, z, margin = 0) {
    const dx = x - this.x, dz = z - this.z;
    if (this.kind === "cyl") { const r = this.r + margin; return dx * dx + dz * dz <= r * r; }
    return Math.abs(dx) <= this.hx + margin && Math.abs(dz) <= this.hz + margin;
  }
}

export class World {
  constructor() { this.list = []; }
  add(c) { this.list.push(c); return c; }
  remove(c) { const i = this.list.indexOf(c); if (i >= 0) this.list.splice(i, 1); }
  clear() { this.list.length = 0; }
  /** Call once at the start of every frame, before anything moves. */
  beginFrame() { for (const c of this.list) { c.dx = 0; c.dy = 0; c.dz = 0; } }
  /** Height of the highest surface under a point (used for the player's shadow). */
  groundBelow(x, y, z) {
    let best = -Infinity;
    for (const c of this.list) {
      if (c.enabled && c.walk && c.top <= y + 0.05 && c.top > best && c.contains(x, z, 0.1)) best = c.top;
    }
    return best;
  }
}

export class Player {
  constructor(cfg) {
    this.cfg = cfg;
    this.x = 0; this.y = 0; this.z = 0;   // position of the feet
    this.vx = 0; this.vy = 0; this.vz = 0;
    this.facing = 0;                       // which way the body points (radians)
    this.grounded = false;
    this.ground = null;                    // the Collider being stood on
    this.coyote = 0; this.jumpBuf = 0;
    this.justJumped = false; this.justLanded = false; this.landSpeed = 0;
  }

  teleport(x, y, z, facing = this.facing) {
    this.x = x; this.y = y; this.z = z;
    this.vx = this.vy = this.vz = 0;
    this.facing = facing;
    this.grounded = false; this.ground = null;
  }

  /**
   * Advance one frame.
   * inp = { x, y, jump, jumpHeld }: x is right, y is forward (-1..1 each),
   * jump is true only on the frame the button went down.
   * camYaw is the camera direction, so "forward" means away from the camera.
   */
  update(dt, inp, camYaw, world) {
    const c = this.cfg;
    this.justJumped = false; this.justLanded = false;

    // 1. Ride whatever we are standing on.
    const g = this.ground;
    if (g) {
      if (g.enabled) { this.x += g.dx; this.y += g.dy; this.z += g.dz; }
      else { this.ground = null; this.grounded = false; }
    }

    // 2. Steering. Forward is (-sin yaw, -cos yaw); right is (cos yaw, -sin yaw).
    let mx = inp.x, my = inp.y;
    const len = Math.hypot(mx, my);
    if (len > 1) { mx /= len; my /= len; }
    const s = Math.sin(camYaw), co = Math.cos(camYaw);
    let wishX = (co * mx - s * my) * c.speed;
    let wishZ = (-s * mx - co * my) * c.speed;
    if (!this.grounded && len > 0.2) {
      const eased = this.landingAssist(world, wishX, wishZ);
      if (eased) { wishX = eased.x; wishZ = eased.z; }
    }
    const acc = (this.grounded ? c.accel : c.airAccel) * dt;
    let dvx = wishX - this.vx, dvz = wishZ - this.vz;
    const dl = Math.hypot(dvx, dvz);
    if (dl > acc) { dvx *= acc / dl; dvz *= acc / dl; }
    this.vx += dvx; this.vz += dvz;
    if (Math.hypot(this.vx, this.vz) > 0.8 && len > 0.05) this.facing = Math.atan2(-this.vx, -this.vz);

    // 3. Jumping, with a little forgiveness either side of the edge.
    this.jumpBuf = inp.jump ? c.jumpBuffer : this.jumpBuf - dt;
    this.coyote = this.grounded ? c.coyote : this.coyote - dt;
    if (this.jumpBuf > 0 && this.coyote > 0) {
      this.vy = c.jumpVel;
      this.grounded = false; this.ground = null;
      this.coyote = 0; this.jumpBuf = 0;
      this.justJumped = true;
    }
    if (!inp.jumpHeld && this.vy > 5) this.vy -= c.gravity * 0.8 * dt; // tap for a short hop
    this.vy = Math.max(this.vy - c.gravity * dt, -45);

    // 4. Move sideways, then get pushed out of anything solid.
    this.x += this.vx * dt; this.z += this.vz * dt;
    for (const col of world.list) if (col.enabled && col.sides) this.pushOut(col);

    // 5. Move up or down, then look for something to land on.
    const prevY = this.y;
    this.y += this.vy * dt;
    let best = null;
    if (this.vy <= 0) {
      for (const col of world.list) {
        if (!col.enabled || !col.walk || !col.contains(this.x, this.z, c.edge)) continue;
        const top = col.top;
        const landed = prevY >= top - 0.03 - Math.max(0, col.dy) && this.y <= top;
        const stepped = !landed && this.y < top && this.y >= top - c.stepUp; // low ledge, or a near miss
        if ((landed || stepped) && (!best || top > best.top)) best = col;
      }
    }
    if (best) {
      if (!this.grounded) { this.justLanded = true; this.landSpeed = -this.vy; }
      this.y = best.top; this.vy = 0;
      this.grounded = true; this.ground = best;
    } else {
      this.grounded = false; this.ground = null;
    }
  }

  /**
   * A helping hand for jumps. While you are in the air and pushing toward a
   * platform, work out where you would come down. If that is a little past
   * (or short of) the nearest platform, ease your speed so that you land on
   * it. Jumps aimed nowhere near a platform are left alone.
   */
  landingAssist(world, wishX, wishZ) {
    const c = this.cfg, g = c.gravity;
    let best = null, bestMiss = 3.2;
    for (const col of world.list) {
      if (!col.enabled || !col.walk) continue;
      const disc = this.vy * this.vy + 2 * g * (this.y - col.top);
      if (disc < 0) continue;                               // too high to reach
      const t = (this.vy + Math.sqrt(disc)) / g;            // time until our feet are level with its top
      if (t < 0.04) continue;
      const lx = this.x + wishX * t - col.x, lz = this.z + wishZ * t - col.z;
      const safe = (col.kind === "cyl" ? col.r : Math.min(col.hx, col.hz)) - 0.25;
      const d = Math.hypot(lx, lz), miss = d - safe;
      if (miss <= 0) return null;                           // already on course to land safely
      if (miss < bestMiss) { bestMiss = miss; best = { col, t, lx, lz, d, safe }; }
    }
    if (!best) return null;
    // Aim for the nearest safe point of that platform instead.
    const tx = best.col.x + (best.lx / best.d) * best.safe, tz = best.col.z + (best.lz / best.d) * best.safe;
    let vx = (tx - this.x) / best.t, vz = (tz - this.z) / best.t;
    const sp = Math.hypot(vx, vz);
    if (sp > c.speed) { vx *= c.speed / sp; vz *= c.speed / sp; }
    if (vx * wishX + vz * wishZ <= 0) return null;          // you are steering away: your call
    return { x: vx, z: vz };
  }

  pushOut(col) {
    const c = this.cfg;
    if (this.y >= col.top - c.stepUp || this.y + c.height <= col.bottom) return; // above it or below it
    const dx = this.x - col.x, dz = this.z - col.z;
    if (col.kind === "cyl") {
      const min = col.r + c.radius, d = Math.hypot(dx, dz);
      if (d >= min) return;
      if (d < 1e-4) { this.x = col.x + min; return; }
      this.x = col.x + (dx / d) * min; this.z = col.z + (dz / d) * min;
    } else {
      const px = col.hx + c.radius - Math.abs(dx), pz = col.hz + c.radius - Math.abs(dz);
      if (px <= 0 || pz <= 0) return;
      if (px < pz) this.x += dx < 0 ? -px : px; else this.z += dz < 0 ? -pz : pz;
    }
  }
}
