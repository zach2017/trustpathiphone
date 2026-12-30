// ─────────────────────────────────────────────────────────────────────────────
// PROPS — everything you see is built here from a few simple shapes.
// No model files: trees are cylinders and blobs, animals are boxes.
//
// Geometries and materials are shared and reused. Pass { own: true } to
// mat() when a material will be animated (faded, recoloured) so that it
// does not change every other object that uses the same colour.
// ─────────────────────────────────────────────────────────────────────────────
import * as THREE from "../lib/three.js";
import { makeGlow } from "../engine/labels.js";

const geos = new Map();
const cached = (key, make) => { let g = geos.get(key); if (!g) geos.set(key, (g = make())); return g; };

/** Shared unit-sized geometries. Scale the mesh to size it. */
export const G = {
  box: () => cached("box", () => new THREE.BoxGeometry(1, 1, 1)),
  cyl: (seg = 8, top = 1, bottom = 1) => cached(`cyl${seg}_${top}_${bottom}`, () => new THREE.CylinderGeometry(top, bottom, 1, seg)),
  cone: (seg = 6) => cached("cone" + seg, () => new THREE.ConeGeometry(1, 1, seg)),
  ico: (detail = 0) => cached("ico" + detail, () => new THREE.IcosahedronGeometry(1, detail)),
  sphere: (w = 12, h = 8) => cached(`sph${w}_${h}`, () => new THREE.SphereGeometry(1, w, h)),
  disc: (seg = 28) => cached("disc" + seg, () => new THREE.CircleGeometry(1, seg).rotateX(-Math.PI / 2)),
  ring: (inner = 0.8, seg = 32) => cached(`ring${inner}_${seg}`, () => new THREE.RingGeometry(inner, 1, seg).rotateX(-Math.PI / 2)),
  torus: (tube = 0.08, seg = 32) => cached(`tor${tube}_${seg}`, () => new THREE.TorusGeometry(1, tube, 8, seg)),
  capsule: () => cached("capsule", () => new THREE.CapsuleGeometry(0.4, 0.9, 4, 10)),
  wing: () => cached("wing", () => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, -0.22, 0, 0, 0.22, 0.75, 0, 0.05], 3));
    g.computeVertexNormals();
    return g;
  }),
};

const mats = new Map();
/** Soft matte material with flat facets. */
export function mat(color, o) {
  if (o && o.own) {
    const { own, ...rest } = o;
    const m = new THREE.MeshLambertMaterial({ color, flatShading: true, ...rest });
    m.userData.own = true;
    return m;
  }
  const key = "L" + color + (o ? JSON.stringify(o) : "");
  let m = mats.get(key);
  if (!m) mats.set(key, (m = new THREE.MeshLambertMaterial({ color, flatShading: true, ...(o || {}) })));
  return m;
}
/** Unlit material, for things that glow. */
export function basic(color, o) {
  if (o && o.own) {
    const { own, ...rest } = o;
    const m = new THREE.MeshBasicMaterial({ color, ...rest });
    m.userData.own = true;
    return m;
  }
  const key = "B" + color + (o ? JSON.stringify(o) : "");
  let m = mats.get(key);
  if (!m) mats.set(key, (m = new THREE.MeshBasicMaterial({ color, ...(o || {}) })));
  return m;
}

/** A mesh, scaled and placed in one line. */
export function part(geo, material, sx = 1, sy = 1, sz = 1, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, material);
  m.scale.set(sx, sy, sz);
  m.position.set(x, y, z);
  return m;
}

const col = new THREE.Color();
/** A slightly lighter or darker version of a colour, as a hex number. */
export function shade(hex, dl, ds = 0) { return col.set(hex).offsetHSL(0, ds, dl).getHex(); }

// ── land ────────────────────────────────────────────────────────────────────

