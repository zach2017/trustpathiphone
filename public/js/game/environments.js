// ─────────────────────────────────────────────────────────────────────────────
// ENVIRONMENTS — how each of the nine scenes looks and what happens in it.
//
// The questions and verses are in content/scenes.js. This file only dresses
// the stage: sky, trees, animals, and the "beats" where the scene changes
// (light breaking, plants sprouting, the garden going cold).
//
// ADDING OR CHANGING A SCENE
//   ENV[id] = { theme, atmos, music, build(e) }
//     theme   colours for the islands and stones
//     atmos   the sky to start with (a name from ATMOS below)
//     music   the mood to start with (see engine/audio.js)
//     build   places props, using the toolbox `e`:
//
//   e.T[k], e.pad          terraces (0 = first) and the arrival pad: { x, y, z, r, topMat }
//   e.rand                 seeded random numbers: e.rand(), e.rand.range(a, b), e.rand.pick(list)
//   e.add(obj)             add any Three.js object to the scene
//   e.put(obj, k, angle, dist, lift)   stand a prop on terrace k. Angle is degrees
//                          clockwise from north. Tree trunks become solid automatically.
//   e.place(obj, point)    the same, at an exact { x, y, z }
//   e.tick(fn)             fn(t, dt) runs every frame
//   e.near(pos, radius, fn)  fn() runs once when the player comes that close
//   e.beat(name, fn)       fn(instant) runs at a story moment:
//                            "reach0"    the player first steps on terrace 0
//                            "resolve0"  the first question is answered rightly
//                            "resolve1"  the second question, and so on
//                          `instant` is true when the scene is loaded already past
//                          that moment. Then set the end state at once, with no animation.
//   e.atmos(name, secs)    change sky, fog and light
//   e.music(mood), e.sfx(name), e.flash(colour, secs)
//   e.tween(secs, fn, opts), e.after(secs, fn)
//   e.glow, e.soft         particle systems (see engine/particles.js)
//
// KEEP THE PATH CLEAR: the lane down the middle of each terrace, the northern
// edge where platforms float, and the eastern edge where stairs land. The
// helpers spots() and grove() below already avoid those places.
// ─────────────────────────────────────────────────────────────────────────────
import * as THREE from "../lib/three.js";
import { CONFIG } from "../config.js";
import { polar } from "./level.js";
import { makeLabel } from "../engine/labels.js";
import { easeOut, easeOutBack } from "../engine/util.js";
import {
  G, mat, basic, part, shade, rock, tree, bush, treeOfLife, treeOfKnowledge, thorns, scatterInstances,
  cloud, orb, animal, birds, fish, figure, serpent, cherub, flamingSword,
} from "./props.js";

// ── skies ───────────────────────────────────────────────────────────────────
// top / mid / bot: sky colours from overhead to below the horizon.
// fog fades distant things into the horizon. hemi and sun are light strengths.
export const ATMOS = {
  void:       { top: 0x04050c, mid: 0x0c1124, bot: 0x020308, fog: 0x080c19, near: 14, far: 95,  hemi: 0.95, hemiSky: 0x6677aa, hemiGround: 0x1a1c2a, sun: 0.0,  sunColor: 0xffffff, water: 0x060913, stars: 0 },
  firstLight: { top: 0x86b7ea, mid: 0xffe9b5, bot: 0xf4d59a, fog: 0xf6dfb2, near: 45, far: 230, hemi: 2.3,  hemiSky: 0xfff3d6, hemiGround: 0x8a7f6a, sun: 2.0,  sunColor: 0xfff0cc, water: 0x3f73ab, stars: 0 },
  day:        { top: 0x4f9be6, mid: 0xcfe9ff, bot: 0xb9dcf5, fog: 0xcfe6f8, near: 50, far: 240, hemi: 2.4,  hemiSky: 0xe6f3ff, hemiGround: 0x7d8a7a, sun: 2.2,  sunColor: 0xfffbf0, water: 0x2f74b8, stars: 0 },
  dusk:       { top: 0x141c4a, mid: 0xf0a060, bot: 0x6b4a6e, fog: 0x8f6f84, near: 40, far: 220, hemi: 1.5,  hemiSky: 0x9aa6e0, hemiGround: 0x6a5060, sun: 1.3,  sunColor: 0xffb880, water: 0x27406e, stars: 1 },
  eden:       { top: 0x74bdf0, mid: 0xfff0c4, bot: 0xf7dfa6, fog: 0xfdeabc, near: 40, far: 210, hemi: 2.4,  hemiSky: 0xfff5d8, hemiGround: 0x8fa06a, sun: 2.3,  sunColor: 0xffefc4, water: 0x58a9dc, stars: 0 },
  edenGold:   { top: 0x7db9e8, mid: 0xffdc94, bot: 0xf5c987, fog: 0xfbd89a, near: 38, far: 200, hemi: 2.3,  hemiSky: 0xffeec0, hemiGround: 0x8f9a60, sun: 2.4,  sunColor: 0xffe2a0, water: 0x5aa4d2, stars: 0 },
  uneasy:     { top: 0x5f93b5, mid: 0xdfd29a, bot: 0xbfb27a, fog: 0xcfc892, near: 32, far: 180, hemi: 1.9,  hemiSky: 0xe6e6b8, hemiGround: 0x6f7a50, sun: 1.8,  sunColor: 0xf0e2a0, water: 0x4a8aa8, stars: 0 },
  brink:      { top: 0x45698c, mid: 0xd9a868, bot: 0x9c7a56, fog: 0xb99a70, near: 28, far: 165, hemi: 1.6,  hemiSky: 0xd8c8a0, hemiGround: 0x5c5a44, sun: 1.6,  sunColor: 0xffc880, water: 0x3d6f8c, stars: 0 },
  fallen:     { top: 0x161d2e, mid: 0x4d5870, bot: 0x2c3344, fog: 0x434d62, near: 22, far: 150, hemi: 1.15, hemiSky: 0x8f9ab8, hemiGround: 0x3a3e4a, sun: 0.6,  sunColor: 0xa8b8e0, water: 0x1d2a40, stars: 0 },
  night:      { top: 0x0d1326, mid: 0x333f60, bot: 0x1a2136, fog: 0x2b3550, near: 22, far: 150, hemi: 1.1,  hemiSky: 0x8894c0, hemiGround: 0x30344a, sun: 0.55, sunColor: 0x9db0e8, water: 0x16203a, stars: 0.6 },
  promise:    { top: 0x18224a, mid: 0xe3a568, bot: 0x5a4660, fog: 0x7f6a7c, near: 30, far: 190, hemi: 1.4,  hemiSky: 0xb0b4e0, hemiGround: 0x5a4a50, sun: 1.1,  sunColor: 0xffc890, water: 0x24365e, stars: 0.8 },
};

