// ─────────────────────────────────────────────────────────────────────────────
// THE GAME — ties everything together and runs the frame loop.
//
// HOW THE PIECES FIT
//   content/scenes.js      what is asked and what is written (data only)
//   shared/rules.js        what counts: scoring, unlocking, gates
//   net/session.js         who keeps the shared state (this browser, or the server)
//   game/level.js          where terraces, platforms and stairs go
//   game/environments.js   how each scene looks and what happens in it
//   game/station.js, bots.js, portal.js   the things you interact with
//   ui/hud.js              everything drawn in HTML
//
// THE ONE RULE: the world on screen only ever mirrors `progress`.
// A player acts → session.answer()/shoot() → the rules change `progress` →
// onProgress() below shows whatever is new. Solo, online, late joiners and
// revisited scenes all go through that same path.
//
// ADDING A SCENE: add it to content/scenes.js, add ENV[id] to
// game/environments.js, and run `npm run verses`. Nothing here needs to change.
// ─────────────────────────────────────────────────────────────────────────────
import * as THREE from "../lib/three.js";
import { CONFIG } from "../config.js";
import { QUESTIONS, LAST_SCENE, sceneById } from "../content/scenes.js";
import { verse } from "../content/verses.js";
import { sceneComplete, currentStation, whispersLeft, versesFound, pathOf } from "../shared/rules.js";
import { World, Player, Collider } from "../engine/physics.js";
import { CameraRig } from "../engine/camera.js";
import { Particles } from "../engine/particles.js";
import { Tweens, rng, clamp, easeInOut, dampAngle } from "../engine/util.js";
import { makeGlow } from "../engine/labels.js";
import { buildLevel, polar } from "./level.js";
import { Station } from "./station.js";
import { Bots } from "./bots.js";
import { Portal } from "./portal.js";
import { ENV, ATMOS } from "./environments.js";
import { makeAvatar, RemotePlayers } from "./avatars.js";
import { G, basic, part, starfield } from "./props.js";

