// Text in the 3D world: words are drawn on a small canvas and shown as a sprite
// that always faces the camera.
import * as THREE from "../lib/three.js";

const FONT = '"Atkinson Hyperlegible", system-ui, -apple-system, "Segoe UI", sans-serif';
const PX = 46; // font size on the canvas, in pixels

function wrap(ctx, text, maxWidth) {
  const lines = [];
  for (const para of String(text).split("\n")) {
    let line = "";
    for (const word of para.split(" ")) {
      const trial = line ? line + " " + word : word;
      if (line && ctx.measureText(trial).width > maxWidth) { lines.push(line); line = word; } else line = trial;
    }
    lines.push(line);
  }
  return lines;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function toSprite(canvas, worldPerPx, opts = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: opts.depthTest !== false, fog: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(canvas.width * worldPerPx, canvas.height * worldPerPx, 1);
  sprite.userData.own = true; // freed when the scene is unloaded
  sprite.renderOrder = 5;
  return sprite;
}

/**
 * A text label. `size` is the height of one line of text in world units.
 * Options: color, bg, border, maxWidth (in pixels of canvas text), weight.
 */
export function makeLabel(text, opts = {}) {
  const size = opts.size ?? 0.45;
  const weight = opts.weight ?? 700;
  const pad = opts.bg ? 22 : 8;
  const lineH = PX * 1.22;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  ctx.font = `${weight} ${PX}px ${FONT}`;
  const lines = wrap(ctx, text, opts.maxWidth ?? 420);
  const w = Math.ceil(Math.max(...lines.map((l) => ctx.measureText(l).width)) + pad * 2);
  const h = Math.ceil(lines.length * lineH + pad * 2 - PX * 0.12);
  canvas.width = w; canvas.height = h;
  ctx.font = `${weight} ${PX}px ${FONT}`;
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  if (opts.bg) {
    roundRect(ctx, 2, 2, w - 4, h - 4, 24);
    ctx.fillStyle = opts.bg; ctx.fill();
    if (opts.border) { ctx.lineWidth = 3; ctx.strokeStyle = opts.border; ctx.stroke(); }
  } else {
    ctx.shadowColor = "rgba(5,8,20,0.9)"; ctx.shadowBlur = 10;
  }
  ctx.fillStyle = opts.color ?? "#fff8e7";
  lines.forEach((l, i) => ctx.fillText(l, w / 2, pad + lineH * (i + 0.5) - PX * 0.06));
  return toSprite(canvas, size / PX, opts);
}

/** The sign above an answer platform: a big letter in a ring, with a few words under it. */
export function makeSign(letter, words, color) {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  const small = `700 34px ${FONT}`;
  ctx.font = small;
  const lines = wrap(ctx, words, 300);
  const w = 340, top = 150, lineH = 40;
  canvas.width = w; canvas.height = top + lines.length * lineH + 22;
  // letter disc
  ctx.beginPath(); ctx.arc(w / 2, 72, 62, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(11,16,36,0.88)"; ctx.fill();
  ctx.lineWidth = 8; ctx.strokeStyle = color; ctx.stroke();
  ctx.fillStyle = color; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.font = `700 78px ${FONT}`;
  ctx.fillText(letter, w / 2, 78);
  // words
  ctx.font = small;
  ctx.shadowColor = "rgba(5,8,20,0.95)"; ctx.shadowBlur = 9;
  ctx.fillStyle = "#fff8e7";
  lines.forEach((l, i) => ctx.fillText(l, w / 2, top + lineH * (i + 0.5)));
  return toSprite(canvas, 1 / 105);
}

let glowTex = null;
/** A soft round glow, used for halos, orbs and portals. */
export function glowTexture() {
  if (glowTex) return glowTex;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.25, "rgba(255,255,255,0.55)");
  g.addColorStop(0.6, "rgba(255,255,255,0.14)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  glowTex = new THREE.CanvasTexture(c);
  return glowTex;
}

export function makeGlow(color, size, opacity = 1) {
  const mat = new THREE.SpriteMaterial({
    map: glowTexture(), color, transparent: true, opacity,
    blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
  });
  mat.userData.own = true;
  const s = new THREE.Sprite(mat);
  s.scale.set(size, size, 1);
  return s;
}
