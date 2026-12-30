#!/usr/bin/env node
// Checks the iPhone-app helper and the files around it. Runs on any computer:
//
//   node tools/test-app-tools.mjs        (also part of: npm test)
//
// It cannot build an iPhone app (only a Mac with Xcode can). What it can do is
// catch the mistakes that are easy to make and hard to spot: a shortcut script
// that names a command that does not exist, a guide that points at a file that
// is not there, an icon with see-through corners, a bad address rule.
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { root } from "./app/talk.mjs";
import { validAppId, parseSimulators, pickSimulator, appConfig, pictureProblem, SAMPLE_ID } from "./app/ios.mjs";
import { checkCard, filesToSend } from "./app/remote.mjs";
import { pack } from "./app/tar.mjs";
import { COMMAND_NAMES } from "./app.mjs";
import { normalizeServer, isLocalHost } from "../public/js/net/address.js";

let count = 0;
const test = (name, fn) => { fn(); count++; console.log("  ok  " + name); };
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const exists = (p) => fs.existsSync(path.join(root, p));

// ── the game server address typed into the app ──────────────────────────────
test("server addresses are tidied the way the guide says", () => {
  const url = (t) => normalizeServer(t).url;
  assert.equal(url("192.168.1.20:3000"), "http://192.168.1.20:3000");
  assert.equal(url("192.168.1.20"), "http://192.168.1.20:3000");            // forgot the port
  assert.equal(url("  http://192.168.1.20:3000/ "), "http://192.168.1.20:3000");
  assert.equal(url("http://192.168.1.20"), "http://192.168.1.20");           // typed in full: respected
  assert.equal(url("kitchen-pc.local:4000"), "http://kitchen-pc.local:4000");
  assert.equal(url("kitchen-pc"), "http://kitchen-pc:3000");
  assert.equal(url("localhost"), "http://localhost:3000");
  assert.equal(url("my-game.example.com"), "https://my-game.example.com");
  assert.equal(url("https://my-game.example.com/play?room=EDEN"), "https://my-game.example.com");
  assert.equal(url("HTTP://Game.Example.com:8080"), "http://game.example.com:8080");
  for (const bad of ["", "   ", "ftp://x.example", "http://", "exa mple"]) {
    const r = normalizeServer(bad);
    if (bad === "exa mple") { assert.equal(r.url, "http://example:3000"); continue; } // spaces are just removed
    assert.equal(r.ok, false, `"${bad}" should be refused`);
    assert.ok(r.error.length > 10);
  }
  assert.equal(isLocalHost("10.0.0.7"), true);
  assert.equal(isLocalHost("example.com"), false);
});

// ── app IDs ──────────────────────────────────────────────────────────────────
test("app IDs: letters, numbers and dots only", () => {
  for (const good of ["com.sam.trustpath", "org.school7.game", "a.b"]) assert.ok(validAppId(good), good);
  for (const bad of ["trustpath", "com..game", "com.my-name.game", "com.my_name.game", "1com.x.y", "com.x.2y", "com.x y.z", ""]) assert.ok(!validAppId(bad), bad);
  assert.equal(appConfig().webDir, "public");
  assert.ok(validAppId(appConfig().appId));
  assert.ok(typeof SAMPLE_ID === "string");
});

