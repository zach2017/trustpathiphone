// ─────────────────────────────────────────────────────────────────────────────
// TALK — the small helpers every command uses: printing, running other
// programs, asking a question, and stopping with a friendly message.
//
// How the output reads:
//     > npx cap sync ios        a command this tool is running for you
//     OK    …                   something is ready
//     NOTE  …                   worth knowing, nothing to fix
//     FIX   …                   something you need to do, with how to do it
// ─────────────────────────────────────────────────────────────────────────────
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline/promises";
import { fileURLToPath } from "node:url";

/** The project folder (the one that holds package.json). */
export const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
export const IS_WIN = process.platform === "win32";
// TRUST_PATH_PRETEND_MAC=1 lets the Mac-only commands run elsewhere with stand-in
// tools. It exists so the tool can be tested without a Mac; you will not need it.
export const IS_MAC = process.platform === "darwin" || process.env.TRUST_PATH_PRETEND_MAC === "1";

/** A path as you would say it: from the project folder, with forward slashes. */
export const rel = (p) => path.relative(root, p).split(path.sep).join("/") || ".";

export const say = (text = "") => console.log(text);
export const title = (text) => console.log(`\n== ${text} ==`);
export const ok = (text) => console.log(`  OK    ${text}`);
export const note = (text) => console.log(`  NOTE  ${text}`);
export function fix(text, how = []) {
  console.log(`  FIX   ${text}`);
  for (const line of [].concat(how)) console.log(`        ${line}`);
}

/** Thrown to stop with a message a person can act on (no stack trace). */
export class Stop extends Error {
  constructor(message, how = []) { super(message); this.how = [].concat(how); }
}

const quote = (a) => (/[\s"'&|<>]/.test(a) ? JSON.stringify(a) : a);
const showCommand = (cmd, args) => console.log(`  > ${[cmd, ...args].map(quote).join(" ")}`);

/**
 * Run a program and let it print straight to the screen.
 * Returns its exit code (0 means it worked). Stops if it fails, unless allowFail.
 * With shell: true, `cmd` is a whole command line (used only for fixed text such as "npm install").
 */
export function run(cmd, args = [], { cwd = root, allowFail = false, quiet = false, shell = false, timeout, label } = {}) {
  // `label` is the same command as you would type it yourself, when that reads more clearly.
  if (!quiet) label ? console.log(`  > ${label}`) : showCommand(cmd, args);
  const how = { cwd, stdio: "inherit", shell, timeout };
  const r = args.length ? spawnSync(cmd, args, how) : spawnSync(cmd, how);
  if (r.error?.code === "ENOENT") {
    if (allowFail) return 127;
    throw new Stop(`The program "${cmd}" was not found on this computer.`);
  }
  const code = r.status ?? 1;
  if (code !== 0 && !allowFail) throw new Stop(`That step did not work: ${label || [cmd, ...args].join(" ")}`, "The lines just above this one say why.");
  return code;
}

/** Run a program quietly and hand back what it printed. Never stops the tool. */
export function capture(cmd, args = [], { cwd = root, input, timeout = 60_000, stdin = "pipe" } = {}) {
  const r = spawnSync(cmd, args, { cwd, input, timeout, encoding: "utf8", stdio: [input === undefined ? stdin : "pipe", "pipe", "pipe"], maxBuffer: 64 * 1024 * 1024 });
  return {
    missing: r.error?.code === "ENOENT",
    status: r.error ? 1 : r.status ?? 1,
    stdout: r.stdout || "",
    stderr: r.stderr || "",
  };
}

/**
 * Run a long, chatty program (a build). Everything it prints goes to a log
 * file; the screen only gets a heartbeat. Resolves { code, errors, tail }.
 */
export function runLogged(cmd, args, { cwd = root, logFile, label = "working" }) {
  showCommand(cmd, args);
  fs.mkdirSync(path.dirname(logFile), { recursive: true });
  const log = fs.createWriteStream(logFile);
  const started = Date.now();
  const tail = [], errors = [];
  let rest = "";
  const take = (chunk) => {
    log.write(chunk);
    const lines = (rest + chunk).split(/\r?\n/);
    rest = lines.pop();
    for (const line of lines) {
      tail.push(line); if (tail.length > 30) tail.shift();
      if (/(^|\s)(error|fatal error):/i.test(line) && errors.length < 20 && !errors.includes(line.trim())) errors.push(line.trim());
    }
  };
  return new Promise((resolve) => {
    let child;
    try { child = spawn(cmd, args, { cwd, stdio: ["ignore", "pipe", "pipe"] }); }
    catch (e) { return resolve({ code: 127, errors: [String(e.message)], tail: [] }); }
    const beat = setInterval(() => console.log(`    … still ${label} (${Math.round((Date.now() - started) / 1000)} seconds so far)`), 15_000);
    child.stdout.on("data", (d) => take(String(d)));
    child.stderr.on("data", (d) => take(String(d)));
    child.on("error", (e) => { clearInterval(beat); log.end(); resolve({ code: 127, errors: [e.code === "ENOENT" ? `The program "${cmd}" was not found.` : String(e.message)], tail }); });
    child.on("close", (code) => {
      clearInterval(beat);
      if (rest) tail.push(rest);
      log.end(() => resolve({ code: code ?? 1, errors, tail, seconds: Math.round((Date.now() - started) / 1000) }));
    });
  });
}

/** Ask a question on the command line. `fallback` is used when Enter is pressed with nothing typed. */
export async function ask(question, fallback = "") {
  if (!process.stdin.isTTY) {
    if (fallback) return fallback;
    throw new Stop(`This step needs an answer to: ${question}`, "Run it in a command window where you can type.");
  }
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  try {
    const answer = (await rl.question(`  ${question}${fallback ? ` [${fallback}]` : ""}: `)).trim();
    return answer || fallback;
  } finally { rl.close(); }
}

export async function yes(question) {
  return /^y(es)?$/i.test(await ask(`${question} (y/n)`, "n"));
}

/** Open a file, folder or web address with whatever this computer normally uses for it. */
export function openLocal(target) {
  if (IS_WIN) return spawnSync("cmd", ["/c", "start", "", target], { stdio: "ignore" }).status === 0;
  const tool = process.platform === "darwin" ? "open" : "xdg-open";
  const r = spawnSync(tool, [target], { stdio: "ignore" });
  return !r.error && r.status === 0;
}

export function readJson(file, fallback = null) {
  try { return JSON.parse(fs.readFileSync(file, "utf8")); } catch { return fallback; }
}
export function writeJson(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data, null, 2) + "\n");
}

/** Pull "--name value" and "--flag" options out of a list of words. */
export function options(words) {
  const out = { _: [] };
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    if (!w.startsWith("--")) { out._.push(w); continue; }
    const key = w.slice(2);
    const next = words[i + 1];
    if (next !== undefined && !next.startsWith("--")) { out[key] = next; i++; } else out[key] = true;
  }
  return out;
}
