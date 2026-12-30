// ─────────────────────────────────────────────────────────────────────────────
// REMOTE — work on a Mac that is somewhere else, from Windows (or any computer).
//
//   mac:connect   write down where the Mac is, and test the line
//   mac:key       stop being asked for the Mac's password every time
//   mac:send      copy the newest project files to the Mac
//   mac:check     send, then run "check" on the Mac
//   mac:build     send, then build there and bring back a picture
//   mac:shell     open a command line on the Mac, in the project folder
//
// It all rides on two programs that Windows 10/11 and every Mac already have:
//   ssh  types commands on the other computer      scp  copies a file back
// Your Mac password is typed into ssh's own prompt. This tool never sees it.
//
// The same steps by hand are in docs/05-windows-and-a-remote-mac.md.
// ─────────────────────────────────────────────────────────────────────────────
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { root, rel, IS_WIN, say, title, ok, note, fix, Stop, run, capture, ask, yes, openLocal, readJson, writeJson, options } from "./talk.mjs";
import { pack } from "./tar.mjs";

const CONFIG = path.join(root, "remote-mac.json");
const DEFAULT_FOLDER = "trust-path";

// What is never sent: things the Mac makes for itself, and things only this computer needs.
const SKIP_TOP = new Set(["node_modules", "ios", "build", "dist-hosted", "data", ".git", "remote-mac.json"]);
const SKIP_ANY = new Set([".DS_Store", "Thumbs.db", "desktop.ini"]);

// ── the address card (remote-mac.json) ───────────────────────────────────────
export function checkCard(card) {
  const bad = (what, why) => new Stop(`The Mac's ${what} ${why}.`, "Set it again with:  node tools/app.mjs mac:connect");
  if (!card || typeof card !== "object") throw new Stop("This computer does not know where your Mac is yet.", "Tell it with:  node tools/app.mjs mac:connect");
  const host = String(card.host || ""), user = String(card.user || ""), folder = String(card.folder || DEFAULT_FOLDER), port = card.port === undefined || card.port === null || card.port === "" ? 22 : Number(card.port);
  if (!/^[A-Za-z0-9]([A-Za-z0-9.-]*[A-Za-z0-9])?$/.test(host)) throw bad("address (host)", "should be a name or numbers, like 192.168.1.50 or mac-mini.local");
  if (!/^[A-Za-z0-9_][A-Za-z0-9._-]*$/.test(user)) throw bad("user name", "should be the short account name on the Mac, like sam");
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw bad("port", "should be a number (22 unless someone told you another)");
  const parts = folder.split("/");
  if (!/^[A-Za-z0-9._/-]+$/.test(folder) || folder.startsWith("/") || parts.some((p) => !p || p === "." || p === ".." || p.startsWith("-"))) {
    throw bad("folder", "should be a plain folder name inside the Mac's home folder, with no spaces, like trust-path");
  }
  return { host, user, folder, port };
}

export const loadCard = () => checkCard(readJson(CONFIG));
const target = (card) => `${card.user}@${card.host}`;
const sshArgs = (card, extra = []) => ["-p", String(card.port), "-o", "ConnectTimeout=15", "-o", "ServerAliveInterval=30", ...extra, target(card)];
/** Wrap text in single quotes for the Mac's command line. */
const q = (text) => "'" + String(text).replace(/'/g, "'\\''") + "'";

function needSsh() {
  const r = capture("ssh", ["-V"]);
  if (!r.missing) return;
  throw new Stop("The program \"ssh\" was not found on this computer.", IS_WIN
    ? ["Windows has it as an optional part: Settings > System > Optional features > View features > OpenSSH Client > Install.", "Then close this window and open a new one."]
    : ["Install OpenSSH with your system's package tool, then try again."]);
}

/** Run one command on the Mac and show what it prints. Returns the exit code. */
function onMac(card, command, { tty = false, allowFail = false, label } = {}) {
  const extra = tty && process.stdout.isTTY && process.stdin.isTTY ? ["-t"] : [];
  return run("ssh", [...sshArgs(card, extra), command], { allowFail, label: label || `ssh ${target(card)} ${JSON.stringify(command)}` });
}

const CANNOT_REACH = [
  "Is the Mac switched on, awake, and on the same network as this computer (or reachable on the internet)?",
  "Is Remote Login turned on there? (System Settings > General > Sharing > Remote Login)",
  "Are the address and user name right? Change them with:  node tools/app.mjs mac:connect",
];

/** Have the Mac's plain shell (sh) run a script, whatever shell that account normally uses. */
const viaSh = (script) => "/bin/sh -c " + q(script);

// A tiny script the Mac runs to describe itself.
const PROBE = [
  "PATH=/opt/homebrew/bin:/usr/local/bin:$PATH",
  "[ -s $HOME/.nvm/nvm.sh ] && . $HOME/.nvm/nvm.sh >/dev/null 2>&1",
  "echo system=$(uname -s)",
  "echo macos=$(sw_vers -productVersion 2>/dev/null)",
  "echo node=$(node -v 2>/dev/null)",
  "echo xcode=$(xcodebuild -version 2>/dev/null | head -1)",
].join("; ");

function probe(card) {
  say(`  > ssh ${target(card)}   (asking the Mac about itself)`);
  // The keyboard stays connected, so ssh can ask for a password or "are you sure?".
  const r = spawnSync("ssh", [...sshArgs(card), viaSh(PROBE)], { stdio: ["inherit", "pipe", "inherit"], encoding: "utf8" });
  if (r.error || r.status !== 0) throw new Stop(`Could not connect to ${target(card)}.`, CANNOT_REACH);
  const facts = Object.fromEntries(r.stdout.split(/\r?\n/).filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).trim()]));
  return facts;
}

