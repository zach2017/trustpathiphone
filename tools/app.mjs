#!/usr/bin/env node
// ─────────────────────────────────────────────────────────────────────────────
// THE TRUST PATH — one helper for making and building the iPhone app.
//
//   node tools/app.mjs <command>
//
// It works the same on Windows and on a Mac. The files in scripts/windows and
// scripts/mac are only shortcuts that call this file.
// Each command is a short list of steps; the guides in docs/ show every one of
// those steps done by hand, so you can learn what the helper is doing.
//
// The code lives in tools/app/:
//   talk.mjs     printing, running programs, asking questions
//   ios.mjs      the Mac commands: setup, sync, open, sims, sim
//   remote.mjs   the mac:… commands that reach a Mac from another computer
//   tar.mjs      packs the project into one bundle for the trip
// ─────────────────────────────────────────────────────────────────────────────
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { root, rel, IS_MAC, IS_WIN, say, title, ok, note, fix, Stop, capture, openLocal, options } from "./app/talk.mjs";
import * as ios from "./app/ios.mjs";
import * as remote from "./app/remote.mjs";

const HELP = `
The Trust Path helper.  Use it like this:   node tools/app.mjs <command>

On any computer
  check              Look at this computer: what is ready, what is missing
  play               Start the game so you can try it in a web browser
  id <your.app.id>   Give the app its own ID, for example com.yourname.trustpath

On a Mac
  setup              Get everything ready for building (safe to run again)
  sim                Build the app and start it on a pretend iPhone
  sims               List the pretend iPhones this Mac has
  open               Open the app in Xcode (the way to a real iPhone)
  sync               Copy your newest game files into the app

From Windows (or any computer) to a Mac that is somewhere else
  mac:connect        Tell this computer where the Mac is, and test the line
  mac:key            Stop being asked for the Mac's password each time
  mac:check          Send the project, then run "check" on the Mac
  mac:send           Send your newest project files to the Mac
  mac:build          Send, build on the Mac, and bring back a picture
  mac:shell          Open a command line on the Mac, in the project folder

Options
  sim --device "iPhone 17"      choose which pretend iPhone
  play --port 4000 --open       another port; open the browser for you

Guides: open docs/guide.html in a browser, or start at docs/00-start-here.md
`;

// ── check ────────────────────────────────────────────────────────────────────
function check() {
  let problems = 0;
  const bad = (text, how) => { problems++; fix(text, how); };

  title("This computer");
  say(`  ${IS_MAC ? "A Mac" : IS_WIN ? "A Windows PC" : "Not a Mac or a Windows PC (" + process.platform + ")"}. Project folder: ${root}`);
  if (ios.nodeMajor() >= ios.NEED_NODE) ok(`Node.js ${process.versions.node}`);
  else bad(`Node.js ${process.versions.node} is too old. This project needs ${ios.NEED_NODE} or newer.`, "Install the LTS version from https://nodejs.org, then open a new command window.");

  const missing = ios.missingPackages();
  if (!missing.length) ok("The project's packages are installed (node_modules)");
  else note(`The project's packages are not installed yet (${missing.length} missing). Get them with:  npm install`);

  const config = ios.appConfig();
  if (!config.appId) bad("capacitor.config.json is missing or has no appId.");
  else if (config.appId === ios.SAMPLE_ID) note(`The app still has the sample ID (${ios.SAMPLE_ID}). Give it your own before using a real iPhone:  node tools/app.mjs id com.yourname.trustpath`);
  else ok(`App ID: ${config.appId}`);

  if (IS_MAC) {
    title("Building iPhone apps on this Mac");
    const x = ios.xcodeInfo();
    if (!x.ok) bad(x.problem, x.how);
    else {
      ok(`Xcode ${x.version}`);
      const { list, error } = ios.simulators();
      if (error) bad("Xcode could not list its pretend iPhones: " + error, "Open Xcode once and let it finish installing its parts.");
      else if (!list.length) bad("Xcode has no pretend iPhones (simulators) yet.", ["In Xcode: Settings > Components, then click Get next to iOS.", "Or in Terminal:  xcodebuild -downloadPlatform iOS"]);
      else ok(`${list.length} pretend iPhones, for example ${list[0].name} (${list[0].system})`);
    }
    if (fs.existsSync(ios.paths.xcodeproj)) {
      ok(`The Xcode project exists (${rel(ios.paths.xcodeproj)})`);
      const built = ios.projectAppId();
      if (built && config.appId && built !== config.appId) {
        note(`Two different app IDs: Xcode has ${built}, capacitor.config.json has ${config.appId}. The Xcode one is used.`);
        note(`Make them match with:  node tools/app.mjs id ${built}`);
      }
    } else note("The Xcode project is not made yet. Make it with:  node tools/app.mjs setup");
  } else {
    title("Building iPhone apps");
    note("Only a Mac can build an iPhone app, so this computer will ask a Mac to do it.");
    const ssh = capture("ssh", ["-V"]);
    if (ssh.missing) bad("The program \"ssh\" (used to reach the Mac) was not found.", IS_WIN ? "Settings > System > Optional features > View features > OpenSSH Client > Install. Then open a new command window." : "Install OpenSSH, then try again.");
    else ok("ssh is installed (" + (ssh.stderr || ssh.stdout).trim().split(/[,\n]/)[0] + ")");
    const card = remote.describeCard();
    if (card) ok(`Your Mac: ${card}.  Test it with:  node tools/app.mjs mac:check`);
    else note("This computer does not know where your Mac is yet. Tell it with:  node tools/app.mjs mac:connect");
  }

  title(problems ? `${problems} thing${problems > 1 ? "s" : ""} to fix (look for FIX above)` : "Nothing to fix");
  if (!problems) say(IS_MAC ? "  Next:  node tools/app.mjs setup" : "  Next:  node tools/app.mjs play        (try the game in a browser)");
  return problems ? 1 : 0;
}

