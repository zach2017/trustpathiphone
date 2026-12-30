// ─────────────────────────────────────────────────────────────────────────────
// HUD — everything drawn in HTML on top of the 3D view: the Trust meter, the
// question card, verse cards, the map of the nine scenes, the menu, the
// end summary. The game calls these methods; nothing here touches Three.js.
//
// Names typed by other players are always set with textContent, never as HTML.
// ─────────────────────────────────────────────────────────────────────────────
import { SCENES, ROWS, LETTERS, CLOSING_VERSE } from "../content/scenes.js";
import { verse, TRANSLATION } from "../content/verses.js";
import { LETTER_COLORS } from "../config.js";
import { MODES, PLAYER_COLORS, sceneComplete, versesFound, totalVerses } from "../shared/rules.js";

const $ = (id) => document.getElementById(id);
function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}
export const signed = (n) => (n > 0 ? "+" : n < 0 ? "−" : "") + Math.abs(n);
const colorOf = (i) => PLAYER_COLORS[i % PLAYER_COLORS.length];

export class Hud {
  constructor() {
    this.instant = false;     // tests set this to skip fades and waits
    this.overlay = "lobby";   // which full-screen panel is open, if any
    this.cardOpen = false;
    this.cards = [];
    this.captions = [];
    this.captionLeft = 0;
    this.trust = 0;
    this.questionId = null;
    this.on = {};             // callbacks set by main.js: sound, speed, restart, leave, summary, overlay, card

    $("cardOk").addEventListener("click", () => this.dismissCard());
    $("card").addEventListener("pointerdown", (e) => { if (e.target === $("card")) this.dismissCard(); });
    for (const b of document.querySelectorAll("[data-close]")) b.addEventListener("click", () => this.close());
    $("qToggle").addEventListener("click", () => this.fold(!$("question").classList.contains("folded")));
    $("mHow").addEventListener("click", () => {
      const open = $("howText").hidden;
      $("howText").hidden = !open;
      $("mHow").setAttribute("aria-expanded", String(open));
    });
    $("mSound").addEventListener("click", () => this.on.sound?.());
    $("mSlower").addEventListener("click", () => this.on.speed?.(-1));
    $("mFaster").addEventListener("click", () => this.on.speed?.(1));
    $("mRestart").addEventListener("click", () => { $("confirmRestart").hidden = false; });
    $("mRestartNo").addEventListener("click", () => { $("confirmRestart").hidden = true; });
    $("mRestartYes").addEventListener("click", () => { $("confirmRestart").hidden = true; this.close(); this.on.restart?.(); });
    $("mLeave").addEventListener("click", () => { this.close(); this.on.leave?.(); });
    $("mSummary").addEventListener("click", () => { this.close(); this.on.summary?.(); });
    $("sumAgain").addEventListener("click", () => { this.close(); this.on.restart?.(); });
  }

  /** True while a card or panel should hold the player still. */
  get blocking() { return this.cardOpen || this.overlay != null; }

  show(v = true) { $("hud").hidden = !v; }

  /**
   * The band of the screen left clear for the action, in pixels from the top:
   * below the Trust meter and above the question card or the touch controls.
   * The game aims its camera at the middle of this band.
   */
  freeBand(touch) {
    const h = window.innerHeight;
    let top = Math.max($("top").getBoundingClientRect().bottom, $("trust").getBoundingClientRect().bottom);
    if (!$("caption").hidden && h > 480) top = Math.max(top, $("caption").getBoundingClientRect().bottom);
    let bottom = h;
    if ($("hud").hidden) return { top: 0, bottom: h, h };
    if (!$("question").hidden) bottom = $("question").getBoundingClientRect().top;
    else if (touch && h > 480) bottom = $("joy").getBoundingClientRect().top;
    return { top, bottom, h };
  }

  /** Move the crosshair to where the camera is aiming. */
  setAim(yPx) { $("crosshair").style.top = yPx + "px"; }

  // ── top bar ──
  setScene(def) {
    $("sceneTitle").textContent = `${def.id} · ${def.title}`;
    $("sceneRef").textContent = `${def.sub} · ${def.ref}`;
  }

  /** The big scene name that appears for a moment on arrival. */
  sceneCard(def) {
    const c = $("sceneCard");
    $("scNo").textContent = `Scene ${def.id} of ${SCENES.length} · ${def.sub}`;
    $("scTitle").textContent = def.title;
    $("scRef").textContent = def.ref;
    c.hidden = true;
    void c.offsetWidth; // restart the animation
    c.hidden = false;
    clearTimeout(this.sceneCardTimer);
    this.sceneCardTimer = setTimeout(() => { c.hidden = true; }, 4300);
  }

