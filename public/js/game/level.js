// ─────────────────────────────────────────────────────────────────────────────
// LEVEL LAYOUT — every scene uses the same simple shape, dressed differently.
//
//        [exit portal]
//      ┌───────────────┐   terrace 1 (6 units higher)
//      └───────────────┘
//         A    B    C       answer platforms float over the gap.
//      ┌───────────────┐    The right one rises and carries you up.
//      │   terrace 0   │    Orbs circle above this terrace.
//      └───────────────┘
//           o  o  o         stepping stones
//         [arrival pad]     you start here (portal back to the last scene)
//
// A scene with two questions has three terraces, and so on. North is -z.
// Sizes and gaps come from CONFIG.layout, so one edit retunes every scene.
// ─────────────────────────────────────────────────────────────────────────────
import * as THREE from "../lib/three.js";
import { CONFIG } from "../config.js";
import { Collider } from "../engine/physics.js";
import { makeGlow } from "../engine/labels.js";
import { G, mat, part, island } from "./props.js";

const RAD = Math.PI / 180;
const SPREAD = { 2: [-15, 15], 3: [-26, 0, 26], 4: [-39, -13, 13, 39] };

/** A point on or near a terrace: angle is clockwise from north, dist is from the centre. */
export function polar(t, angleDeg, dist, lift = 0) {
  const a = angleDeg * RAD;
  return { x: t.x + Math.sin(a) * dist, y: t.y + lift, z: t.z - Math.cos(a) * dist };
}

export function buildLevel(def, theme, root, world, rand) {
  const L = CONFIG.layout;
  const count = def.stations.length;
  const side = mat(theme.side);

  // ── terraces ──
  const terraces = [];
  for (let k = 0; k <= count; k++) {
    const r = k === 0 ? L.firstRadius : L.nextRadius;
    let z = 6;
    if (k > 0) {
      const prev = terraces[k - 1];
      z = prev.z - (prev.r + L.edgeGap + L.platformRadius) - L.travel - (r + 0.15 + L.platformRadius);
    }
    const y = k * L.rise;
    const topMat = mat(theme.top, { own: true });
    const mesh = island(r, topMat, side, rand);
    mesh.position.set(0, y, z);
    root.add(mesh);
    const collider = world.add(new Collider({ x: 0, z, r: r * 0.985, top: y, bottom: y - 3.2, sides: true, terrace: k }));
    terraces.push({ k, x: 0, y, z, r, mesh, topMat, collider });
  }
  const T0 = terraces[0], last = terraces[count];

  // ── arrival pad ──
  const pad = { k: -1, x: 0, y: 0, z: T0.z + T0.r + 14.5, r: 4.2 };
  pad.topMat = mat(theme.top, { own: true });
  pad.mesh = island(pad.r, pad.topMat, side, rand);
  pad.mesh.position.set(0, 0, pad.z);
  root.add(pad.mesh);
  world.add(new Collider({ x: 0, z: pad.z, r: pad.r * 0.985, top: 0, bottom: -3.2, sides: true, terrace: -1 }));

  // ── stepping stones from the pad to the first terrace ──
  const stones = [];
  const stoneMat = mat(theme.stone, theme.stoneGlow ? { emissive: theme.stoneGlow, emissiveIntensity: 0.5 } : undefined);
  const addStone = (x, top, z, r) => {
    const g = new THREE.Group();
    g.position.set(x, top, z);
    g.add(part(G.cyl(7, 1, 0.8), stoneMat, r, 0.5, r, 0, -0.25, 0));
    if (theme.stoneGlow) { const h = makeGlow(theme.stoneGlow, r * 3.4, 0.5); h.position.y = -0.4; g.add(h); }
    root.add(g);
    const collider = world.add(new Collider({ x, z, r: r * 0.95, top, bottom: top - 0.5 }));
    const s = { mesh: g, collider, x, top, z, r };
    stones.push(s);
    return s;
  };
  const south = T0.z + T0.r; // z of the first terrace's southern edge
  addStone(-1.3, 0.45, south + 7.8, 1.35);
  const mid = addStone(1.3, 0.9, south + 5.0, 1.35);
  addStone(-0.4, 0.45, south + 2.3, 1.35);
  if (theme.movingStone) mid.sway = 1.5; // this stone drifts from side to side

  // ── where each question's platforms, stairs and orbs go ──
  const stations = [];
  for (let k = 0; k < count; k++) {
    const a = terraces[k], b = terraces[k + 1];
    const ringOut = a.r + L.edgeGap + L.platformRadius;
    const ringIn = b.r + 0.15 + L.platformRadius;
    const platforms = SPREAD[def.stations[k].choices.length].map((deg) => ({
      rest: polar(a, deg, ringOut, L.platformLift),
      dock: polar(b, 180 - deg * 0.7, ringIn),
    }));
    // Stairs of light on the east side. They appear once the question is resolved
    // so that anyone can walk up and down afterwards.
    const from = polar(a, 64, a.r + 0.9), to = polar(b, 122, b.r + 0.9);
    const dist = Math.hypot(to.x - from.x, to.z - from.z);
    const hops = Math.max(Math.ceil(dist / 3.05), Math.ceil(L.rise / 1.1));
    const stairs = [];
    for (let i = 1; i < hops; i++) {
      const f = i / hops;
      stairs.push({ x: from.x + (to.x - from.x) * f, y: a.y + L.rise * f, z: from.z + (to.z - from.z) * f });
    }
    stations.push({ platforms, stairs, anchor: polar(a, 0, a.r * 0.3) });
  }

  return {
    terraces, pad, stones, stations,
    exitPos: polar(last, 0, last.r - 2.6),
    // The way back stands to one side of the pad, turned toward you, so it never blocks the view.
    backPos: { x: -3.0, y: 0, z: pad.z + 0.9, turn: 0.9 },
    spawn: { x: 0, y: 0, z: pad.z - 0.6, yaw: 0 },
    // Coming back from the next scene, you stand mid-terrace looking over where you have been.
    endSpawn: { ...polar(last, 180, 4.5), yaw: Math.PI },
    /** Where to put a player back after a fall, by the last terrace they stood on. */
    respawn(k) {
      if (k == null || k < 0) return { x: 0, y: 0, z: pad.z - 0.6 };
      const t = terraces[Math.min(k, count)];
      return polar(t, 180, t.r * 0.5);
    },
    update(t) {
      for (const s of stones) {
        if (!s.sway) continue;
        const x = s.x + Math.sin(t * 0.9) * s.sway;
        s.mesh.position.x = x;
        s.collider.moveTo(x, s.top, s.z);
      }
    },
  };
}
