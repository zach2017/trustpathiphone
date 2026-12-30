// ─────────────────────────────────────────────────────────────────────────────
// ORBS ("bots") — small glowing things that float around carrying a few words.
// Shoot one and it opens the Bible verse that speaks to it.
//
//   kind "word"     a warm gold orb: something God said or did
//   kind "whisper"  a restless green orb: a temptation or a doubt
//
// Like stations, orbs only mirror the shared `progress` object. Their paths
// depend only on a shared clock, so every player sees them in the same place.
// ─────────────────────────────────────────────────────────────────────────────
import * as THREE from "../lib/three.js";
import { stationReached } from "../shared/rules.js";
import { makeLabel, makeGlow } from "../engine/labels.js";
import { G, basic, part } from "./props.js";
import { easeOutBack } from "../engine/util.js";

export const BOT_RADIUS = 0.55;

export class Bots {
  constructor(sceneDef, level, root) {
    this.list = [];
    sceneDef.stations.forEach((st, k) => {
      st.bots.forEach((def, i) => this.list.push(this.make(def, st, level.stations[k].anchor, i, st.bots.length, k, root)));
    });
  }

  make(def, station, anchor, i, n, k, root) {
    const whisper = def.kind === "whisper";
    const g = new THREE.Group();
    const core = part(G.ico(whisper ? 0 : 1), basic(whisper ? 0xc4f7d2 : 0xfff4cc), BOT_RADIUS * 0.8, BOT_RADIUS * 0.8, BOT_RADIUS * 0.8);
    const shell = whisper
      ? part(G.ico(0), basic(0xb58cff, { wireframe: true }), BOT_RADIUS * 1.3, BOT_RADIUS * 1.3, BOT_RADIUS * 1.3)
      : part(G.torus(0.05, 28), basic(0xffe3a0), BOT_RADIUS * 1.35, BOT_RADIUS * 1.35, BOT_RADIUS * 1.35);
    const halo = makeGlow(whisper ? 0x63ffa4 : 0xffd470, 3.6, whisper ? 0.5 : 0.65);
    const label = makeLabel(def.label, {
      size: 0.36, maxWidth: 400,
      bg: whisper ? "rgba(38,22,60,0.88)" : "rgba(11,16,36,0.86)",
      color: whisper ? "#cdffdc" : "#fff3c4",
      border: whisper ? "#a77bff" : "#f7c95c",
    });
    label.position.y = 0.75 + label.scale.y / 2;
    g.add(halo, core, shell, label);
    g.visible = false;
    root.add(g);
    return {
      def, station, anchor, group: g, core, shell, whisper,
      state: "hidden",            // hidden → alive → dead
      pos: new THREE.Vector3(),
      phase: (i / n) * Math.PI * 2 + k * 1.3,
      radius: 5.2 + (i % 2) * 2.3,
      height: 3.0 + (i % 3) * 0.75,
      speed: (0.3 + 0.05 * i) * (i % 2 ? -1 : 1),
      born: 0, claimedAt: -9,
    };
  }

  /** Match the screen to `progress`. Returns the orbs that were newly popped: [{ bot, rec }]. */
  sync(progress, instant) {
    const popped = [];
    for (const b of this.list) {
      const rec = progress.bots[b.def.id];
      if (rec) {
        if (b.state === "dead") continue;
        const seen = b.state === "alive";
        b.state = "dead"; b.group.visible = false;
        if (!instant) popped.push({ bot: b, rec, seen });
      } else if (b.state === "hidden" && stationReached(progress, b.station)) {
        b.state = "alive"; b.group.visible = true; b.born = instant ? 1 : 0;
      }
    }
    return popped;
  }

  /** How many orbs of a station are still floating. */
  remaining(stationId, kind) {
    return this.list.filter((b) => b.station.id === stationId && b.state === "alive" && (!kind || b.def.kind === kind)).length;
  }

  update(t, dt) {
    for (const b of this.list) {
      if (b.state !== "alive") continue;
      const a = b.speed * t + b.phase;
      const wobble = b.whisper ? Math.sin(t * 2.3 + b.phase * 3) * 0.7 : 0;
      b.pos.set(
        b.anchor.x + Math.cos(a) * (b.radius + wobble),
        b.anchor.y + b.height + Math.sin(t * 1.1 + b.phase * 2) * 0.45,
        b.anchor.z + Math.sin(a) * b.radius * 0.72,
      );
      b.group.position.copy(b.pos);
      if (b.born < 1) { b.born = Math.min(1, b.born + dt / 0.5); b.group.scale.setScalar(Math.max(0.01, easeOutBack(b.born))); }
      if (b.whisper) { b.shell.rotation.x = t * 1.7; b.shell.rotation.y = t * 2.3; b.core.scale.setScalar(BOT_RADIUS * (0.7 + Math.sin(t * 9 + b.phase) * 0.08)); }
      else { b.shell.rotation.x = Math.PI / 2 + Math.sin(t * 0.8 + b.phase) * 0.5; b.shell.rotation.z = t * 0.9; }
    }
  }

  /**
   * Which orb is a shot aimed at? The ray starts at `origin` and points along
   * `dir` (unit length). `assist` widens the aim by that many radians, which
   * makes shooting forgiving on a phone.
   */
  pick(origin, dir, assist, range, now) {
    let best = null, bestAngle = Infinity;
    for (const b of this.list) {
      if (b.state !== "alive" || now - b.claimedAt < 1.5) continue;
      const vx = b.pos.x - origin.x, vy = b.pos.y - origin.y, vz = b.pos.z - origin.z;
      const dist = Math.hypot(vx, vy, vz);
      if (dist > range || dist < 0.5) continue;
      const cos = (vx * dir.x + vy * dir.y + vz * dir.z) / dist;
      if (cos <= 0) continue;
      const angle = Math.acos(Math.min(1, cos));
      if (angle < Math.max(assist, Math.atan(BOT_RADIUS * 1.5 / dist)) && angle < bestAngle) { best = b; bestAngle = angle; }
    }
    return best;
  }
}