  setTrust(v) {
    const t = $("trust"), pct = 50 + v / 2;
    t.querySelector(".mark").style.left = pct + "%";
    const fill = t.querySelector(".fill");
    fill.style.left = Math.min(50, pct) + "%";
    fill.style.width = Math.abs(pct - 50) + "%";
    fill.style.background = v >= 0 ? "var(--light)" : "var(--self)";
    $("trustVal").textContent = signed(v);
    t.setAttribute("aria-valuenow", String(v));
    if (v !== this.trust) {
      t.classList.remove("up", "down");
      void t.offsetWidth;
      t.classList.add(v > this.trust ? "up" : "down");
    }
    this.trust = v;
  }

  setVerses(n) { $("verseCount").textContent = `${n}/${totalVerses()}`; }

  /** Who is in the room. Hidden when playing alone. */
  setPlayers(roster, meId, mode) {
    const box = $("players");
    box.replaceChildren();
    if (mode === "solo") return;
    for (const p of roster) {
      const chip = el("span", "chip" + (p.connected === false ? " away" : ""));
      const dot = el("span", "dot");
      dot.style.background = colorOf(p.color);
      chip.append(dot, el("span", null, p.id === meId ? "You" : p.name));
      chip.append(el("b", null, mode === "versus" ? signed(p.trust) : "· " + p.scene));
      box.append(chip);
    }
  }

  // ── narration ──
  /** Queue a line of narration: { text, ref } or { verse: "Genesis 1:3" }. */
  caption(item) {
    if (!item) return;
    const c = item.verse ? { text: verse(item.verse).text, ref: verse(item.verse).ref } : item;
    if (c.text) this.captions.push(c);
  }

  clearCaptions() { this.captions.length = 0; this.captionLeft = 0; $("caption").hidden = true; }

  /** Called every frame. Narration waits while a card is open. */
  update(dt) {
    if (this.cardOpen) return;
    if (this.captionLeft > 0) {
      this.captionLeft -= dt;
      if (this.captionLeft <= 0 && !this.captions.length) $("caption").hidden = true;
      return;
    }
    const c = this.captions.shift();
    if (!c) return;
    const box = $("caption");
    box.querySelector("p").textContent = c.text;
    box.querySelector("cite").textContent = c.ref || "";
    box.hidden = true; void box.offsetWidth; box.hidden = false;
    this.captionLeft = Math.min(9, Math.max(3.6, 2.4 + c.text.length * 0.055));
  }

  // ── the question ──
  /** Show the current question, or hide it with question(null). */
  question(st, progress, whispers = 0) {
    const box = $("question");
    if (!st) { box.hidden = true; this.questionId = null; return; }
    box.hidden = false;
    const list = $("qChoices");
    list.replaceChildren();
    if (whispers > 0) {
      $("qPrompt").textContent = "Answer the whispers first.";
      $("qHow").textContent = `Shoot each green orb and read what is written. ${whispers} left.`;
    } else {
      $("qPrompt").textContent = st.prompt;
      const tried = new Set((progress.answers[st.id]?.tries || []).map((t) => t.c));
      st.choices.forEach((c, i) => {
        const li = el("li");
        li.dataset.state = tried.has(c.id) ? (c.correct ? "right" : "wrong") : "open";
        const b = el("b", null, LETTERS[i]);
        b.style.setProperty("--c", LETTER_COLORS[i]);
        li.append(b, el("span", null, c.text));
        list.append(li);
      });
      $("qHow").textContent = "Jump onto the platform you believe, and stay on it.";
    }
    const key = st.id + (whispers > 0 ? ":w" : "");
    if (this.questionId !== key) { this.questionId = key; this.fold(false); }
  }

  fold(v) {
    $("question").classList.toggle("folded", v);
    $("qToggle").setAttribute("aria-expanded", String(!v));
  }

  hint(text) {
    const h = $("hint");
    if (h.textContent === (text || "") && h.hidden === !text) return;
    h.textContent = text || "";
    h.hidden = !text;
  }

  toast(text, kind = "") {
    const box = $("toasts");
    const t = el("div", "toast " + kind, text);
    box.append(t);
    while (box.children.length > 3) box.firstChild.remove();
    setTimeout(() => t.remove(), 3400);
  }

