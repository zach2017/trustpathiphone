// ─────────────────────────────────────────────────────────────────────────────
// IOS — the commands that run on a Mac: setup, sync, open, sims, sim.
//
// The iPhone app is the game from ./public placed inside a small app shell made
// by a tool called Capacitor. The shell is an Xcode project in ./ios. That
// folder is not shipped with the project: `setup` makes it on the Mac, and from
// then on the Mac owns it (your signing choices live in there).
//
// Every step below is also written out by hand in docs/04-build-on-a-mac.md.
// ─────────────────────────────────────────────────────────────────────────────
import fs from "node:fs";
import path from "node:path";
import { root, rel, IS_MAC, say, title, ok, note, Stop, run, capture, runLogged, readJson, writeJson } from "./talk.mjs";

export const SAMPLE_ID = "com.example.trustpath";
export const paths = {
  config: path.join(root, "capacitor.config.json"),
  ios: path.join(root, "ios"),
  appDir: path.join(root, "ios", "App"),                              // holds App.xcodeproj
  xcodeproj: path.join(root, "ios", "App", "App.xcodeproj"),
  pbxproj: path.join(root, "ios", "App", "App.xcodeproj", "project.pbxproj"),
  plist: path.join(root, "ios", "App", "App", "Info.plist"),
  assets: path.join(root, "ios", "App", "App", "Assets.xcassets"),
  resources: path.join(root, "ios-resources"),
  build: path.join(root, "build"),
  derived: path.join(root, "build", "ios"),                           // where Xcode puts what it builds
  log: path.join(root, "build", "xcodebuild.log"),
  shot: path.join(root, "build", "simulator.png"),
  capBin: path.join(root, "node_modules", "@capacitor", "cli", "bin", "capacitor"),
};

export function needMac(what) {
  if (IS_MAC) return;
  throw new Stop(`"${what}" only works on a Mac, because Apple's app-building tool (Xcode) only runs on Macs.`, [
    "From Windows you can ask a Mac to do it:  node tools/app.mjs mac:build",
    "The guide for that is docs/05-windows-and-a-remote-mac.md",
  ]);
}

// ── Node and the project's packages ──────────────────────────────────────────
export const nodeMajor = () => Number(process.versions.node.split(".")[0]);
export const NEED_NODE = 22;

/** Which of the packages listed in package.json are not installed (or are the wrong version). */
export function missingPackages() {
  const pkg = readJson(path.join(root, "package.json"), {});
  const wanted = { ...pkg.dependencies, ...pkg.devDependencies };
  const missing = [];
  for (const [name, range] of Object.entries(wanted)) {
    const have = readJson(path.join(root, "node_modules", ...name.split("/"), "package.json"));
    if (!have) { missing.push(name); continue; }
    if (/^\d/.test(range) && have.version !== range) missing.push(`${name} (have ${have.version}, need ${range})`);
  }
  return missing;
}

export function ensurePackages() {
  if (!missingPackages().length) return;
  title("Getting the project's packages (npm install)");
  say("  package.json is the shopping list. This fetches everything on it into node_modules.");
  run("npm install --no-audit --no-fund", [], { shell: true });
  const still = missingPackages();
  if (still.length) throw new Stop("npm install finished, but these packages are still missing: " + still.join(", "), "Check your internet connection and run the command again.");
}

/** Run Capacitor's own command-line tool (what `npx cap …` runs). */
function cap(args, opts = {}) {
  return run(process.execPath, [paths.capBin, ...args], { ...opts, label: "npx cap " + args.join(" ") });
}

// ── Xcode ────────────────────────────────────────────────────────────────────
export const NEED_XCODE = 26;