/** A floating island: flat top of radius `r`, with rock hanging underneath. */
export function island(r, topMat, sideMat, rand) {
  const g = new THREE.Group();
  const geo = new THREE.CylinderGeometry(r, r * 0.6, 3.4, 20, 1);
  const p = geo.attributes.position;
  // Rough up the underside only; the top stays flat and true. Vertices that
  // share a corner get the same nudge, so no cracks open between faces.
  const SEG = 20;
  const wide = Array.from({ length: SEG }, () => 0.82 + rand() * 0.3);
  const drop = Array.from({ length: SEG }, () => rand() * 0.9);
  for (let i = 0; i < p.count; i++) {
    if (p.getY(i) >= 0) continue;
    const a = (Math.atan2(p.getZ(i), p.getX(i)) + Math.PI * 2) % (Math.PI * 2);
    const s = Math.round(a / ((Math.PI * 2) / SEG)) % SEG;
    p.setX(i, p.getX(i) * wide[s]); p.setZ(i, p.getZ(i) * wide[s]); p.setY(i, p.getY(i) - drop[s]);
  }
  geo.computeVertexNormals();
  geo.userData.own = true;
  const body = new THREE.Mesh(geo, [sideMat, topMat, sideMat]);
  body.position.y = -1.7;
  g.add(body);
  for (let i = 0; i < 4; i++) { // hanging rocks
    const a = rand() * Math.PI * 2, d = rand() * r * 0.45, s = r * (0.16 + rand() * 0.14);
    const rock = part(G.cone(6), sideMat, s, s * 2.2, s, Math.cos(a) * d, -3.4 - s * 0.7, Math.sin(a) * d);
    rock.rotation.x = Math.PI;
    g.add(rock);
  }
  return g;
}

export function rock(rand, color = 0x8c919b) {
  const s = rand.range(0.5, 1.1);
  const m = part(G.ico(0), mat(color), s * rand.range(0.9, 1.4), s * rand.range(0.6, 0.9), s * rand.range(0.9, 1.3));
  m.rotation.set(rand() * 3, rand() * 3, 0);
  m.position.y = s * 0.3;
  return m;
}

// ── plants ──────────────────────────────────────────────────────────────────

/** A low-poly tree. Options: h, w, trunk, leaf, fruit (a colour, for fruit trees). */
export function tree(rand, o = {}) {
  const h = o.h ?? rand.range(3.4, 4.8), w = o.w ?? rand.range(1.3, 1.9);
  const leaf = o.leaf ?? 0x4c9a45;
  const g = new THREE.Group();
  g.add(part(G.cyl(6, 0.7, 1), mat(o.trunk ?? 0x7b5634), 0.3, h * 0.6, 0.3, 0, h * 0.3, 0));
  const blobs = [[0, h * 0.78, 0, 1], [w * 0.55, h * 0.62, w * 0.2, 0.68], [-w * 0.5, h * 0.66, -w * 0.25, 0.72], [0.1, h * 1.02, -0.1, 0.6]];
  blobs.forEach(([x, y, z, s], i) => {
    const b = part(G.ico(0), mat(shade(leaf, (i - 1.5) * 0.035)), w * s, w * s * 0.86, w * s, x, y, z);
    b.rotation.y = rand() * 6;
    g.add(b);
  });
  if (o.fruit) {
    for (let i = 0; i < 4; i++) {
      const a = rand() * Math.PI * 2, y = h * rand.range(0.55, 0.9);
      g.add(part(G.ico(0), mat(o.fruit), 0.15, 0.15, 0.15, Math.cos(a) * w * 0.82, y, Math.sin(a) * w * 0.82));
    }
  }
  g.userData.trunk = 0.4; g.userData.height = h;
  g.userData.canopy = { y: h * 0.8, r: w * 1.25 }; // the camera keeps out of this
  return g;
}

export function bush(rand, leaf = 0x4c9a45) {
  const g = new THREE.Group();
  const s = rand.range(0.5, 0.85);
  g.add(part(G.ico(0), mat(shade(leaf, -0.03)), s, s * 0.75, s, 0, s * 0.5, 0));
  g.add(part(G.ico(0), mat(shade(leaf, 0.03)), s * 0.7, s * 0.6, s * 0.7, s * 0.6, s * 0.4, s * 0.2));
  return g;
}