  // ── verse and answer cards ──
  /**
   * Queue a card. Fields: eyebrow, claim, claimKind, verdict, verdictKind,
   * written, verse, ref, compare { label, text, ref }, note, delta, deltaKind.
   */
  card(data) {
    this.cards.push(data);
    if (!this.cardOpen) this.nextCard();
  }

  nextCard() {
    const d = this.cards.shift();
    if (!d) return;
    const set = (id, text, cls) => {
      const e = $(id);
      e.hidden = !text;
      e.textContent = text || "";
      if (cls != null) e.className = cls;
    };
    set("cardEyebrow", d.eyebrow);
    set("cardClaim", d.claim, "claim " + (d.claimKind || ""));
    set("cardVerdict", d.verdict, "verdict " + (d.verdictKind || ""));
    $("cardWritten").hidden = !d.written;
    $("cardVerse").textContent = d.verse;
    $("cardRef").textContent = `${d.ref} · ${TRANSLATION.id}`;
    const cmp = $("cardCompare");
    cmp.hidden = !d.compare;
    if (d.compare) {
      cmp.querySelector(".eyebrow").textContent = d.compare.label;
      cmp.querySelector("blockquote").textContent = d.compare.text;
      cmp.querySelector("cite").textContent = `${d.compare.ref} · ${TRANSLATION.id}`;
    }
    set("cardNote", d.note, "note");
    set("cardDelta", d.delta, "delta " + (d.deltaKind || ""));
    $("card").hidden = false;
    $("card").querySelector(".sheet").scrollTop = 0;
    this.cardOpen = true;
    this.cardAt = performance.now();
    this.on.card?.(d);
  }

  dismissCard() {
    if (!this.cardOpen) return;
    // Ignore the press that was already under way when the card appeared.
    if (!this.instant && performance.now() - this.cardAt < 450) return;
    $("card").hidden = true;
    this.cardOpen = false;
    if (this.cards.length) this.nextCard(); else this.on.card?.(null);
  }

  // ── full-screen panels ──
  open(name) {
    if (this.overlay && this.overlay !== name) $(this.overlay).hidden = true;
    this.overlay = name;
    $(name).hidden = false;
    this.on.overlay?.(name);
  }

  close() {
    if (!this.overlay) return;
    $(this.overlay).hidden = true;
    this.overlay = null;
    this.on.overlay?.(null);
  }

  /** The 3×3 grid. `onGo(sceneId)` is called when an open scene is chosen. */
  openMap({ progress, roster, current, meId, onGo }) {
    const grid = $("mapGrid");
    grid.replaceChildren();
    for (const row of ROWS) {
      const r = el("div", "maprow");
      const h = el("h3", null, row.title);
      h.append(el("span", null, row.ref));
      const cells = el("div", "cells");
      for (const s of SCENES.filter((x) => x.row === row.row)) {
        const open = s.id <= progress.maxScene, done = sceneComplete(progress, s.id);
        const b = el("button", "cell" + (s.id === current ? " here" : "") + (done ? " done" : ""));
        b.type = "button";
        b.disabled = !open;
        b.append(el("span", "n", String(s.id)), el("span", "t", s.title),
          el("span", "s", s.id === current ? "You are here" : done ? "Done" : open ? "Open" : "Locked"));
        const who = el("span", "who");
        for (const p of roster) {
          if (p.scene !== s.id || p.id === meId || p.connected === false) continue;
          const dot = el("i");
          dot.style.background = colorOf(p.color);
          dot.title = p.name;
          who.append(dot);
        }
        b.append(who);
        b.addEventListener("click", () => { this.close(); if (s.id !== current) onGo(s.id); });
        cells.append(b);
      }
      r.append(h, cells);
      grid.append(r);
    }
    this.open("map");
  }

  openJournal(progress, multiplayer) {
    const list = $("journalList");
    list.replaceChildren();
    for (const s of SCENES) {
      const found = s.stations.flatMap((st) => st.bots).filter((b) => progress.bots[b.id]);
      if (!found.length) continue;
      list.append(el("h3", null, `${s.id} · ${s.title}`));
      for (const b of found) {
        const v = verse(b.verse), rec = progress.bots[b.id];
        const item = el("div");
        item.append(el("p", null, v.text), el("cite", null, `${v.ref} · ${TRANSLATION.id}` + (multiplayer && rec.name ? ` · found by ${rec.name}` : "")));
        list.append(item);
      }
    }
    const n = versesFound(progress);
    $("journalCount").textContent = n ? `${n} of ${totalVerses()} orbs opened.` : "Shoot a glowing orb to open your first verse.";
    this.open("journal");
  }