const SKY_VERT = /* glsl */ `
  varying vec3 vDir;
  void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const SKY_FRAG = /* glsl */ `
  uniform vec3 top; uniform vec3 mid; uniform vec3 bot;
  varying vec3 vDir;
  void main() {
    float h = normalize(vDir).y;
    vec3 c = h > 0.0 ? mix(mid, top, smoothstep(0.0, 0.6, h)) : mix(mid, bot, smoothstep(0.0, 0.3, -h));
    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
  }`;

const COLOR_KEYS = ["top", "mid", "bot", "fog", "hemiSky", "hemiGround", "sunColor", "water"];
const NUMBER_KEYS = ["near", "far", "hemi", "sun", "stars"];
function atmosFrom(def) {
  const a = {};
  for (const k of COLOR_KEYS) a[k] = new THREE.Color(def[k]);
  for (const k of NUMBER_KEYS) a[k] = def[k];
  return a;
}

const v3 = new THREE.Vector3();

export class Game {
  constructor({ canvas, hud, input, audio, session, manual = false }) {
    this.canvas = canvas; this.hud = hud; this.input = input; this.audio = audio; this.session = session;
    this.manual = manual;     // tests step the clock themselves and draw only when asked
    this.progress = session.progress;
    this.time = 0;
    this.playing = false;     // false while the title screen is up
    this.busy = false;        // true during a scene change
    this.lookSpeed = 3;       // 1..5, from the menu
    this.sceneId = 0;
    this.onSceneChange = null;

    // ── renderer and the things every scene shares ──
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(0x000000, 10, 100);
    this.camera = new THREE.PerspectiveCamera(60, 1, 0.1, 1000);
    this.rig = new CameraRig(this.camera, CONFIG.camera);

    this.sky = new THREE.Mesh(
      new THREE.SphereGeometry(480, 24, 14),
      new THREE.ShaderMaterial({
        vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, side: THREE.BackSide, depthWrite: false, fog: false,
        uniforms: { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, bot: { value: new THREE.Color() } },
      }),
    );
    this.sky.renderOrder = -10;
    this.sky.frustumCulled = false;
    this.water = new THREE.Mesh(new THREE.CircleGeometry(460, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x224466 }));
    this.water.position.y = CONFIG.layout.waterY;
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1);
    this.sun = new THREE.DirectionalLight(0xffffff, 1);
    this.sun.position.set(-35, 70, 45);
    this.stars = starfield(rng(7));
    this.scene.add(this.sky, this.water, this.hemi, this.sun, this.stars);

    this.glow = new Particles(this.scene, 1800, true);
    this.soft = new Particles(this.scene, 800, false);
    this.world = new World();
    this.player = new Player(CONFIG.player);
    this.tweens = new Tweens();
    this.atmos = atmosFrom(ATMOS.void);
    this.atmosJob = null;

    this.avatar = makeAvatar(session.me.color, null);
    this.shadow = part(G.disc(), basic(0x000000, { transparent: true, opacity: 0.3, depthWrite: false }), 0.55, 1, 0.55);
    this.shadow.renderOrder = 1;
    this.scene.add(this.avatar, this.shadow);
    this.remotes = new RemotePlayers(this.scene);
    this.bolts = [];
    this.lastShot = -9;
    this.netClock = 0;
    this.tip = 0;
    this.shift = 0; this.shiftWant = 0; this.viewClock = 0; // how far the view is raised to clear the question card

    // ── wiring ──
    session.on("progress", (p, cause) => this.onProgress(p, cause));
    session.on("roster", (r) => this.onRoster(r));
    session.on("pos", (id, p) => this.remotes.setPos(id, p));
    session.on("chat", (m) => this.hud.chatLine(m));
    session.on("status", (s) => this.hud.net(s !== "online"));
    hud.on.overlay = (name) => { if (name) input.releaseLock(); };
    hud.on.card = (d) => { if (d) audio.sfx("card"); };

    const ro = () => this.resize();
    window.addEventListener("resize", ro);
    if (window.ResizeObserver) new ResizeObserver(ro).observe(canvas);
    this.resize();

    if (!manual) {
      let last = performance.now();
      const frame = (now) => {
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        this.update(dt);
        this.render();
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    }
  }

  // ══════════════════════════ scenes ══════════════════════════

  /** The quiet scene shown behind the title screen. */
  showBackdrop(id) {
    this.playing = false;
    this.buildScene(clamp(id || 1, 1, this.progress.maxScene));
    this.rig.pitch = 0.16;
    // Keep the backdrop calm: no orbs, no answer signs.
    for (const b of this.bots.list) b.group.visible = false;
    for (const s of this.stations) for (const p of s.platforms) p.group.visible = false;
  }

  /** Leave the title screen and start playing. */
  begin(id) {
    this.progress = this.session.progress;
    this.setAvatar();
    this.playing = true;
    this.hud.show(true);
    this.buildScene(clamp(id || 1, 1, this.progress.maxScene));
    this.onRoster(this.session.roster);
    this.intro();
  }

  setAvatar() {
    this.scene.remove(this.avatar);
    this.avatar = makeAvatar(this.session.me.color, null);
    this.scene.add(this.avatar);
  }

  /** Walk through a portal, or jump there from the map. */
  async travel(id, arrive = "start") {
    if (this.busy || id < 1 || id > this.progress.maxScene) return;
    this.busy = true;
    this.audio.sfx("portal");
    await this.hud.fade(true);
    this.buildScene(id, arrive);
    this.intro();
    await this.hud.fade(false);
    this.busy = false;
  }

  buildScene(id, arrive = "start") {
    this.disposeScene();
    const def = sceneById(id), env = ENV[id];
    this.sceneId = id; this.def = def;
    this.root = new THREE.Group();
    this.scene.add(this.root);
    const rand = rng(id * 7919 + 11);

    this.level = buildLevel(def, env.theme, this.root, this.world, rand);
    const ctx = { root: this.root, world: this.world, glow: this.glow };
    this.stations = def.stations.map((st, k) => new Station(st, this.level.stations[k], ctx));
    this.bots = new Bots(def, this.level, this.root);

    const next = id < LAST_SCENE ? sceneById(id + 1) : null;
    this.exit = new Portal(this.root, {
      pos: this.level.exitPos, target: next ? id + 1 : "end",
      label: next ? `Onward: ${next.title}` : "The promise",
      open: sceneComplete(this.progress, id),
    });
    this.back = id > 1
      ? new Portal(this.root, { pos: this.level.backPos, turn: this.level.backPos.turn, scale: 0.8, strength: 0.5, target: id - 1, label: `Back: ${sceneById(id - 1).title}`, color: 0xbfd0ff, open: true })
      : null;

    // Dress the stage.
    this.ticks = []; this.nears = []; this.beats = new Map(); this.fired = new Set();
    this.rig.blockers = [];
    this.setAtmos(env.atmos, 0);
    this.audio.setMood(env.music);
    env.build(this.toolbox(rand));

    // Bring the scene in line with what has already happened here.
    for (const s of this.stations) s.sync(this.progress, true);
    this.bots.sync(this.progress, true);
    for (const s of this.stations) {
      if (s.resolved) { this.fire("reach" + s.index, true); this.fire("resolve" + s.index, true); }
    }

    const sp = arrive === "end" ? this.level.endSpawn : this.level.spawn;
    this.player.teleport(sp.x, sp.y + 0.05, sp.z, sp.yaw);
    this.rig.reset(sp.yaw);
    this.lastTerrace = arrive === "end" ? def.stations.length : -1;
    this.maxTerrace = this.lastTerrace;
    this.dwellOn = null; this.dwell = 0;
    this.session.setScene(id);
    this.hud.setScene(def);
    this.hud.clearCaptions();
    this.refreshHud();
    this.onSceneChange?.(id);
  }

  disposeScene() {
    if (!this.root) return;
    this.scene.remove(this.root);
    this.root.traverse((o) => {
      if (o.isInstancedMesh) o.dispose();
      if (o.geometry?.userData.own) o.geometry.dispose();
      const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
      for (const m of mats) {
        if (o.userData.own && m.map) m.map.dispose(); // text labels own their canvas
        if (o.userData.own || m.userData.own) m.dispose();
      }
    });
    this.root = null; this.level = null;
    this.world.clear();
    this.glow.clear(); this.soft.clear();
    this.tweens.clear();
    for (const b of this.bolts) this.scene.remove(b.sprite);
    this.bolts.length = 0;
  }

  /** The tools handed to an environment's build() function. See environments.js. */
  toolbox(rand) {
    const T = this.level.terraces;
    const solid = (x, z, r, y) => this.world.add(new Collider({ x, z, r, top: y + 4.5, bottom: y, sides: true, walk: false }));
    // Stand a prop at a point. Trunks become solid, and tree tops are noted so the camera can stay out of them.
    const place = (o, p) => {
      o.position.set(p.x, p.y, p.z);
      this.root.add(o);
      if (o.userData.trunk) solid(p.x, p.z, o.userData.trunk, p.y);
      if (o.userData.canopy) this.rig.blockers.push({ x: p.x, y: p.y + o.userData.canopy.y, z: p.z, r: o.userData.canopy.r });
      return o;
    };
    return {
      def: this.def, T, pad: this.level.pad, rand, glow: this.glow, soft: this.soft, solid, place,
      add: (o) => { this.root.add(o); return o; },
      put: (o, k, angle, dist, lift = 0) => place(o, polar(T[k], angle, dist, lift)),
      tick: (fn) => this.ticks.push(fn),
      near: (pos, radius, fn) => this.nears.push({ pos, radius, fn, done: false }),
      beat: (name, fn) => this.beats.set(name, fn),
      atmos: (name, seconds) => this.setAtmos(name, seconds),
      music: (m) => this.audio.setMood(m),
      sfx: (n) => this.audio.sfx(n),
      flash: (color, seconds) => this.hud.flash(color, seconds),
      tween: (seconds, fn, opts) => this.tweens.add(seconds, fn, opts),
      after: (seconds, fn) => this.tweens.add(0.001, () => {}, { delay: seconds, done: fn }),
    };
  }

  /** Run a story moment once. */
  fire(name, instant) {
    if (this.fired.has(name)) return;
    this.fired.add(name);
    this.beats.get(name)?.(instant);
  }

  // ── sky and light ──
  setAtmos(name, seconds) {
    const to = atmosFrom(ATMOS[name]);
    if (!seconds) { this.atmos = to; this.atmosJob = null; this.applyAtmos(); return; }
    const from = {};
    for (const k of COLOR_KEYS) from[k] = this.atmos[k].clone();
    for (const k of NUMBER_KEYS) from[k] = this.atmos[k];
    this.atmosJob = { from, to, t: 0, d: seconds };
  }

  applyAtmos() {
    const a = this.atmos, u = this.sky.material.uniforms;
    u.top.value.copy(a.top); u.mid.value.copy(a.mid); u.bot.value.copy(a.bot);
    this.scene.fog.color.copy(a.fog); this.scene.fog.near = a.near; this.scene.fog.far = a.far;
    this.hemi.color.copy(a.hemiSky); this.hemi.groundColor.copy(a.hemiGround); this.hemi.intensity = a.hemi;
    this.sun.color.copy(a.sunColor); this.sun.intensity = a.sun;
    this.water.material.color.copy(a.water);
    this.stars.material.opacity = a.stars;
  }

  // ══════════════════════════ story and display ══════════════════════════

  /** Scene name and opening narration. */
  intro() {
    const def = this.def;
    this.hud.sceneCard(def);
    if (!sceneComplete(this.progress, def.id) && !this.progress.answers[def.stations[0].id]?.resolved) {
      for (const c of def.intro || []) this.hud.caption(c);
    }
    this.tip = def.id === 1 && !this.progress.answers.s1q1 ? 1 : 0;
  }

  /** The player has just stepped onto terrace k for the first time this visit. */
  reach(k) {
    this.fire("reach" + k, false);
    const st = this.def.stations[k];
    if (st && !this.progress.answers[st.id]?.resolved) this.hud.caption(st.arrive);
    this.refreshHud();
  }

  refreshHud() {
    const p = this.progress;
    this.hud.setTrust(p.trust);
    this.hud.setVerses(versesFound(p));
    const st = this.level ? currentStation(p, this.sceneId) : null;
    if (!st || !this.playing || this.maxTerrace < st.index) this.hud.question(null);
    else this.hud.question(st, p, whispersLeft(p, st));
  }

  /** First-time hints, in the first scene only. */
  updateTips() {
    if (!this.tip || !this.playing) { if (this.tip === 0) this.hud.hint(null); return; }
    const touch = this.input.touch, p = this.player;
    const found = versesFound(this.progress) > 0, answered = !!this.progress.answers.s1q1;
    if (answered) { this.tip = 0; this.hud.hint(null); return; }
    if (this.tip === 1 && Math.hypot(p.x - this.level.spawn.x, p.z - this.level.spawn.z) > 1.5) this.tip = 2;
    if (this.tip === 2 && this.maxTerrace >= 0) this.tip = 3;
    if (this.tip === 3 && found) this.tip = 4;
    this.hud.hint([null,
      touch ? "Left stick to move. Drag the view to look around." : "Move with W A S D. Click the view to look around.",
      touch ? "Press the arrow button to jump across the stones." : "Press Space to jump across the stones.",
      touch ? "Tap a glowing orb to see what is written." : "Aim at a glowing orb and click.",
      "Jump onto the answer you believe, and stay on it.",
    ][this.hud.cardOpen ? 0 : this.tip]);
  }

  // ══════════════════════════ shared state arrives ══════════════════════════

  /** The shared state changed. Show whatever is new. */
  onProgress(progress, cause) {
    this.progress = progress;
    const me = this.session.me.id;
    if (this.level) {
      for (const st of this.stations) {
        const wasShown = st.shown;
        for (const ev of st.sync(progress, false)) this.onTry(st, ev, ev.rec.by === me);
        if (!wasShown && st.shown) { this.audio.sfx("open"); if (st.def.requireBots) this.hud.toast("The answers appear."); }
      }
      for (const { bot, rec, seen } of this.bots.sync(progress, false)) this.onPopped(bot, rec, rec.by === me, seen);
      if (sceneComplete(progress, this.sceneId) && !this.exit.open) {
        this.exit.setOpen(true);
        this.tweens.add(0.001, () => {}, { delay: 3.6, done: () => { this.audio.sfx("open"); this.hud.caption(this.def.outro); this.hud.toast("The way onward is open."); } });
      }
    }
    // News from teammates in other scenes.
    if (cause && cause.by !== me && cause.type === "answer") {
      const st = QUESTIONS.get(cause.q);
      if (st && st.sceneId !== this.sceneId) {
        const who = this.session.roster.find((p) => p.id === cause.by)?.name || "Someone";
        this.hud.toast(`${who} answered in scene ${st.sceneId}.`);
      }
    }
    if (cause?.type === "finish" && cause.by !== me) {
      const who = this.session.roster.find((p) => p.id === cause.by)?.name || "Someone";
      this.hud.toast(`${who} reached the promise.`);
    }
    this.refreshHud();
  }

  /** A platform was chosen (by anyone in the room). */
  onTry(st, ev, mine) {
    const def = st.def, c = ev.choice, v = verse(c.verse);
    this.audio.sfx(ev.correct ? "right" : "wrong");
    if (ev.correct) this.audio.sfx("rise");
    if (mine) {
      this.hud.card({
        eyebrow: `You stood on ${ev.platform.letter}`, claim: c.text,
        verdict: ev.correct ? "It holds." : "It gives way.", verdictKind: ev.correct ? "right" : "wrong",
        written: true, verse: v.text, ref: v.ref, note: c.feedback,
        delta: ev.first ? `Trust ${ev.correct ? "+" : "−"}${def.weight}` : "No change. Your first step was already counted.",
        deltaKind: ev.first ? (ev.correct ? "up" : "down") : "same",
      });
    } else {
      this.hud.toast(`${ev.rec.name || "Someone"} stood on ${ev.platform.letter}. ${ev.correct ? "It holds." : "It gives way."}`, ev.correct ? "right" : "wrong");
    }
    if (ev.correct) {
      this.fire("resolve" + st.index, false);
      this.hud.caption(def.resolved);
    }
  }

  /** An orb was shot (by anyone in the room). */
  onPopped(bot, rec, mine, seen) {
    const d = bot.def, v = verse(d.verse);
    if (seen) {
      this.glow.burst(bot.pos.x, bot.pos.y, bot.pos.z, { count: 36, speed: 6, life: 1, size: 0.45, color: bot.whisper ? 0x8dffb5 : 0xffe29a });
      this.audio.sfx("pop");
    }
    if (mine) {
      const cmp = d.compare ? verse(d.compare) : null;
      this.hud.card({
        eyebrow: bot.whisper ? "A whisper says" : "It is written",
        claim: bot.whisper ? `“${d.label}”` : d.label, claimKind: bot.whisper ? "whisper" : "",
        written: bot.whisper, verse: v.text, ref: v.ref,
        compare: cmp ? { label: d.compareLabel || "Compare", text: cmp.text, ref: cmp.ref } : null,
        note: d.note,
      });
    } else {
      this.hud.toast(`${rec.name || "Someone"} opened ${v.ref}.`);
    }
  }

  onRoster(roster) {
    this.remotes.setRoster(roster, this.session.me.id);
    this.hud.setPlayers(roster, this.session.me.id, this.session.mode);
  }

  // ══════════════════════════ every frame ══════════════════════════

  update(dt) {
    this.time += dt;
    const clock = this.session.now(); // shared by every player, so orbs agree
    const hud = this.hud, input = this.input, p = this.player;
    this.world.beginFrame();

    if (this.level) {
      this.level.update(clock);
      for (const s of this.stations) s.update(dt, this.time);
      this.bots.update(clock, dt);
      this.exit.update(dt, this.time);
      this.back?.update(dt, this.time);
      for (const fn of this.ticks) fn(this.time, dt);
    }
    this.tweens.update(dt);
    if (this.atmosJob) {
      const j = this.atmosJob;
      j.t += dt / j.d;
      const k = easeInOut(Math.min(1, j.t));
      for (const key of COLOR_KEYS) this.atmos[key].copy(j.from[key]).lerp(j.to[key], k);
      for (const key of NUMBER_KEYS) this.atmos[key] = j.from[key] + (j.to[key] - j.from[key]) * k;
      this.applyAtmos();
      if (j.t >= 1) this.atmosJob = null;
    }

    // Input. Cards and menus hold the player still, but the world keeps moving.
    const held = hud.blocking || this.busy || !this.playing;
    input.enabled = !held;
    const look = input.takeLook(), jump = input.takeJump(), fire = input.takeFire();
    if (!held) this.rig.look(look.dx, look.dy, (input.touch ? CONFIG.camera.touchSens : CONFIG.camera.mouseSens) * (0.4 + this.lookSpeed * 0.2));
    else if (!this.playing) this.rig.yaw += dt * 0.05; // slow drift behind the title screen
    if (hud.cardOpen && (jump || fire)) hud.dismissCard();

    if (this.level) {
      const mv = input.moveVector();
      p.update(dt, { x: mv.x, y: mv.y, jump: jump && !held, jumpHeld: input.jumpHeld && !held }, this.rig.yaw, this.world);
      if (p.justJumped) this.audio.sfx("jump");
      if (p.justLanded && p.landSpeed > 5) {
        this.audio.sfx("land");
        this.soft.burst(p.x, p.y + 0.1, p.z, { count: 6, speed: 1.6, life: 0.5, size: 0.5, color: 0xd8d2c0, alpha: 0.5 });
      }
      this.afterMove(dt, held);
      if (fire && !held) this.shoot(fire);
      this.updateTips();
    }

    this.updateBolts(dt);
    this.glow.update(dt); this.soft.update(dt);
    this.remotes.update(dt, this.sceneId);
    hud.update(dt);

    // Avatar, shadow, camera.
    this.avatar.position.set(p.x, p.y, p.z);
    this.avatar.rotation.y = dampAngle(this.avatar.rotation.y, p.facing, 14, dt);
    const gy = this.world.groundBelow(p.x, p.y, p.z);
    this.shadow.visible = gy > -Infinity;
    if (this.shadow.visible) {
      const s = 0.6 * clamp(1 - (p.y - gy) / 9, 0.3, 1);
      this.shadow.position.set(p.x, gy + 0.04, p.z);
      this.shadow.scale.set(s, 1, s);
    }
    this.rig.update(dt, p.x, p.y, p.z);
    this.aimAtFreeSpace(dt);
    this.sky.position.copy(this.camera.position);
    this.stars.position.copy(this.camera.position);

    // Tell the others where we are, about 12 times a second.
    this.netClock += dt;
    if (this.playing && this.netClock >= 1 / CONFIG.net.sendHz) {
      this.netClock = 0;
      const r = (n) => Math.round(n * 100) / 100;
      this.session.sendPos([r(p.x), r(p.y), r(p.z), r(p.facing), this.sceneId]);
    }
  }

  /** Everything that depends on where the player ended up this frame. */
  afterMove(dt, held) {
    const p = this.player, g = p.ground;
    if (g && g.terrace != null) {
      this.lastTerrace = g.terrace;
      if (this.playing) while (this.maxTerrace < g.terrace) this.reach(++this.maxTerrace);
    }
    if (p.y < CONFIG.layout.waterY - 0.6) this.respawn();

    // Standing on an answer platform fills its ring; a full ring is a choice.
    const plat = g?.owner?.isAnswer ? g.owner : null;
    if (plat && plat.station.accepts(plat) && !held) {
      if (this.dwellOn !== plat) { this.clearDwell(); this.dwellOn = plat; this.dwell = 0; }
      this.dwell += dt;
      plat.station.setFill(plat, this.dwell / CONFIG.station.dwell);
      if (this.dwell >= CONFIG.station.dwell && this.time - plat.sentAt > 1.5) {
        plat.sentAt = this.time;
        this.session.answer(plat.station.def.id, plat.choice.id);
      }
    } else this.clearDwell();

    for (const n of this.nears) {
      if (!n.done && Math.hypot(p.x - n.pos.x, p.z - n.pos.z) < n.radius && Math.abs(p.y - n.pos.y) < 4) { n.done = true; n.fn(); }
    }

    if (!this.busy && this.playing) {
      if (this.exit.touches(p.x, p.y, p.z)) {
        if (this.exit.target === "end") this.finish(); else this.travel(this.exit.target);
      } else if (this.back?.touches(p.x, p.y, p.z)) this.travel(this.back.target, "end");
    }
  }

  clearDwell() {
    if (this.dwellOn) this.dwellOn.station.setFill(this.dwellOn, 0);
    this.dwellOn = null; this.dwell = 0;
  }

  respawn() {
    const p = this.player, at = this.level.respawn(this.lastTerrace);
    this.soft.burst(p.x, CONFIG.layout.waterY + 0.3, p.z, { count: 26, speed: 4, up: 5, gravity: 9, life: 0.9, size: 0.6, color: 0xcfe2ff, alpha: 0.7 });
    this.audio.sfx("splash");
    p.teleport(at.x, at.y + 0.4, at.z, 0);
    this.rig.focusY = null;
  }

  // ── shooting ──
  /** fire.ndc is a tapped point on screen, or null for the crosshair. */
  shoot(fire) {
    if (this.time - this.lastShot < CONFIG.shoot.cooldown) return;
    this.lastShot = this.time;
    const S = CONFIG.shoot, p = this.player, origin = this.camera.position;
    const dir = fire.ndc
      ? v3.set(fire.ndc.x, fire.ndc.y, 0.5).unproject(this.camera).sub(origin).normalize().clone()
      : new THREE.Vector3(this.rig.dir.x, this.rig.dir.y, this.rig.dir.z);
    const assist = ((fire.ndc ? S.tapAssistDeg : S.assistDeg) * Math.PI) / 180;
    const bot = this.bots.pick(origin, dir, assist, S.range, this.time);
    const from = new THREE.Vector3(p.x, p.y + 1.25, p.z);
    const to = bot ? bot.pos.clone() : origin.clone().addScaledVector(dir, 42);
    if (bot) bot.claimedAt = this.time;
    p.facing = Math.atan2(-(to.x - p.x), -(to.z - p.z));
    const sprite = makeGlow(0xfff0b8, 1.3, 1);
    sprite.position.copy(from);
    this.scene.add(sprite);
    this.bolts.push({ sprite, pos: from, to, bot });
    this.audio.sfx("shoot");
  }

  updateBolts(dt) {
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const b = this.bolts[i];
      if (b.bot && b.bot.state === "alive") b.to.copy(b.bot.pos); // follow a moving orb
      const left = b.pos.distanceTo(b.to), step = CONFIG.shoot.boltSpeed * dt;
      if (left <= step) {
        this.glow.burst(b.to.x, b.to.y, b.to.z, { count: 10, speed: 3, life: 0.4, size: 0.3, color: 0xfff0b8 });
        if (b.bot && b.bot.state === "alive") this.session.shoot(b.bot.def.id);
        this.scene.remove(b.sprite);
        b.sprite.material.dispose();
        this.bolts.splice(i, 1);
        continue;
      }
      b.pos.addScaledVector(v3.copy(b.to).sub(b.pos).normalize(), step);
      b.sprite.position.copy(b.pos);
      this.glow.emit({ x: b.pos.x, y: b.pos.y, z: b.pos.z, life: 0.3, size: 0.5, color: 0xffe29a, alpha: 0.8 });
    }
  }

  // ── the end ──
  finish() {
    this.session.finish();
    this.audio.sfx("promise");
    const p = this.level.endSpawn;
    this.player.teleport(p.x, p.y + 0.05, p.z, p.yaw); // step back out of the portal
    this.openSummary();
  }

  openSummary() {
    const s = this.session, roster = s.roster;
    const groupTrust = s.mode === "versus" && roster.length
      ? Math.round(roster.reduce((sum, p) => sum + p.trust, 0) / roster.length)
      : this.progress.trust;
    this.hud.openSummary({
      trust: this.progress.trust, groupTrust, mode: s.mode, players: roster,
      path: pathOf(this.progress), found: versesFound(this.progress),
      canRestart: s.mode === "solo",
      onMap: () => this.openMap(),
    });
  }

  openMap() {
    this.hud.openMap({
      progress: this.progress, roster: this.session.roster, current: this.sceneId, meId: this.session.me.id,
      onGo: (id) => this.travel(id),
    });
  }

  /**
   * On a phone the question card and the controls cover part of the screen.
   * Slide the picture so that the middle of the view sits in the space left
   * clear. The crosshair moves with it, so aiming stays true.
   */
  aimAtFreeSpace(dt) {
    this.viewClock -= dt;
    if (this.viewClock <= 0) {
      this.viewClock = 0.25;
      const b = this.hud.freeBand(this.input.touch);
      this.shiftWant = this.playing ? clamp(b.h / 2 - (b.top + b.bottom) / 2, -0.1 * b.h, 0.2 * b.h) : 0;
    }
    if (Math.abs(this.shiftWant - this.shift) < 0.5) return;
    this.shift += (this.shiftWant - this.shift) * Math.min(1, dt * 6);
    this.applyShift();
  }

  applyShift() {
    const w = this.canvas.clientWidth || window.innerWidth, h = this.canvas.clientHeight || window.innerHeight;
    this.camera.setViewOffset(w, h, 0, this.shift, w, h);
    this.hud.setAim(h / 2 - this.shift);
  }

  // ── drawing ──
  resize() {
    const w = this.canvas.clientWidth || window.innerWidth, h = this.canvas.clientHeight || window.innerHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.rig.setAspect(w / h);
    this.applyShift();
    const px = h * this.renderer.getPixelRatio();
    this.glow.setView(px, this.camera.fov);
    this.soft.setView(px, this.camera.fov);
  }

  render() { this.renderer.render(this.scene, this.camera); }

  /** For tests: advance the game by `seconds` without drawing. */
  step(seconds, dt = 1 / 60) { for (let t = 0; t < seconds - 1e-9; t += dt) this.update(dt); }
}
