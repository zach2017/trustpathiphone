// ─────────────────────────────────────────────────────────────────────────────
// SOUND — everything is synthesised with the Web Audio API, so there are no
// audio files to load. The music is a slow pad that changes with the story:
//   void → peace → eden → uneasy → tense → fallen → hope
// Call start() from a click or tap (browsers require that), then setMood().
// ─────────────────────────────────────────────────────────────────────────────

const N = (semitonesFromA4) => 440 * Math.pow(2, semitonesFromA4 / 12);
// Note names → frequency, e.g. note("C3").
const NAMES = { C: -9, "C#": -8, D: -7, Eb: -6, E: -5, F: -4, "F#": -3, G: -2, Ab: -1, A: 0, Bb: 1, B: 2 };
const note = (s) => { const m = s.match(/^([A-G][b#]?)(\d)$/); return N(NAMES[m[1]] + (Number(m[2]) - 4) * 12); };
const chords = (list) => list.map((c) => c.split(" ").map(note));

// Each mood: chords for the pad, notes for the occasional bell, and a tone colour.
const MOODS = {
  void:   { bar: 7.0, chords: chords(["C2 G2", "C2 G2 D3"]), bells: [], bellChance: 0, cutoff: 500, gain: 0.5 },
  peace:  { bar: 5.4, chords: chords(["C3 E3 G3 B3", "A2 C3 E3 G3", "F2 A2 C3 E3", "G2 D3 G3 B3"]), bells: ["C5", "D5", "E5", "G5", "A5"], bellChance: 0.55, cutoff: 1900, gain: 1 },
  eden:   { bar: 5.6, chords: chords(["F2 A2 C3 E3", "C3 E3 G3 D4", "D3 F3 A3 C4", "Bb2 D3 F3 A3"]), bells: ["F5", "G5", "A5", "C6", "D6"], bellChance: 0.65, cutoff: 2300, gain: 1 },
  uneasy: { bar: 6.0, chords: chords(["D3 F3 A3 E4", "Bb2 D3 F3 A3", "D3 F3 A3", "A2 E3 G3 Bb3"]), bells: ["D5", "F5", "A5", "E5"], bellChance: 0.35, cutoff: 1300, gain: 0.95 },
  tense:  { bar: 6.5, chords: chords(["D2 A2 Eb3", "D2 Ab2 Eb3", "D2 A2 F3 Eb4"]), bells: ["Eb5", "D5", "Ab4"], bellChance: 0.3, cutoff: 800, gain: 1.05, tremolo: true },
  fallen: { bar: 6.8, chords: chords(["D3 F3 A3", "Bb2 D3 F3", "G2 Bb2 D3", "A2 C#3 E3"]), bells: ["D5", "F5", "A4"], bellChance: 0.25, cutoff: 950, gain: 0.9 },
  hope:   { bar: 6.0, chords: chords(["Bb2 D3 F3", "F2 A2 C3 F3", "C3 E3 G3", "C3 E3 G3 D4"]), bells: ["C5", "E5", "G5", "D5"], bellChance: 0.5, cutoff: 1700, gain: 1 },
};

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.on = true;
    this.mood = "void";
    this.step = 0;
    this.nextTime = 0;
  }

  /** Create the audio graph. Safe to call again; it only resumes. */
  start() {
    if (this.ctx) { this.ctx.resume?.().catch?.(() => {}); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = (this.ctx = new AC());
      this.master = ctx.createGain(); this.master.gain.value = this.on ? 0.85 : 0;
      this.master.connect(ctx.destination);
      this.filter = ctx.createBiquadFilter(); this.filter.type = "lowpass"; this.filter.frequency.value = 900;
      this.music = ctx.createGain(); this.music.gain.value = 0.42;
      this.filter.connect(this.music); this.music.connect(this.master);
      // a little echo for space
      const delay = ctx.createDelay(1); delay.delayTime.value = 0.46;
      const fb = ctx.createGain(); fb.gain.value = 0.34;
      this.filter.connect(delay); delay.connect(fb); fb.connect(delay);
      const wet = ctx.createGain(); wet.gain.value = 0.3; delay.connect(wet); wet.connect(this.master);
      this.fx = ctx.createGain(); this.fx.gain.value = 0.5; this.fx.connect(this.master);
      this.nextTime = ctx.currentTime + 0.15;
      this.timer = setInterval(() => this.schedule(), 300);
      ctx.resume?.().catch?.(() => {});
    } catch { this.ctx = null; }
  }

  /** Go quiet while the game is out of sight (another app, another tab). start() wakes it again. */
  pause() { this.ctx?.suspend?.().catch?.(() => {}); }

  setOn(v) {
    this.on = v;
    if (this.ctx) this.master.gain.setTargetAtTime(v ? 0.85 : 0, this.ctx.currentTime, 0.08);
  }

  setMood(m) { if (MOODS[m]) this.mood = m; }

  // ── music ──
  schedule() {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== "running") return;
    if (this.nextTime < ctx.currentTime) this.nextTime = ctx.currentTime + 0.1;
    while (this.nextTime < ctx.currentTime + 1.2) {
      const m = MOODS[this.mood];
      const t = this.nextTime;
      this.filter.frequency.setTargetAtTime(m.cutoff, t, 1.5);
      const chord = m.chords[this.step % m.chords.length];
      chord.forEach((f, i) => this.pad(f, t + i * 0.12, m.bar * 1.15, 0.11 * m.gain, m.tremolo));
      for (let k = 0; k < 3; k++) {
        if (m.bells.length && Math.random() < m.bellChance) {
          const f = note(m.bells[Math.floor(Math.random() * m.bells.length)]);
          this.bell(f, t + 0.6 + Math.random() * (m.bar - 1.2), 0.05, this.filter);
        }
      }
      this.step++;
      this.nextTime += m.bar;
    }
  }

  pad(freq, t, dur, gain, tremolo) {
    const ctx = this.ctx;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + dur * 0.35);
    g.gain.linearRampToValueAtTime(0, t + dur);
    g.connect(this.filter);
    for (const [type, detune, level] of [["sine", 0, 1], ["triangle", 6, 0.35], ["sine", -5, 0.5]]) {
      const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq; o.detune.value = detune;
      const og = ctx.createGain(); og.gain.value = level;
      o.connect(og); og.connect(g); o.start(t); o.stop(t + dur + 0.05);
    }
    if (tremolo) {
      const l = ctx.createOscillator(); l.frequency.value = 5.2;
      const lg = ctx.createGain(); lg.gain.value = gain * 0.45;
      l.connect(lg); lg.connect(g.gain); l.start(t); l.stop(t + dur);
    }
  }

  bell(freq, t, gain, out) {
    const ctx = this.ctx;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 2.6);
    g.connect(out || this.fx);
    for (const [mult, level] of [[1, 1], [2.01, 0.28], [3.02, 0.1]]) {
      const o = ctx.createOscillator(); o.type = "sine"; o.frequency.value = freq * mult;
      const og = ctx.createGain(); og.gain.value = level;
      o.connect(og); og.connect(g); o.start(t); o.stop(t + 2.7);
    }
  }

  // ── sound effects ──
  tone(type, f0, f1, dur, gain, delay = 0) {
    const ctx = this.ctx; if (!ctx) return;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.fx); o.start(t); o.stop(t + dur + 0.03);
  }

  noise(dur, type, f0, f1, gain, delay = 0) {
    const ctx = this.ctx; if (!ctx) return;
    const t = ctx.currentTime + delay;
    const len = Math.ceil(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(); src.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = type;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(this.fx); src.start(t); src.stop(t + dur + 0.02);
  }

  /** Play a named effect. Add new ones here. */
  sfx(name) {
    if (!this.ctx || !this.on) return;
    const now = this.ctx.currentTime;
    switch (name) {
      case "jump": this.tone("sine", 300, 560, 0.14, 0.25); break;
      case "land": this.noise(0.09, "lowpass", 420, 120, 0.35); break;
      case "shoot": this.tone("triangle", 980, 320, 0.16, 0.22); this.noise(0.06, "highpass", 3000, 5000, 0.08); break;
      case "pop": this.tone("sine", 620, 1350, 0.1, 0.3); this.noise(0.12, "bandpass", 2400, 900, 0.18); this.bell(note("A5"), now + 0.06, 0.16); break;
      case "whisper": this.noise(0.5, "bandpass", 1800, 500, 0.12); this.tone("sine", 240, 180, 0.4, 0.08); break;
      case "right": ["C5", "E5", "G5", "C6"].forEach((n, i) => this.bell(note(n), now + i * 0.11, 0.2)); break;
      case "wrong": this.tone("triangle", 196, 150, 0.5, 0.26); this.tone("triangle", 185, 139, 0.55, 0.2, 0.05); break;
      case "rise": this.tone("sine", 180, 520, 1.6, 0.12); break;
      case "portal": this.noise(0.8, "bandpass", 300, 2600, 0.22); this.tone("sine", 220, 880, 0.8, 0.12); break;
      case "open": ["G4", "C5", "E5"].forEach((n, i) => this.bell(note(n), now + i * 0.14, 0.16)); break;
      case "card": this.bell(note("E5"), now, 0.1); break;
      case "tick": this.tone("sine", 900, 700, 0.04, 0.12); break;
      case "splash": this.noise(0.5, "lowpass", 1400, 200, 0.3); break;
      case "step": this.bell(note("D5"), now, 0.07); break;
      case "light": ["C3", "G3", "C4", "E4", "G4", "C5", "E5"].forEach((n, i) => this.bell(note(n), now + i * 0.09, 0.2)); this.noise(1.6, "highpass", 1200, 6000, 0.1); break;
      case "fall": ["A4", "F4", "D4", "Bb3", "G3", "D3"].forEach((n, i) => this.tone("triangle", note(n), note(n) * 0.94, 0.9, 0.12, i * 0.16)); break;
      case "promise": ["C4", "G4", "C5", "E5", "G5"].forEach((n, i) => this.bell(note(n), now + i * 0.2, 0.18)); break;
    }
  }
}