// ── choosing a pretend iPhone ────────────────────────────────────────────────
test("the newest plain iPhone is chosen from Xcode's list", () => {
  const json = JSON.stringify({ devices: {
    "com.apple.CoreSimulator.SimRuntime.iOS-26-2": [{ name: "iPhone 17", udid: "OLD-17", state: "Shutdown", isAvailable: true }],
    "com.apple.CoreSimulator.SimRuntime.iOS-27-1": [
      { name: "iPhone 17 Pro Max", udid: "PM", state: "Shutdown", isAvailable: true },
      { name: "iPhone 16e", udid: "E", state: "Shutdown", isAvailable: true },
      { name: "iPhone 17", udid: "NEW-17", state: "Shutdown", isAvailable: true },
      { name: "iPhone 17 Pro", udid: "PRO", state: "Shutdown", isAvailable: true },
      { name: "iPad Pro 13-inch (M5)", udid: "PAD", state: "Shutdown", isAvailable: true },
      { name: "iPhone 15", udid: "GONE", state: "Shutdown", isAvailable: false },
    ],
    "com.apple.CoreSimulator.SimRuntime.watchOS-27-0": [{ name: "Apple Watch", udid: "W", state: "Shutdown", isAvailable: true }],
  } });
  const { list } = parseSimulators(json);
  assert.deepEqual(list.map((d) => d.udid), ["NEW-17", "PRO", "PM", "E", "OLD-17"]);
  assert.equal(pickSimulator(list).udid, "NEW-17");
  assert.equal(pickSimulator(list, "iphone 17 pro").udid, "PRO");
  assert.equal(pickSimulator(list, "old-17").udid, "OLD-17");
  assert.throws(() => pickSimulator(list, "iPhone 3G"));
  const running = parseSimulators(json.replace('"udid":"E","state":"Shutdown"', '"udid":"E","state":"Booted"')).list;
  assert.equal(pickSimulator(running).udid, "E", "a pretend iPhone that is already running is reused");
  assert.equal(parseSimulators("not json").list.length, 0);
});

// ── the remote Mac's address card ────────────────────────────────────────────
test("remote-mac.json: plain values pass, tricky ones are refused", () => {
  assert.deepEqual(checkCard({ host: "192.168.1.50", user: "sam" }), { host: "192.168.1.50", user: "sam", folder: "trust-path", port: 22 });
  assert.equal(checkCard({ host: "mac-mini.local", user: "sam_r", folder: "code/trust-path", port: 2222 }).port, 2222);
  const bad = [
    null, {}, { host: "-oProxyCommand=x", user: "sam" }, { host: "a b", user: "sam" }, { host: "x;y", user: "sam" },
    { host: "h", user: "-l" }, { host: "h", user: "sam root" }, { host: "h", user: "sam", port: 0 }, { host: "h", user: "sam", port: "x" },
    ...["/etc", "..", "a/../b", ".", "my folder", "a//b", "-rf", "x'y", "$HOME"].map((folder) => ({ host: "h", user: "sam", folder })),
  ];
  for (const card of bad) assert.throws(() => checkCard(card), undefined, JSON.stringify(card));
});

// ── packing the project for the trip ─────────────────────────────────────────
/** A tiny, separate reader for the tar layout, so the packer is checked against something other than itself. */
function unpack(buf) {
  const out = [];
  for (let at = 0; at + 512 <= buf.length;) {
    const head = buf.subarray(at, at + 512);
    if (head.every((b) => b === 0)) break;
    const text = (from, len) => head.subarray(from, from + len).toString("utf8").replace(/\0.*$/, "");
    const stored = parseInt(text(148, 8).trim(), 8);
    let sum = 0;
    for (let i = 0; i < 512; i++) sum += i >= 148 && i < 156 ? 32 : head[i];
    assert.equal(sum, stored, "label checksum");
    assert.equal(text(257, 6), "ustar");
    const size = parseInt(text(124, 12), 8);
    const name = (text(345, 155) ? text(345, 155) + "/" : "") + text(0, 100);
    out.push({ name, dir: text(156, 1) === "5", mode: parseInt(text(100, 8), 8), data: buf.subarray(at + 512, at + 512 + size) });
    at += 512 + Math.ceil(size / 512) * 512;
  }
  return out;
}

