// Third-person camera that orbits the player.
import { clamp, damp } from "./util.js";

export class CameraRig {
  constructor(camera, cfg) {
    this.cam = camera;
    this.cfg = cfg;
    this.yaw = 0;             // 0 looks north (toward -z)
    this.pitch = cfg.pitch;   // positive looks down
    this.dist = cfg.dist;
    this.distScale = 1;       // tall phone screens stand a little further back
    this.blockers = [];       // spheres the camera should not sit behind: { x, y, z, r }
    this.focusY = null;
    this.dir = { x: 0, y: 0, z: -1 };
  }

  /** Turn by a mouse or finger movement in pixels. */
  look(dx, dy, sens) {
    this.yaw -= dx * sens;
    this.pitch = clamp(this.pitch + dy * sens, this.cfg.minPitch, this.cfg.maxPitch);
  }

  reset(yaw) { this.yaw = yaw; this.pitch = this.cfg.pitch; this.focusY = null; this.dist = this.cfg.dist * this.distScale; }

  /** Follow the player's feet at (px, py, pz). */
  update(dt, px, py, pz) {
    const want = py + this.cfg.height;
    this.focusY = this.focusY == null ? want : damp(this.focusY, want, 10, dt);
    const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    const d = this.dir;
    d.x = -Math.sin(this.yaw) * cp; d.y = -sp; d.z = -Math.cos(this.yaw) * cp;
    // If a tree top sits between the player and the camera, come in closer.
    let reach = this.cfg.dist * this.distScale;
    for (const b of this.blockers) {
      const ox = px - b.x, oy = this.focusY - b.y, oz = pz - b.z;
      const c = ox * ox + oy * oy + oz * oz - b.r * b.r;
      if (c <= 0) continue;                              // the player is under it: nothing to gain
      const ou = -(ox * d.x + oy * d.y + oz * d.z);      // the ray runs backward along the view
      const disc = ou * ou - c;
      if (disc <= 0) continue;
      const t = -ou - Math.sqrt(disc);
      if (t > 0 && t - 0.3 < reach) reach = t - 0.3;
    }
    reach = Math.max(2.4, reach);
    this.dist = damp(this.dist, reach, reach < this.dist ? 16 : 3.5, dt);
    // Looking up brings the camera low. Keep it above the player's feet.
    const cy = Math.max(this.focusY - d.y * this.dist, py + 0.5);
    this.cam.position.set(px - d.x * this.dist, cy, pz - d.z * this.dist);
    this.cam.rotation.set(-this.pitch, this.yaw, 0, "YXZ");
    this.cam.updateMatrixWorld(); // so aiming works even before the next draw
  }

  /** Tall phone screens get a wider lens so you can still see to the sides. */
  setAspect(aspect) {
    const wantHorizontal = 68 * (Math.PI / 180);
    const v = 2 * Math.atan(Math.tan(wantHorizontal / 2) / aspect) * (180 / Math.PI);
    this.cam.fov = clamp(v, 52, 92);
    this.distScale = aspect < 0.8 ? 1.18 : 1;
    this.cam.aspect = aspect;
    this.cam.updateProjectionMatrix();
  }
}
