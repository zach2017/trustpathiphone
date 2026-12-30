#!/usr/bin/env node
// Turns the two drawings in ios-resources/ into the PNG pictures an iPhone app needs.
// The PNGs are already in the project, so you only need this after you change a drawing.
//
//   npm install --no-save sharp        (the picture tool; needed only for this script)
//   node tools/make-icons.mjs
//
// What it makes:
//   ios-resources/icon-1024.png          the app icon (1024 x 1024, no see-through parts)
//   ios-resources/splash-2732.png        the opening picture (2732 x 2732)
//   public/icons/apple-touch-icon.png    the icon Safari uses for "Add to Home Screen"
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
let sharp;
try { sharp = createRequire(import.meta.url)("sharp"); }
catch { console.error("This script needs the picture tool 'sharp'. Run:  npm install --no-save sharp"); process.exit(1); }

const jobs = [
  ["ios-resources/icon.svg", "ios-resources/icon-1024.png", 1024],
  ["ios-resources/splash.svg", "ios-resources/splash-2732.png", 2732],
  ["ios-resources/icon.svg", "public/icons/apple-touch-icon.png", 180],
];
for (const [from, to, size] of jobs) {
  const out = path.join(root, to);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  // flatten + removeAlpha: Apple refuses app icons that have any transparency.
  await sharp(path.join(root, from), { density: 72 * (size / 1024) * (from.includes("splash") ? 1024 / 2732 : 1) })
    .resize(size, size)
    .flatten({ background: "#0b1024" })
    .removeAlpha()
    .png({ compressionLevel: 9 })
    .toFile(out);
  const meta = await sharp(out).metadata();
  console.log(`  ${to}  ${meta.width} x ${meta.height}, ${meta.hasAlpha ? "HAS transparency (bad)" : "no transparency"}`);
}
