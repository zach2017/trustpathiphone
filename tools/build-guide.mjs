#!/usr/bin/env node
// Puts every guide in docs/ into ONE web page: docs/guide.html
//
//   node tools/build-guide.mjs        (or: npm run guide)
//
// Why: a .md file opened on Windows shows up in Notepad full of # and * marks.
// guide.html opens in any browser with a click, works with no internet, prints
// well, and has a list of the guides down the side.
//
// The .md files stay the source. Edit those, then run this again.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Marked } from "marked";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const docs = path.join(root, "docs");
const pages = fs.readdirSync(docs).filter((f) => /^\d\d-.*\.md$/.test(f)).sort();
if (!pages.length) { console.error("No guides found in docs/."); process.exit(1); }

const idOf = (file) => "g" + file.slice(0, 2);
const slug = (text) => text.toLowerCase().replace(/<[^>]+>/g, "").replace(/&[a-z]+;/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function render(file) {
  const id = idOf(file);
  let title = "";
  const marked = new Marked({ gfm: true });
  marked.use({
    renderer: {
      // Headings get an id so they can be linked to. The guide's number keeps ids apart.
      heading({ tokens, depth }) {
        const inner = this.parser.parseInline(tokens);
        if (depth === 1) { title = inner.replace(/<[^>]+>/g, ""); return `<h1>${inner}</h1>\n`; }
        return `<h${depth} id="${id}-${slug(inner)}">${inner}</h${depth}>\n`;
      },
      // Links between guides become jumps inside the one page. Web links open in a new tab.
      link({ href, tokens }) {
        const inner = this.parser.parseInline(tokens);
        const local = /^(\d\d)-[\w-]+\.md$/.exec(href);
        if (local) return `<a href="#g${local[1]}">${inner}</a>`;
        if (/^https?:/.test(href)) return `<a href="${esc(href)}" target="_blank" rel="noopener">${inner}</a>`;
        return `<a href="${esc(href)}">${inner}</a>`;
      },
      // Wide tables can scroll sideways on a phone instead of squeezing.
      table(token) {
        const cell = (c, tag) => `<${tag}${c.align ? ` style="text-align:${c.align}"` : ""}>${this.parser.parseInline(c.tokens)}</${tag}>`;
        const head = `<tr>${token.header.map((c) => cell(c, "th")).join("")}</tr>`;
        const body = token.rows.map((r) => `<tr>${r.map((c) => cell(c, "td")).join("")}</tr>`).join("\n");
        return `<div class="table"><table><thead>${head}</thead><tbody>\n${body}\n</tbody></table></div>\n`;
      },
    },
  });
  let html = marked.parse(fs.readFileSync(path.join(docs, file), "utf8"));
  // The two kinds of example boxes get their own look and a label.
  html = html
    .replace(/<blockquote>\s*<p><strong>School example\.<\/strong>\s*/g, '<blockquote class="example school"><p><span class="tag">School example</span>')
    .replace(/<blockquote>\s*<p><strong>Store example\.<\/strong>\s*/g, '<blockquote class="example store"><p><span class="tag">Store example</span>')
    // "Next:" at the foot of each guide becomes a button-like line.
    .replace(/<p><strong>Next:<\/strong>([\s\S]*?)<\/p>\s*$/, '<p class="next"><strong>Next</strong>$1</p>\n');
  if (!title) throw new Error(file + " has no title line (a line starting with one #).");
  return { id, title, html };
}

const rendered = pages.map(render);
const nav = rendered.map((p) => `<li><a href="#${p.id}">${esc(p.title)}</a></li>`).join("\n        ");
const body = rendered.map((p) => `<section class="guide" id="${p.id}">\n${p.html}</section>`).join("\n\n");

// The app icon, drawn small. It appears twice (phone bar and side list), so each copy gets its own gradient names.
const mark = (n) => `<svg viewBox="0 0 1024 1024" aria-hidden="true"><defs><linearGradient id="sky${n}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a4690"/><stop offset="1" stop-color="#0a0e22"/></linearGradient><linearGradient id="stone${n}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff1c9"/><stop offset="1" stop-color="#a9b6da"/></linearGradient></defs><rect width="1024" height="1024" rx="229" fill="url(#sky${n})"/><circle cx="512" cy="296" r="170" fill="#ffe6a3" opacity=".22"/><circle cx="512" cy="296" r="96" fill="#fff8e7"/><ellipse cx="540" cy="474" rx="62" ry="20" fill="url(#stone${n})"/><ellipse cx="450" cy="572" rx="100" ry="31" fill="url(#stone${n})"/><ellipse cx="610" cy="698" rx="148" ry="45" fill="url(#stone${n})"/><ellipse cx="432" cy="856" rx="210" ry="63" fill="url(#stone${n})"/></svg>`;

const css = `
/* Night sky down the side, warm paper to read on: the same two colors as the game. */
@font-face { font-family: "Atkinson Hyperlegible"; font-weight: 400; font-display: swap; src: url("../public/fonts/atkinson-hyperlegible-latin-400-normal.woff2") format("woff2"); }
@font-face { font-family: "Atkinson Hyperlegible"; font-weight: 700; font-display: swap; src: url("../public/fonts/atkinson-hyperlegible-latin-700-normal.woff2") format("woff2"); }
@font-face { font-family: "IM Fell English"; font-weight: 400; font-display: swap; src: url("../public/fonts/im-fell-english-latin-400-normal.woff2") format("woff2"); }
:root { --paper: #fbf7ee; --ink: #1a2040; --soft: #586080; --rule: #e3dac6; --night: #10173a; --light: #ffe6a3; --word: #fff8e7; --link: #2b3fa0;
  --body: "Atkinson Hyperlegible", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; --display: "IM Fell English", "Iowan Old Style", Palatino, Georgia, serif; --mono: ui-monospace, "SF Mono", Consolas, "Liberation Mono", Menlo, monospace; }
* { box-sizing: border-box; }
html { scroll-behavior: smooth; scroll-padding-top: 16px; -webkit-text-size-adjust: 100%; }
@media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto; } }
body { margin: 0; background: var(--paper); color: var(--ink); font: 18px/1.65 var(--body); }
a { color: var(--link); text-underline-offset: 2px; overflow-wrap: anywhere; }
a:focus-visible, summary:focus-visible { outline: 3px solid #c58f12; outline-offset: 2px; border-radius: 4px; }

.side, .bar { background: var(--night); color: var(--word); }
.brand { display: flex; align-items: center; gap: 12px; }
.brand svg { width: 46px; height: 46px; flex: none; }
.brand b { display: block; font: 400 1.45rem/1.1 var(--display); }
.brand span { font-size: .8rem; color: #b9c2e4; }
.side .brand { padding: 20px 20px 6px; }
.side ol, .bar ol { list-style: none; margin: 0; padding: 10px 10px 22px; }
.side a, .bar ol a { display: block; padding: 7px 12px; border-radius: 8px; color: var(--word); text-decoration: none; font-size: .95rem; line-height: 1.3; border-left: 3px solid transparent; }
.side a:hover, .bar ol a:hover { background: rgba(255, 255, 255, .08); }
.side a.here, .bar ol a.here { color: var(--light); border-left-color: var(--light); background: rgba(255, 230, 163, .08); }
/* On a phone the list folds into a bar that stays at the top. The open list floats over the page, so nothing jumps. */
.bar { position: sticky; top: 0; z-index: 2; display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 8px 14px; }
.bar .brand svg { width: 34px; height: 34px; }
.bar .brand b { font-size: 1.15rem; }
.bar .brand span { display: none; }
.bar summary { list-style: none; cursor: pointer; padding: 8px 14px; border: 1px solid rgba(255, 230, 163, .5); border-radius: 999px; color: var(--light); font-size: .9rem; font-weight: 700; }
.bar summary::-webkit-details-marker { display: none; }
.bar ol { position: absolute; left: 0; right: 0; top: 100%; max-height: 70vh; overflow-y: auto; background: var(--night); box-shadow: 0 18px 30px rgba(8, 12, 30, .35); padding-top: 4px; }

main { padding: 8px 22px 80px; }
.guide { max-width: 46rem; margin: 0 auto; padding: 34px 0 26px; border-bottom: 1px solid var(--rule); }
.guide:last-child { border-bottom: 0; }
h1 { font: 400 2.5rem/1.1 var(--display); margin: 0 0 18px; text-wrap: balance; }
h2 { font: 700 1.4rem/1.25 var(--body); margin: 44px 0 10px; padding-top: 14px; border-top: 3px solid var(--light); text-wrap: balance; }
h3 { font: 700 1.1rem/1.3 var(--body); margin: 28px 0 6px; }
p, ul, ol { margin: 0 0 14px; }
li { margin-bottom: 5px; }
li > p { margin-bottom: 8px; }
strong { font-weight: 700; }

code { font: .88em var(--mono); background: #efe7d3; padding: 1px 5px; border-radius: 5px; overflow-wrap: anywhere; }
pre { background: var(--night); color: var(--word); padding: 14px 16px; border-radius: 12px; overflow-x: auto; margin: 0 0 16px; font: .84rem/1.55 var(--mono); }
pre code { background: none; padding: 0; font: inherit; color: inherit; overflow-wrap: normal; }

.example { margin: 18px 0; padding: 14px 18px 4px; border-radius: 12px; border-left: 6px solid; }
.example .tag { display: block; font-size: .74rem; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; margin-bottom: 2px; }
.school { background: #edf0fb; border-color: #4a5fc1; } .school .tag { color: #35469c; }
.store { background: #eaf5ee; border-color: #2f8f5b; } .store .tag { color: #1f6a41; }
blockquote:not(.example) { margin: 18px 0; padding: 2px 18px; border-left: 4px solid var(--rule); color: var(--soft); }

.table { overflow-x: auto; margin: 0 0 18px; border: 1px solid var(--rule); border-radius: 12px; background: #fffdf8; }
table { border-collapse: collapse; width: 100%; font-size: .93rem; line-height: 1.45; }
th, td { text-align: left; vertical-align: top; padding: 9px 12px; border-bottom: 1px solid var(--rule); }
th { background: #f3ecdb; font-weight: 700; }
tr:last-child td { border-bottom: 0; }
td code, th code { white-space: nowrap; overflow-wrap: normal; }

.next { margin-top: 34px; padding: 12px 16px; background: #fffdf8; border: 1px solid var(--rule); border-radius: 12px; }
.next strong { display: inline-block; margin-right: 6px; font-size: .74rem; letter-spacing: .12em; text-transform: uppercase; color: var(--soft); }
footer { max-width: 46rem; margin: 26px auto 0; font-size: .82rem; color: var(--soft); }

@media (min-width: 900px) {
  body { display: grid; grid-template-columns: 290px minmax(0, 1fr); }
  .bar { display: none; }
  .side { position: sticky; top: 0; height: 100vh; overflow-y: auto; }
  main { padding: 0 44px 100px; }
}
@media (max-width: 899px) {
  .side { display: none; }
  body { font-size: 17px; }
  h1 { font-size: 2rem; }
  .guide { padding-top: 26px; }
  html { scroll-padding-top: 70px; }
}
/* The word list has three columns. On a narrow screen each word becomes a small card, so nothing hides off to the side. */
@media (max-width: 640px) {
  #g10 thead { display: none; }
  #g10 table, #g10 tbody, #g10 tr, #g10 td { display: block; }
  #g10 tr { padding: 10px 14px; border-bottom: 1px solid var(--rule); }
  #g10 tr:last-child { border-bottom: 0; }
  #g10 td { padding: 0; border: 0; }
  #g10 td:nth-child(3) { margin-top: 3px; color: #35469c; }
  #g10 td:nth-child(3)::before { content: "Think of it as: "; font-weight: 700; }
}
@media print {
  body { display: block; font-size: 11.5pt; background: #fff; }
  .side, .bar, .next { display: none; }
  main { padding: 0; }
  .guide { max-width: none; border: 0; page-break-before: always; padding: 0; }
  .guide:first-child { page-break-before: auto; }
  pre { background: #f2f2f2; color: #000; border: 1px solid #ccc; white-space: pre-wrap; }
  a { color: inherit; text-decoration: none; }
  h2 { break-after: avoid; } pre, .example, tr { break-inside: avoid; }
}
`;

// A few lines of script: mark the guide you are reading, and close the phone's list after a tap.
const js = `
const links = [...document.querySelectorAll(".side ol a, .bar ol a")];
const menu = document.querySelector(".bar details");
links.forEach((a) => a.addEventListener("click", () => { menu.open = false; }));
document.addEventListener("click", (e) => { if (menu.open && !menu.contains(e.target)) menu.open = false; });
if ("IntersectionObserver" in window) {
  const seen = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) links.forEach((a) => a.classList.toggle("here", a.getAttribute("href") === "#" + e.target.id));
  }, { rootMargin: "-20% 0px -70% 0px" });
  document.querySelectorAll(".guide").forEach((s) => seen.observe(s));
}
// A link that points into the page (guide.html#g05) lands in the right place once the fonts have settled.
const settle = () => { if (location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: "instant" }); };
if (document.fonts?.ready) document.fonts.ready.then(settle);
addEventListener("load", settle);
`;

const page = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>The Trust Path: iPhone app guides</title>
<!-- Made by tools/build-guide.mjs from the .md files in this folder. Edit those, not this. -->
<style>${css}</style>
</head>
<body>
<header class="bar">
  <div class="brand">${mark(1)}<div><b>The Trust Path</b><span>Guides for the iPhone app</span></div></div>
  <details>
    <summary>Guides</summary>
    <ol>
        ${nav}
    </ol>
  </details>
</header>
<nav class="side" aria-label="The guides">
  <div class="brand">${mark(2)}<div><b>The Trust Path</b><span>Guides for the iPhone app</span></div></div>
  <ol>
        ${nav}
  </ol>
</nav>
<main>
${body}
<footer>These guides are also in this folder as separate .md files. This page was put together from them by <code>tools/build-guide.mjs</code>.</footer>
</main>
<script>${js}</script>
</body>
</html>
`;

fs.writeFileSync(path.join(docs, "guide.html"), page);
console.log(`docs/guide.html: ${rendered.length} guides, ${(Buffer.byteLength(page) / 1024).toFixed(0)} KB`);
for (const p of rendered) console.log("  " + p.title);