/** What Xcode is on this Mac? Returns { ok, version, major, devDir, problem, how }. */
export function xcodeInfo() {
  const sel = capture("xcode-select", ["-p"]);
  const devDir = sel.status === 0 ? sel.stdout.trim() : "";
  const ver = capture("xcodebuild", ["-version"]);
  const text = ver.stdout + ver.stderr;
  const m = /Xcode\s+(\d+)(?:\.(\d+))?/.exec(ver.stdout);
  if (ver.status === 0 && m) {
    const major = Number(m[1]);
    const version = m[2] ? `${m[1]}.${m[2]}` : m[1];
    if (major < NEED_XCODE) {
      return { ok: false, version, major, devDir, problem: `Xcode ${version} is too old. This project needs Xcode ${NEED_XCODE} or newer.`, how: ["Update Xcode in the App Store app, then try again."] };
    }
    return { ok: true, version, major, devDir };
  }
  if (/license/i.test(text)) {
    return { ok: false, devDir, problem: "Xcode is installed, but its license has not been accepted yet.", how: ["Open Xcode once and click Agree, or run:  sudo xcodebuild -license accept"] };
  }
  if (/command line tools instance|CommandLineTools/i.test(text + devDir)) {
    return { ok: false, devDir, problem: "This Mac is pointing at the small \"Command Line Tools\", not at the full Xcode app.", how: [
      "If Xcode is not installed yet: install it from the App Store (it is free and large).",
      "If it is installed, point the Mac at it:  sudo xcode-select -s /Applications/Xcode.app/Contents/Developer",
    ] };
  }
  return { ok: false, devDir, problem: "Xcode was not found on this Mac.", how: ["Install Xcode from the App Store (it is free and large), open it once, then try again."] };
}

/** The pretend iPhones this Mac has, newest system first. */
export function simulators() {
  const r = capture("xcrun", ["simctl", "list", "devices", "available", "--json"]);
  if (r.status !== 0) return { list: [], error: (r.stderr || r.stdout).trim().split("\n")[0] || "simctl did not answer" };
  return parseSimulators(r.stdout);
}

/** Turn the JSON that `xcrun simctl list devices available --json` prints into a tidy list. */
export function parseSimulators(text) {
  let data;
  try { data = JSON.parse(text); } catch { return { list: [], error: "Could not read the list of simulators." }; }
  const list = [];
  for (const [runtime, devices] of Object.entries(data.devices || {})) {
    const m = /iOS[- ](\d+)[-.](\d+)/.exec(runtime);
    if (!m) continue; // watchOS, tvOS, visionOS
    for (const d of devices) {
      if (d.isAvailable === false || !/^iPhone/.test(d.name || "")) continue;
      list.push({ name: d.name, udid: d.udid, booted: d.state === "Booted", system: `iOS ${m[1]}.${m[2]}`, version: Number(m[1]) * 1000 + Number(m[2]) });
    }
  }
  // Newest system first; inside one system the plain model ("iPhone 17") before Pro, Plus and the rest.
  const model = (name) => {
    const n = /^iPhone (\d+)(.*)$/.exec(name);
    if (!n) return [0, 9];
    const kind = n[2].trim() === "" ? 0 : n[2].trim() === "Pro" ? 1 : 2;
    return [Number(n[1]), kind];
  };
  list.sort((a, b) => b.version - a.version || model(b.name)[0] - model(a.name)[0] || model(a.name)[1] - model(b.name)[1] || a.name.localeCompare(b.name));
  return { list };
}

export function pickSimulator(list, wanted) {
  if (wanted) {
    const w = String(wanted).toLowerCase();
    const hit = list.find((d) => d.udid.toLowerCase() === w) || list.find((d) => d.name.toLowerCase() === w);
    if (!hit) throw new Stop(`This Mac has no pretend iPhone called "${wanted}".`, "See the names with:  node tools/app.mjs sims");
    return hit;
  }
  return list.find((d) => d.booted) || list[0];
}

const NO_SIMULATORS = [
  "Xcode needs its \"iOS platform\" before it can pretend to be an iPhone. It is a big download.",
  "In Xcode: Settings > Components, then click Get next to iOS.",
  "Or in Terminal:  xcodebuild -downloadPlatform iOS",
];

// ── the app's settings ───────────────────────────────────────────────────────
export const appConfig = () => readJson(paths.config, {});

/** The app ID that the Xcode project will really build with. */
export function projectAppId() {
  try { return /PRODUCT_BUNDLE_IDENTIFIER = "?([^";]+)"?;/.exec(fs.readFileSync(paths.pbxproj, "utf8"))?.[1] || ""; } catch { return ""; }
}

export function validAppId(id) {
  // Letters and digits only, in parts joined by dots, each part starting with a letter.
  // (Apple also allows "-", Capacitor also allows "_"; this is the part both accept.)
  return /^[a-z][a-z0-9]*(\.[a-z][a-z0-9]*)+$/i.test(id);
}