/** The tree of life: tall, pale gold, lit from within. */
export function treeOfLife() {
  const g = new THREE.Group();
  const bark = mat(0xf2e2b4, { emissive: 0x6b5526 });
  const leaf = [mat(0xfff5cf, { emissive: 0xffd978, emissiveIntensity: 0.45 }), mat(0xffeeb0, { emissive: 0xffc95a, emissiveIntensity: 0.4 })];
  g.add(part(G.cyl(7, 0.6, 1), bark, 0.75, 5.2, 0.75, 0, 2.6, 0));
  [[1.7, 4.6, 0.5, 0.9], [-1.6, 4.9, -0.4, -0.85], [0.3, 5.0, -1.6, 0.2]].forEach(([x, y, z, tilt]) => {
    const b = part(G.cyl(5, 0.6, 1), bark, 0.22, 3.0, 0.22, x * 0.5, y, z * 0.5);
    b.rotation.set(z ? -0.75 * Math.sign(z) : 0, 0, -tilt);
    g.add(b);
  });
  [[0, 7.6, 0, 2.7], [2.5, 6.6, 0.6, 1.9], [-2.4, 6.9, -0.5, 2.0], [0.4, 6.7, -2.4, 1.8], [-0.3, 6.5, 2.2, 1.7], [0.5, 9.3, 0, 1.6]].forEach(([x, y, z, s], i) => {
    g.add(part(G.ico(1), leaf[i % 2], s, s * 0.82, s, x, y, z));
  });
  for (let i = 0; i < 12; i++) {
    const a = i * 2.4, r = 2.2 + (i % 3) * 0.7, y = 5.6 + (i % 4) * 0.8;
    g.add(part(G.ico(0), basic(0xffffff), 0.16, 0.16, 0.16, Math.cos(a) * r, y, Math.sin(a) * r));
  }
  const halo = makeGlow(0xffdf8a, 17, 0.5); halo.position.y = 7.2; g.add(halo);
  g.userData.trunk = 0.8;
  g.userData.canopy = { y: 7.3, r: 4.2 };
  return g;
}

/** The tree of the knowledge of good and evil: beautiful, dark, heavy with red fruit. */
export function treeOfKnowledge() {
  const g = new THREE.Group();
  const bark = mat(0x4d3526);
  g.add(part(G.cyl(7, 0.6, 1), bark, 0.7, 4.8, 0.7, 0, 2.4, 0));
  const limb = part(G.cyl(5, 0.6, 1), bark, 0.2, 3.2, 0.2, 1.2, 3.6, 0.6); limb.rotation.z = -1.05; g.add(limb);
  [[0, 6.9, 0, 2.6], [2.3, 6.0, 0.5, 1.8], [-2.2, 6.2, -0.6, 1.9], [0.3, 6.1, -2.2, 1.7], [-0.4, 5.9, 2.1, 1.7], [0.2, 8.5, 0.1, 1.5]].forEach(([x, y, z, s], i) => {
    g.add(part(G.ico(1), mat(shade(0x2c6b3f, (i % 3 - 1) * 0.03)), s, s * 0.84, s, x, y, z));
  });
  const fruitMat = mat(0xdd2b3c, { own: true, emissive: 0x7a0f1a, emissiveIntensity: 0.6 });
  const fruit = [];
  for (let i = 0; i < 11; i++) {
    const a = i * 2.39, r = 2.3 + (i % 3) * 0.6, y = 4.9 + (i % 4) * 0.75;
    const f = part(G.ico(1), fruitMat, 0.2, 0.22, 0.2, Math.cos(a) * r, y, Math.sin(a) * r);
    fruit.push(f); g.add(f);
  }
  // one fruit hangs low on the near limb, within reach
  const near = part(G.ico(1), fruitMat, 0.26, 0.28, 0.26, 2.5, 3.5, 0.9);
  const glow = makeGlow(0xff5a4a, 2.6, 0.0); glow.position.copy(near.position);
  g.add(near, glow);
  g.userData = { trunk: 0.75, canopy: { y: 6.7, r: 4.0 }, fruitMat, fruit, near, nearGlow: glow, limbTip: new THREE.Vector3(2.2, 4.1, 0.9) };
  return g;
}

export function thorns(rand) {
  const g = new THREE.Group();
  const m = mat(0x3b3444);
  for (let i = 0; i < 6; i++) {
    const s = rand.range(0.5, 1.1);
    const c = part(G.cone(4), m, 0.09, s, 0.09, rand.range(-0.4, 0.4), s * 0.4, rand.range(-0.4, 0.4));
    c.rotation.set(rand.range(-0.7, 0.7), 0, rand.range(-0.7, 0.7));
    g.add(c);
  }
  return g;
}

/**
 * Many small things in one draw call (grass, flowers, pebbles).
 * `place(i)` returns { x, y, z, sx, sy, sz, color } for item i.
 */
