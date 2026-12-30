// ─────────────────────────────────────────────────────────────────────────────
// ADDRESS — tidies the game-server address a player types into the iPhone app.
//
//   normalizeServer("192.168.1.20:3000")     → { ok: true, url: "http://192.168.1.20:3000" }
//   normalizeServer("192.168.1.20")          → { ok: true, url: "http://192.168.1.20:3000" }   (3000 is the game's usual port)
//   normalizeServer("my-game.example.com")   → { ok: true, url: "https://my-game.example.com" }
//   normalizeServer("ftp://nope")            → { ok: false, error: "…a sentence for the player…" }
//
// Rules of thumb it follows:
//   • A computer in the same building (an address made of numbers, a name ending
//     in .local, or a one-word name) is reached with plain http.
//   • A server out on the internet is reached with https.
//   • If the player typed http:// or https:// themselves, that is respected.
// No browser features are used, so tools/test-rules.mjs can check it in Node.
// ─────────────────────────────────────────────────────────────────────────────
export const DEFAULT_PORT = 3000;

/** True for addresses that only make sense inside one building's network. */
export function isLocalHost(host) {
  const h = String(host || "").toLowerCase().replace(/^\[|\]$/g, "");
  if (!h) return false;
  if (h === "localhost" || h.endsWith(".local") || h.endsWith(".localhost")) return true;
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(h)) return true;   // 192.168.1.20
  if (h.includes(":")) return true;                      // an IPv6 address
  return !h.includes(".");                               // a one-word name, like "kitchen-pc"
}

export function normalizeServer(text) {
  let t = String(text ?? "").trim().replace(/\s+/g, "");
  if (!t) return { ok: false, error: "Type the game server address first. It looks like http://192.168.1.20:3000" };

  const typedScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(t);
  if (!typedScheme) {
    const host = t.startsWith("[") ? t.slice(0, t.indexOf("]") + 1) : t.split(/[/:?#]/)[0];
    const rest = t.slice(host.length);
    const local = isLocalHost(host);
    const hasPort = /^:\d+/.test(rest);
    t = (local ? "http://" : "https://") + host + (local && !hasPort ? ":" + DEFAULT_PORT : "") + rest;
  }

  let u;
  try { u = new URL(t); } catch { return { ok: false, error: "That does not look like an address. It should look like http://192.168.1.20:3000" }; }
  if (u.protocol !== "http:" && u.protocol !== "https:") return { ok: false, error: "The address has to start with http:// or https://" };
  if (!u.hostname) return { ok: false, error: "That address is missing the computer's name or number." };

  // u.origin drops any path, question mark or password that came along.
  return { ok: true, url: u.origin, local: isLocalHost(u.hostname) };
}
