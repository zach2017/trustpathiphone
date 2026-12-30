// ─────────────────────────────────────────────────────────────────────────────
// START HERE — builds the pieces, runs the title screen, and saves progress.
//
// Useful address options:
//   ?room=EDEN            open the "Walk together" panel with a code filled in
//   ?server=https://host  use a multiplayer server at another address
//   ?app                  show the screens the iPhone app shows, in a browser
//   ?test                 for automated tests: no frame loop, no fades
//
// Inside the iPhone app the game files are packed into the app itself, so
// there is no server at "this page's address". The app therefore asks for the
// game server's address in the "Walk together" panel and remembers it.
// ─────────────────────────────────────────────────────────────────────────────
import { Hud } from "./ui/hud.js";
import { Input } from "./engine/input.js";
import { AudioEngine } from "./engine/audio.js";
import { Session } from "./net/session.js";
import { Game } from "./game/game.js";
import { SCENES } from "./content/scenes.js";
import { TRANSLATION } from "./content/verses.js";
import { cleanName, cleanCode } from "./shared/rules.js";
import { normalizeServer } from "./net/address.js";

const SAVE_KEY = "trust-path.save.v1";
const SERVER_KEY = "trust-path.server.v1";   // the game server address typed into the iPhone app
const params = new URLSearchParams(location.search);
const TEST = params.has("test");
// True inside the iPhone app. Capacitor (the wrapper that makes the app) serves
// these files from capacitor://localhost and adds window.Capacitor.
const IN_APP = location.protocol === "capacitor:" || !!window.Capacitor?.isNativePlatform?.() || params.has("app");
const $ = (id) => document.getElementById(id);

// Saved on this device only. Storage can be missing or blocked, so every use is guarded.
function loadSave() { try { return JSON.parse(localStorage.getItem(SAVE_KEY) || "null"); } catch { return null; } }
function writeSave(data) { try { localStorage.setItem(SAVE_KEY, JSON.stringify(data)); } catch {} }
function clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch {} }