// ── helpers ─────────────────────────────────────────────────────────────────

// Safe places for tall props, as [from, to] angles clockwise from north.
const SECTORS = [[-150, -46], [84, 106], [138, 156]];
const FRUIT = [0xff9f3d, 0xe8484a, 0xffd84a, 0x9a62d6];

/** Pick `n` well-spaced spots on terrace k, away from the path. */
function spots(e, k, n, o = {}) {
  const t = e.T[k], out = [];
  const sectors = o.sectors || SECTORS;
  const total = sectors.reduce((s, x) => s + (x[1] - x[0]), 0);
  for (let guard = 0; out.length < n && guard < n * 50; guard++) {
    let pickAt = e.rand() * total, s = sectors[0];
    for (const x of sectors) { if (pickAt < x[1] - x[0]) { s = x; break; } pickAt -= x[1] - x[0]; }
    const p = polar(t, e.rand.range(s[0], s[1]), e.rand.range(o.d0 ?? 0.42, o.d1 ?? 0.86) * t.r);
    const far = (q, d) => Math.hypot(q.x - p.x, q.z - p.z) > d;
    if (out.every((q) => far(q, o.gap ?? 2.7)) && (o.avoid || []).every((q) => far(q, q.r))) out.push(p);
  }
  return out;
}

/** Plant `n` trees (or anything `make()` returns) on terrace k. */
function grove(e, k, n, make, o) {
  return spots(e, k, n, o).map((p) => {
    const obj = make();
    obj.rotation.y = e.rand() * 6.28;
    return e.place(obj, p);
  });
}

/** Grass and flowers over a whole terrace, in two draw calls. */
function carpet(e, t, o = {}) {
  const g = new THREE.Group();
  g.position.y = t.y;
  const spot = () => { const a = e.rand() * 6.28, d = Math.sqrt(e.rand()) * t.r * 0.93; return [t.x + Math.cos(a) * d, t.z + Math.sin(a) * d]; };
  const grass = o.grass ?? 100, flowers = o.flowers ?? 45;
  if (grass) g.add(scatterInstances(G.cone(4), grass, () => {
    const [x, z] = spot(), s = e.rand.range(0.25, 0.5);
    return { x, y: s * 0.5, z, sx: 0.09, sy: s, sz: 0.09, color: shade(o.grassColor ?? 0x4f9d48, e.rand.range(-0.06, 0.06)) };
  }));
  if (flowers) g.add(scatterInstances(G.ico(0), flowers, () => {
    const [x, z] = spot();
    return { x, y: 0.12, z, sx: 0.1, sy: 0.08, sz: 0.1, color: e.rand.pick(o.petals ?? [0xffffff, 0xffd84a, 0xff8fb0, 0xc5a8ff]) };
  }));
  e.add(g);
  return g;
}

