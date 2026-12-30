// ─────────────────────────────────────────────────────────────────────────────
// A STATION is one question in the world: its answer platforms and the stairs
// that appear once it is resolved.
//
// A station never decides anything. It only shows what the shared `progress`
// object says: sync(progress) compares the tries recorded there with what is
// on screen, and plays whatever is missing (a platform rising or giving way).
// That is why a player who joins late, or comes back to a finished scene,
// sees exactly the right state.
// ─────────────────────────────────────────────────────────────────────────────
import * as THREE from "../lib/three.js";
import { CONFIG, LETTER_COLORS } from "../config.js";
import { LETTERS } from "../content/scenes.js";
import { stationReached, whispersLeft } from "../shared/rules.js";
import { Collider } from "../engine/physics.js";
import { makeSign, makeGlow } from "../engine/labels.js";
import { G, mat, basic, part } from "./props.js";
import { clamp, easeInOut, easeOutBack, lerp } from "../engine/util.js";

const RISE_SECONDS = 3.4, SINK_SECONDS = 1.6;

export class Station {
  /** def: the station from scenes.js. geo: positions from level.js. ctx: { root, world, glow, theme } */
  constructor(def, geo, ctx) {
    this.def = def;
    this.index = def.index;
    this.geo = geo;
    this.ctx = ctx;
    this.shown = false;     // platforms are out
    this.resolved = false;  // the right answer has been found
    this.applied = 0;       // how many recorded tries are already on screen
    this.platforms = def.choices.map((choice, i) => this.makePlatform(choice, i));
    this.stairs = geo.stairs.map((p) => this.makeStair(p));
  }

  makePlatform(choice, i) {
    const R = CONFIG.layout.platformRadius, color = LETTER_COLORS[i];
    const { rest, dock } = this.geo.platforms[i];
    const group = new THREE.Group();
    const topMat = mat(color, { own: true, transparent: true, emissive: color, emissiveIntensity: 0.22 });
    const sideMat = mat(0x2a3152, { own: true, transparent: true });
    const slab = new THREE.Mesh(G.cyl(6, 1, 0.82), [sideMat, topMat, sideMat]);
    slab.scale.set(R, 0.5, R);
    slab.position.y = -0.25;
    const fill = part(G.disc(), basic(0xffffff, { own: true, transparent: true, opacity: 0, depthWrite: false }), 0.01, 1, 0.01, 0, 0.03, 0);
    const halo = makeGlow(color, R * 3.6, 0.42);
    halo.position.y = -0.5;
    const sign = makeSign(LETTERS[i], choice.short, color);
    sign.position.y = 2.75;
    group.add(slab, fill, halo, sign);
    group.position.set(rest.x, rest.y, rest.z);
    group.visible = false;
    this.ctx.root.add(group);
    const collider = this.ctx.world.add(new Collider({ x: rest.x, z: rest.z, r: R * 0.92, top: rest.y, bottom: rest.y - 0.5, enabled: false }));
    const p = { isAnswer: true, station: this, choice, index: i, letter: LETTERS[i], color, group, fill, halo, sign, topMat, sideMat, collider, rest, dock, state: "hidden", t: 0, sentAt: -9 };
    collider.owner = p;
    return p;
  }

  makeStair(pos) {
    const r = 1.15;
    const m = part(G.cyl(7, 1, 0.8), mat(0xfff1c2, { emissive: 0xffd978, emissiveIntensity: 0.55 }), r, 0.4, r, pos.x, pos.y - 0.2, pos.z);
    m.visible = false;
    this.ctx.root.add(m);
    const collider = this.ctx.world.add(new Collider({ x: pos.x, z: pos.z, r: r * 0.95, top: pos.y, bottom: pos.y - 0.4, enabled: false }));
    return { mesh: m, collider, r, state: "hidden", t: 0 };
  }

  /** May this platform be chosen right now? */
  accepts(p) { return this.shown && !this.resolved && p.state === "idle"; }

  /** Show how long the player has been standing on a platform (0..1). */
  setFill(p, k) {
    const s = Math.max(0.01, CONFIG.layout.platformRadius * 0.8 * clamp(k, 0, 1));
    p.fill.scale.set(s, 1, s);
    p.fill.material.opacity = k > 0 ? 0.3 + 0.45 * k : 0;
  }

  /**
   * Match the screen to `progress`. With instant = true nothing animates
   * (used when a scene is loaded). Returns the tries that were newly shown:
   * [{ rec, choice, platform, first, correct }].
   */
  sync(progress, instant) {
    const news = [];
    const open = stationReached(progress, this.def) && whispersLeft(progress, this.def) === 0;
    if (open && !this.shown) this.show(instant);
    const tries = progress.answers[this.def.id]?.tries || [];
    for (let i = this.applied; i < tries.length; i++) {
      const p = this.platforms.find((q) => q.choice.id === tries[i].c);
      if (!p) continue;
      const correct = !!p.choice.correct;
      if (correct) this.resolve(p, instant); else this.reject(p, instant);
      news.push({ rec: tries[i], choice: p.choice, platform: p, first: i === 0, correct });
    }
    this.applied = tries.length;
    return news;
  }