test("the tar bundle unpacks to exactly the same files", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "tp-tar-"));
  try {
    const long = "deep/" + "a-rather-long-folder-name/".repeat(4) + "file-with-a-long-name-to-cross-the-hundred-letter-line.txt";
    assert.ok(long.length > 100);
    const files = {
      "hello.txt": Buffer.from("hello\n"),
      "empty.txt": Buffer.alloc(0),
      "exactly-512.bin": Buffer.alloc(512, 7),
      "pictures/dots.bin": Buffer.from(Array.from({ length: 1500 }, (_, i) => i % 256)),
      "scripts/mac/go.sh": Buffer.from("#!/bin/sh\necho hi\n"),
      "name with space.txt": Buffer.from("x"),
      [long]: Buffer.from("far away"),
    };
    for (const [name, data] of Object.entries(files)) {
      fs.mkdirSync(path.dirname(path.join(dir, name)), { recursive: true });
      fs.writeFileSync(path.join(dir, name), data);
    }
    const box = pack(dir, Object.keys(files));
    assert.equal(box.length % 512, 0);
    const got = unpack(box);
    for (const [name, data] of Object.entries(files)) {
      const entry = got.find((e) => e.name === name);
      assert.ok(entry, "missing from the bundle: " + name);
      assert.ok(entry.data.equals(data), "changed in the bundle: " + name);
      assert.equal(entry.mode, name.endsWith(".sh") ? 0o755 : 0o644);
    }
    assert.ok(got.some((e) => e.dir && e.name === "scripts/mac/"), "folders are listed before their files");
    assert.ok(got.findIndex((e) => e.name === "scripts/") < got.findIndex((e) => e.name === "scripts/mac/go.sh"));

    // If this computer has a tar program (Macs, Linux, Windows 10 and 11 all do), let it unpack the bundle too.
    const probe = spawnSync("tar", ["--version"], { encoding: "utf8" });
    if (!probe.error && probe.status === 0) {
      const dest = fs.mkdtempSync(path.join(os.tmpdir(), "tp-untar-"));
      const r = spawnSync("tar", ["-xf", "-", "-C", dest], { input: box });
      assert.equal(r.status, 0, "the system tar could not read the bundle: " + r.stderr);
      for (const [name, data] of Object.entries(files)) assert.ok(fs.readFileSync(path.join(dest, name)).equals(data), "system tar: " + name);
      fs.rmSync(dest, { recursive: true, force: true });
    }
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test("the right files travel to the Mac", () => {
  const files = filesToSend();
  for (const must of ["package.json", "package-lock.json", "capacitor.config.json", "server.js", "public/index.html", "public/vendor/three.module.min.js", "tools/app.mjs", "scripts/mac/_env.sh", "scripts/mac/3-run-in-simulator.sh", "ios-resources/icon-1024.png"]) {
    assert.ok(files.includes(must), "should be sent: " + must);
  }
  for (const f of files) assert.ok(!/^(node_modules|ios|build|dist-hosted|data|\.git)\//.test(f) && f !== "remote-mac.json", "should not be sent: " + f);
});

// ── the shortcut scripts ─────────────────────────────────────────────────────
test("every shortcut script calls a command that exists", () => {
  const mac = fs.readdirSync(path.join(root, "scripts/mac")).filter((f) => f.endsWith(".sh"));
  const win = fs.readdirSync(path.join(root, "scripts/windows")).filter((f) => f.endsWith(".cmd"));
  assert.ok(mac.length >= 6 && win.length >= 6);
  for (const f of mac) {
    const text = read("scripts/mac/" + f);
    assert.ok(!text.includes("\r"), f + " must use Mac line endings");
    if (f === "_env.sh") continue;
    assert.ok(text.startsWith("#!/bin/sh\n"), f);
    assert.ok(text.includes('. "$(dirname "$0")/_env.sh"'), f + " should read _env.sh");
    const m = /exec node tools\/app\.mjs ([a-z:]+)/.exec(text);
    assert.ok(m && COMMAND_NAMES.includes(m[1]), `${f} runs "${m?.[1]}", which is not a command`);
  }
  for (const f of win) {
    const text = read("scripts/windows/" + f);
    assert.ok(!/[^\r]\n/.test(text), f + " must use Windows line endings");
    if (f === "_run.cmd") { assert.ok(text.includes("node tools\\app.mjs %*")); continue; }
    const m = /call "%~dp0_run\.cmd" ([a-z:]+)/.exec(text);
    assert.ok(m && COMMAND_NAMES.includes(m[1]), `${f} runs "${m?.[1]}", which is not a command`);
  }
  // The helper itself asks the Mac to run two of the Mac scripts by name.
  for (const m of read("tools/app/remote.mjs").matchAll(/sh (scripts\/mac\/[\w.-]+\.sh)/g)) assert.ok(exists(m[1]), "remote.mjs names a script that is missing: " + m[1]);
});

// ── the pictures and the page ────────────────────────────────────────────────
test("the icon and opening picture are the sizes Apple asks for, with no see-through parts", () => {
  for (const [file, size] of [["ios-resources/icon-1024.png", 1024], ["ios-resources/splash-2732.png", 2732], ["public/icons/apple-touch-icon.png", 180]]) {
    assert.equal(pictureProblem(path.join(root, file), size), "", "picture problem");
  }
  assert.match(pictureProblem(path.join(root, "ios-resources/icon-1024.png"), 512), /has to be exactly 512 x 512/);
  assert.match(pictureProblem(path.join(root, "ios-resources/icon.svg"), 1024), /not a PNG/);
  assert.match(pictureProblem(path.join(root, "ios-resources/nope.png"), 1024), /missing/);
});

test("the game page is ready for an iPhone screen and for no internet", () => {
  const html = read("public/index.html");
  assert.ok(html.includes("viewport-fit=cover"));
  assert.ok(!/https?:\/\/fonts\.g/.test(html), "the page should not need web fonts");
  assert.ok(!/<script[^>]+src="https?:/.test(html), "the page should not load scripts from the web");
  for (const m of read("public/css/fonts.css").matchAll(/url\("\.\.\/(fonts\/[^"]+)"\)/g)) assert.ok(exists("public/" + m[1]), "font file missing: " + m[1]);
  for (const f of ["public/vendor/three.module.min.js", "public/vendor/socket.io.min.js"]) assert.ok(exists(f), f);
  const css = read("public/css/style.css");
  for (const side of ["top", "right", "bottom", "left"]) assert.ok(css.includes(`env(safe-area-inset-${side}, 0px)`), "safe area: " + side);
});

// ── the guides ───────────────────────────────────────────────────────────────
test("the guides only mention files and commands that exist", () => {
  const pages = ["README.md", ...(exists("docs") ? fs.readdirSync(path.join(root, "docs")).filter((f) => f.endsWith(".md")).map((f) => "docs/" + f) : [])];
  const made = /^(ios|build|node_modules|dist-hosted|data)\//;      // folders that appear later, on purpose
  for (const page of pages) {
    const text = read(page);
    for (const m of text.matchAll(/node tools[\/\\]app\.mjs ([a-z][a-z:]*)/g)) assert.ok(COMMAND_NAMES.includes(m[1]) || m[1] === "help", `${page} mentions the command "${m[1]}", which does not exist`);
    for (const m of text.matchAll(/npm run ([a-z][a-z:]*)/g)) assert.ok(JSON.parse(read("package.json")).scripts[m[1]], `${page} mentions "npm run ${m[1]}", which is not in package.json`);
    for (const m of text.matchAll(/(?<![\w\/.-])((?:scripts|tools|docs|public|ios-resources)[\/\\][\w.\/\\@-]*\.[a-z0-9]+)\b/g)) {
      const file = m[1].replace(/\\/g, "/");
      if (made.test(file)) continue;
      assert.ok(exists(file), `${page} mentions ${m[1]}, which does not exist`);
    }
    for (const m of text.matchAll(/\]\((?!https?:|#|mailto:)([^)#\s]+)(#[^)]*)?\)/g)) {
      const target = path.posix.join(path.posix.dirname(page), m[1]);
      assert.ok(exists(target), `${page} links to ${m[1]}, which does not exist`);
    }
  }
});

console.log(`All ${count} app-tool checks passed.`);