function reportProbe(facts) {
  let fine = true;
  if (facts.system !== "Darwin") { fix(`That computer answered, but it is not a Mac (it says "${facts.system || "nothing"}").`, "Only a Mac can build an iPhone app."); return false; }
  ok(`Connected. It is a Mac running macOS ${facts.macos || "(version unknown)"}.`);
  if (facts.node) ok(`Node.js ${facts.node.replace(/^v/, "")} is installed there.`);
  else { fine = false; fix("Node.js is not installed on the Mac yet.", "On the Mac, install the LTS version from https://nodejs.org"); }
  if (/^Xcode/.test(facts.xcode || "")) ok(`${facts.xcode} is installed there.`);
  else { fine = false; fix("Xcode is not ready on the Mac yet.", ["On the Mac, install Xcode from the App Store and open it once.", "docs/02-get-your-tools-ready.md has the steps."]); }
  return fine;
}

// ── mac:connect ──────────────────────────────────────────────────────────────
export async function connect(words) {
  needSsh();
  const opt = options(words);
  const old = readJson(CONFIG, {}) || {};
  title("Where is your Mac?");
  say("  You need three facts from the Mac. Remote Login shows the first two:");
  say("  on the Mac, System Settings > General > Sharing > the (i) next to Remote Login.");
  say("  It shows a line like:  ssh sam@192.168.1.50   (user name @ address)\n");
  const typed = String(opt.host || "") || await ask("The Mac's address, or the whole  user@address", old.host && old.user ? `${old.user}@${old.host}` : old.host || "");
  let host = typed.replace(/^ssh\s+/i, "").trim(), user = String(opt.user || "");
  if (host.includes("@")) { [user, host] = [host.slice(0, host.indexOf("@")), host.slice(host.indexOf("@") + 1)]; }
  if (!user) user = await ask("Your user name on the Mac", old.user || "");
  const folder = String(opt.folder || "") || await ask("Folder to keep the project in on the Mac (inside your home folder)", old.folder || DEFAULT_FOLDER);
  const port = Number(opt.port || old.port || 22);
  const card = checkCard({ host, user, folder, port });
  writeJson(CONFIG, card);
  ok(`Saved in ${rel(CONFIG)}:  ${target(card)}, folder "${card.folder}"`);

  title("Testing the connection");
  say("  The first time, ssh asks \"Are you sure you want to continue connecting?\" Type  yes  and press Enter.");
  say("  Then it asks for your Mac password. Nothing shows while you type. That is normal.\n");
  const fine = reportProbe(probe(card));
  say("");
  if (fine) {
    say("  Next:  node tools/app.mjs mac:key     (so you are not asked for the password every time)");
    say("         node tools/app.mjs mac:build   (send the project and build it there)");
  } else {
    say("  The address is saved. When the FIX lines above are done on the Mac, run this again to make sure.");
    process.exitCode = 1;
  }
}

