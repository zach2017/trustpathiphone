#!/usr/bin/env node
// Makes a copy of ./public in ./dist-hosted for places that prefer libraries
// and fonts from the web instead of files shipped with the page (for example
// a page published as a Claude artifact).
//
//   node tools/make-hosted.mjs
//
// What changes in the copy:
//   • Three.js is loaded from a CDN instead of ./vendor.
//   • The fonts are loaded from Google Fonts instead of ./fonts.
//   • ./vendor, ./fonts and ./icons are left out.
// Everything else is copied as it is: there is no bundling or minifying.
// The iPhone app and the Node server do NOT use this copy. They use ./public.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = path.join(root, "public"), out = path.join(root, "dist-hosted");
const CDN = "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js";
const WEB_FONTS = [
  '<link rel="preconnect" href="https://fonts.googleapis.com">',
  '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>',
  '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:wght@400;700&family=IM+Fell+English:ital@0;1&family=IM+Fell+English+SC&display=swap">',
].join("\n");
const LEFT_OUT = ["vendor", "fonts", "icons", path.join("css", "fonts.css")].map((p) => path.join(src, p));

fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(src, out, { recursive: true, filter: (p) => !LEFT_OUT.some((skip) => p === skip || p.startsWith(skip + path.sep)) });

fs.writeFileSync(
  path.join(out, "js/lib/three.js"),
  `// Three.js r170, pinned, loaded from a CDN. Every other module imports Three.js from this file.\nexport * from "${CDN}";\n`,
);

// Swap the block of local files in index.html for the web fonts.
const indexPath = path.join(out, "index.html");
const html = fs.readFileSync(indexPath, "utf8");
const block = /<!-- local:start[\s\S]*?<!-- local:end -->/;
if (!block.test(html)) { console.error("index.html has no local:start … local:end block to swap."); process.exit(1); }
fs.writeFileSync(indexPath, html.replace(block, WEB_FONTS));

const files = [];
(function walk(dir) { for (const f of fs.readdirSync(dir, { withFileTypes: true })) f.isDirectory() ? walk(path.join(dir, f.name)) : files.push(path.relative(out, path.join(dir, f.name))); })(out);
console.log(`dist-hosted: ${files.length} files`);
for (const f of files.sort()) console.log("  " + f);