// ── play ─────────────────────────────────────────────────────────────────────
function play(words) {
  const opt = options(words);
  const port = Number(opt.port || process.env.PORT || 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Stop("The port has to be a number, like 3000.");
  if (!fs.existsSync(path.join(root, "node_modules", "express"))) ios.ensurePackages();
  title("Starting the game server");
  say("  Change a file in the public folder, then reload the page in the browser to see it.");
  const server = spawn(process.execPath, ["server.js"], { cwd: root, stdio: "inherit", env: { ...process.env, PORT: String(port) } });
  server.on("exit", (code) => process.exit(code ?? 0));
  for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, () => server.kill(sig));
  if (opt.open) {
    // Wait until the server answers, then open the browser.
    let tries = 0;
    const knock = () => {
      http.get({ host: "127.0.0.1", port, path: "/health", timeout: 1000 }, (res) => { res.resume(); openLocal(`http://localhost:${port}`); })
        .on("error", () => { if (++tries < 40) setTimeout(knock, 250); });
    };
    setTimeout(knock, 300);
  }
  return new Promise(() => {}); // keep running until the server stops
}

// ── choose the command ───────────────────────────────────────────────────────
const [command, ...words] = process.argv.slice(2);
const opt = options(words);
const COMMANDS = {
  check: () => check(),
  play: () => play(words),
  id: () => { if (opt._.length > 1) throw new Stop("An app ID is one word with dots and no spaces, like com.yourname.trustpath"); return ios.setId(opt._[0]); },
  setup: () => ios.setup(),
  prepare: () => { ios.needMac("prepare"); return ios.prepare(); },
  sync: () => ios.sync(),
  open: () => ios.openXcode(),
  sims: () => ios.listSims(),
  sim: () => ios.sim({ device: typeof opt.device === "string" ? opt.device : undefined }),
  "mac:connect": () => remote.connect(words),
  "mac:key": () => remote.key(),
  "mac:send": () => remote.send(),
  "mac:check": () => remote.remoteCheck(),
  "mac:build": () => remote.remoteBuild(words),
  "mac:shell": () => remote.shell(),
};
/** Every command name, for the checks in tools/test-app-tools.mjs. */
export const COMMAND_NAMES = Object.keys(COMMANDS);

async function main() {
  if (!command || command === "help" || command === "--help" || command === "-h") return say(HELP);
  if (!COMMANDS[command]) {
    say(`There is no command called "${command}".`);
    say(HELP);
    process.exitCode = 1;
    return;
  }
  try {
    const code = await COMMANDS[command]();
    if (typeof code === "number") process.exitCode = code;
  } catch (e) {
    if (!(e instanceof Stop)) throw e;
    say(`\n  STOPPED  ${e.message}`);
    for (const line of e.how) say(`           ${line}`);
    process.exitCode = 1;
  }
}

// Run only when this file is started directly (not when a test imports it).
const startedDirectly = process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url));
if (startedDirectly) await main();