  show(instant) {
    this.shown = true;
    for (const p of this.platforms) {
      if (p.state !== "hidden") continue;
      p.group.visible = true;
      p.t = 0;
      if (instant) { p.state = "idle"; p.collider.enabled = true; }
      else { p.state = "appearing"; p.group.scale.setScalar(0.01); }
    }
  }

  reject(p, instant) {
    p.t = 0;
    if (instant) this.remove(p); else p.state = "sinking";
  }

  resolve(p, instant) {
    this.resolved = true;
    for (const q of this.platforms) {
      if (q === p || q.state === "gone" || q.state === "sinking") continue;
      q.collider.enabled = false;
      q.t = 0;
      if (instant) this.remove(q); else q.state = "fading";
    }
    p.group.visible = true;
    p.group.scale.setScalar(1);
    p.collider.enabled = true;
    p.t = 0;
    this.setFill(p, 0);
    if (instant) {
      p.state = "docked";
      this.place(p, p.dock.x, p.dock.y, p.dock.z);
      this.dockLook(p);
      for (const s of this.stairs) { s.state = "shown"; s.mesh.visible = true; s.collider.enabled = true; }
    } else {
      p.state = "rising";
    }
  }

  remove(p) { p.state = "gone"; p.group.visible = false; p.collider.enabled = false; }

  place(p, x, y, z) { p.group.position.set(x, y, z); p.collider.moveTo(x, y, z); }

  dockLook(p) { p.topMat.emissiveIntensity = 0.5; p.sign.visible = false; p.halo.material.opacity = 0.25; }

  setOpacity(p, a) {
    p.topMat.opacity = a; p.sideMat.opacity = a;
    p.sign.material.opacity = a; p.halo.material.opacity = 0.42 * a;
  }

  update(dt, t) {
    for (const p of this.platforms) {
      switch (p.state) {
        case "appearing": {
          p.t += dt / 0.6;
          const k = Math.min(1, p.t);
          p.group.scale.setScalar(Math.max(0.01, easeOutBack(k)));
          if (k >= 1) { p.state = "idle"; p.collider.enabled = true; }
          break;
        }
        case "idle":
          p.halo.material.opacity = 0.36 + Math.sin(t * 2 + p.index * 2) * 0.1;
          break;
        case "rising": {
          // Up first, then forward, so the rider arrives level with the next terrace.
          p.t += dt / RISE_SECONDS;
          const k = Math.min(1, p.t);
          const ky = easeInOut(Math.min(1, k * 1.25)), kx = easeInOut(clamp((k - 0.2) / 0.8, 0, 1));
          this.place(p, lerp(p.rest.x, p.dock.x, kx), lerp(p.rest.y, p.dock.y, ky), lerp(p.rest.z, p.dock.z, kx));
          p.topMat.emissiveIntensity = 0.22 + 0.5 * Math.sin(k * Math.PI);
          if (Math.random() < dt * 40) {
            const a = Math.random() * 6.28, r = CONFIG.layout.platformRadius;
            this.ctx.glow.emit({ x: p.group.position.x + Math.cos(a) * r, y: p.group.position.y - 0.3, z: p.group.position.z + Math.sin(a) * r, vy: -1.5, life: 0.9, size: 0.32, color: 0xffe9a6 });
          }
          if (k >= 1) {
            p.state = "docked";
            this.dockLook(p);
            this.stairs.forEach((s, i) => { s.state = "appearing"; s.t = -i * 0.12; });
          }
          break;
        }
        case "sinking": {
          // The platform gives way under whoever trusted it.
          p.t += dt / SINK_SECONDS;
          const k = Math.min(1, p.t);
          this.place(p, p.rest.x + Math.sin(p.t * 40) * 0.04 * (1 - k), p.rest.y - 13 * k * k, p.rest.z);
          this.setOpacity(p, 1 - k);
          if (k >= 1) this.remove(p);
          break;
        }
        case "fading": {
          p.t += dt / 0.5;
          const k = Math.min(1, p.t);
          p.group.scale.setScalar(Math.max(0.01, 1 - k));
          if (k >= 1) this.remove(p);
          break;
        }
      }
    }
    for (const s of this.stairs) {
      if (s.state !== "appearing") continue;
      s.t += dt / 0.35;
      if (s.t < 0) continue;
      const k = Math.min(1, s.t);
      s.mesh.visible = true;
      s.mesh.scale.set(s.r * easeOutBack(k), 0.4, s.r * easeOutBack(k));
      if (k >= 0.5) s.collider.enabled = true;
      if (k >= 1) { s.state = "shown"; s.mesh.scale.set(s.r, 0.4, s.r); }
    }
  }
}
