// ─────────────────────────────────────────────────────────────────────────────
// THE TRUST PATH — multiplayer server (Express + Socket.io)
//
//   npm install
//   npm start            →  http://localhost:3000
//
// What it does
//   • Serves the game from ./public.
//   • Keeps one Room per room code (2–6 players). The Room class and all the
//     scoring live in public/js/shared/rules.js, so the server and the browser
//     run identical rules.
//   • Relays player positions about 12 times a second.
//   • Is the single source of truth for shared state: which platforms were
//     chosen, which orbs were shot, the Trust meter, unlocked scenes.
//
// Messages (client → server)
//   join   { code, name, mode, pid }  → ack { ok, you, mode, code, roster, progress, now, createdAt }
//   pos    [x, y, z, yaw, scene]         position, sent often, may be dropped
//   answer { q, c }                      stood on choice c of question q
//   shoot  { b }                         shot orb b
//   finish                               walked through the last portal
//   chat   "text"
//
// Messages (server → client)
//   progress (progress, cause)   the new shared state and what caused it
//   roster   [players]           names, colours, scenes and scores
//   pos      (playerId, [x, y, z, yaw, scene])
//   chat     { id, name, color, text }
//   left     playerId
//
// To add a new kind of shared action: write an apply…() function in
// rules.js, add a Room method that calls it, and add a socket.on() below
// that calls the method and then sendProgress().
// ─────────────────────────────────────────────────────────────────────────────
import express from "express";
import { createServer } from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Server } from "socket.io";
import { Room, MAX_PLAYERS, cleanName, cleanCode, cleanChat } from "./public/js/shared/rules.js";

const PORT = process.env.PORT || 3000;
const REJOIN_GRACE_MS = 45_000;   // a dropped phone may come back within this time
const here = path.dirname(fileURLToPath(import.meta.url));

const app = express();
const httpServer = createServer(app);
// CORS is open so a copy of the game that lives somewhere else can use this
// server: the iPhone app (its pages come from capacitor://localhost), or a
// hosted copy opened with ?server=https://your-server.
// To lock it down, set CORS_ORIGIN to a comma-separated list, for example
//   CORS_ORIGIN=capacitor://localhost,https://my-site.example
const ORIGINS = process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(",").map((s) => s.trim()).filter(Boolean) : "*";
const io = new Server(httpServer, { cors: { origin: ORIGINS } });

app.use(express.static(path.join(here, "public")));
// "Is a Trust Path server here?" The game asks this before it tries to join a room.
app.get("/health", (req, res) => {
  const from = req.headers.origin;
  if (ORIGINS === "*") res.set("Access-Control-Allow-Origin", "*");
  else if (from && ORIGINS.includes(from)) res.set({ "Access-Control-Allow-Origin": from, Vary: "Origin" });
  res.json({ ok: true, game: "trust-path", rooms: rooms.size });
});

/** room code → Room */
const rooms = new Map();
/** player id → timer that removes a player who never came back */
const leaveTimers = new Map();

const finiteNumbers = (a, n) => Array.isArray(a) && a.length === n && a.every(Number.isFinite);

io.on("connection", (socket) => {
  let room = null;
  let pid = null;

  /** Send the changed state to whoever shares it, then refresh the scoreboard. */
  const sendProgress = (cause) => {
    if (room.mode === "coop") io.to(room.code).emit("progress", room.shared, cause);
    else socket.emit("progress", room.progressFor(pid), cause);
    io.to(room.code).emit("roster", room.roster());
  };

  socket.on("join", (msg, ack) => {
    if (typeof ack !== "function" || room) return;
    const code = cleanCode(msg?.code);
    const id = String(msg?.pid || "").slice(0, 40);
    if (code.length < 3 || !id) return ack({ ok: false, error: "Enter a room code of 3 to 6 letters or numbers." });

    let r = rooms.get(code);
    if (!r) rooms.set(code, (r = new Room(code, msg?.mode)));
    const player = r.join(id, cleanName(msg?.name));
    if (!player) return ack({ ok: false, error: `That room is full (${MAX_PLAYERS} players).` });

    clearTimeout(leaveTimers.get(id));
    leaveTimers.delete(id);
    player.socketId = socket.id; // the socket that holds this seat now
    room = r;
    pid = id;
    socket.join(code);
    ack({
      ok: true, you: { id, color: player.color, name: player.name },
      code, mode: r.mode, createdAt: r.createdAt, now: Date.now(),
      roster: r.roster(), progress: r.progressFor(id),
    });
    socket.to(code).emit("roster", r.roster());
  });

  socket.on("pos", (p) => {
    if (!room || !finiteNumbers(p, 5)) return;
    const me = room.players.get(pid);
    if (!me) return;
    const scene = Math.round(p[4]);
    const allowed = scene >= 1 && scene <= room.progressFor(pid).maxScene;
    if (!allowed) return;
    const changedScene = me.scene !== scene;
    me.scene = scene;
    me.pos = p;
    socket.to(room.code).volatile.emit("pos", pid, p);
    if (changedScene) io.to(room.code).emit("roster", room.roster());
  });

  socket.on("answer", (m) => {
    if (room && room.answer(pid, m?.q, m?.c)) sendProgress({ type: "answer", q: m.q, c: m.c, by: pid });
  });

  socket.on("shoot", (m) => {
    if (room && room.shoot(pid, m?.b)) sendProgress({ type: "shoot", b: m.b, by: pid });
  });

  socket.on("finish", () => {
    if (room && room.finish(pid)) sendProgress({ type: "finish", by: pid });
  });

  socket.on("chat", (text) => {
    const me = room?.players.get(pid);
    const clean = cleanChat(text);
    if (me && clean) io.to(room.code).emit("chat", { id: pid, name: me.name, color: me.color, text: clean });
  });

  socket.on("disconnect", () => {
    if (!room) return;
    const r = room;
    const id = pid;
    const me = r.players.get(id);
    if (!me || me.socketId !== socket.id) return; // this seat was already taken back by a newer connection
    me.connected = false;
    io.to(r.code).emit("roster", r.roster());
    // Keep the seat for a while: phones drop their connection all the time.
    leaveTimers.set(id, setTimeout(() => {
      leaveTimers.delete(id);
      if (r.players.get(id)?.connected) return;
      r.leave(id);
      io.to(r.code).emit("left", id);
      io.to(r.code).emit("roster", r.roster());
      if (r.players.size === 0) rooms.delete(r.code);
    }, REJOIN_GRACE_MS));
  });
});

httpServer.listen(PORT, () => {
  // This computer's addresses on the Wi-Fi or cable network, for other devices to use.
  const lan = Object.values(os.networkInterfaces()).flat()
    .filter((n) => n && !n.internal && (n.family === "IPv4" || n.family === 4))
    .map((n) => `http://${n.address}:${PORT}`);
  console.log("The Trust Path is running.");
  console.log(`  On this computer:   http://localhost:${PORT}`);
  for (const url of lan) console.log(`  On the same Wi-Fi:  ${url}`);
  if (!lan.length) console.log("  (No Wi-Fi or network cable found, so other devices cannot join yet.)");
  console.log("Phones and tablets: open the Wi-Fi address in a browser, or type it into the iPhone app.");
  console.log("To stop the server, press Ctrl and C together.");
});