/** `id com.yourname.trustpath` — give the app its own ID everywhere it is written down. */
export function setId(newId) {
  if (!newId) throw new Stop("Say which ID you want, like this:  node tools/app.mjs id com.yourname.trustpath");
  if (!validAppId(newId)) throw new Stop(`"${newId}" cannot be used as an app ID.`, [
    "Use two or more words joined by dots. Letters and numbers only. Each word starts with a letter.",
    "Example:  com.yourname.trustpath",
  ]);
  if (newId.toLowerCase().startsWith("com.example.")) throw new Stop("\"com.example\" is the sample from the instructions. Put your own name there, like com.yourname.trustpath");
  title("Giving the app its own ID");
  const config = appConfig();
  const old = config.appId;
  config.appId = newId;
  writeJson(paths.config, config);
  ok(`capacitor.config.json: ${old} -> ${newId}`);
  if (fs.existsSync(paths.pbxproj)) {
    const before = fs.readFileSync(paths.pbxproj, "utf8");
    const after = before.replace(/PRODUCT_BUNDLE_IDENTIFIER = [^;]+;/g, `PRODUCT_BUNDLE_IDENTIFIER = ${newId};`);
    if (after !== before) fs.writeFileSync(paths.pbxproj, after);
    ok(`Xcode project (${rel(paths.pbxproj)}): now ${newId}`);
    note("If Xcode is open, it will ask to reload the project. Say yes.");
  } else {
    note("The Xcode project is not made yet. It will use the new ID when setup makes it.");
  }
}

// ── prepare: the three things Capacitor's fresh project does not have yet ────
const SETTINGS = {
  // iPhone asks the player before an app may talk to other devices on the Wi-Fi.
  // This is the sentence it shows under that question.
  NSLocalNetworkUsageDescription: "Trust Path connects to the game server on your Wi-Fi so friends in the same room can play together.",
  // Lets the app use plain http with a computer on the same Wi-Fi (a game server at home or in class).
  // Servers out on the internet still have to use https.
  NSAppTransportSecurity: { NSAllowsLocalNetworking: true },
  // No clock-and-battery row across the top while playing.
  UIStatusBarHidden: true,
};
const PICTURES = [
  ["icon-1024.png", ["AppIcon.appiconset", "AppIcon-512@2x.png"]],
  ["splash-2732.png", ["Splash.imageset", "splash-2732x2732.png"]],
  ["splash-2732.png", ["Splash.imageset", "splash-2732x2732-1.png"]],
  ["splash-2732.png", ["Splash.imageset", "splash-2732x2732-2.png"]],
];
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** Read the size of a PNG picture, and whether it has see-through parts, from its first bytes. */
export function pngInfo(file) {
  const b = fs.readFileSync(file);
  if (b.length < 26 || b.subarray(1, 4).toString() !== "PNG") return null;
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20), alpha: b[25] === 4 || b[25] === 6 };
}

/** What is wrong with a picture, in words, or "" when it is fine. */
export function pictureProblem(file, size) {
  if (!fs.existsSync(file)) return `${rel(file)} is missing.`;
  const info = pngInfo(file);
  if (!info) return `${rel(file)} is not a PNG picture.`;
  if (info.width !== size || info.height !== size) return `${rel(file)} is ${info.width} x ${info.height}. It has to be exactly ${size} x ${size}.`;
  if (info.alpha) return `${rel(file)} has see-through parts (an "alpha channel"). Save it again as a PNG without transparency.`;
  return "";
}

/**
 * Put the game's icon, opening picture, name and three settings into ./ios.
 * Safe to run again and again: it only writes what is different.
 */
export async function prepare({ quiet = false } = {}) {
  if (!fs.existsSync(paths.plist)) throw new Stop("There is no Xcode project yet (the ios folder is missing).", "Make it with:  node tools/app.mjs setup");
  if (!quiet) title("Putting the game's icon, name and settings into the app");
  const changed = [];

  // 1. Info.plist: the app's label, the list of facts iPhone reads before it runs the app.
  const { default: plist } = await import("plist");
  const info = plist.parse(fs.readFileSync(paths.plist, "utf8"));
  const name = appConfig().appName;
  if (name && info.CFBundleDisplayName !== name) { info.CFBundleDisplayName = name; changed.push(`name under the icon: ${name}`); }
  for (const [key, value] of Object.entries(SETTINGS)) {
    const want = value && typeof value === "object" ? { ...(info[key] || {}), ...value } : value;
    if (!same(info[key], want)) { info[key] = want; changed.push(`setting ${key}`); }
  }
  if (changed.length) fs.writeFileSync(paths.plist, plist.build(info) + "\n");

  // 2. The icon and the opening picture. The file names are the ones Capacitor's project already uses.
  for (const [file, size] of [["icon-1024.png", 1024], ["splash-2732.png", 2732]]) {
    const problem = pictureProblem(path.join(paths.resources, file), size);
    if (problem) throw new Stop(problem, "docs/08-make-it-yours.md has the rules for these pictures.");
  }
  for (const [from, to] of PICTURES) {
    const src = path.join(paths.resources, from), dst = path.join(paths.assets, ...to);
    if (!fs.existsSync(src)) throw new Stop(`Missing picture: ${rel(src)}`);
    if (!fs.existsSync(dst)) { note(`Skipped ${to.join("/")}: this Xcode project keeps its pictures somewhere else.`); continue; }
    if (!fs.readFileSync(src).equals(fs.readFileSync(dst))) { fs.copyFileSync(src, dst); changed.push(`picture ${to.join("/")}`); }
  }

  if (!quiet) {
    if (changed.length) for (const c of changed) ok("set " + c);
    else ok("already in place, nothing to change");
  }
  return changed;
}