  openMenu({ sound, speed, mode, code, players, finished }) {
    $("mSound").textContent = sound ? "Sound: on" : "Sound: off";
    $("mSound").setAttribute("aria-pressed", String(sound));
    $("mSpeed").textContent = String(speed);
    $("confirmRestart").hidden = true;
    const online = mode !== "solo";
    $("roomInfo").textContent = online ? `Room ${code} · ${MODES[mode].name} · ${players} playing` : "Walking alone. Your place is saved on this device.";
    $("mRestart").hidden = online;
    $("mLeave").hidden = !online;
    $("mSummary").hidden = !finished;
    this.open("menu");
  }

  /** data = { trust, mode, players, path, found, canRestart, onMap } */
  openSummary(data) {
    const t = data.trust;
    const meter = $("sumMeter");
    meter.replaceChildren();
    const track = el("div", "track"), mark = el("div", "mark");
    mark.style.left = 50 + t / 2 + "%";
    track.append(mark);
    meter.append(el("span", null, "Self"), track, el("span", null, "God"), el("b", null, signed(t)));
    $("sumTitle").textContent = data.mode === "coop" ? "The path your group took" : "The path you took";
    $("sumLine").textContent =
      t >= 75 ? "You stood on God’s word nearly every time."
      : t >= 25 ? "You leaned toward God’s word, with some steps of your own."
      : t > -25 ? "Your path was divided between God’s word and your own."
      : "Your first steps mostly trusted yourself. The promise at the end was spoken for this path too.";
    const players = $("sumPlayers");
    players.replaceChildren();
    if (data.mode !== "solo") {
      if (data.mode === "versus") players.append(el("p", "quiet", `Group Trust, averaged: ${signed(data.groupTrust)}`));
      for (const p of [...data.players].sort((a, b) => b.trust - a.trust)) {
        const row = el("div"), dot = el("i");
        dot.style.background = colorOf(p.color);
        row.append(dot, el("span", null, p.name + (p.finished ? "" : " (still walking)")));
        if (data.mode === "versus") row.append(el("b", null, signed(p.trust)));
        players.append(row);
      }
    }
    const path = $("sumPath");
    path.replaceChildren();
    for (const step of data.path) {
      const li = el("li", step.correct ? "god" : "selfish");
      const body = el("div");
      body.append(el("div", "q", `${step.sceneId} · ${step.prompt}`),
        el("div", "a", step.choice + (data.mode === "coop" && step.name ? ` (${step.name})` : "")));
      li.append(el("span", "tag", step.correct ? "✓" : "×"), body);
      path.append(li);
    }
    $("sumVerses").textContent = `Verses opened: ${data.found} of ${totalVerses()}.`;
    const v = verse(CLOSING_VERSE);
    $("sumVerse").textContent = v.text;
    $("sumRef").textContent = `${v.ref} · ${TRANSLATION.id}`;
    $("sumAgain").hidden = !data.canRestart;
    $("sumMap").onclick = () => { this.close(); data.onMap(); };
    this.open("summary");
  }

  // ── chat and connection ──
  chatLine(m) {
    const log = $("chatLog");
    const line = el("div"), who = el("b", null, m.name + ": ");
    who.style.color = colorOf(m.color);
    line.append(who, el("span", null, m.text));
    log.append(line);
    while (log.children.length > 5) log.firstChild.remove();
    setTimeout(() => line.remove(), 9000);
  }

  net(reconnecting) { $("net").hidden = !reconnecting; }

  // ── screen fades ──
  /** Fade to dark (true) or back (false). Resolves when the fade is done. */
  fade(on) {
    const f = $("fade");
    f.style.background = "";
    f.style.transition = "";
    f.classList.toggle("on", on);
    return this.instant ? Promise.resolve() : new Promise((r) => setTimeout(r, 430));
  }

  /** A burst of colour that fades away, for "Let there be light". */
  flash(color, seconds) {
    if (this.instant || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const f = $("fade");
    f.style.transition = "opacity 0.18s ease";
    f.style.background = color;
    f.classList.add("on");
    setTimeout(() => {
      f.style.transition = `opacity ${seconds}s ease`;
      f.classList.remove("on");
      setTimeout(() => { f.style.transition = ""; f.style.background = ""; }, seconds * 1000 + 50);
    }, 200);
  }
}
