// A small particle system: one draw call, particles updated on the CPU.
// Two are used: a glowing one (light, sparks) and a soft one (mist, leaves).
import * as THREE from "../lib/three.js";

const VERT = /* glsl */ `
  attribute float aSize;
  attribute vec4 aColor;
  uniform float uScale;
  varying vec4 vColor;
  void main() {
    vColor = aColor;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * uScale / max(0.1, -mv.z);
    gl_Position = projectionMatrix * mv;
  }`;
const FRAG = /* glsl */ `
  varying vec4 vColor;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.05, d);
    gl_FragColor = vec4(vColor.rgb, vColor.a * a);
    #include <colorspace_fragment>
  }`;

const tmp = new THREE.Color();

export class Particles {
  constructor(scene, max, additive) {
    this.max = max; this.n = 0;
    this.p = new Float32Array(max * 3);  // position
    this.c = new Float32Array(max * 4);  // colour + alpha
    this.s = new Float32Array(max);      // size
    this.v = new Float32Array(max * 3);  // velocity
    this.life = new Float32Array(max); this.span = new Float32Array(max);
    this.s0 = new Float32Array(max); this.s1 = new Float32Array(max);
    this.a0 = new Float32Array(max); this.grav = new Float32Array(max); this.drag = new Float32Array(max);
    this.emitters = [];

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute("aColor", new THREE.BufferAttribute(this.c, 4).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute("aSize", new THREE.BufferAttribute(this.s, 1).setUsage(THREE.DynamicDrawUsage));
    this.mat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG,
      uniforms: { uScale: { value: 600 } },
      transparent: true, depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    this.points = new THREE.Points(geo, this.mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = 4;
    scene.add(this.points);
  }

  /** Keep particle sizes in world units when the window or lens changes. */
  setView(heightPx, fovDeg) { this.mat.uniforms.uScale.value = heightPx / (2 * Math.tan((fovDeg * Math.PI) / 360)); }

  /**
   * Add one particle.
   * o = { x, y, z, vx, vy, vz, life, size, endSize, color, alpha, gravity, drag }
   */
  emit(o) {
    if (this.n >= this.max) return;
    const i = this.n++;
    this.p[i * 3] = o.x; this.p[i * 3 + 1] = o.y; this.p[i * 3 + 2] = o.z;
    this.v[i * 3] = o.vx || 0; this.v[i * 3 + 1] = o.vy || 0; this.v[i * 3 + 2] = o.vz || 0;
    this.life[i] = this.span[i] = o.life || 1;
    this.s0[i] = o.size || 0.3; this.s1[i] = o.endSize ?? 0;
    this.a0[i] = o.alpha ?? 1; this.grav[i] = o.gravity || 0; this.drag[i] = o.drag || 0;
    tmp.set(o.color ?? 0xffffff);
    this.c[i * 4] = tmp.r; this.c[i * 4 + 1] = tmp.g; this.c[i * 4 + 2] = tmp.b; this.c[i * 4 + 3] = this.a0[i];
  }

  /** A puff of particles flying outward from a point. */
  burst(x, y, z, o = {}) {
    const n = o.count || 20, speed = o.speed || 4;
    for (let k = 0; k < n; k++) {
      const u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2, r = Math.sqrt(1 - u * u);
      const sp = speed * (0.35 + Math.random() * 0.65);
      this.emit({
        x, y, z, vx: r * Math.cos(th) * sp, vy: u * sp + (o.up || 0), vz: r * Math.sin(th) * sp,
        life: (o.life || 0.9) * (0.6 + Math.random() * 0.6), size: (o.size || 0.35) * (0.6 + Math.random() * 0.8),
        endSize: 0, color: o.color, alpha: o.alpha, gravity: o.gravity ?? 0, drag: o.drag ?? 1.5,
      });
    }
  }

  /** A steady source. `make()` returns the options for one new particle. */
  addEmitter(rate, make) {
    const e = { rate, make, acc: 0, on: true };
    this.emitters.push(e);
    return e;
  }

  update(dt) {
    for (const e of this.emitters) {
      if (!e.on) continue;
      e.acc += e.rate * dt;
      while (e.acc >= 1) { e.acc -= 1; this.emit(e.make()); }
    }
    const { p, v, c, s } = this;
    for (let i = 0; i < this.n; i++) {
      this.life[i] -= dt;
      if (this.life[i] <= 0) { this.swap(i, --this.n); i--; continue; }
      const k = 1 - this.life[i] / this.span[i];
      const dr = Math.max(0, 1 - this.drag[i] * dt);
      v[i * 3] *= dr; v[i * 3 + 1] = v[i * 3 + 1] * dr - this.grav[i] * dt; v[i * 3 + 2] *= dr;
      p[i * 3] += v[i * 3] * dt; p[i * 3 + 1] += v[i * 3 + 1] * dt; p[i * 3 + 2] += v[i * 3 + 2] * dt;
      s[i] = this.s0[i] + (this.s1[i] - this.s0[i]) * k;
      // fade in quickly, fade out slowly
      c[i * 4 + 3] = this.a0[i] * Math.min(1, k * 8) * Math.min(1, (1 - k) * 2.2);
    }
    const g = this.points.geometry;
    g.setDrawRange(0, this.n);
    g.attributes.position.needsUpdate = true;
    g.attributes.aColor.needsUpdate = true;
    g.attributes.aSize.needsUpdate = true;
  }

  swap(i, j) {
    if (i === j) return;
    for (const [arr, n] of [[this.p, 3], [this.v, 3], [this.c, 4]]) for (let k = 0; k < n; k++) arr[i * n + k] = arr[j * n + k];
    for (const arr of [this.s, this.life, this.span, this.s0, this.s1, this.a0, this.grav, this.drag]) arr[i] = arr[j];
  }

  /** Remove everything (when leaving a scene). */
  clear() { this.n = 0; this.emitters.length = 0; }
}