// ── setup, sync, open ────────────────────────────────────────────────────────
function checkBasics() {
  if (nodeMajor() < NEED_NODE) throw new Stop(`This needs Node.js ${NEED_NODE} or newer. This computer has ${process.versions.node}.`, "Install the LTS version from https://nodejs.org and open a new Terminal window.");
  const x = xcodeInfo();
  if (!x.ok) throw new Stop(x.problem, x.how);
  return x;
}

function warnSampleId() {
  const id = projectAppId() || appConfig().appId;
  if (id === SAMPLE_ID) {
    note(`The app still has the sample ID (${SAMPLE_ID}). That is fine for the pretend iPhone.`);
    note("Before you put it on a real iPhone, give it your own:  node tools/app.mjs id com.yourname.trustpath");
  }
}

/** Get everything ready on this Mac. Safe to run again. */
export async function setup() {
  needMac("setup");
  title("Checking this Mac");
  const x = checkBasics();
  ok(`Node.js ${process.versions.node}`);
  ok(`Xcode ${x.version}`);
  ensurePackages();

  if (!fs.existsSync(paths.xcodeproj)) {
    title("Making the Xcode project (the ios folder)");
    say("  Capacitor unpacks a ready-made, empty iPhone app and copies the game into it.");
    cap(["add", "ios"]);
    if (!fs.existsSync(paths.xcodeproj)) throw new Stop("Capacitor ran, but the Xcode project was not created.", "Read the messages above for the reason.");
  } else {
    ok(`The Xcode project already exists (${rel(paths.xcodeproj)})`);
  }
  await prepare();
  title("Copying the game into the app (sync)");
  cap(["sync", "ios"]);
  title("Ready");
  warnSampleId();
  say("  Next:  node tools/app.mjs sim      build it and start it on a pretend iPhone");
  say("         node tools/app.mjs open     open it in Xcode (the way to a real iPhone)");
}

/** After you change the game: pack the newest files into the app. */
export async function sync({ quiet = false } = {}) {
  needMac("sync");
  if (!fs.existsSync(paths.xcodeproj)) throw new Stop("There is no Xcode project yet.", "Run this first:  node tools/app.mjs setup");
  ensurePackages();
  await prepare({ quiet });
  if (!quiet) title("Copying the game into the app (sync)");
  cap(["sync", "ios"]);
}

export async function openXcode() {
  needMac("open");
  if (!fs.existsSync(paths.xcodeproj)) await setup(); else await sync();
  title("Opening Xcode");
  const code = run("open", [paths.xcodeproj], { allowFail: true });
  if (code !== 0) {
    throw new Stop("Xcode could not be opened from here.", [
      "If you are connected to this Mac from another computer, Xcode needs the Mac's screen.",
      "Look at the Mac's screen (docs/05-windows-and-a-remote-mac.md, \"See the Mac's screen\"), then open this file there:",
      "  " + rel(paths.xcodeproj),
    ]);
  }
  warnSampleId();
  say("  In Xcode: pick an iPhone at the top of the window, then press the Run button (the triangle).");
  say("  A real iPhone needs a few more steps the first time: docs/06-put-it-on-an-iphone.md");
}

// ── sims and sim ─────────────────────────────────────────────────────────────
export function listSims() {
  needMac("sims");
  const x = xcodeInfo();
  if (!x.ok) throw new Stop(x.problem, x.how);
  const { list, error } = simulators();
  if (error) throw new Stop("Could not ask Xcode for its pretend iPhones: " + error);
  if (!list.length) throw new Stop("This Mac has no pretend iPhones yet.", NO_SIMULATORS);
  title("Pretend iPhones on this Mac");
  for (const d of list) say(`  ${d.name.padEnd(22)} ${d.system.padEnd(10)} ${d.booted ? "running" : ""}`);
  say("\n  Use one by name:  node tools/app.mjs sim --device \"" + list[0].name + "\"");
}

