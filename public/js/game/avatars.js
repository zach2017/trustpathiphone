// Player avatars: a simple coloured capsule with a visor and a name.
// The same avatar is used for you and for the other players.
import * as THREE from "../lib/three.js";
import { PLAYER_COLORS } from "../shared/rules.js";
import { makeLabel, makeGlow } from "../engine/labels.js";
import { G, mat, part } from "./props.js";
import { damp, dampAngle } from "../engine/util.js";

export function makeAvatar(colorIndex, name) {
  const color = PLAYER_COLORS[colorIndex % PLAYER_COLORS.length];
  const g = new THREE.Group();
  const body = part(G.capsule(), mat(color, { emissive: color, emissiveIntensity: 0.28 }), 1, 1, 1, 0, 0.85, 0);
  const visor = part(G.box(), mat(0x1a2140), 0.46, 0.2, 0.2, 0, 1.28, -0.3); // shows which way the player faces
  const halo = makeGlow(color, 3.2, 0.3);
  halo.position.y = 0.9;
  g.add(body, visor, halo);
  if (name) {
    const label = makeLabel(name, { size: 0.34, color, maxWidth: 600 });
    label.position.y = 2.35;
    g.add(label);
  }
  return g;
}

/** Everyone else in the room. Positions arrive ~12 times a second and are smoothed. */
export class RemotePlayers {
  constructor(scene) {
    this.scene = scene;
    this.map = new Map(); // player id → { group, tx, ty, tz, tyaw, scene, seen }
  }

  /** Bring avatars in line with the room's player list. */
  setRoster(roster, myId) {
    const ids = new Set();
    for (const p of roster) {
      if (p.id === myId) continue;
      ids.add(p.id);
      let a = this.map.get(p.id);
      if (!a || a.name !== p.name || a.color !== p.color) {
        if (a) this.drop(p.id);
        a = { group: makeAvatar(p.color, p.name), name: p.name, color: p.color, tx: 0, ty: 0, tz: 0, tyaw: 0, scene: p.scene, seen: false };
        a.group.visible = false;
        this.scene.add(a.group);
        this.map.set(p.id, a);
      }
      a.scene = p.scene;
      a.connected = p.connected;
    }
    for (const id of [...this.map.keys()]) if (!ids.has(id)) this.drop(id);
  }

  drop(id) {
    const a = this.map.get(id);
    if (!a) return;
    this.scene.remove(a.group);
    a.group.traverse((o) => { if (o.userData.own) { o.material?.map?.dispose(); o.material?.dispose(); } });
    this.map.delete(id);
  }

  /** A position update: [x, y, z, yaw, scene]. */
  setPos(id, p) {
    const a = this.map.get(id);
    if (!a) return;
    a.tx = p[0]; a.ty = p[1]; a.tz = p[2]; a.tyaw = p[3]; a.scene = Math.round(p[4]);
    if (!a.seen) { a.group.position.set(a.tx, a.ty, a.tz); a.seen = true; }
  }

  update(dt, mySceneId) {
    for (const a of this.map.values()) {
      const here = a.seen && a.connected !== false && a.scene === mySceneId;
      if (here && !a.group.visible) a.group.position.set(a.tx, a.ty, a.tz); // just arrived: no sliding in
      a.group.visible = here;
      if (!here) continue;
      const g = a.group.position;
      g.set(damp(g.x, a.tx, 14, dt), damp(g.y, a.ty, 14, dt), damp(g.z, a.tz, 14, dt));
      a.group.rotation.y = dampAngle(a.group.rotation.y, a.tyaw, 12, dt);
    }
  }
}
