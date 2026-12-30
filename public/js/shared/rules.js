// ─────────────────────────────────────────────────────────────────────────────
// GAME RULES — shared by the browser and the server.
//
// Everything that decides "what counts" is here, as plain functions over a
// plain `progress` object. Solo play runs these in the browser. In
// multiplayer the server runs the very same code and sends the result to
// everyone, so no player can disagree about the score.
//
//   progress = {
//     answers:  { [stationId]: { tries: [{ c, by, name }], resolved } },
//     bots:     { [botId]: { by, name } },          // orbs that were shot
//     maxScene: 1..9,                               // furthest unlocked cell
//     trust:    -100..100,                          // the Trust meter
//     finished: false,
//   }
//
// To change the scoring, edit applyAnswer() below.
// ─────────────────────────────────────────────────────────────────────────────
import { SCENES, QUESTIONS, BOTS, LAST_SCENE } from "../content/scenes.js";

export const MAX_PLAYERS = 6;
export const MODES = {
  coop: { name: "Together", blurb: "One shared path and one shared Trust meter." },
  versus: { name: "Friendly race", blurb: "Everyone answers alone. Highest Trust at the end leads." },
};
/** Avatar colours, handed out in joining order. */
export const PLAYER_COLORS = ["#f7c95c", "#63c7ee", "#ff8f73", "#8be0a4", "#c5a8ff", "#ffb6d2"];

