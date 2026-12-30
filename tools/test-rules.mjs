// Quick checks of the shared rules. Run with: npm test
import assert from "node:assert/strict";
import { SCENES, QUESTIONS, BOTS, TOTAL_WEIGHT, allVerseRefs } from "../public/js/content/scenes.js";
import { VERSES } from "../public/js/content/verses.js";
import { Room, newProgress, applyAnswer, applyShot, applyFinish, sceneComplete, whispersLeft, pathOf } from "../public/js/shared/rules.js";

// ── content is well formed ──
assert.equal(SCENES.length, 9);
assert.equal(TOTAL_WEIGHT, 100, "weights must add up to 100");
const ids = new Set();
for (const s of SCENES) {
  assert.equal(s.id, (s.row - 1) * 3 + s.col, "scene id matches its grid cell");
  for (const st of s.stations) {
    assert.ok(!ids.has(st.id)); ids.add(st.id);
    assert.ok(st.choices.length >= 2 && st.choices.length <= 4);
    assert.equal(st.choices.filter((c) => c.correct).length, 1, st.id + " needs exactly one correct choice");
    for (const b of st.bots) { assert.ok(!ids.has(b.id)); ids.add(b.id); }
  }
}
for (const ref of allVerseRefs()) assert.ok(VERSES[ref]?.text, "missing verse text for " + ref);

// ── a perfect run ends at +100 with every scene unlocked ──
const right = (st) => st.choices.find((c) => c.correct).id;
const wrong = (st) => st.choices.find((c) => !c.correct).id;
let p = newProgress();
for (const s of SCENES) for (const st of s.stations) {
  for (const b of st.bots) assert.ok(applyShot(p, b.id, "me", "Me"));
  assert.ok(applyAnswer(p, st.id, right(st), "me", "Me"));
}
assert.equal(p.trust, 100);
assert.equal(p.maxScene, 9);
assert.ok(applyFinish(p) && p.finished);
assert.equal(pathOf(p).length, QUESTIONS.size);
assert.equal(Object.keys(p.bots).length, BOTS.size);

// ── a run that always trusts self first ends at -100, and can still finish ──
p = newProgress();
for (const s of SCENES) for (const st of s.stations) {
  for (const b of st.bots) applyShot(p, b.id);
  assert.ok(applyAnswer(p, st.id, wrong(st)));
  assert.ok(!applyAnswer(p, st.id, wrong(st)), "the same platform cannot be chosen twice");
  assert.ok(applyAnswer(p, st.id, right(st)));
  assert.ok(!applyAnswer(p, st.id, right(st)), "a resolved question is closed");
}
assert.equal(p.trust, -100);
assert.ok(sceneComplete(p, 9));

// ── order and gates ──
p = newProgress();
assert.ok(!applyAnswer(p, "s2q1", "a"), "scene 2 is locked at the start");
assert.ok(!applyShot(p, "s2b1"), "orbs in locked scenes cannot be shot");
assert.ok(!applyAnswer(p, "s1q1", "zzz"), "unknown choice");
p.maxScene = 7;
const s7 = QUESTIONS.get("s7q1");
assert.equal(whispersLeft(p, s7), 3);
assert.ok(!applyAnswer(p, "s7q1", right(s7)), "whispers must be answered first");
assert.ok(!applyAnswer(p, "s7q2", "a"), "second question waits for the first");
for (const b of s7.bots) applyShot(p, b.id);
assert.ok(applyAnswer(p, "s7q1", right(s7)));
assert.ok(applyAnswer(p, "s7q2", "a"));
assert.equal(p.maxScene, 8);

// ── rooms ──
const coop = new Room("ABCD", "coop");
coop.join("p1", "Ana"); coop.join("p2", "Ben");
assert.ok(coop.answer("p1", "s1q1", "b"));
assert.ok(!coop.answer("p2", "s1q1", "b"), "co-op: the question is already resolved for everyone");
assert.equal(coop.progressFor("p2").trust, 8);
assert.deepEqual(coop.roster().map((r) => r.color), [0, 1]);

const race = new Room("WXYZ", "versus");
race.join("p1", "Ana"); race.join("p2", "Ben");
assert.ok(race.answer("p1", "s1q1", "b"));
assert.ok(race.answer("p2", "s1q1", "a"), "race: each player answers alone");
assert.equal(race.progressFor("p1").trust, 8);
assert.equal(race.progressFor("p2").trust, -8);
assert.equal(race.groupTrust(), 0);
for (let i = 3; i <= 6; i++) assert.ok(race.join("p" + i, "P" + i));
assert.equal(race.join("p7", "Late"), null, "a room holds six players");

console.log("All rule checks passed.");