export function scatterInstances(geo, count, place, material) {
  const m = new THREE.InstancedMesh(geo, material || mat(0xffffff), count);
  const o = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    const p = place(i);
    o.position.set(p.x, p.y, p.z);
    o.scale.set(p.sx, p.sy, p.sz);
    o.rotation.set(0, p.ry || 0, p.rz || 0);
    o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
    m.setColorAt(i, col.set(p.color));
  }
  m.instanceMatrix.needsUpdate = true;
  if (m.instanceColor) m.instanceColor.needsUpdate = true;
  m.userData.own = true;
  return m;
}

// ── sky things ──────────────────────────────────────────────────────────────

export function cloud(rand) {
  const g = new THREE.Group();
  const m = mat(0xffffff, { emissive: 0x8a8f9a });
  const n = 3 + Math.floor(rand() * 2);
  for (let i = 0; i < n; i++) {
    const s = rand.range(2.2, 4.2);
    g.add(part(G.ico(1), m, s, s * 0.5, s * 0.8, (i - n / 2) * 2.8, rand.range(-0.4, 0.4), rand.range(-1, 1)));
  }
  return g;
}

/** A dome of stars. Fade it with `.material.opacity`. */
export function starfield(rand, count = 420) {
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const a = rand() * Math.PI * 2, y = 0.08 + rand() * 0.92, r = Math.sqrt(1 - y * y);
    pos[i * 3] = Math.cos(a) * r * 330; pos[i * 3 + 1] = y * 330; pos[i * 3 + 2] = Math.sin(a) * r * 330;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.userData.own = true;
  const m = new THREE.PointsMaterial({ color: 0xffffff, size: 2.1, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false });
  m.userData.own = true;
  const pts = new THREE.Points(geo, m);
  pts.frustumCulled = false;
  return pts;
}

export function orb(color, size, glowSize, glowOpacity = 0.7) {
  const g = new THREE.Group();
  const m = basic(color, { own: true, transparent: true, fog: false });
  g.add(part(G.sphere(16, 12), m, size, size, size));
  const halo = makeGlow(color, glowSize, glowOpacity);
  g.add(halo);
  g.userData = { mat: m, halo };
  return g;
}

// ── creatures ───────────────────────────────────────────────────────────────

const ANIMALS = {
  sheep:    { len: 1.1, h: 0.7, w: 0.7, leg: 0.42, legW: 0.14, body: 0xf4f1e8, legs: 0x3d3638, head: 0x3d3638, headS: [0.34, 0.36, 0.42], neck: 0 },
  lion:     { len: 1.5, h: 0.7, w: 0.62, leg: 0.6, legW: 0.17, body: 0xdaa957, legs: 0xc99647, head: 0xdaa957, headS: [0.46, 0.46, 0.46], neck: 0.1, mane: 0x9a6a2e, tail: true },
  elephant: { len: 2.3, h: 1.5, w: 1.3, leg: 1.0, legW: 0.38, body: 0x929aa8, legs: 0x858d9b, head: 0x929aa8, headS: [0.9, 0.95, 0.85], neck: 0, trunk: true, ears: true },
  giraffe:  { len: 1.4, h: 0.8, w: 0.6, leg: 1.5, legW: 0.15, body: 0xe9c45c, legs: 0xd9b24c, head: 0xe9c45c, headS: [0.3, 0.3, 0.5], neck: 1.9 },
  deer:     { len: 1.2, h: 0.6, w: 0.45, leg: 0.8, legW: 0.11, body: 0xaa7650, legs: 0x94623f, head: 0xaa7650, headS: [0.28, 0.3, 0.42], neck: 0.5, antlers: true },
};
export const ANIMAL_KINDS = Object.keys(ANIMALS);

