// A glowing ring that carries the player to another cell of the grid.
import * as THREE from "../lib/three.js";
import { makeLabel, makeGlow, glowTexture } from "../engine/labels.js";
import { G, basic, mat, part } from "./props.js";
import { damp } from "../engine/util.js";

export class Portal {
  /** opts = { pos, label, color, open, target } */
  constructor(root, opts) {
    this.pos = opts.pos;
    this.target = opts.target;
    this.open = !!opts.open;
    this.k = this.open ? 1 : 0; // 0 closed … 1 open, smoothed
    const color = opts.color ?? 0xffe6a3;
    const g = (this.group = new THREE.Group());
    g.position.set(opts.pos.x, opts.pos.y, opts.pos.z);
    g.rotation.y = opts.turn || 0;
    g.scale.setScalar(opts.scale || 1);
    this.strength = opts.strength ?? 1; // how brightly it shines when open

    this.ringMat = basic(color, { own: true });
    this.ring = part(G.torus(0.09, 40), this.ringMat, 1.7, 1.7, 1.7, 0, 2.0, 0);
    this.swirlMat = new THREE.MeshBasicMaterial({ map: glowTexture(), color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    this.swirlMat.userData.own = true;
    this.swirl = new THREE.Mesh(new THREE.CircleGeometry(1.75, 28), this.swirlMat);
    this.swirl.geometry.userData.own = true;
    this.swirl.position.y = 2.0;
    this.halo = makeGlow(color, 9, 0);
    this.halo.position.y = 2.0;
    const stone = mat(0x545c74);
    g.add(this.ring, this.swirl, this.halo);
    for (const s of [-1, 1]) g.add(part(G.cyl(6, 0.8, 1), stone, 0.34, 0.7, 0.34, s * 1.75, 0.35, 0));

    this.label = makeLabel(opts.label, { size: 0.42, bg: "rgba(11,16,36,0.8)", color: "#fff3c4", maxWidth: 520 });
    this.label.position.y = 4.5;
    this.lockLabel = makeLabel("Answer to open the way", { size: 0.34, bg: "rgba(11,16,36,0.72)", color: "#aab6d6", maxWidth: 520 });
    this.lockLabel.position.y = 4.5;
    g.add(this.label, this.lockLabel);
    root.add(g);
    this.apply();
  }

  setOpen(v) { this.open = v; }

  apply() {
    const k = this.k;
    this.ringMat.color.setRGB(0.25 + 0.75 * k, 0.27 + 0.63 * k, 0.36 + 0.28 * k);
    this.swirlMat.opacity = 0.75 * k * this.strength;
    this.halo.material.opacity = 0.55 * k * this.strength;
    this.label.visible = k > 0.5;
    this.lockLabel.visible = k <= 0.5;
  }

  update(dt, t) {
    this.k = damp(this.k, this.open ? 1 : 0, 3, dt);
    this.apply();
    this.swirl.rotation.z = t * 0.9;
    this.ring.rotation.z = -t * 0.25;
    const pulse = 1 + Math.sin(t * 2.2) * 0.04 * this.k;
    this.swirl.scale.setScalar(pulse);
  }

  /** Is a player at (x, y, z) stepping through an open portal? */
  touches(x, y, z) {
    if (!this.open || this.k < 0.6) return false;
    const dx = x - this.pos.x, dz = z - this.pos.z;
    return dx * dx + dz * dz < 1.5 * 1.5 && Math.abs(y - this.pos.y) < 3;
  }
}
