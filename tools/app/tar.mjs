// ─────────────────────────────────────────────────────────────────────────────
// TAR — packs a list of files into one "tar" bundle, in memory.
//
// A tar bundle is like a moving box with a packing slip taped to each item:
// a 512-byte label (name, size, date), then the item, then the next label…
// Every Mac can unpack one with the built-in `tar` command, so this is how
// the project travels to a remote Mac. Writing the box here in plain
// JavaScript means Windows needs no extra program to make it.
// ─────────────────────────────────────────────────────────────────────────────
import fs from "node:fs";
import path from "node:path";

const BLOCK = 512;

function field(buf, text, offset, length) { buf.write(text, offset, length, "utf8"); }
function octal(buf, number, offset, length) { field(buf, number.toString(8).padStart(length - 1, "0") + "\0", offset, length); }

/** One 512-byte label in the "ustar" layout. */
function header(name, size, mode, mtime, isDir) {
  let prefix = "";
  if (Buffer.byteLength(name) > 100) {
    // Long paths are split at a slash: the front part goes in a second slot.
    const cut = name.lastIndexOf("/", 155);
    prefix = name.slice(0, cut); name = name.slice(cut + 1);
    if (cut < 1 || Buffer.byteLength(name) > 100 || Buffer.byteLength(prefix) > 155) throw new Error("This file's path is too long to send: " + prefix + "/" + name);
  }
  const buf = Buffer.alloc(BLOCK);
  field(buf, name, 0, 100);
  octal(buf, mode, 100, 8);
  octal(buf, 0, 108, 8);                   // owner: whoever unpacks it
  octal(buf, 0, 116, 8);
  octal(buf, size, 124, 12);
  octal(buf, Math.floor(mtime), 136, 12);
  buf.fill(" ", 148, 156);                 // the checksum slot counts as spaces while adding up
  buf.write(isDir ? "5" : "0", 156);
  field(buf, "ustar\0", 257, 6);
  field(buf, "00", 263, 2);
  field(buf, prefix, 345, 155);
  let sum = 0;
  for (const byte of buf) sum += byte;
  field(buf, sum.toString(8).padStart(6, "0") + "\0 ", 148, 8);
  return buf;
}

/**
 * Pack files into one Buffer.
 * `files` is a list of paths relative to `baseDir`, written with forward slashes.
 */
export function pack(baseDir, files) {
  const parts = [];
  const dirs = new Set();
  for (const rel of [...files].sort()) {
    // Folders first, so the unpacker makes them before the files inside.
    const bits = rel.split("/");
    for (let i = 1; i < bits.length; i++) {
      const dir = bits.slice(0, i).join("/") + "/";
      if (!dirs.has(dir)) { dirs.add(dir); parts.push(header(dir, 0, 0o755, Date.now() / 1000, true)); }
    }
    const full = path.join(baseDir, ...bits);
    const data = fs.readFileSync(full);
    const stat = fs.statSync(full);
    parts.push(header(rel, data.length, /\.(sh|command)$/.test(rel) ? 0o755 : 0o644, stat.mtimeMs / 1000, false));
    parts.push(data);
    const pad = (BLOCK - (data.length % BLOCK)) % BLOCK;
    if (pad) parts.push(Buffer.alloc(pad));
  }
  parts.push(Buffer.alloc(BLOCK * 2));     // two empty labels mean "the end"
  return Buffer.concat(parts);
}