/** A blocky four-legged animal that faces -z. Returns { group, legs } so the legs can swing. */
export function animal(kind) {
  const S = ANIMALS[kind];
  const g = new THREE.Group();
  const bodyY = S.leg + S.h / 2;
  g.add(part(G.box(), mat(S.body), S.w, S.h, S.len, 0, bodyY, 0));
  const legs = [];
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const hip = new THREE.Group();
    hip.position.set(sx * (S.w / 2 - S.legW / 2), S.leg, sz * (S.len / 2 - S.legW));
    hip.add(part(G.box(), mat(S.legs), S.legW, S.leg, S.legW, 0, -S.leg / 2, 0));
    legs.push(hip); g.add(hip);
  }
  const front = -S.len / 2;
  let headY = bodyY + S.h * 0.25, headZ = front - S.headS[2] * 0.35;
  if (S.neck) {
    const neck = part(G.box(), mat(S.body), S.w * 0.42, S.neck, S.w * 0.42, 0, bodyY + S.h * 0.3 + S.neck / 2, front + 0.12);
    neck.rotation.x = -0.22; g.add(neck);
    headY = bodyY + S.h * 0.3 + S.neck; headZ = front - S.neck * 0.24;
  }
  g.add(part(G.box(), mat(S.head), ...S.headS, 0, headY, headZ));
  if (S.mane) g.add(part(G.box(), mat(S.mane), 0.78, 0.82, 0.4, 0, headY, headZ + 0.34));
  if (S.tail) { const t = part(G.box(), mat(S.mane), 0.08, 0.08, 0.7, 0, bodyY + 0.1, S.len / 2 + 0.3); t.rotation.x = 0.5; g.add(t); }
  if (S.trunk) g.add(part(G.box(), mat(S.legs), 0.26, 1.2, 0.26, 0, headY - 0.75, headZ - 0.42));
  if (S.ears) for (const s of [-1, 1]) g.add(part(G.box(), mat(S.legs), 0.1, 0.9, 0.7, s * 0.52, headY + 0.05, headZ + 0.25));
  if (S.antlers) for (const s of [-1, 1]) { const a = part(G.box(), mat(0xe9dcc0), 0.05, 0.5, 0.05, s * 0.12, headY + 0.38, headZ + 0.1); a.rotation.z = -s * 0.4; g.add(a); }
  return { group: g, legs, kind };
}

/** A small flock that circles overhead. Returns { group, update(t) }. */
export function birds(count, color = 0x2c3350) {
  const g = new THREE.Group();
  const m = basic(color, { side: THREE.DoubleSide });
  const list = [];
  for (let i = 0; i < count; i++) {
    const b = new THREE.Group();
    const l = new THREE.Mesh(G.wing(), m), r = new THREE.Mesh(G.wing(), m);
    r.scale.x = -1;
    b.add(l, r); g.add(b);
    list.push({ b, l, r, phase: i * 1.7, lane: 1 + (i % 3) * 0.22, lift: (i % 4) * 0.7 });
  }
  return {
    group: g,
    update(t, radius = 11, height = 9) {
      for (const o of list) {
        const a = t * 0.32 * (1.15 - o.lane * 0.1) + o.phase;
        o.b.position.set(Math.cos(a) * radius * o.lane, height + o.lift + Math.sin(t * 0.7 + o.phase) * 0.6, Math.sin(a) * radius * o.lane * 0.8);
        o.b.rotation.y = -a + Math.PI; // face along the circle
        const flap = Math.sin(t * 7 + o.phase) * 0.7;
        o.l.rotation.z = flap; o.r.rotation.z = -flap;
      }
    },
  };
}

/** Fish that leap in arcs out of a pond. Returns { group, update(t) }. */
export function fish(count, color = 0x9fd6ea) {
  const g = new THREE.Group();
  const list = [];
  for (let i = 0; i < count; i++) {
    const f = part(G.ico(0), mat(color), 0.16, 0.2, 0.5);
    g.add(f);
    list.push({ f, phase: i * 1.37, angle: i * 2.1, span: 1.6 + (i % 3) * 0.5 });
  }
  return {
    group: g,
    update(t, radius = 2.2) {
      for (const o of list) {
        const u = ((t * 0.45 + o.phase) % 2.6) / 0.9; // in the air while u is between 0 and 1
        o.f.visible = u < 1;
        if (!o.f.visible) continue;
        const c = Math.cos(o.angle), s = Math.sin(o.angle), d = (u - 0.5) * o.span;
        o.f.position.set(c * radius * 0.4 - s * d, Math.sin(u * Math.PI) * 1.5 - 0.1, s * radius * 0.4 + c * d);
        o.f.rotation.set((u - 0.5) * 2.2, -o.angle, 0);
      }
    },
  };
}

// ── people and other beings ─────────────────────────────────────────────────

/**
 * A simple human figure. In Eden the figures are clothed in light;
 * call setGlow(0) to take it away and setRobe(colour) to clothe them.
 */
