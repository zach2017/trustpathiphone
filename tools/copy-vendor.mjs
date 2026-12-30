#!/usr/bin/env node
// Copies the three things the game borrows from other people into ./public,
// so the game runs with no internet (which is what an iPhone app needs):
//
//   Three.js            → public/vendor/three.module.min.js
//   Socket.io client    → public/vendor/socket.io.min.js
//   Fonts (latin only)  → public/fonts/*.woff2
//
// The copies are already in the project. Run this only after you change a
// version number in package.json and run `npm install`:
//
//   node tools/copy-vendor.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const mod = (...p) => path.join(root, "node_modules", ...p);
const pub = (...p) => path.join(root, "public", ...p);

const COPIES = [
  // [from, to]
  [mod("three/build/three.module.min.js"), pub("vendor/three.module.min.js")],
  [mod("three/LICENSE"), pub("vendor/three.LICENSE.txt")],
  [mod("socket.io/client-dist/socket.io.min.js"), pub("vendor/socket.io.min.js")],
  [mod("socket.io/LICENSE"), pub("vendor/socket.io.LICENSE.txt")],
  ...["400-normal", "700-normal"].map((v) => [
    mod(`@fontsource/atkinson-hyperlegible/files/atkinson-hyperlegible-latin-${v}.woff2`),
    pub(`fonts/atkinson-hyperlegible-latin-${v}.woff2`),
  ]),
  [mod("@fontsource/atkinson-hyperlegible/LICENSE"), pub("fonts/atkinson-hyperlegible.LICENSE.txt")],
  ...["400-normal", "400-italic"].map((v) => [
    mod(`@fontsource/im-fell-english/files/im-fell-english-latin-${v}.woff2`),
    pub(`fonts/im-fell-english-latin-${v}.woff2`),
  ]),
  [mod("@fontsource/im-fell-english/LICENSE"), pub("fonts/im-fell-english.LICENSE.txt")],
  [mod("@fontsource/im-fell-english-sc/files/im-fell-english-sc-latin-400-normal.woff2"), pub("fonts/im-fell-english-sc-latin-400-normal.woff2")],
  [mod("@fontsource/im-fell-english-sc/LICENSE"), pub("fonts/im-fell-english-sc.LICENSE.txt")],
];

let missing = 0;
for (const [from, to] of COPIES) {
  if (!fs.existsSync(from)) { console.error("Missing: " + path.relative(root, from) + "  (run npm install first)"); missing++; continue; }
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
  console.log("  " + path.relative(root, to).split(path.sep).join("/"));
}
if (missing) process.exit(1);
console.log(`Copied ${COPIES.length} files into public/.`);