/** Make animals walk in small circles around their home spots. */
function roam(e, herd) {
  e.tick((t) => herd.forEach((an, i) => {
    if (!an.group.visible) return;
    const w = t * 0.4 + i * 2.1, r = an.range ?? 1.4;
    an.group.position.set(an.home.x + Math.cos(w) * r, an.home.y, an.home.z + Math.sin(w) * r);
    an.group.rotation.y = Math.atan2(Math.sin(w), -Math.cos(w));
    an.legs.forEach((leg, j) => { leg.rotation.x = Math.sin(t * 5 + (j === 0 || j === 3 ? 0 : Math.PI)) * 0.42; });
  }));
}

/** Scale something in from nothing with a little bounce. */
function popIn(e, obj, delay = 0, seconds = 0.8) {
  const full = obj.scale.clone();
  obj.visible = true;
  obj.scale.copy(full).multiplyScalar(0.01);
  e.tween(seconds, (k) => obj.scale.copy(full).multiplyScalar(Math.max(0.01, k)), { delay, ease: easeOutBack });
}

const stand = (obj, p, ry = 0) => { obj.position.set(p.x, p.y, p.z); obj.rotation.y = ry; return obj; };
const SIGN = { size: 0.36, bg: "rgba(11,16,36,0.8)", color: "#fff3c4", maxWidth: 520 };