export function figure(o = {}) {
  const g = new THREE.Group();
  const s = o.scale ?? 1;
  const robe = mat(0xfff3d2, { own: true, emissive: 0xffe2a0, emissiveIntensity: 0.55 });
  g.add(part(G.capsule(), robe, 0.72 * s, 0.9 * s, 0.72 * s, 0, 0.78 * s, 0));
  g.add(part(G.sphere(12, 10), mat(o.skin ?? 0xc98d63), 0.25 * s, 0.27 * s, 0.25 * s, 0, 1.72 * s, 0));
  const hair = part(G.sphere(10, 8), mat(o.hair ?? 0x2c1c14), 0.27 * s, o.long ? 0.34 * s : 0.2 * s, 0.27 * s, 0, (o.long ? 1.7 : 1.84) * s, 0.06 * s);
  g.add(hair);
  const halo = makeGlow(0xffe6a8, 4.2 * s, 0.55); halo.position.y = 1.0 * s; g.add(halo);
  g.userData = {
    robe, halo,
    setGlow(k) { robe.emissiveIntensity = 0.55 * k; halo.material.opacity = 0.55 * k; },
    setRobe(hex) { robe.color.set(hex); },
  };
  return g;
}

/** The serpent, coiled on a branch. Returns { group, update(t) }. */
export function serpent() {
  const g = new THREE.Group();
  const skin = mat(0x39b877, { emissive: 0x0f5a3a, emissiveIntensity: 0.7 });
  const belly = mat(0xe7c860, { emissive: 0x6b5416, emissiveIntensity: 0.5 });
  const segs = [];
  const n = 18;
  for (let i = 0; i < n; i++) {
    const r = 0.2 - (i / n) * 0.12;
    const s = part(G.ico(1), i % 2 ? skin : belly, r, r, r);
    segs.push(s); g.add(s);
  }
  const head = part(G.ico(1), skin, 0.26, 0.2, 0.34);
  for (const sx of [-1, 1]) head.add(part(G.ico(0), basic(0xffe14a), 0.12, 0.16, 0.1, sx * 0.55, 0.45, -0.55));
  g.add(head);
  const shine = makeGlow(0x7dffb0, 2.4, 0.25); g.add(shine);
  return {
    group: g,
    update(t) {
      for (let i = 0; i < n; i++) {
        const a = i * 0.62 + Math.sin(t * 1.4 + i * 0.5) * 0.14;
        segs[i].position.set(Math.cos(a) * 0.62, -i * 0.13 + Math.sin(t * 2 + i) * 0.02, Math.sin(a) * 0.62);
      }
      // the head lifts away from the branch and sways toward whoever is near
      head.position.set(0.95 + Math.sin(t * 0.9) * 0.18, 0.42 + Math.sin(t * 1.3) * 0.08, 0.75 + Math.cos(t * 0.9) * 0.14);
      head.rotation.y = -0.9 + Math.sin(t * 0.9) * 0.3;
      shine.position.copy(head.position);
    },
  };
}

/** One of the cherubim: a tall figure of light with swept wings. */
export function cherub() {
  const g = new THREE.Group();
  const light = mat(0xfff0c2, { emissive: 0xffc860, emissiveIntensity: 0.8 });
  g.add(part(G.cone(8), light, 0.9, 3.4, 0.9, 0, 1.7, 0));
  g.add(part(G.sphere(12, 10), light, 0.4, 0.42, 0.4, 0, 3.75, 0));
  for (const s of [-1, 1]) {
    const w = part(G.box(), light, 0.14, 3.1, 1.2, s * 1.15, 3.0, 0.25);
    w.rotation.z = -s * 0.55;
    g.add(w);
  }
  const halo = makeGlow(0xffd27a, 9, 0.55); halo.position.y = 2.6; g.add(halo);
  return g;
}

/** The flaming sword. Turn the returned group every frame. */
export function flamingSword() {
  const g = new THREE.Group();
  g.add(part(G.box(), basic(0xfff1b0), 0.14, 3.4, 0.42, 0, 1.9, 0));
  g.add(part(G.box(), basic(0xffa23a), 1.1, 0.14, 0.2, 0, 0.3, 0));
  const halo = makeGlow(0xff8a2a, 6.5, 0.75); halo.position.y = 1.9; g.add(halo);
  return g;
}