export function newProgress() {
  return { answers: {}, bots: {}, maxScene: 1, trust: 0, finished: false };
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** True when every earlier question in the same scene has been resolved. */
export function stationReached(progress, st) {
  if (st.sceneId > progress.maxScene) return false;
  const scene = SCENES[st.sceneId - 1];
  for (let i = 0; i < st.index; i++) {
    if (!progress.answers[scene.stations[i].id]?.resolved) return false;
  }
  return true;
}

/** Whisper orbs still to be answered before this station's platforms appear. */
export function whispersLeft(progress, st) {
  if (!st.requireBots) return 0;
  return st.bots.filter((b) => b.kind === "whisper" && !progress.bots[b.id]).length;
}

export function sceneComplete(progress, sceneId) {
  return SCENES[sceneId - 1].stations.every((st) => progress.answers[st.id]?.resolved);
}

/** The question a player in this scene is working on, or null if all are done. */
export function currentStation(progress, sceneId) {
  return SCENES[sceneId - 1].stations.find((st) => !progress.answers[st.id]?.resolved) || null;
}

/**
 * A player stood on an answer platform.
 * Scoring: only the FIRST answer to each question moves the Trust meter, up
 * or down by the question's weight. Wrong platforms fall away and the player
 * may try again, which opens the path but does not change the score.
 * Returns true if the answer was accepted.
 */
export function applyAnswer(progress, stationId, choiceId, by = "", name = "") {
  const st = QUESTIONS.get(stationId);
  const choice = st?.choices.find((c) => c.id === choiceId);
  if (!st || !choice) return false;
  if (!stationReached(progress, st) || whispersLeft(progress, st) > 0) return false;

  const a = (progress.answers[stationId] ||= { tries: [], resolved: false });
  if (a.resolved || a.tries.some((t) => t.c === choiceId)) return false;

  const first = a.tries.length === 0;
  a.tries.push({ c: choiceId, by, name });
  if (first) progress.trust = clamp(progress.trust + (choice.correct ? st.weight : -st.weight), -100, 100);
  if (choice.correct) {
    a.resolved = true;
    if (sceneComplete(progress, st.sceneId)) {
      progress.maxScene = Math.max(progress.maxScene, Math.min(LAST_SCENE, st.sceneId + 1));
    }
  }
  return true;
}

/** A player shot an orb. Returns true if it had not been shot before. */
export function applyShot(progress, botId, by = "", name = "") {
  const bot = BOTS.get(botId);
  if (!bot || progress.bots[botId]) return false;
  if (!stationReached(progress, QUESTIONS.get(bot.stationId))) return false;
  progress.bots[botId] = { by, name };
  return true;
}

export function applyFinish(progress) {
  if (!sceneComplete(progress, LAST_SCENE) || progress.finished) return false;
  progress.finished = true;
  return true;
}

export const versesFound = (progress) => Object.keys(progress.bots).length;
export const totalVerses = () => BOTS.size;

/** The path taken: one entry per question, in story order. */
export function pathOf(progress) {
  const out = [];
  for (const scene of SCENES) {
    for (const st of scene.stations) {
      const a = progress.answers[st.id];
      if (!a || !a.tries.length) continue;
      const first = st.choices.find((c) => c.id === a.tries[0].c);
      out.push({
        sceneId: scene.id, stationId: st.id, prompt: st.prompt,
        choice: first.text, short: first.short, correct: !!first.correct,
        name: a.tries[0].name, weight: st.weight,
      });
    }
  }
  return out;
}

// ── tidy what players type ──────────────────────────────────────────────────
export const cleanName = (s) => String(s ?? "").replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, 14) || "Traveler";
export const cleanCode = (s) => String(s ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
export const cleanChat = (s) => String(s ?? "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, 140);

// ─────────────────────────────────────────────────────────────────────────────
// A ROOM is one group of up to six players.
//   "coop"   — one shared progress object for the whole room.
//   "versus" — every player keeps their own progress; scores are compared.
// The server keeps one Room per room code. Solo play uses a Room of one.
// ─────────────────────────────────────────────────────────────────────────────
export class Room {
  constructor(code, mode = "coop") {
    this.code = code;
    this.mode = mode === "versus" ? "versus" : "coop";
    this.createdAt = Date.now();
    this.shared = newProgress();
    this.players = new Map(); // player id → player
  }

  join(pid, name) {
    let p = this.players.get(pid);
    if (!p) {
      if (this.players.size >= MAX_PLAYERS) return null;
      const taken = new Set([...this.players.values()].map((q) => q.color));
      let color = 0;
      while (taken.has(color)) color++;
      p = { id: pid, name: cleanName(name), color, scene: 1, pos: null, progress: newProgress(), connected: true };
      this.players.set(pid, p);
    } else {
      p.connected = true;
      if (name) p.name = cleanName(name);
    }
    return p;
  }

  leave(pid) { this.players.delete(pid); }

  get connectedCount() {
    let n = 0;
    for (const p of this.players.values()) if (p.connected) n++;
    return n;
  }

  /** The progress object a given player plays against. */
  progressFor(pid) {
    if (this.mode === "coop") return this.shared;
    return this.players.get(pid)?.progress || null;
  }

  answer(pid, stationId, choiceId) {
    const p = this.players.get(pid);
    return !!p && applyAnswer(this.progressFor(pid), stationId, choiceId, pid, p.name);
  }

  shoot(pid, botId) {
    const p = this.players.get(pid);
    return !!p && applyShot(this.progressFor(pid), botId, pid, p.name);
  }

  finish(pid) {
    const pr = this.progressFor(pid);
    return !!pr && applyFinish(pr);
  }

  /** Public list of players for the scoreboard and the map. */
  roster() {
    return [...this.players.values()].map((p) => {
      const pr = this.progressFor(p.id);
      return {
        id: p.id, name: p.name, color: p.color, scene: p.scene, connected: p.connected,
        trust: pr.trust, verses: versesFound(pr), finished: pr.finished,
      };
    });
  }

  /** The group's overall Trust: the shared meter, or the average in a race. */
  groupTrust() {
    if (this.mode === "coop") return this.shared.trust;
    const all = [...this.players.values()];
    if (!all.length) return 0;
    return Math.round(all.reduce((s, p) => s + p.progress.trust, 0) / all.length);
  }
}
