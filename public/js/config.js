// ─────────────────────────────────────────────────────────────────────────────
// TUNING — every number that changes how the game feels, in one place.
// ─────────────────────────────────────────────────────────────────────────────
export const CONFIG = {
  player: {
    speed: 7.2,        // run speed, units per second
    accel: 62,         // how fast you reach run speed on the ground
    airAccel: 36,      // steering while in the air
    jumpVel: 10.8,     // a jump rises about 2.1 units and clears about 5.5
    gravity: 27,
    radius: 0.45,
    height: 1.7,
    coyote: 0.12,      // seconds you may still jump after leaving an edge
    jumpBuffer: 0.14,  // seconds a jump press is remembered before landing
    stepUp: 0.5,       // ledges this low are climbed without jumping
    edge: 0.2,         // how far past an edge you can stand
  },
  camera: {
    dist: 7.6, height: 2.25, pitch: 0.2,
    minPitch: -0.6, maxPitch: 1.2,
    mouseSens: 0.0024, touchSens: 0.0056,
  },
  layout: {
    rise: 6,            // height between one terrace and the next
    firstRadius: 12, nextRadius: 10,
    platformRadius: 1.9,
    platformLift: 1.3,  // answer platforms float this far above the terrace
    edgeGap: 1.7,       // gap you jump to reach an answer platform
    travel: 4.6,        // how far the right platform carries you forward
    waterY: -7.5,
  },
  station: { dwell: 0.6 },   // seconds you must stand on a platform to choose it
  shoot: { cooldown: 0.28, range: 70, assistDeg: 6.5, tapAssistDeg: 8, boltSpeed: 75 },
  net: { sendHz: 12 },
};

/** One colour per answer letter. They say nothing about which is right. */
export const LETTER_COLORS = ["#63c7ee", "#ffa25e", "#c5a8ff", "#8be0a4"];