// ── the nine scenes ─────────────────────────────────────────────────────────
export const ENV = {
  // 1 · LIGHT & SEPARATION ─ the scene begins in darkness over the deep.
  1: {
    theme: { top: 0x4b5368, side: 0x2b303f, stone: 0x59627c, stoneGlow: 0x5c86ff },
    atmos: "void", music: "void",
    build(e) {
      const [T0, T1] = e.T, R = e.rand;
      for (const k of [0, 1]) for (const p of spots(e, k, 5, { gap: 3.5 })) {
        const r = rock(R, 0x596074);
        r.scale.multiplyScalar(1.7);
        r.position.set(p.x, p.y + 0.4, p.z);
        e.add(r);
      }
      // a breath of mist moving over the face of the waters
      e.soft.addEmitter(6, () => ({
        x: R.range(-34, 34), y: CONFIG.layout.waterY + 0.8, z: R.range(-45, 45),
        vx: R.range(-0.5, 0.5), vy: 0.1, life: 7, size: 6, endSize: 10, color: 0x8ea2d8, alpha: 0.1,
      }));
      const clouds = [];
      for (let i = 0; i < 8; i++) {
        const c = cloud(R);
        stand(c, polar(T1, i * 47 + 20, T1.r + R.range(5, 20), R.range(-3, 6)), R() * 3);
        c.visible = false;
        e.add(c); clouds.push(c);
      }
      e.beat("reach0", (instant) => {
        e.atmos("firstLight", instant ? 0 : 3);
        e.music("peace");
        if (instant) return;
        e.sfx("light");
        e.flash("#fff6dc", 1.8);
        for (let i = 0; i < 4; i++) e.after(i * 0.2, () => e.glow.burst(T0.x, T0.y + 15, T0.z - 8, {
          count: 70, speed: 14 + i * 7, life: 2.4, size: 1.2, color: i % 2 ? 0xfff6da : 0xffd98a, drag: 0.8,
        }));
      });
      e.beat("resolve0", (instant) => {
        e.atmos("day", instant ? 0 : 3.5);
        clouds.forEach((c, i) => (instant ? (c.visible = true) : popIn(e, c, i * 0.25, 1.8)));
        if (instant) return;
        // the waters above are lifted from the waters below
        const lift = e.soft.addEmitter(45, () => ({
          x: R.range(-30, 30), y: CONFIG.layout.waterY + 1, z: R.range(-50, 30),
          vy: R.range(3, 6), life: 4.5, size: 3, endSize: 7, color: 0xffffff, alpha: 0.22,
        }));
        e.after(6, () => { lift.on = false; });
      });
    },
  },

  // 2 · LAND, PLANTS & STARS ─ bare earth turns green, then night shows the lights.
  2: {
    theme: { top: 0x9c7c58, side: 0x6f553a, stone: 0x8b7559, movingStone: true },
    atmos: "day", music: "peace",
    build(e) {
      const [T0, T1] = e.T, R = e.rand;
      const earth = new THREE.Color(0x9c7c58), green = new THREE.Color(0x6fb056);
      const sprouts = [], lawns = [];
      for (const k of [0, 1]) {
        lawns.push(carpet(e, e.T[k], { grass: 110, flowers: 45 }));
        sprouts.push(...grove(e, k, k ? 6 : 8, () => tree(R, { fruit: R() < 0.5 ? R.pick(FRUIT) : null })));
        for (const p of spots(e, k, 5, { gap: 1.8 })) sprouts.push(e.add(stand(bush(R), p)));
      }
      sprouts.forEach((o) => o.scale.setScalar(0.01));
      lawns.forEach((o) => o.scale.set(1, 0.01, 1));
      const sun = orb(0xffd9a0, 9, 70, 0.85); sun.position.set(-190, 26, -230);
      const moon = orb(0xeef2ff, 5, 26, 0.5); moon.position.set(165, 95, -210);
      for (const o of [sun, moon]) { o.visible = false; e.add(o); }

      e.beat("reach0", (instant) => {
        const tops = [T0.topMat, T1.topMat, e.pad.topMat];
        if (instant) {
          tops.forEach((m) => m.color.copy(green));
          sprouts.forEach((o) => o.scale.setScalar(1));
          lawns.forEach((o) => o.scale.set(1, 1, 1));
          return;
        }
        e.sfx("open");
        e.tween(2.6, (k) => tops.forEach((m) => m.color.copy(earth).lerp(green, k)));
        lawns.forEach((o) => e.tween(2.2, (k) => o.scale.set(1, Math.max(0.01, k), 1), { delay: 0.6 }));
        sprouts.forEach((o, i) => e.tween(1.1, (k) => o.scale.setScalar(Math.max(0.01, k)), { delay: 1 + i * 0.09, ease: easeOutBack }));
      });
      e.beat("resolve0", (instant) => {
        e.atmos("dusk", instant ? 0 : 4.5);
        sun.visible = moon.visible = true;
        if (instant) return;
        e.sfx("open");
        for (const o of [sun, moon]) {
          const { mat: m, halo } = o.userData, a = halo.material.opacity;
          e.tween(4, (k) => { m.opacity = k; halo.material.opacity = a * k; });
        }
      });
    },
  },

  // 3 · CREATURES & HUMANITY ─ fish and birds first, then animals and people.
  3: {
    theme: { top: 0x6fb056, side: 0x7b5d3d, stone: 0x8d917f },
    atmos: "day", music: "peace",
    build(e) {
      const [T0, T1] = e.T, R = e.rand;
      carpet(e, T0); carpet(e, T1);
      const pond = polar(T0, -96, 6.3);
      e.add(part(G.ring(0.88), mat(0xd3c79f), 3.8, 1, 3.8, pond.x, pond.y + 0.03, pond.z));
      e.add(part(G.disc(), basic(0x3f8fd0), 3.4, 1, 3.4, pond.x, pond.y + 0.04, pond.z));
      grove(e, 0, 5, () => tree(R), { avoid: [{ ...pond, r: 5.4 }] });
      grove(e, 1, 3, () => tree(R, { fruit: R.pick(FRUIT) }), { sectors: [[138, 156], [-150, -128]] });

      const fishes = fish(4); stand(fishes.group, pond); fishes.group.visible = false; e.add(fishes.group);
      const flock = birds(8); stand(flock.group, polar(T0, 0, 4)); flock.group.visible = false; e.add(flock.group);
      e.tick((t) => { if (flock.group.visible) { flock.update(t); fishes.update(t); } });

      const herd = [["sheep", -100, 5.6], ["sheep", -78, 7.2], ["deer", 95, 5.8], ["lion", -58, 6.6]].map(([kind, a, d]) => {
        const an = animal(kind);
        an.home = polar(T1, a, d); an.range = 1.2;
        an.group.visible = false;
        e.add(an.group);
        return an;
      });
      roam(e, herd);
      const adam = stand(figure({ scale: 1.05 }), polar(T1, -30, 4.6), 2.6);
      const eve = stand(figure({ scale: 0.98, long: true, hair: 0x3a2416 }), polar(T1, -44, 5.2), 2.4);
      for (const f of [adam, eve]) { f.visible = false; e.add(f); }

      e.beat("reach0", (instant) => {
        flock.group.visible = fishes.group.visible = true;
        if (instant) return;
        e.sfx("open");
        e.glow.burst(pond.x, pond.y + 0.4, pond.z, { count: 40, color: 0xcdeeff, speed: 5, up: 4, gravity: 7, size: 0.4 });
      });
      e.beat("resolve0", (instant) => {
        e.atmos("edenGold", instant ? 0 : 4);
        herd.forEach((a) => { a.group.visible = true; });
        if (instant) { adam.visible = eve.visible = true; return; }
        e.sfx("open");
        [adam, eve].forEach((f, i) => {
          popIn(e, f, 3.2 + i * 0.5);
          e.after(3.2 + i * 0.5, () => e.glow.burst(f.position.x, f.position.y + 1.2, f.position.z, { count: 40, color: 0xffe9b0, speed: 4, life: 1.5 }));
        });
      });
    },
  },

  // 4 · THE GARDEN IS PLANTED ─ lush, golden, with a river that parts into four.
  4: {
    theme: { top: 0x5fae4c, side: 0x7a5a3a, stone: 0x8f9382 },
    atmos: "eden", music: "eden",
    build(e) {
      const [T0, T1] = e.T, R = e.rand;
      carpet(e, T0, { grass: 130, flowers: 70 }); carpet(e, T1, { grass: 110, flowers: 60 });
      const forming = polar(T0, -62, 4.8);
      grove(e, 0, 9, () => tree(R, { fruit: R.pick(FRUIT), leaf: 0x3f9a48 }), { avoid: [{ ...forming, r: 3 }] });
      grove(e, 1, 5, () => tree(R, { fruit: R.pick(FRUIT), leaf: 0x3f9a48 }));
      for (const k of [0, 1]) for (const p of spots(e, k, 6, { gap: 1.8 })) e.add(stand(bush(R, 0x3f9a48), p));
      // a stream across the first terrace (to look at; you can walk through it)
      e.add(part(G.box(), basic(0x58b0e6), 22.6, 0.05, 1.5, T0.x, T0.y + 0.02, T0.z + 3.6));

      const adam = stand(figure({ scale: 1.05 }), forming, 1.2);
      adam.visible = false; e.add(adam);

      // the spring, and the four rivers that leave the garden
      const rivers = new THREE.Group();
      stand(rivers, polar(T1, 0, 0, 0.02));
      rivers.add(part(G.disc(), basic(0x6cc0f0), 2.1, 1, 2.1));
      for (const a of [45, 135, 225, 315]) {
        const len = T1.r - 2.2, rad = (a * Math.PI) / 180;
        const s = part(G.box(), basic(0x58b0e6), 1.1, 0.05, len, Math.sin(rad) * (1.6 + len / 2), 0, -Math.cos(rad) * (1.6 + len / 2));
        s.rotation.y = Math.PI - rad;
        rivers.add(s);
      }
      rivers.visible = false; e.add(rivers);

      e.glow.addEmitter(7, () => ({ // drifting pollen
        x: R.range(-14, 14), y: R.range(0.5, 10), z: R.range(T1.z - 9, T0.z + 12),
        vx: R.range(-0.3, 0.3), vy: 0.15, life: 5, size: 0.24, color: 0xfff0b0, alpha: 0.8,
      }));

      e.beat("reach0", (instant) => {
        if (instant) { adam.visible = true; return; }
        // dust gathers, and then there is a man
        const dust = e.soft.addEmitter(60, () => {
          const a = R() * 6.28, d = R.range(0.3, 1.8);
          return { x: forming.x + Math.cos(a) * d, y: forming.y + 0.1, z: forming.z + Math.sin(a) * d, vx: -Math.cos(a) * 0.8, vy: R.range(0.8, 2), vz: -Math.sin(a) * 0.8, life: 1.3, size: 0.35, color: 0xcbb389, alpha: 0.7 };
        });
        e.after(1.7, () => {
          dust.on = false;
          popIn(e, adam);
          e.sfx("open");
          e.glow.burst(forming.x, forming.y + 1.3, forming.z, { count: 55, color: 0xffe9b0, speed: 4.5, life: 1.5 });
        });
      });
      e.beat("resolve0", (instant) => {
        rivers.visible = true;
        if (instant) return;
        rivers.scale.setScalar(0.05);
        e.tween(2.4, (k) => rivers.scale.setScalar(Math.max(0.05, k)), { delay: 2.6, ease: easeOut });
      });
    },
  },

  // 5 · THE ANIMALS & EVE ─ walk up to each animal to hear its name.
  5: {
    theme: { top: 0x7cc35c, side: 0x7a5a3a, stone: 0x8f9382, movingStone: true },
    atmos: "eden", music: "eden",
    build(e) {
      const [T0, T1] = e.T, R = e.rand;
      carpet(e, T0, { grass: 120, flowers: 80, grassColor: 0x5fae4c }); carpet(e, T1, { flowers: 80, grassColor: 0x5fae4c });
      const line = [["lion", -128, 7.2], ["sheep", 144, 7.0], ["elephant", -86, 7.6], ["giraffe", 97, 7.2], ["deer", -52, 8.0]];
      const homes = line.map(([, a, d]) => ({ ...polar(T0, a, d), r: 3.4 }));
      grove(e, 0, 4, () => tree(R, { leaf: 0x4fa64a }), { avoid: homes, d0: 0.6, d1: 0.9 });
      grove(e, 1, 5, () => tree(R, { fruit: R.pick(FRUIT), leaf: 0x4fa64a }), { sectors: [[-150, -70], [138, 156]] });

      line.forEach(([kind], i) => {
        const an = animal(kind), home = homes[i];
        stand(an.group, home, home.x < T0.x ? -Math.PI / 2 : Math.PI / 2); // face the path
        e.add(an.group);
        const box = new THREE.Box3().setFromObject(an.group);
        const name = makeLabel(kind, { size: 0.5, bg: "rgba(11,16,36,0.84)", color: "#fff3c4", border: "#f7c95c" });
        name.position.set(home.x, box.max.y + 0.8, home.z);
        name.visible = false;
        e.add(name);
        e.tick((t) => { an.group.position.y = home.y + Math.abs(Math.sin(t * 1.6 + i * 1.3)) * 0.05; });
        // Adam gives the name when you come close
        e.near(home, 5.4, () => {
          popIn(e, name, 0, 0.5);
          e.sfx("step");
          e.glow.burst(home.x, box.max.y + 0.6, home.z, { count: 16, color: 0xffe9a6, speed: 2.5, life: 0.9, size: 0.28 });
          e.tween(0.5, (k) => { an.group.position.y = home.y + Math.sin(k * Math.PI) * 0.5; });
        });
      });

      const adam0 = stand(figure({ scale: 1.05 }), polar(T0, 166, 7.4), 0.4);
      e.add(adam0);
      const adam = stand(figure({ scale: 1.05 }), polar(T1, -32, 4.6), 2.6);
      const eve = stand(figure({ scale: 0.98, long: true, hair: 0x3a2416 }), polar(T1, -47, 5.0), 2.3);
      for (const f of [adam, eve]) { f.visible = false; e.add(f); }

      e.beat("resolve0", (instant) => {
        adam0.visible = false;
        if (instant) { adam.visible = eve.visible = true; return; }
        e.glow.burst(adam0.position.x, adam0.position.y + 1.2, adam0.position.z, { count: 30, color: 0xffe9b0, speed: 3 });
        popIn(e, adam, 3.0); popIn(e, eve, 3.6);
        e.after(3.6, () => { e.sfx("open"); e.glow.burst(eve.position.x, eve.position.y + 1.2, eve.position.z, { count: 50, color: 0xffe9b0, speed: 4.5, life: 1.5 }); });
        const petals = e.soft.addEmitter(16, () => ({ // blossom on the air
          x: T1.x + R.range(-9, 9), y: T1.y + R.range(6, 9), z: T1.z + R.range(-9, 9),
          vx: R.range(-0.5, 0.5), vy: -0.9, vz: R.range(-0.3, 0.3), life: 7, size: 0.26, endSize: 0.26, color: R.pick([0xffd6e4, 0xffffff, 0xffe9b0]), alpha: 0.95,
        }));
        e.after(20, () => { petals.on = false; });
      });
    },
  },

  // 6 · THE TWO TREES ─ the tree of life to the west, the other to the east.
  6: {
    theme: { top: 0x5fae4c, side: 0x7a5a3a, stone: 0x8f9382 },
    atmos: "edenGold", music: "eden",
    build(e) {
      const [T0, T1, T2] = e.T, R = e.rand;
      carpet(e, T0, { flowers: 70 }); carpet(e, T1, { flowers: 70 }); carpet(e, T2, { flowers: 50 });
      grove(e, 0, 8, () => tree(R, { fruit: R.pick(FRUIT), leaf: 0x3f9a48 }));
      grove(e, 2, 4, () => tree(R, { fruit: R.pick(FRUIT), leaf: 0x3f9a48 }));

      const life = e.put(treeOfLife(), 1, -90, 5.0);
      const know = e.put(treeOfKnowledge(), 1, 90, 5.0);
      know.rotation.y = Math.PI; // its low branch reaches toward the path
      const lifeSign = makeLabel("The tree of life", SIGN);
      lifeSign.position.set(life.position.x + 1.6, T1.y + 3.2, life.position.z + 1.8);
      const knowSign = makeLabel("The tree of the knowledge\nof good and evil", SIGN);
      knowSign.position.set(know.position.x - 1.6, T1.y + 3.2, know.position.z + 1.8);
      e.add(lifeSign); e.add(knowSign);

      e.glow.addEmitter(12, () => { // light rises from the tree of life
        const a = R() * 6.28, d = R.range(0.5, 3.4);
        return { x: life.position.x + Math.cos(a) * d, y: T1.y + R.range(1, 8), z: life.position.z + Math.sin(a) * d, vy: 0.7, life: 3, size: 0.3, color: 0xffe9a6 };
      });
      e.add(stand(figure({ scale: 1.05 }), polar(T1, -128, 6.6), 0.9));
      e.add(stand(figure({ scale: 0.98, long: true, hair: 0x3a2416 }), polar(T1, -140, 7.3), 1.1));

      e.beat("resolve1", (instant) => {
        if (!instant) e.glow.burst(life.position.x, T1.y + 7, life.position.z, { count: 90, color: 0xfff0c0, speed: 8, life: 2.2, size: 0.5 });
      });
    },
  },

  // 7 · THE SERPENT'S QUESTION ─ the light turns uneasy; whispers circle the tree.
  7: {
    theme: { top: 0x5a9f4c, side: 0x6f5538, stone: 0x868a78 },
    atmos: "uneasy", music: "uneasy",
    build(e) {
      const [T0, T1, T2] = e.T, R = e.rand;
      carpet(e, T0, { flowers: 30 }); carpet(e, T1, { flowers: 25 }); carpet(e, T2, { flowers: 20 });
      const know = e.put(treeOfKnowledge(), 0, -58, 6.4);
      const spot = { x: know.position.x, z: know.position.z, r: 6 };
      grove(e, 0, 5, () => tree(R, { leaf: 0x3f8f45 }), { avoid: [spot] });
      grove(e, 1, 5, () => tree(R, { leaf: 0x3f8f45, fruit: R.pick(FRUIT) }));
      grove(e, 2, 3, () => tree(R, { leaf: 0x3f8f45 }));

      const snake = serpent();
      snake.group.position.copy(know.position).add(know.userData.limbTip).add(new THREE.Vector3(0, 0.25, 0));
      e.add(snake.group);
      e.tick((t) => snake.update(t));
      e.add(stand(figure({ scale: 0.98, long: true, hair: 0x3a2416 }), { x: know.position.x + 3.4, y: T0.y, z: know.position.z + 2.6 }, 0.9));

      e.glow.addEmitter(6, () => ({ // something is off in the air around the tree
        x: know.position.x + R.range(-5, 5), y: T0.y + R.range(1, 8), z: know.position.z + R.range(-5, 5),
        vy: 0.3, life: 3.5, size: 0.26, color: 0x8dffb5, alpha: 0.6,
      }));
      e.beat("reach0", (instant) => { if (!instant) e.sfx("whisper"); });
      e.beat("resolve0", (instant) => { e.music("tense"); e.atmos("brink", instant ? 0 : 5); });
    },
  },

  // 8 · THE CHOICE AT THE TREE ─ after the choice the garden goes cold.
  8: {
    theme: { top: 0x579a4a, side: 0x6a5136, stone: 0x868a78, movingStone: true },
    atmos: "brink", music: "tense",
    build(e) {
      const [T0, T1] = e.T, R = e.rand;
      carpet(e, T0, { flowers: 30 }); carpet(e, T1, { flowers: 20 });
      const know = e.put(treeOfKnowledge(), 0, -55, 5.8);
      const U = know.userData;
      grove(e, 0, 5, () => tree(R, { leaf: 0x3f8f45 }), { avoid: [{ x: know.position.x, z: know.position.z, r: 6.5 }] });
      grove(e, 1, 6, () => tree(R, { leaf: 0x3f8f45 }));

      const snake = serpent();
      snake.group.position.copy(know.position).add(U.limbTip).add(new THREE.Vector3(0, 0.25, 0));
      e.add(snake.group);
      const eve = stand(figure({ scale: 0.98, long: true, hair: 0x3a2416 }), { x: know.position.x + 2.9, y: T0.y, z: know.position.z + 1.9 }, 0.6);
      const adam = stand(figure({ scale: 1.05 }), { x: know.position.x + 1.4, y: T0.y, z: know.position.z + 4.2 }, 0.3);
      e.add(eve); e.add(adam);

      let fallen = false;
      e.tick((t) => {
        snake.update(t);
        if (!fallen) U.nearGlow.material.opacity = 0.55 + Math.sin(t * 3) * 0.25; // the fruit seems to beckon
      });
      const green = new THREE.Color(0x579a4a), grey = new THREE.Color(0x58654f);
      const tops = [T0.topMat, T1.topMat, e.pad.topMat];

      e.beat("resolve0", (instant) => {
        fallen = true;
        e.music("fallen");
        e.atmos("fallen", instant ? 0 : 6);
        const settle = () => {
          U.near.visible = false; U.nearGlow.visible = false; U.fruitMat.emissiveIntensity = 0.05;
          eve.userData.setGlow(0); adam.userData.setGlow(0);
          snake.group.visible = false;
          tops.forEach((m) => m.color.copy(grey));
        };
        if (instant) return settle();
        e.sfx("fall");
        e.tween(1.2, (k) => { U.near.scale.setScalar(Math.max(0.01, 0.27 * (1 - k))); U.nearGlow.material.opacity = 0.6 * (1 - k); }); // the fruit is taken
        e.tween(4.5, (k) => { // the light they wore goes out
          eve.userData.setGlow(1 - k); adam.userData.setGlow(1 - k);
          U.fruitMat.emissiveIntensity = 0.6 - 0.55 * k;
          tops.forEach((m) => m.color.copy(green).lerp(grey, k));
        }, { delay: 1.2, done: settle });
        e.tween(1.5, (k) => snake.group.scale.setScalar(Math.max(0.01, 1 - k)), { delay: 2.5 });
        const leaves = e.soft.addEmitter(28, () => ({ // leaves begin to fall
          x: T0.x + R.range(-13, 13), y: T0.y + R.range(7, 11), z: T0.z + R.range(-13, 13),
          vx: R.range(-0.7, 0.7), vy: -1.3, vz: R.range(-0.4, 0.4), life: 6.5, size: 0.3, endSize: 0.3, color: R.pick([0x8a6a3a, 0x6d7a45, 0x9a7a3a]), alpha: 0.95,
        }));
        e.after(16, () => { leaves.on = false; });
      });
    },
  },

  // 9 · CONSEQUENCES & PROMISE ─ dusk, hiding, thorns, the guarded gate, and a rising light.
  9: {
    theme: { top: 0x4f604d, side: 0x4a3f36, stone: 0x5d6270, stoneGlow: 0x4a5a8a },
    atmos: "night", music: "fallen",
    build(e) {
      const [T0, T1, T2] = e.T, R = e.rand;
      const dull = 0x356346, skins = 0x7a5a3c;
      carpet(e, T0, { grass: 90, flowers: 8, grassColor: 0x3f664a });
      carpet(e, T1, { grass: 40, flowers: 0, grassColor: 0x55604a });

      // the hiding place: a thicket on the west side
      const hide = polar(T0, -100, 7.4);
      for (let i = 0; i < 6; i++) {
        const a = i * 1.05 + 0.3, t = tree(R, { leaf: dull, h: R.range(3.6, 4.6) });
        t.rotation.y = R() * 6;
        e.place(t, { x: hide.x + Math.cos(a) * 2.4, y: T0.y, z: hide.z + Math.sin(a) * 2.4 });
      }
      grove(e, 0, 4, () => tree(R, { leaf: dull }), { sectors: [[84, 106], [138, 156], [-150, -128]], avoid: [{ ...hide, r: 5 }] });
      const hiding = [figure({ scale: 1.05 }), figure({ scale: 0.98, long: true, hair: 0x3a2416 })];
      hiding.forEach((f, i) => { f.userData.setGlow(0); f.userData.setRobe(0x55803f); stand(f, { x: hide.x - 0.5 + i * 0.9, y: T0.y, z: hide.z + 0.3 }, 1.6); f.scale.y = 0.8; e.add(f); });

      // the LORD God walking in the garden in the cool of the day: a warm light, and nothing more
      const presence = orb(0xfff4d0, 0.45, 10, 0.75);
      const lamp = new THREE.PointLight(0xffe2a8, 45, 24, 2);
      presence.add(lamp);
      e.add(presence);
      e.tick((t) => {
        const u = (Math.sin(t * 0.22) + 1) / 2;
        presence.position.set(T0.x + 3.4 + Math.sin(t * 0.5) * 1.2, T0.y + 2.5 + Math.sin(t * 0.9) * 0.2, T0.z + 7 - u * 12);
      });

      // thorns and thistles on the middle terrace, and the two in the garments God made
      for (const p of spots(e, 1, 12, { gap: 1.6, sectors: [[-160, -40], [80, 160]], d0: 0.3, d1: 0.9 })) e.add(stand(thorns(R), p, R() * 6));
      grove(e, 1, 3, () => tree(R, { leaf: 0x4a5a44, h: 3.4 }), { sectors: [[-150, -90]] });
      const clothed = [figure({ scale: 1.05 }), figure({ scale: 0.98, long: true, hair: 0x3a2416 })];
      clothed.forEach((f, i) => { f.userData.setGlow(0); f.userData.setRobe(skins); stand(f, polar(T1, -70 - i * 14, 5.2), 2.2); f.visible = false; e.add(f); });

      // the way out, guarded behind them
      const guards = [stand(cherub(), polar(T2, 140, 8.6), Math.PI), stand(cherub(), polar(T2, -140, 8.6), Math.PI)];
      const sword = stand(flamingSword(), polar(T2, 180, 5.6, 3.2));
      const exiles = [figure({ scale: 1.05 }), figure({ scale: 0.98, long: true, hair: 0x3a2416 })];
      exiles.forEach((f, i) => { f.userData.setGlow(0); f.userData.setRobe(skins); stand(f, polar(T2, -34 - i * 12, 5.4), 3.0); });
      const late = [...guards, sword, ...exiles];
      late.forEach((o) => { o.visible = false; e.add(o); });
      e.tick((t, dt) => {
        if (!sword.visible) return;
        sword.rotation.y = t * 2.4; sword.rotation.z = Math.sin(t * 1.3) * 0.6; // it turned every way
        if (Math.random() < dt * 30) e.glow.emit({ x: sword.position.x + R.range(-0.6, 0.6), y: sword.position.y + R.range(0.5, 3), z: sword.position.z + R.range(-0.6, 0.6), vy: 1.6, life: 0.7, size: 0.4, color: 0xff9a3a });
      });

      // the promise: a light rising beyond the garden
      const star = orb(0xfff3cf, 2.4, 46, 0.95);
      star.position.set(70, 8, -250);
      star.visible = false; e.add(star);

      e.beat("resolve0", (instant) => {
        hiding.forEach((f) => { f.visible = false; });
        if (instant) { clothed.forEach((f) => { f.visible = true; }); return; }
        clothed.forEach((f, i) => popIn(e, f, 3 + i * 0.4));
      });
      e.beat("resolve1", (instant) => {
        e.music("hope");
        e.atmos("promise", instant ? 0 : 5);
        star.visible = true;
        clothed.forEach((f) => { f.visible = false; });
        if (instant) { star.position.y = 74; late.forEach((o) => { o.visible = true; }); return; }
        e.sfx("promise");
        e.tween(10, (k) => { star.position.y = 8 + 66 * k; }, { ease: easeOut });
        late.forEach((o, i) => popIn(e, o, 3.7 + i * 0.25, 1));
      });
    },
  },
};