// ── mac:key ──────────────────────────────────────────────────────────────────
export async function key() {
  needSsh();
  const card = loadCard();
  const dir = path.join(os.homedir(), ".ssh");
  const names = ["id_ed25519", "id_ecdsa", "id_rsa"];
  let pub = names.map((n) => path.join(dir, n + ".pub")).find((p) => fs.existsSync(p));

  title("A key instead of a password");
  say("  A key is two matching files. The private one stays on this computer, like a house key in your pocket.");
  say("  The public one is like the lock: you give a copy to the Mac. After that the Mac lets this computer in");
  say("  without asking for the password.\n");
  if (!pub) {
    say(`  This computer has no key yet. The next step makes one in ${dir}`);
    say("  It will ask for a \"passphrase\" (a password for the key itself). You may press Enter twice for none.");
    say("  With none, anyone who can use your account on this computer can also reach the Mac. Ask a grown-up which they want.\n");
    if (!(await yes("Make a key now?"))) return note("No key was made. You can keep typing the password instead.");
    fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
    run("ssh-keygen", ["-t", "ed25519", "-f", path.join(dir, "id_ed25519"), "-C", `${os.userInfo().username}@${os.hostname()} trust-path`]);
    pub = path.join(dir, "id_ed25519.pub");
  } else {
    ok(`This computer already has a key: ${pub}`);
  }
  const line = fs.readFileSync(pub, "utf8").trim().split(/\r?\n/)[0];
  if (!/^(ssh-|ecdsa-)[A-Za-z0-9-]+ [A-Za-z0-9+/=]+( .*)?$/.test(line) || line.includes("'")) throw new Stop(`${pub} does not look like a public key.`);

  say(`\n  The next step adds the public half to ${target(card)} (in the file ~/.ssh/authorized_keys on the Mac).`);
  say("  That lets this computer log in to that Mac account without the password from now on.");
  if (!(await yes("Add it?"))) return note("Nothing was changed on the Mac.");
  say("  Type your Mac password one more time when asked.\n");
  // Adds the line only if it is not there already.
  const add = `umask 077; mkdir -p ~/.ssh && touch ~/.ssh/authorized_keys && (grep -qxF ${q(line)} ~/.ssh/authorized_keys || echo ${q(line)} >> ~/.ssh/authorized_keys)`;
  onMac(card, viaSh(add), { label: `ssh ${target(card)}   (adding the public key to ~/.ssh/authorized_keys, unless it is already there)` });
  const test = capture("ssh", [...sshArgs(card, ["-o", "BatchMode=yes"]), "echo ok"], { timeout: 30_000 });
  if (test.status === 0 && /ok/.test(test.stdout)) ok("It works: the Mac let this computer in without a password.");
  else note("The key was added, but the Mac still asked for a password. If your key has a passphrase, that is what it is asking for.");
  const label = line.split(" ").slice(2).join(" ");
  say(`  To undo this later: on the Mac, open ~/.ssh/authorized_keys in a text editor and delete the line${label ? ` that ends with "${label}"` : " for this computer"}.`);
}

// ── mac:send ─────────────────────────────────────────────────────────────────
/** Every file that should travel, as forward-slash paths from the project folder. */
export function filesToSend() {
  const out = [];
  const walk = (dir, top) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (SKIP_ANY.has(entry.name)) continue;
      if (top && (SKIP_TOP.has(entry.name) || /\.(zip|tar|log)$/i.test(entry.name))) continue;
      const full = path.join(dir, entry.name);
      if (entry.isSymbolicLink()) continue;
      if (entry.isDirectory()) walk(full, false);
      else if (entry.isFile()) out.push(path.relative(root, full).split(path.sep).join("/"));
    }
  };
  walk(root, true);
  return out.sort();
}

const safeRel = (p) => typeof p === "string" && /^[A-Za-z0-9._ @()+,=/-]+$/.test(p.replace(/_/g, "-")) && !p.startsWith("/") && !p.split("/").some((s) => !s || s === "." || s === ".." || s.startsWith("-")) && !SKIP_TOP.has(p.split("/")[0]);

export function send(card = loadCard(), { quiet = false } = {}) {
  needSsh();
  if (!quiet) title(`Sending the project to ${target(card)}`);
  const files = filesToSend();
  const odd = files.filter((f) => !safeRel(f));
  if (odd.length) throw new Stop("These file names have characters this tool will not send: " + odd.slice(0, 5).join(", "), "Rename them using letters, numbers, dots, dashes and spaces.");
  const box = pack(root, files);
  if (box.length > 200 * 1024 * 1024) throw new Stop("The project is larger than 200 MB, which is more than this tool sends.", "Is there something big in the folder that does not belong to the game?");
  say(`  ${files.length} files, ${(box.length / 1024 / 1024).toFixed(1)} MB. Not sent: node_modules, ios, build (the Mac makes its own).`);

  // One trip: make the folder, then unpack the box that arrives on the wire.
  // A folder that already holds something else (say, Documents) is refused, so nothing of yours is overwritten.
  const F = q(card.folder);
  const unpack = `mkdir -p ${F} && cd ${F} && tar -xf -`;
  const guarded = `if [ -d ${F} ] && ls -A ${F} 2>/dev/null | grep -q . && [ ! -f ${F}/tools/app.mjs ]; then exit 73; fi; ${unpack}`;
  say(`  > (the files, packed) | ssh ${target(card)} ${JSON.stringify(unpack)}`);
  const r = spawnSync("ssh", [...sshArgs(card), viaSh(guarded)], { input: box, stdio: ["pipe", "inherit", "inherit"], maxBuffer: 1024 * 1024 * 1024 });
  if (r.status === 73) {
    throw new Stop(`The folder "${card.folder}" on the Mac already has other things in it, so nothing was sent.`, [
      "Use a folder that is new or empty, or one that already holds this project.",
      "Choose another with:  node tools/app.mjs mac:connect",
    ]);
  }
  if (r.error || r.status !== 0) throw new Stop(`Could not send the files to ${target(card)}.`, CANNOT_REACH);

  // Files you deleted here since the last send are deleted there too, and only those.
  const memory = path.join(root, "build", `sent-to-${card.host}.json`);
  const before = readJson(memory, { files: [] });
  const now = new Set(files);
  const gone = (before.folder === card.folder ? before.files || [] : []).filter((f) => !now.has(f) && safeRel(f));
  for (let i = 0; i < gone.length; i += 40) {
    onMac(card, `cd ${q(card.folder)} && rm -f -- ${gone.slice(i, i + 40).map(q).join(" ")}`, { allowFail: true });
  }
  writeJson(memory, { folder: card.folder, sentAt: new Date().toISOString(), files });
  ok(`Sent${gone.length ? `, and removed ${gone.length} file(s) you had deleted here` : ""}.`);
}