/** Show the pretend iPhone's window. Xcode 26 calls the app Simulator; Xcode 27 replaced it with Device Hub. */
function showSimulatorWindow(udid, devDir) {
  const simulatorApp = path.join(devDir, "Applications", "Simulator.app");
  const deviceHubApp = path.join(devDir, "..", "Applications", "DeviceHub.app");
  // Quietly: from another computer this cannot work, and the caller says so in plain words.
  if (fs.existsSync(simulatorApp)) return capture("open", [simulatorApp, "--args", "-CurrentDeviceUDID", udid]).status === 0;
  if (fs.existsSync(deviceHubApp)) return capture("open", [`devices://device/open?id=${udid}`]).status === 0;
  return false;
}

/** Build the app and start it on a pretend iPhone. */
export async function sim({ device: wanted } = {}) {
  needMac("sim");
  title("Checking this Mac");
  const x = checkBasics();
  ok(`Node.js ${process.versions.node}, Xcode ${x.version}`);
  if (!fs.existsSync(paths.xcodeproj)) await setup(); else await sync();

  const { list, error } = simulators();
  if (error) throw new Stop("Could not ask Xcode for its pretend iPhones: " + error);
  if (!list.length) throw new Stop("This Mac has no pretend iPhones yet.", NO_SIMULATORS);
  const device = pickSimulator(list, wanted);

  title(`Building the app for ${device.name} (${device.system})`);
  say("  The first build also downloads Capacitor from GitHub, so it can take several minutes.");
  say(`  Everything Xcode says is saved in ${rel(paths.log)}`);
  // The same command Capacitor's own `npx cap run ios` uses.
  const built = await runLogged("xcrun", [
    "xcodebuild", "-project", "App.xcodeproj", "-scheme", "App", "-configuration", "Debug",
    "-destination", `id=${device.udid}`, "-derivedDataPath", paths.derived,
  ], { cwd: paths.appDir, logFile: paths.log, label: "building" });
  const app = path.join(paths.derived, "Build", "Products", "Debug-iphonesimulator", "App.app");
  if (built.code !== 0 || !fs.existsSync(app)) {
    say("");
    for (const line of built.errors.length ? built.errors : built.tail.slice(-12)) say("    " + line);
    throw new Stop("The build did not finish.", [
      `The whole story is in ${rel(paths.log)} (the lines with "error:" are the ones that matter).`,
      "Common causes are listed in docs/09-fixing-problems.md under \"The build fails\".",
    ]);
  }
  ok(`Built in ${built.seconds} seconds`);

  title("Starting it on the pretend iPhone");
  const id = projectAppId() || appConfig().appId;
  const boot = capture("xcrun", ["simctl", "boot", device.udid]);
  if (boot.status !== 0 && !/current state: Booted/i.test(boot.stderr)) throw new Stop("The pretend iPhone would not start: " + boot.stderr.trim());
  run("xcrun", ["simctl", "bootstatus", device.udid, "-b"], { allowFail: true, quiet: true, timeout: 240_000 });
  run("xcrun", ["simctl", "install", device.udid, app]);
  const shown = showSimulatorWindow(device.udid, x.devDir);
  run("xcrun", ["simctl", "launch", device.udid, id]);
  ok(`The game is running on ${device.name}`);
  if (!shown && process.env.SSH_CONNECTION) note("Its window could not be shown from here. That is normal when you are connected from another computer.");
  else if (!shown) note("Its window did not open by itself. Open it from Xcode's menu: Xcode > Open Developer Tool > Device Hub (or Simulator).");

  // A picture is proof you can look at, even from another computer.
  await new Promise((r) => setTimeout(r, Number(process.env.TRUST_PATH_SHOT_DELAY_MS ?? 6000)));
  fs.mkdirSync(paths.build, { recursive: true });
  fs.rmSync(paths.shot, { force: true });
  const shot = capture("xcrun", ["simctl", "io", device.udid, "screenshot", paths.shot]);
  if (shot.status === 0 && fs.existsSync(paths.shot)) ok(`A picture of its screen is in ${rel(paths.shot)}`);
  else note("Could not take a picture of the screen.");
  return { device };
}