async function start(carried) {
  const hud = new Hud();
  hud.instant = TEST;
  const audio = new AudioEngine();
  const input = new Input({ canvas: $("view"), joy: $("joy"), knob: $("knob"), btnJump: $("btnJump"), btnFire: $("btnFire") });
  const session = new Session();
  input.onTouchMode = (v) => document.body.classList.toggle("touch", v);
  document.body.classList.toggle("touch", input.touch);
  input.onAnyPress = () => audio.start();

  // Wait briefly for the fonts so that signs in the world are drawn with them.
  try { await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1200))]); } catch {}

  // `carried` is state handed over when the page is refreshed with a new version.
  let save = (carried && carried.progress ? carried : null) || loadSave();
  let prefs = { sound: save?.sound !== false, speed: save?.speed || 3 };
  audio.setOn(prefs.sound);

  session.startSolo(save?.name || "Traveler", save?.progress);
  let game;
  try {
    game = new Game({ canvas: $("view"), hud, input, audio, session, manual: TEST });
  } catch (err) {
    console.error(err);
    $("lobbyMsg").textContent = "This device or browser could not start 3D graphics (WebGL), so the game cannot run here.";
    $("btnSolo").textContent = "Unavailable";
    return;
  }
  game.lookSpeed = prefs.speed;
  game.showBackdrop(save?.scene || 1);
  window.trustPath = { game, session, hud, input, audio }; // handy in the browser console

  const persist = () => {
    const base = { name: session.me.name, sound: prefs.sound, speed: prefs.speed };
    if (session.mode === "solo") writeSave({ ...base, progress: session.progress, scene: game.sceneId });
    else writeSave({ ...(loadSave() || {}), ...base }); // keep the solo journey, update the name
  };
  const snapshot = () => ({
    name: session.me.name, sound: prefs.sound, speed: prefs.speed, playing: game.playing && session.mode === "solo",
    progress: session.mode === "solo" ? session.progress : undefined, scene: game.sceneId,
  });
  window.claude?.hot?.snapshot?.(snapshot);
  session.on("progress", persist);
  game.onSceneChange = persist;

  // ── title screen ──
  const grid = $("lobbyGrid");
  for (const s of SCENES) {
    const li = document.createElement("li"), b = document.createElement("b"), t = document.createElement("span");
    li.className = "r" + s.row;
    b.textContent = String(s.id);
    t.textContent = s.title;
    li.append(b, t);
    grid.append(li);
  }
  $("lobbyFine").textContent = `Scripture: ${TRANSLATION.name}. ${TRANSLATION.note}`;
  $("playerName").value = save?.name && save.name !== "Traveler" ? save.name : (params.get("name") || "");
  const say = (text) => { $("lobbyMsg").textContent = text || ""; };
  const nameNow = () => cleanName($("playerName").value);

  const showResume = () => {
    const r = $("resume");
    const started = save?.progress && Object.keys(save.progress.answers || {}).length > 0;
    r.hidden = !started;
    if (!started) return;
    r.replaceChildren(document.createTextNode(`You were at scene ${save.scene || 1}. `));
    const again = document.createElement("button");
    again.type = "button";
    again.textContent = "Start over instead";
    again.addEventListener("click", () => {
      clearSave(); save = null;
      session.startSolo(nameNow());
      game.progress = session.progress;
      game.showBackdrop(1);
      $("btnSolo").textContent = "Walk alone";
      showResume();
    });
    r.append(again);
    $("btnSolo").textContent = "Continue alone";
  };
  $("btnSolo").textContent = "Walk alone";
  showResume();
  $("btnSolo").disabled = false; $("btnTogether").disabled = false; // the game is ready
  $("lobbyMsg").textContent = "";

  const enter = (sceneId) => {
    hud.close(); // the title screen
    game.begin(sceneId);
    persist();
  };

  $("lobbyForm").addEventListener("submit", (e) => {
    e.preventDefault();
    audio.start();
    const p = session.room.players.get("me");
    p.name = session.me.name = nameNow();
    enter(save?.scene || 1);
  });

  $("btnTogether").addEventListener("click", () => {
    const open = $("together").hidden;
    $("together").hidden = !open;
    $("btnTogether").setAttribute("aria-expanded", String(open));
    if (open && !$("togetherForm").hidden) ($("serverRow").hidden || $("serverAddr").value ? $("roomCode") : $("serverAddr")).focus();
  });
  if (params.get("room")) { $("together").hidden = false; $("roomCode").value = cleanCode(params.get("room")); }
  // A copy published as a Claude artifact cannot reach a game server, so say that plainly instead of failing.
  if (window.claude?.use && !params.get("server")) {
    $("togetherForm").hidden = true;
    $("togetherNote").hidden = false;
    $("togetherNote").textContent = "This hosted copy is for one player. To walk together, run the game server from the project files (npm install, then npm start) and open the game from there.";
  }
  // The iPhone app carries the game but not the server, so it asks where the server is.
  const askServer = IN_APP && !params.get("server");
  if (askServer) {
    $("serverRow").hidden = false;
    try { $("serverAddr").value = localStorage.getItem(SERVER_KEY) || ""; } catch {}
  }
  // "Go" on the phone keyboard inside this panel means "join", not "walk alone".
  $("together").addEventListener("keydown", (e) => {
    if (e.key !== "Enter" || e.target?.tagName !== "INPUT" || e.target.type === "radio") return;
    e.preventDefault();
    e.target.blur();
    $("btnJoin").click();
  });

  $("btnJoin").addEventListener("click", async () => {
    audio.start();
    let url = params.get("server") || "";
    if (askServer) {
      const server = normalizeServer($("serverAddr").value);
      if (!server.ok) return say(server.error);
      url = server.url;
      $("serverAddr").value = url;                       // show the tidied address
      try { localStorage.setItem(SERVER_KEY, url); } catch {}
    }
    const code = cleanCode($("roomCode").value);
    if (code.length < 3) return say("Enter a room code of 3 to 6 letters or numbers.");
    say("Joining…");
    $("btnJoin").disabled = true;
    const res = await session.connect({
      url, code, name: nameNow(),
      mode: $("modeVersus").checked ? "versus" : "coop",
    });
    $("btnJoin").disabled = false;
    if (!res.ok) {
      // The first time an app talks to a computer on the Wi-Fi, iPhone asks the player for permission.
      const firstAsk = askServer && res.reason === "unreachable" ? " If iPhone just asked about devices on your local network, tap Allow, then try again." : "";
      return say(res.error + firstAsk);
    }
    say("");
    game.progress = session.progress;
    // Join the others where they are, or pick up your own race.
    const friend = session.roster.find((p) => p.id !== session.me.id && p.connected !== false);
    enter(session.mode === "coop" && friend ? friend.scene : session.progress.maxScene);
    hud.toast(`Room ${session.code}. ${session.roster.length} here.`);
    $("btnChat").hidden = false;
  });

  // ── buttons on the in-game display ──
  $("btnMap").addEventListener("click", () => game.openMap());
  $("btnVerses").addEventListener("click", () => hud.openJournal(game.progress, session.mode !== "solo"));
  const openMenu = () => hud.openMenu({
    sound: prefs.sound, speed: prefs.speed, mode: session.mode, code: session.code,
    players: session.roster.length, finished: game.progress.finished,
  });
  $("btnMenu").addEventListener("click", openMenu);

  hud.on.sound = () => { prefs.sound = !prefs.sound; audio.setOn(prefs.sound); persist(); openMenu(); };
  hud.on.speed = (d) => { prefs.speed = Math.max(1, Math.min(5, prefs.speed + d)); game.lookSpeed = prefs.speed; persist(); openMenu(); };
  hud.on.summary = () => game.openSummary();
  hud.on.restart = () => {
    if (session.mode !== "solo") return;
    clearSave(); save = null;
    session.startSolo(session.me.name);
    game.begin(1);
    persist();
  };
  hud.on.leave = () => { session.leave(); location.reload(); };

  // ── chat (multiplayer only) ──
  const chat = (open) => {
    $("chatForm").hidden = !open;
    if (open) { input.releaseLock(); $("chatInput").focus(); } else $("chatInput").blur();
  };
  $("btnChat").addEventListener("click", () => chat($("chatForm").hidden));
  $("chatForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const text = $("chatInput").value.trim();
    if (text) session.chat(text);
    $("chatInput").value = "";
    chat(false);
  });
  $("chatInput").addEventListener("keydown", (e) => { if (e.key === "Escape") chat(false); });

  // ── keyboard shortcuts ──
  input.onKey = (code) => {
    if (!game.playing) return;
    if (hud.cardOpen) { if (code === "Enter" || code === "KeyE" || code === "Escape") hud.dismissCard(); return; }
    if (hud.overlay) { if (code === "Escape" || code === "KeyM") hud.close(); return; }
    if (code === "KeyM") game.openMap();
    else if (code === "KeyJ") hud.openJournal(game.progress, session.mode !== "solo");
    else if (code === "Escape" || code === "KeyP") openMenu();
    else if ((code === "KeyT" || code === "Enter") && session.online) chat(true);
  };

  // ── good manners on a phone ──
  // Out of sight (another app, a locked screen): stop the music. Back again: carry on.
  document.addEventListener("visibilitychange", () => { if (document.hidden) audio.pause(); else if (audio.ctx) audio.start(); });
  // When the on-screen keyboard closes, an iPhone can leave the page nudged upward. Put it back.
  document.addEventListener("focusout", () => setTimeout(() => {
    const stillTyping = /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName || "");
    if (!stillTyping) window.scrollTo(0, 0);
  }, 60));

  // Picking up exactly where a refreshed page left off.
  if (carried && carried.playing) enter(carried.scene || 1);
}

const hot = window.claude?.hot;
if (hot?.ready) hot.ready(start); else start(hot?.data ?? {});