// ── mac:check, mac:build, mac:shell ──────────────────────────────────────────
export function remoteCheck() {
  const card = loadCard();
  send(card);
  title("Checking the Mac");
  const code = onMac(card, `cd ${q(card.folder)} && sh scripts/mac/1-check.sh`, { tty: true, allowFail: true });
  if (code === 255) throw new Stop(`Lost the connection to ${target(card)}.`, CANNOT_REACH);
  if (code !== 0) process.exitCode = 1;
}

export function remoteBuild(words) {
  const card = loadCard();
  const opt = options(words);
  if (opt.device !== undefined && !/^[A-Za-z0-9 ()._-]+$/.test(String(opt.device))) throw new Stop("That device name has characters that cannot be sent.");
  send(card);
  title("Building on the Mac");
  say("  From here on, the Mac is doing the work and this window shows what it says.");
  const device = opt.device ? ` --device ${q(opt.device)}` : "";
  // Old results are cleared first, so what comes back is always from this build.
  const code = onMac(card, `cd ${q(card.folder)} && rm -f build/xcodebuild.log build/simulator.png && sh scripts/mac/3-run-in-simulator.sh${device}`, { tty: true, allowFail: true });
  if (code === 255) throw new Stop(`Lost the connection to ${target(card)}.`, CANNOT_REACH);

  title("Bringing the results back");
  const dir = path.join(root, "build", "from-mac");
  fs.mkdirSync(dir, { recursive: true });
  const fetch = (name) => {
    const to = path.join(dir, name);
    fs.rmSync(to, { force: true });
    const r = capture("scp", ["-P", String(card.port), "-o", "ConnectTimeout=15", `${target(card)}:${card.folder}/build/${name}`, to], { stdin: "inherit", timeout: 120_000 });
    return r.status === 0 && fs.existsSync(to) ? to : null;
  };
  const log = fetch("xcodebuild.log");
  if (code !== 0) {
    if (log) note(`Xcode's full report is in ${rel(log)}`);
    throw new Stop("The build on the Mac did not finish.", "Read the messages above. docs/09-fixing-problems.md lists the usual causes.");
  }
  const shot = fetch("simulator.png");
  if (shot) {
    ok(`A picture of the pretend iPhone's screen is in ${rel(shot)}`);
    if (process.stdout.isTTY && !opt["no-open"]) openLocal(shot);
  } else note("The build worked, but no picture came back.");
  say("  To use the pretend iPhone yourself, look at the Mac's screen: docs/05-windows-and-a-remote-mac.md, \"See the Mac's screen\".");
}

export function shell() {
  needSsh();
  const card = loadCard();
  title(`Opening a command line on ${target(card)}`);
  say(`  You will be in the "${card.folder}" folder on the Mac. Type  exit  to come back.\n`);
  const code = run("ssh", [...sshArgs(card, ["-t"]), `mkdir -p ${q(card.folder)} && cd ${q(card.folder)} && exec $SHELL -l`], { allowFail: true });
  if (code === 255) throw new Stop(`Could not connect to ${target(card)}.`, CANNOT_REACH);
}

/** A line for `check`: where the Mac is, if this computer has been told. */
export function describeCard() {
  const raw = readJson(CONFIG);
  if (!raw) return null;
  try { const c = checkCard(raw); return `${target(c)}, folder "${c.folder}"`; } catch { return "remote-mac.json needs fixing (run mac:connect)"; }
}
