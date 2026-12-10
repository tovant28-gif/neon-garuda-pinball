// Neon Garuda Pinball — rules and physics only.
// No drawing, no browser APIs, no Three.js: Node can import this for tests.
// Logical table 720 x 1080, y grows downward.
//
// ---------------------------------------------------------------------------
// NEON GARUDA PINBALL — what this game is (feature summary)
// ---------------------------------------------------------------------------
// A 3D neon pinball table (Three.js) starring a golden Garuda: two gold
// flippers, three bumpers, two wing ramps, spinner, slingshots, a plunger
// with a skill shot, ball save, nudge/tilt, and a 2-LAYER BONUS ROOM —
// Langit Garuda, a raised deck above the table with its own mini-flippers,
// three Bulu Emas feather lanes, the Mata Langit bumper and the Sarang Atas
// nest, guarded by three cute characters: Garu the baby gold Garuda chick,
// Lala the pink cendrawasih, and Koko the baby green Komodo.
// SIX BONUS SYSTEMS feed one goal:
//   1. Huruf BONUS — a letter lights per ramp ride; five letters = extra ball.
//   2. Sarang Misteri — the unlit nest draws one of five mystery rewards.
//   3. Super Jackpot 50.000 — the fourth ramp jackpot inside one multiball.
//   4. Sayap Emas x3 — both wing ramps inside 10 seconds: all points x3.
//   5. Bonus akhir bola — unlit BONUS letters, finished banks and lit
//      bumper orbs are tallied into an end-of-ball bonus.
//   6. Langit Garuda — feather sets open Sarang Atas: Jackpot Langit
//      25.000, the fourth one Super Langit 75.000, three sets crown
//      RAJA LANGIT (2x for 20 seconds).
// WIZARD MODE "GARUDA JAYA": complete all six bonus systems inside ONE
// game and the Garuda wakes — a wizard multiball with three balls on the
// table and every point doubled (x2) for 30 seconds.
// Multiball: lock two balls in the nest to release three balls at once;
// every ramp during multiball pays a 10.000 jackpot on the way to the
// 50.000 super jackpot. Banks UDA / JAYA / GAR light the nest; finishing
// all three pays the GARUDA JAYA bank bonus of 3.000.

import { CFG } from './config.js';
import { mulberry32, pick } from './random.js';

const TAU = Math.PI * 2;
const DEG = Math.PI / 180;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// ---------------------------------------------------------------- geometry
// The renderer builds its 3D scene from this same table, so art and rules
// can never drift apart.

export const GEOMETRY = {
  tableW: CFG.TABLE_W,
  tableH: CFG.TABLE_H,
  arch: { x: 360, y: 330, r: 324 },
  // Solid rails. `kick` marks a slingshot face that throws the ball back.
  // `oneWayDown` marks the plunger-lane gate: solid only for a falling ball.
  walls: [
    { ax: 36, ay: 330, bx: 36, by: 860, kind: 'wall' },
    { ax: 36, ay: 860, bx: 120, by: 920, kind: 'guide' },
    { ax: 120, ay: 920, bx: 240, by: 950, kind: 'return' },
    { ax: 600, ay: 930, bx: 480, by: 950, kind: 'return' },
    { ax: 120, ay: 780, bx: 120, by: 860, kind: 'divider' },
    { ax: 600, ay: 780, bx: 600, by: 870, kind: 'divider' },
    { ax: 636, ay: 330, bx: 636, by: 930, kind: 'lane' },
    { ax: 684, ay: 330, bx: 684, by: 1010, kind: 'lane' },
    { ax: 636, ay: 1010, bx: 684, by: 1010, kind: 'floor' },
    { ax: 636, ay: 330, bx: 676, by: 296, kind: 'gate', oneWayDown: true },
    { ax: 140, ay: 780, bx: 235, by: 825, kind: 'sling' },
    { ax: 235, ay: 825, bx: 225, by: 905, kind: 'sling', kick: true },
    { ax: 225, ay: 905, bx: 140, by: 780, kind: 'sling' },
    { ax: 580, ay: 780, bx: 485, by: 825, kind: 'sling' },
    { ax: 485, ay: 825, bx: 495, by: 905, kind: 'sling', kick: true },
    { ax: 495, ay: 905, bx: 580, by: 780, kind: 'sling' },
  ],
  bumpers: [
    { x: 290, y: 360, r: 32 },
    { x: 430, y: 360, r: 32 },
    { x: 360, y: 460, r: 32 },
  ],
  rollovers: [
    { x: 280, y: 250, r: 18, letter: 'U' },
    { x: 360, y: 235, r: 18, letter: 'D' },
    { x: 440, y: 250, r: 18, letter: 'A' },
  ],
  // Drop targets spell J A Y A down the left side; standups G A R right.
  dropTargets: [
    { x: 64, y: 500, letter: 'J' },
    { x: 64, y: 550, letter: 'A' },
    { x: 64, y: 600, letter: 'Y' },
    { x: 64, y: 620, letter: 'A' },
  ],
  standups: [
    { x: 610, y: 500, letter: 'G' },
    { x: 610, y: 550, letter: 'A' },
    { x: 610, y: 600, letter: 'R' },
  ],
  spinner: { x: 360, y: 690, len: 56 },
  saucer: { x: 360, y: 560, r: 26 },
  // Both wing ramps ride the same circle over the top, in opposite
  // directions; the renderer draws them as two tracks at two heights.
  ramps: {
    center: { x: 360, y: 330 },
    radius: 250,
    left: { mouth: { x: 170, y: 420, r: 30 }, from: 154.6 * DEG, to: 385.4 * DEG },
    right: { mouth: { x: 550, y: 420, r: 30 }, from: 25.4 * DEG, to: -205.4 * DEG },
  },
  flippers: {
    left: { px: 240, py: 950, dir: 1 },
    right: { px: 480, py: 950, dir: -1 },
  },
  lane: { x0: 636, x1: 684, floorY: 1010, restX: 660, restY: 999 },
  // --- Langit Garuda: the upper layer (v3) --------------------------------
  // A raised tray across the top band (y 150-344). The ball climbs the
  // sky ramp mouth on the left wall and plays up here with its own
  // mini-flippers, feather lanes, bumper and nest. It can never drain
  // from the deck: the only way down is the exit gap at the bottom
  // right, which drops it safely onto the right inlane. The cute
  // characters perch on clouds along the top edge of the deck.
  sky: {
    mouth: { x: 110, y: 500, r: 28 },
    floorY: 360,
    exit: { x0: 560, x1: 640 },
    sideWalls: [
      { ax: 36, ay: 150, bx: 36, by: 360, kind: 'wall' },
      { ax: 684, ay: 150, bx: 684, by: 360, kind: 'wall' },
      // Ceiling: the deck is a closed room, so a hard mini-flipper tap
      // bounces the ball back down instead of lobbing it over the wall.
      { ax: 36, ay: 150, bx: 684, by: 150, kind: 'wall' },
    ],
    floor: [
      { ax: 36, ay: 360, bx: 560, by: 360, kind: 'skyfloor' },
      { ax: 640, ay: 360, bx: 684, by: 360, kind: 'skyfloor' },
    ],
    lanes: [
      { x: 240, y: 180, r: 16, letter: 'B' },
      { x: 360, y: 168, r: 16, letter: 'U' },
      { x: 480, y: 180, r: 16, letter: 'L' },
    ],
    bumper: { x: 360, y: 290, r: 26 },
    sarang: { x: 360, y: 232, r: 24 },
    flippers: {
      left: { px: 250, py: 290, dir: 1 },
      right: { px: 470, py: 290, dir: -1 },
    },
    entry: { x: 110, y: 330, vx: 380, vy: -120 },
    chars: [
      { name: 'Garu', x: 120, y: 178, kind: 'garu' },
      { name: 'Lala', x: 360, y: 140, kind: 'lala' },
      { name: 'Koko', x: 600, y: 178, kind: 'koko' },
    ],
  },
};

export const BONUS_LETTERS = ['B', 'O', 'N', 'U', 'S'];
export const MYSTERY_REWARDS = ['points', 'letter', 'save', 'mult', 'gold'];

// ---------------------------------------------------------------- helpers

function closestOnSegment(ax, ay, bx, by, px, py) {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  let t = len2 === 0 ? 0 : ((px - ax) * dx + (py - ay) * dy) / len2;
  t = clamp(t, 0, 1);
  return { x: ax + dx * t, y: ay + dy * t, t };
}

// Resolve a circle against a segment; returns true when it touched.
// `dt` is the substep length: a sliding ball loses a little speed to
// friction along the wall, so an orbiting ball eventually drops inward.
function collideSegment(ball, seg, rest, dt) {
  const c = closestOnSegment(seg.ax, seg.ay, seg.bx, seg.by, ball.x, ball.y);
  let dx = ball.x - c.x;
  let dy = ball.y - c.y;
  const d2 = dx * dx + dy * dy;
  const r = CFG.BALL_R;
  if (d2 >= r * r) return false;
  let d = Math.sqrt(d2);
  if (d < 0.0001) {
    const sx = seg.bx - seg.ax;
    const sy = seg.by - seg.ay;
    const len = Math.hypot(sx, sy) || 1;
    dx = -sy / len;
    dy = sx / len;
    d = 1;
  } else {
    dx /= d;
    dy /= d;
  }
  ball.x = c.x + dx * r;
  ball.y = c.y + dy * r;
  const vn = ball.vx * dx + ball.vy * dy;
  if (vn < 0) {
    ball.vx -= (1 + rest) * vn * dx;
    ball.vy -= (1 + rest) * vn * dy;
  }
  if (dt) {
    const tx = -dy;
    const ty = dx;
    const vt = ball.vx * tx + ball.vy * ty;
    const drop = Math.min(Math.abs(vt), 180 * dt);
    ball.vx -= Math.sign(vt) * drop * tx;
    ball.vy -= Math.sign(vt) * drop * ty;
  }
  return true;
}

function collideCircle(ball, cx, cy, cr, rest) {
  let dx = ball.x - cx;
  let dy = ball.y - cy;
  let d = Math.hypot(dx, dy);
  const min = CFG.BALL_R + cr;
  if (d >= min) return false;
  if (d < 0.0001) {
    dx = 0;
    dy = -1;
    d = 1;
  } else {
    dx /= d;
    dy /= d;
  }
  ball.x = cx + dx * min;
  ball.y = cy + dy * min;
  const vn = ball.vx * dx + ball.vy * dy;
  if (vn < 0) {
    ball.vx -= (1 + rest) * vn * dx;
    ball.vy -= (1 + rest) * vn * dy;
  }
  return true;
}

// ---------------------------------------------------------------- world

export function createWorld(seed = 1) {
  const w = {
    seed,
    rng: mulberry32(seed),
    time: 0,
    mode: 'attract', // 'attract' | 'play' | 'over'
    score: 0,
    ballsLeft: CFG.BALLS_START,
    balls: [],
    flippers: {
      left: { angle: CFG.FLIP_REST_DEG * DEG, vel: 0, pressed: false },
      right: { angle: CFG.FLIP_REST_DEG * DEG, vel: 0, pressed: false },
    },
    // --- Langit Garuda (upper layer, v3) ----------------------------------
    skyFlippers: {
      left: { angle: CFG.FLIP_REST_DEG * DEG, vel: 0, pressed: false },
      right: { angle: CFG.FLIP_REST_DEG * DEG, vel: 0, pressed: false },
    },
    skyBulu: [false, false, false],
    skyLaneOut: [true, true, true],
    skyLetterGiven: false,
    skyLobUsed: false,
    skySarangLit: false,
    skySarangTimer: 0,
    skySets: 0,
    rajaTimer: 0,
    langitCount: 0,
    skyHold: 0,
    skyBall: null,
    skyBumperFlash: 0,
    skyChars: GEOMETRY.sky.chars.map((c) => ({ ...c, bounce: 0 })),
    plunger: { charging: false, charge: 0, ready: false },
    combo: { step: 0, timer: 0 },
    rollovers: [false, false, false],
    jaya: [false, false, false, false],
    gar: [false, false, false],
    bankDone: { uda: false, jaya: false, gar: false },
    garudaJayaPaid: false,
    // --- Wizard GARUDA JAYA (v4): one flag per bonus system ---------------
    // All six lit inside one game wakes the wizard multiball (x2, 30 s).
    // Reset on every new game; paid once per game at most.
    wizardFlags: { bonus: false, mystery: false, super: false, sayap: false, endBonus: false, langit: false },
    wizardActive: false,
    wizardTimer: 0,
    wizardPaid: false,
    bankReset: { jaya: 0, gar: 0 },
    bumpers: GEOMETRY.bumpers.map(() => ({ hits: 0, lit: false, flash: 0, cool: 0 })),
    rampLitLeft: false,
    flightTimer: 0,
    saucerLit: false,
    locks: 0,
    saucerHold: 0,
    saucerHeldKind: null,
    mysteryReward: null,
    mysteryBall: null,
    multiball: false,
    multiballTimer: 0,
    jackpotCount: 0,
    releaseQueue: [],
    skillTimer: 0,
    ballSaveTimer: 0,
    saveUsed: false,
    bonusLetters: [false, false, false, false, false],
    sayapTimer: 0,
    lastRampSide: null,
    lastRampAt: -99,
    goldenBumperTimer: 0,
    mysteryMultTimer: 0,
    tiltNudges: [],
    tiltTimer: 0,
    serveTimer: 0,
    servePending: false,
    rescuePending: false,
    tallyTimer: 0,
    tallyValue: 0,
    gameOverTimer: 0,
    spinnerAngle: 0,
    spinnerVel: 0,
    spinnerCool: 0,
    targetCool: [0, 0, 0, 0, 0, 0, 0],
    stats: freshStats(),
    events: [],
    message: null,
    auto: { pressLeftUntil: 0, pressRightUntil: 0, nextTapL: 0, nextTapR: 0 },
  };

  function freshStats() {
    return {
      bumpers: 0, ramps: 0, targets: 0, locks: 0, jackpots: 0,
      superJackpots: 0, skillShots: 0, ballsPlayed: 0, extraBalls: 0,
      mystery: 0, sayap: 0, endBonus: 0, wizard: 0,
      langit: 0, langitJackpots: 0, langitSuper: 0, buluSets: 0,
    };
  }

  function event(type, x, y, points = 0, text = '') {
    w.events.push({ type, x, y, points, text });
  }

  function showMessage(text, seconds = 2) {
    w.message = { text, until: w.time + seconds };
  }

  // Largest single multiplier that applies right now; never stacked.
  function multiplier(comboStep = 0) {
    let m = 1;
    if (w.flightTimer > 0) m = Math.max(m, 2);
    if (w.mysteryMultTimer > 0) m = Math.max(m, 2);
    if (w.rajaTimer > 0) m = Math.max(m, 2);
    if (w.sayapTimer > 0) m = Math.max(m, 3);
    if (w.wizardActive && w.wizardTimer > 0) m = Math.max(m, 2);
    if (comboStep > 0) m = Math.max(m, CFG.COMBO_LADDER[comboStep] || 1);
    return m;
  }

  function addScore(base, x, y, label, comboStep = 0) {
    if (w.tiltTimer > 0) return 0;
    const m = multiplier(comboStep);
    const pts = base * m;
    w.score += pts;
    if (pts > 0) event('score', x, y, pts, label || `+${pts.toLocaleString('en-US')}`);
    return pts;
  }

  function reset(newSeed) {
    if (newSeed !== undefined) {
      w.seed = newSeed;
      w.rng = mulberry32(newSeed);
    }
    w.time = 0;
    w.score = 0;
    w.ballsLeft = CFG.BALLS_START;
    w.balls = [];
    w.flippers.left.angle = CFG.FLIP_REST_DEG * DEG;
    w.flippers.left.vel = 0;
    w.flippers.right.angle = CFG.FLIP_REST_DEG * DEG;
    w.flippers.right.vel = 0;
    w.skyFlippers.left.angle = CFG.FLIP_REST_DEG * DEG;
    w.skyFlippers.left.vel = 0;
    w.skyFlippers.right.angle = CFG.FLIP_REST_DEG * DEG;
    w.skyFlippers.right.vel = 0;
    w.skyBulu = [false, false, false];
    w.skyLaneOut = [true, true, true];
    w.skyLetterGiven = false;
    w.skyLobUsed = false;
    w.skySarangLit = false;
    w.skySarangTimer = 0;
    w.skySets = 0;
    w.rajaTimer = 0;
    w.langitCount = 0;
    w.skyHold = 0;
    w.skyBall = null;
    w.skyBumperFlash = 0;
    w.skyChars = GEOMETRY.sky.chars.map((c) => ({ ...c, bounce: 0 }));
    w.plunger = { charging: false, charge: 0, ready: false };
    w.combo = { step: 0, timer: 0 };
    w.rollovers = [false, false, false];
    w.jaya = [false, false, false, false];
    w.gar = [false, false, false];
    w.bankDone = { uda: false, jaya: false, gar: false };
    w.garudaJayaPaid = false;
    w.wizardFlags = { bonus: false, mystery: false, super: false, sayap: false, endBonus: false, langit: false };
    w.wizardActive = false;
    w.wizardTimer = 0;
    w.wizardPaid = false;
    w.bankReset = { jaya: 0, gar: 0 };
    w.bumpers = GEOMETRY.bumpers.map(() => ({ hits: 0, lit: false, flash: 0, cool: 0 }));
    w.rampLitLeft = false;
    w.flightTimer = 0;
    w.saucerLit = false;
    w.locks = 0;
    w.saucerHold = 0;
    w.saucerHeldKind = null;
    w.mysteryReward = null;
    w.mysteryBall = null;
    w.multiball = false;
    w.multiballTimer = 0;
    w.jackpotCount = 0;
    w.releaseQueue = [];
    w.skillTimer = 0;
    w.ballSaveTimer = 0;
    w.saveUsed = false;
    w.bonusLetters = [false, false, false, false, false];
    w.sayapTimer = 0;
    w.lastRampSide = null;
    w.lastRampAt = -99;
    w.goldenBumperTimer = 0;
    w.mysteryMultTimer = 0;
    w.tiltNudges = [];
    w.tiltTimer = 0;
    w.serveTimer = 0;
    w.servePending = false;
    w.rescuePending = false;
    w.tallyTimer = 0;
    w.tallyValue = 0;
    w.gameOverTimer = 0;
    w.spinnerAngle = 0;
    w.spinnerVel = 0;
    w.spinnerCool = 0;
    w.targetCool = [0, 0, 0, 0, 0, 0, 0];
    w.stats = freshStats();
    w.events = [];
    w.message = null;
    w.auto = { pressLeftUntil: 0, pressRightUntil: 0, nextTapL: 0, nextTapR: 0 };
  }

  // Put a fresh ball on the plunger floor, ready to launch.
  // A rescue serve is the same ball coming back: its save stays used.
  function serveBall(isRescue) {
    w.balls.push({
      x: CFG.LANE_X, y: CFG.LANE_REST_Y, vx: 0, vy: 0,
      px: CFG.LANE_X, py: CFG.LANE_REST_Y,
      state: 'lane', riding: null, rampAngle: 0, rampSpeed: 0, rampSide: null,
    });
    w.plunger.ready = true;
    w.plunger.charging = false;
    w.plunger.charge = 0;
    w.skyLetterGiven = false;
    if (isRescue) {
      w.ballSaveTimer = 0;
      w.saveUsed = true;
    } else {
      w.ballSaveTimer = CFG.BALL_SAVE_TIME;
      w.saveUsed = false;
    }
    w.stats.ballsPlayed += 1;
  }

  function startGame() {
    reset();
    w.mode = 'play';
    serveBall();
    showMessage('BOLA 1 — SEMOGA BERUNTUNG!', 2);
  }

  function startAttract() {
    reset();
    w.mode = 'attract';
    serveBall();
  }

  // -- rules -------------------------------------------------------------

  // -- rules -------------------------------------------------------------

  // One BONUS letter lights per ramp ride; five in a row earn an extra ball.
  function lightBonusLetter(x, y) {
    const idx = w.bonusLetters.findIndex((lit) => !lit);
    if (idx === -1) return;
    w.bonusLetters[idx] = true;
    event('bonusLetter', x, y, 0, `BONUS ${BONUS_LETTERS[idx]}`);
    if (w.bonusLetters.every(Boolean)) {
      // Bonus system 1 complete: all five BONUS letters in one game.
      w.wizardFlags.bonus = true;
      w.bonusLetters = [false, false, false, false, false];
      if (w.ballsLeft < CFG.BALLS_MAX) w.ballsLeft += 1;
      w.stats.extraBalls += 1;
      showMessage('EXTRA BALL!', 2.5);
      event('extraball', 360, 500, 0, 'EXTRA BALL');
    }
  }

  // A bank finished: pay, latch it done, and check the full GARUDA JAYA.
  // The bank's letters pop back up 1.2 s later, so it can be earned again.
  // Any finished bank lights the nest for one lock: the full GARUDA JAYA
  // still needs all three banks, but a single bank is enough to open the
  // nest. (Before this, the nest only lit on all three banks, and a
  // 20-game autoplay never locked a single ball, so multiball — the
  // game's headline feature — was invisible in real play.)
  function bankCompleted(which, pay, x, y) {
    addScore(pay, x, y, `+${pay.toLocaleString('en-US')}`);
    w.bankDone[which] = true;
    if (which === 'jaya' || which === 'gar') w.bankReset[which] = CFG.BANK_RESET_TIME;
    event('bank', x, y, 0, which === 'uda' ? 'UDA!' : which === 'jaya' ? 'JAYA!' : 'GAR!');
    w.saucerLit = true;
    if (w.bankDone.uda && w.bankDone.jaya && w.bankDone.gar && !w.garudaJayaPaid) {
      w.garudaJayaPaid = true;
      addScore(CFG.SCORE.garudaJaya, 360, 560, '+3.000');
      showMessage('GARUDA JAYA! SARANG MENYALA', 2.5);
      event('garudajaya', 360, 560, 0, 'GARUDA JAYA!');
    }
  }

  function checkUda() {
    if (!w.rollovers.every(Boolean)) return;
    w.rampLitLeft = true;
    bankCompleted('uda', CFG.SCORE.bankUda, 360, 235);
    showMessage('UDA! SAYAP KIRI MENYALA', 2);
  }

  function checkJaya() {
    if (!w.jaya.every(Boolean)) return;
    bankCompleted('jaya', CFG.SCORE.bankJaya, 64, 575);
  }

  function checkGar() {
    if (!w.gar.every(Boolean)) return;
    bankCompleted('gar', CFG.SCORE.bankGar, 610, 550);
  }

  function clearBanksOnDrain() {
    // A finished bank's letters reset: they already paid out, and the
    // nest goes dark. An UNFINISHED bank keeps its letters for the
    // next ball — before this, every drain wiped all progress, so a
    // bank completed only 0.3 times per game and the multiball nest
    // almost never lit. Only the completion flags reset as well, so
    // the end-of-ball bonus cannot pay twice for the same bank and
    // GARUDA JAYA still has to be earned inside one ball.
    if (w.bankDone.uda) w.rollovers = [false, false, false];
    if (w.bankDone.jaya) w.jaya = [false, false, false, false];
    if (w.bankDone.gar) w.gar = [false, false, false];
    w.bankDone = { uda: false, jaya: false, gar: false };
    w.garudaJayaPaid = false;
    w.rampLitLeft = false;
    // The nest stays lit across a drain: a bank earned the light, and
    // the light is only spent by a lock. Before this, the light died
    // with the ball that earned it, so the player almost never got to
    // use it — the saucer was lit for a few seconds per game at most.
    w.bumpers.forEach((b) => { b.lit = false; b.hits = 0; });
  }

  // Mystery nest: draw one of five rewards from the seeded generator.
  function drawMystery(ball) {
    const reward = pick(w.rng, MYSTERY_REWARDS);
    w.mysteryReward = reward;
    w.stats.mystery += 1;
    // Bonus system 2 complete: a mystery reward was drawn.
    w.wizardFlags.mystery = true;
    if (reward === 'points') {
      addScore(CFG.SCORE.mysteryPoints, 360, 560, '+5.000');
      showMessage('MISTERI +5.000', 2);
      event('mystery', 360, 560, 0, 'MISTERI +5.000');
    } else if (reward === 'letter') {
      lightBonusLetter(360, 560);
      showMessage('MISTERI: HURUF BONUS', 2);
      event('mystery', 360, 560, 0, 'MISTERI: HURUF BONUS');
    } else if (reward === 'save') {
      w.ballSaveTimer = CFG.MYSTERY_SAVE_TIME;
      w.saveUsed = false;
      showMessage('MISTERI: BALL SAVE', 2);
      event('mystery', 360, 560, 0, 'MISTERI: BALL SAVE');
    } else if (reward === 'mult') {
      w.mysteryMultTimer = CFG.MYSTERY_MULT_TIME;
      showMessage('MISTERI: 2X 10 DETIK', 2);
      event('mystery', 360, 560, 0, 'MISTERI: 2X 10 DETIK');
    } else {
      w.goldenBumperTimer = CFG.GOLD_BUMPER_TIME;
      showMessage('MISTERI: BUMPER EMAS', 2);
      event('mystery', 360, 560, 0, 'MISTERI: BUMPER EMAS');
    }
  }

  // A slow ball reached the nest. Lit nest locks it; unlit nest is mystery.
  function enterSaucer(ball) {
    const idx = w.balls.indexOf(ball);
    if (idx !== -1) w.balls.splice(idx, 1);
    if (w.saucerLit) {
      w.locks += 1;
      w.stats.locks += 1;
      w.saucerHeldKind = 'lock';
      w.saucerHold = CFG.LOCK_SERVE_TIME;
      addScore(CFG.SCORE.saucerLock, 360, 560, '+1.000');
      showMessage(`KUNCI ${w.locks}/${CFG.LOCKS_FOR_MULTIBALL}`, 1.6);
      event('lock', 360, 560, 0, `KUNCI ${w.locks}/${CFG.LOCKS_FOR_MULTIBALL}`);
      // The lock uses the lit nest up: the nest goes dark until the
      // player completes a bank again. It does NOT wipe the other
      // banks' partial progress — only a finished bank's letters
      // reset (the same rule as a drain), so the next lock builds on
      // what is already lit instead of starting every bank from
      // scratch. Before this, a lock reset all three banks, which
      // made the second and third locks as hard as the first and
      // multiball almost unreachable. (The finished bank's letters
      // must reset here too: UDA's rollovers have no 1.2 s timer,
      // so without this they would stay lit forever and UDA could
      // never be earned again.)
      w.saucerLit = false;
      if (w.bankDone.uda) w.rollovers = [false, false, false];
      if (w.bankDone.jaya) w.jaya = [false, false, false, false];
      if (w.bankDone.gar) w.gar = [false, false, false];
      w.bankDone = { uda: false, jaya: false, gar: false };
      w.garudaJayaPaid = false;
      w.rampLitLeft = false;
      if (w.locks >= CFG.LOCKS_FOR_MULTIBALL) {
        startMultiball();
      } else {
        w.serveTimer = CFG.LOCK_SERVE_TIME;
        w.servePending = true;
      }
    } else {
      w.saucerHeldKind = 'mystery';
      w.saucerHold = CFG.MYSTERY_HOLD_TIME;
      w.mysteryBall = ball;
      event('saucer', 360, 560, 0, 'SARANG MISTERI');
    }
  }

  function startMultiball() {
    w.multiball = true;
    w.multiballTimer = CFG.MULTIBALL_TIME;
    w.jackpotCount = 0;
    w.locks = 0;
    w.saucerLit = false;
    w.bankDone = { uda: false, jaya: false, gar: false };
    w.garudaJayaPaid = false;
    addScore(CFG.SCORE.multiballStart, 360, 560, '+5.000');
    showMessage('MULTIBALL! 3 BOLA!', 2.5);
    event('multiball', 360, 560, 0, 'MULTIBALL!');
    // The two locked balls burst out of the nest, one after another,
    // plus a fresh ball, so multiball still puts three balls in play
    // — with enough sideways speed to reach a flipper. The right side has
    // an outlane and the left does not, so the bursts lean left: a ball
    // that drops straight down from the nest, or down the right edge,
    // falls between the flippers or into the outlane and drains.
    w.releaseQueue = [
      { at: w.time + 0.1, vx: -520, vy: -950 },
      { at: w.time + 0.55, vx: -300, vy: -1100 },
      { at: w.time + 1.0, vx: 180, vy: -1000 },
    ];
  }

  function endMultiball() {
    if (!w.multiball) return;
    w.multiball = false;
    w.multiballTimer = 0;
    w.jackpotCount = 0;
    // The wizard rides on the multiball: when the balls are gone, so
    // is the double scoring.
    w.wizardActive = false;
    w.wizardTimer = 0;
    event('multiballEnd', 360, 560, 0, 'MULTIBALL SELESAI');
  }

  // -- Wizard GARUDA JAYA (v4) -------------------------------------------
  // All six bonus systems lit inside one game: the Garuda wakes and the
  // table pays a wizard multiball — three balls in play and every point
  // doubled for 30 seconds. Paid once per game at most. If a multiball
  // is already running, the wizard just doubles its scoring instead of
  // releasing more balls. If a next ball was already queued to serve
  // (end-of-ball bonus completed the set), the wizard's balls replace
  // that serve so the table still holds exactly three balls.
  function startWizard() {
    w.wizardPaid = true;
    w.wizardActive = true;
    w.wizardTimer = 30;
    w.stats.wizard += 1;
    showMessage('GARUDA JAYA! WIZARD MULTIBALL', 3);
    event('wizard', 360, 500, 0, 'GARUDA JAYA! WIZARD MULTIBALL');
    if (w.multiball) return;
    w.multiball = true;
    w.multiballTimer = CFG.MULTIBALL_TIME;
    w.jackpotCount = 0;
    w.locks = 0;
    w.saucerLit = false;
    w.bankDone = { uda: false, jaya: false, gar: false };
    w.garudaJayaPaid = false;
    if (w.servePending) {
      w.servePending = false;
      w.serveTimer = 0;
    }
    addScore(CFG.SCORE.multiballStart, 360, 560, '+5.000');
    const inPlay = w.balls.filter((b) => b.state === 'play' || b.state === 'langit').length;
    const releases = [
      { at: w.time + 0.1, vx: -520, vy: -950 },
      { at: w.time + 0.55, vx: -300, vy: -1100 },
      { at: w.time + 1.0, vx: 180, vy: -1000 },
    ];
    w.releaseQueue = releases.slice(0, Math.max(0, 3 - inPlay));
  }

  // Checked at the end of every step, so the wizard starts the moment
  // the sixth system lights — through the real rules, never by hand.
  function checkWizard() {
    if (w.mode !== 'play') return;
    if (w.wizardPaid || w.wizardActive) return;
    const f = w.wizardFlags;
    if (f.bonus && f.mystery && f.super && f.sayap && f.endBonus && f.langit) {
      startWizard();
    }
  }

  // A ramp ride: score it, light a BONUS letter, check wings and jackpots.
  function rideRamp(side, mouthX, mouthY) {
    w.stats.ramps += 1;
    event('ramp', mouthX, mouthY, 0, side === 'left' ? 'SAYAP KIRI' : 'SAYAP KANAN');
    if (w.multiball) {
      w.jackpotCount += 1;
      if (w.jackpotCount >= CFG.JACKPOTS_FOR_SUPER) {
        w.jackpotCount = 0;
        w.stats.superJackpots += 1;
        // Bonus system 3 complete: a Super Jackpot 50.000 was paid.
        w.wizardFlags.super = true;
        addScore(CFG.SCORE.superJackpot, mouthX, mouthY, '+50.000');
        showMessage('SUPER JACKPOT 50.000!', 3);
        event('superjackpot', mouthX, mouthY, 0, 'SUPER JACKPOT 50.000');
      } else {
        w.stats.jackpots += 1;
        addScore(CFG.SCORE.jackpot, mouthX, mouthY, '+10.000');
        showMessage(`JACKPOT 10.000 (${w.jackpotCount}/3)`, 1.8);
        event('jackpot', mouthX, mouthY, 0, 'JACKPOT 10.000');
      }
    } else {
      addScore(CFG.SCORE.ramp, mouthX, mouthY, '+500');
      if (side === 'left' && w.rampLitLeft) {
        w.rampLitLeft = false;
        w.rollovers = [false, false, false];
        w.flightTimer = CFG.FLIGHT_TIME;
        showMessage('TERBANG! 2X 20 DETIK', 2.5);
        event('flight', mouthX, mouthY, 0, 'TERBANG x2');
      }
    }
    lightBonusLetter(mouthX, mouthY);
    // Golden wings: both wings inside ten seconds.
    if (w.lastRampSide && w.lastRampSide !== side && w.time - w.lastRampAt <= CFG.SAYAP_WINDOW) {
      w.sayapTimer = CFG.SAYAP_TIME;
      w.stats.sayap += 1;
      // Bonus system 4 complete: Sayap Emas x3 went active.
      w.wizardFlags.sayap = true;
      showMessage('SAYAP EMAS x3!', 2.5);
      event('sayap', 360, 420, 0, 'SAYAP EMAS x3');
    }
    w.lastRampSide = side;
    w.lastRampAt = w.time;
  }

  // -- Langit Garuda: the upper-layer bonus room (v3) -----------------------

  // The ball climbed the sky ramp: it enters the bonus room on the deck.
  function enterLangit(ball) {
    ball.state = 'langit';
    ball.x = CFG.SKY_ENTRY.x;
    ball.y = CFG.SKY_ENTRY.y;
    ball.vx = CFG.SKY_ENTRY.vx;
    ball.vy = CFG.SKY_ENTRY.vy;
    ball.riding = null;
    ball.rampSide = null;
    ball.skyStill = 0;
    ball.skyImmuneUntil = 0;
    w.stats.langit += 1;
    w.stats.ramps += 1;
    addScore(CFG.SKY_SCORE.ramp, CFG.SKY_MOUTH.x, CFG.SKY_MOUTH.y, '+500');
    // One BONUS letter per ball from the deck: a letter on every visit
    // hands out extra balls and stretches games past ten minutes.
    if (!w.skyLetterGiven) {
      w.skyLetterGiven = true;
      lightBonusLetter(CFG.SKY_MOUTH.x, CFG.SKY_MOUTH.y);
    }
    // Light the next unlit feather lane: the far lanes are hard to
    // reach by hand, so a visit always advances the set — three visits
    // open the nest even if the ball never crosses a far lane.
    // Hitting a lane directly still lights it at once.
    for (let i = 0; i < 3; i++) {
      if (!w.skyBulu[i]) {
        w.skyBulu[i] = true;
        const l = GEOMETRY.sky.lanes[i];
        event('langitBulu', l.x, l.y, 0, `BULU ${l.letter}`);
        let best = null;
        let bestD = 1e9;
        for (const c of w.skyChars) {
          const d = Math.hypot(c.x - l.x, c.y - l.y);
          if (d < bestD) { bestD = d; best = c; }
        }
        if (best) best.bounce = 1;
        break;
      }
    }
    checkSkyBulu();
    w.skyLobUsed = false;
    showMessage('LANGIT GARUDA!', 2);
    event('langitEnter', 110, 420, 0, 'LANGIT GARUDA!');
    for (const c of w.skyChars) c.bounce = Math.max(c.bounce, 0.6);
  }

  // The ball fell through the deck's exit gap: it always lands safely
  // on the right inlane, never in the drain.
  function exitLangit(ball) {
    ball.state = 'play';
    ball.x = 600;
    ball.y = 360;
    ball.vx = 60;
    ball.vy = 150;
    event('langitExit', 600, 360, 0, 'KEMBALI KE BAWAH');
  }

  // One feather lane lit; all three open the upper nest for 15 seconds.
  // Completing the set three times in one game crowns RAJA LANGIT (2x).
  function checkSkyBulu() {
    if (!w.skyBulu.every(Boolean)) return;
    w.skyBulu = [false, false, false];
    w.skySets += 1;
    w.stats.buluSets += 1;
    addScore(CFG.SKY_SCORE.set, 360, 180, '+5.000');
    w.skySarangLit = true;
    w.skySarangTimer = CFG.SKY_SARANG_LIT_TIME;
    showMessage('SARANG TERBUKA!', 2);
    event('langitSarangOpen', 360, 232, 0, 'SARANG TERBUKA!');
    for (const c of w.skyChars) c.bounce = 1;
    if (w.skySets >= CFG.SKY_RAJA_SETS && w.rajaTimer <= 0) {
      w.rajaTimer = CFG.SKY_RAJA_TIME;
      showMessage('RAJA LANGIT! 2X 20 DETIK', 2.5);
      event('rajaLangit', 360, 250, 0, 'RAJA LANGIT!');
    }
  }

  // A slow ball dropped into the upper nest: hold it a second, pay, then
  // kick it back down onto the mini-flippers (never out of the room).
  function enterSkySarang(ball) {
    const idx = w.balls.indexOf(ball);
    if (idx !== -1) w.balls.splice(idx, 1);
    w.skyHold = CFG.SKY_HOLD_TIME;
    w.skyBall = ball;
    event('skySarang', 360, 232, 0, 'SARANG ATAS');
  }

  function releaseSkySarang() {
    const ball = w.skyBall;
    w.skyBall = null;
    if (w.skySarangLit) {
      w.skySarangLit = false;
      w.skySarangTimer = 0;
      w.langitCount += 1;
      if (w.langitCount >= CFG.SKY_JACKPOTS_FOR_SUPER) {
        w.langitCount = 0;
        w.stats.langitSuper += 1;
        // Bonus system 6 complete: a Jackpot Langit (here the super one).
        w.wizardFlags.langit = true;
        addScore(CFG.SKY_SCORE.super, 360, 232, '+75.000');
        showMessage('SUPER LANGIT 75.000!', 3);
        event('langitSuper', 360, 232, 0, 'SUPER LANGIT 75.000');
      } else {
        w.stats.langitJackpots += 1;
        // Bonus system 6 complete: a Jackpot Langit was paid.
        w.wizardFlags.langit = true;
        addScore(CFG.SKY_SCORE.jackpot, 360, 232, '+25.000');
        showMessage(`JACKPOT LANGIT 25.000 (${w.langitCount}/3)`, 2);
        event('langitJackpot', 360, 232, 0, 'JACKPOT LANGIT 25.000');
      }
    } else {
      addScore(CFG.SKY_SCORE.sarang, 360, 232, '+2.000');
      event('langitSarang', 360, 232, 0, 'SARANG ATAS +2.000');
    }
    for (const c of w.skyChars) c.bounce = 1;
    if (ball) {
      // Kick down at an angle, past the sky bumper, onto a mini-flipper.
      ball.x = 360;
      ball.y = 232;
      ball.vx = (w.rng() < 0.5 ? -1 : 1) * (350 + w.rng() * 200);
      ball.vy = 320;
      ball.skyImmuneUntil = w.time + 2.0;
      ball.state = 'langit';
      w.balls.push(ball);
    }
  }

  // End-of-ball bonus tally: unlit BONUS letters, finished banks, lit orbs.
  function endOfBallBonus() {
    const unlit = w.bonusLetters.filter((lit) => !lit).length;
    const banks = (w.bankDone.uda ? 1 : 0) + (w.bankDone.jaya ? 1 : 0) + (w.bankDone.gar ? 1 : 0);
    const orbs = w.bumpers.filter((b) => b.lit).length;
    const total = unlit * CFG.END_BONUS_LETTER + banks * CFG.END_BONUS_BANK + orbs * CFG.END_BONUS_ORB;
    if (total > 0) {
      w.score += total;
      w.stats.endBonus += total;
      // Bonus system 5 complete: an end-of-ball bonus was paid.
      w.wizardFlags.endBonus = true;
      w.tallyValue = total;
      w.tallyTimer = CFG.TALLY_SHOW_TIME;
      showMessage(`BONUS BOLA: +${total.toLocaleString('en-US')}`, CFG.TALLY_SHOW_TIME);
      event('endbonus', 360, 900, total, `BONUS BOLA +${total.toLocaleString('en-US')}`);
    }
    return total;
  }

  function drainBall(ball) {
    const idx = w.balls.indexOf(ball);
    if (idx !== -1) w.balls.splice(idx, 1);
    event('drain', ball.x, 1040, 0, 'BOLA HILANG');
    // Attract mode never ends: a drained demo ball is simply re-served.
    if (w.mode === 'attract') {
      w.serveTimer = CFG.SERVE_FAST_TIME;
      w.servePending = true;
      return;
    }
    // More than one ball in play: only this one is gone.
    if (w.balls.length > 0) {
      if (w.multiball && w.balls.length === 1) endMultiball();
      return;
    }
    if (w.multiball) endMultiball();
    // Ball save rescues the first drain inside ten seconds of the serve.
    if (!w.saveUsed && w.ballSaveTimer > 0) {
      w.saveUsed = true;
      showMessage('BALL SAVE!', 2);
      event('save', 360, 1000, 0, 'BALL SAVE!');
      w.serveTimer = CFG.SERVE_FAST_TIME;
      w.servePending = true;
      w.rescuePending = true;
      return;
    }
    // Last ball of the game: no tally, straight to the game-over screen.
    w.ballsLeft -= 1;
    if (w.ballsLeft <= 0) {
      w.gameOverTimer = CFG.SERVE_FAST_TIME;
      w.mode = 'over';
      event('gameover', 360, 500, 0, 'GAME OVER');
      return;
    }
    const tally = endOfBallBonus();
    clearBanksOnDrain();
    w.serveTimer = tally > 0 ? CFG.SERVE_TALLY_TIME : CFG.SERVE_FAST_TIME;
    w.servePending = true;
  }

  // -- physics -----------------------------------------------------------

  // Generic flipper helpers: the same code drives the main flippers and
  // the upper layer's mini-flippers (same input, shorter arm).
  function flipperTip(f, g, len) {
    return {
      x: g.px + g.dir * len * Math.cos(f.angle),
      y: g.py - len * Math.sin(f.angle),
    };
  }

  function updateFlipper(f, pressed, dt) {
    const target = pressed
      ? CFG.FLIP_ACTIVE_DEG * DEG
      : CFG.FLIP_REST_DEG * DEG;
    const speed = pressed ? CFG.FLIP_UP_SPEED : CFG.FLIP_DOWN_SPEED;
    const prev = f.angle;
    if (Math.abs(target - f.angle) < speed * dt) {
      f.angle = target;
      f.vel = 0;
    } else {
      f.angle += Math.sign(target - f.angle) * speed * dt;
      f.vel = (f.angle - prev) / dt;
    }
    f.pressed = pressed;
  }

  function collideFlipper(ball, f, g, len) {
    const tip = flipperTip(f, g, len);
    const c = closestOnSegment(g.px, g.py, tip.x, tip.y, ball.x, ball.y);
    let dx = ball.x - c.x;
    let dy = ball.y - c.y;
    const d2 = dx * dx + dy * dy;
    const r = CFG.BALL_R;
    if (d2 >= r * r) return;
    let d = Math.sqrt(d2);
    if (d < 0.0001) {
      dx = 0;
      dy = -1;
      d = 1;
    } else {
      dx /= d;
      dy /= d;
    }
    ball.x = c.x + dx * r;
    ball.y = c.y + dy * r;
    // Surface speed at the contact point, from the swing.
    const s = Math.hypot(c.x - g.px, c.y - g.py);
    const svx = f.vel * g.dir * s * -Math.sin(f.angle);
    const svy = f.vel * g.dir * s * -Math.cos(f.angle);
    const rvx = ball.vx - svx;
    const rvy = ball.vy - svy;
    const vn = rvx * dx + rvy * dy;
    if (vn < 0) {
      ball.vx -= (1 + CFG.BALL_REST) * vn * dx;
      ball.vy -= (1 + CFG.BALL_REST) * vn * dy;
      // A swinging flipper throws the ball on top of its surface motion.
      if (f.vel > 5) {
        ball.vx += CFG.FLIP_KICK * dx;
        ball.vy += CFG.FLIP_KICK * dy;
      }
    }
    // A ball balanced on the pivot feels almost no surface motion, so a
    // swinging flipper can never throw it: it sits there forever (the
    // autopilot wedged balls at (481, 939) for whole games, score stuck
    // at 100). If the ball is slow and touching near the pin while the
    // flipper is raised or swinging, pinch it off the pin toward the
    // middle of the table. "Raised" matters as well as "swinging": a
    // flipper held up has zero velocity, and a ball wedged against it
    // would otherwise never be freed. The speed gate keeps this from
    // touching a ball that is already rolling on the flipper.
    const flipperUp = f.angle > CFG.FLIP_REST_DEG * DEG + 0.15;
    if (s < 24 && (Math.abs(f.vel) > 5 || flipperUp) && Math.hypot(ball.vx, ball.vy) < 60) {
      ball.vx += g.dir * 420;
      ball.vy -= 300;
    }
  }

  // -- the upper layer: the ball plays on the deck -------------------------

  function stepSkyBall(ball, dt) {
    ball.vy += CFG.GRAVITY * dt;
    const dragK = 1 - 0.15 * dt;
    ball.vx *= dragK;
    ball.vy *= dragK;
    const sp = Math.hypot(ball.vx, ball.vy);
    if (sp > CFG.MAX_SPEED) {
      ball.vx = (ball.vx / sp) * CFG.MAX_SPEED;
      ball.vy = (ball.vy / sp) * CFG.MAX_SPEED;
    }
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;

    // The deck is a rectangular room, NOT the main table's top arch: the
    // arch circle reaches above the ceiling (its top is y≈17), so
    // constraining the deck ball to it wedged the ball between the arch
    // and the ceiling at the top corners (e.g. stuck at (600,139) for a
    // whole game). The room's own ceiling, side walls and floor bound it.
    // Hard ceiling clamp as a safety net: a ball must never be above the
    // ceiling, however fast it was moving (a ball pushed above it would
    // rest on top of the ceiling segment and never come down).
    if (ball.y < 150) {
      ball.y = 150;
      if (ball.vy < 0) ball.vy = -ball.vy * CFG.WALL_REST;
    }

    // Deck side walls and floor. The floor is solid except the exit gap.
    for (const seg of GEOMETRY.sky.sideWalls) collideSegment(ball, seg, CFG.WALL_REST, dt);
    for (const seg of GEOMETRY.sky.floor) collideSegment(ball, seg, CFG.WALL_REST, dt);

    // The sky bumper ("Mata Langit") kicks the ball and pays 500.
    const sb = GEOMETRY.sky.bumper;
    if (collideCircle(ball, sb.x, sb.y, sb.r, 0.9)) {
      w.skyBumperFlash = 1;
      addScore(CFG.SKY_SCORE.bumper, sb.x, sb.y, '+500');
      event('langitBumper', sb.x, sb.y, 0, 'MATA LANGIT');
    }

    checkSkyTriggers(ball);
  }

  function checkSkyTriggers(ball) {
    // Feather lanes: B U L. A lane only lights when the ball ENTERS its
    // ring from outside — a ball parked on a lane after a set resets
    // must not re-light it on the next substep (that would farm sets).
    GEOMETRY.sky.lanes.forEach((r, i) => {
      const inside = Math.hypot(ball.x - r.x, ball.y - r.y) < r.r + CFG.BALL_R;
      if (!inside) {
        w.skyLaneOut[i] = true;
        return;
      }
      if (w.skyBulu[i] || !w.skyLaneOut[i]) return;
      w.skyBulu[i] = true;
      w.skyLaneOut[i] = false;
      addScore(CFG.SKY_SCORE.lane, r.x, r.y, '+1.000');
      event('langitBulu', r.x, r.y, 0, `BULU ${r.letter}`);
      // The nearest character jumps with joy.
      let best = null;
      let bestD = 1e9;
      for (const c of w.skyChars) {
        const d = Math.hypot(c.x - r.x, c.y - r.y);
        if (d < bestD) { bestD = d; best = c; }
      }
      if (best) best.bounce = 1;
      checkSkyBulu();
    });

    // The upper nest: only a slow ball drops in.
    const sr = GEOMETRY.sky.sarang;
    const sd = Math.hypot(ball.x - sr.x, ball.y - sr.y);
    const spd = Math.hypot(ball.vx, ball.vy);
    const mouth = w.skySarangLit ? CFG.SKY_SARANG_MOUTH_LIT : CFG.SKY_SARANG_MOUTH;
    if (sd < mouth && spd < CFG.SKY_CAPTURE_SPEED && w.skyBall === null
      && !(ball.skyImmuneUntil > w.time)) {
      enterSkySarang(ball);
      return;
    }

    // The exit gap: the only way down, and it always lands safe.
    if (ball.y > CFG.SKY_FLOOR_Y && ball.x >= CFG.SKY_EXIT_X0 && ball.x <= CFG.SKY_EXIT_X1) {
      exitLangit(ball);
      return;
    }
    // Safety net: a ball that somehow got below the deck floor leaves
    // through the exit anyway — a ball must never be lost up here.
    if (ball.y > CFG.SKY_FLOOR_Y + 40) {
      exitLangit(ball);
    }
  }

  function stepBall(ball, dt) {
    ball.px = ball.x;
    ball.py = ball.y;
    if (ball.state === 'lane') return;
    if (ball.state === 'langit') {
      stepSkyBall(ball, dt);
      return;
    }
    if (ball.state === 'riding') {
      const arc = ball.rampSide === 'left' ? GEOMETRY.ramps.left : GEOMETRY.ramps.right;
      const dir = ball.rampSide === 'left' ? 1 : -1;
      ball.rampAngle += dir * (ball.rampSpeed / GEOMETRY.ramps.radius) * dt;
      const done = dir === 1 ? ball.rampAngle >= arc.to : ball.rampAngle <= arc.to;
      const cx = GEOMETRY.ramps.center.x;
      const cy = GEOMETRY.ramps.center.y;
      const rr = GEOMETRY.ramps.radius;
      if (done) {
        const a = arc.to;
        ball.x = cx + rr * Math.cos(a);
        ball.y = cy + rr * Math.sin(a);
        const tx = -Math.sin(a) * dir;
        const ty = Math.cos(a) * dir;
        const sp = ball.rampSpeed * CFG.RAMP_EXIT_KEEP;
        ball.vx = tx * sp;
        ball.vy = ty * sp;
        ball.state = 'play';
        ball.riding = null;
        event('rampExit', ball.x, ball.y, 0, '');
      } else {
        ball.x = cx + rr * Math.cos(ball.rampAngle);
        ball.y = cy + rr * Math.sin(ball.rampAngle);
      }
      return;
    }

    ball.vy += CFG.GRAVITY * dt;
    // A little air drag, so a hard shot bleeds off and drops into the
    // bumpers instead of orbiting the arch forever.
    const dragK = 1 - 0.15 * dt;
    ball.vx *= dragK;
    ball.vy *= dragK;
    const sp = Math.hypot(ball.vx, ball.vy);
    if (sp > CFG.MAX_SPEED) {
      ball.vx = (ball.vx / sp) * CFG.MAX_SPEED;
      ball.vy = (ball.vy / sp) * CFG.MAX_SPEED;
    }
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;

    // Top arch: while above y 330 the ball stays inside the circle.
    if (ball.y < GEOMETRY.arch.y) {
      const dx = ball.x - GEOMETRY.arch.x;
      const dy = ball.y - GEOMETRY.arch.y;
      const d = Math.hypot(dx, dy);
      const max = GEOMETRY.arch.r - CFG.BALL_R;
      if (d > max) {
        const nx = dx / d;
        const ny = dy / d;
        ball.x = GEOMETRY.arch.x + nx * max;
        ball.y = GEOMETRY.arch.y + ny * max;
        const vn = ball.vx * nx + ball.vy * ny;
        if (vn > 0) {
          ball.vx -= (1 + CFG.WALL_REST) * vn * nx;
          ball.vy -= (1 + CFG.WALL_REST) * vn * ny;
        }
      }
    }

    // Rails, guides, slingshots and the one-way lane gate.
    for (const seg of GEOMETRY.walls) {
      if (seg.oneWayDown && ball.vy <= 0) continue;
      const hit = collideSegment(ball, seg, CFG.WALL_REST, dt);
      if (hit && seg.kick) {
        const c = closestOnSegment(seg.ax, seg.ay, seg.bx, seg.by, ball.x, ball.y);
        const nx = ball.x - c.x;
        const ny = ball.y - c.y;
        const len = Math.hypot(nx, ny) || 1;
        ball.vx += (nx / len) * 300;
        ball.vy += (ny / len) * 300;
        // The kick face is nearly vertical, so its kick is almost purely
        // sideways: a ball in the pocket between slingshot and divider
        // bounced face-divider-face ~3 times a second and farmed 50
        // points a hit for a minute. Every kick also throws the ball
        // upward now, so it climbs out of the pocket instead of looping.
        ball.vy -= 260;
        addScore(CFG.SCORE.slingshot, ball.x, ball.y, '+50');
        event('slingshot', ball.x, ball.y, 0, 'SLING');
      }
    }

    // Garuda-eye bumpers.
    GEOMETRY.bumpers.forEach((b, i) => {
      const st = w.bumpers[i];
      if (st.cool > 0) return;
      if (collideCircle(ball, b.x, b.y, b.r, 0.9)) {
        st.cool = 0.08;
        st.flash = 1;
        st.hits += 1;
        w.stats.bumpers += 1;
        if (st.hits >= CFG.BUMPER_LIGHT_HITS) st.lit = true;
        // Bumper combo ladder: hits inside 1.5 s climb 1, 2, 3, 5.
        if (w.combo.timer > 0) w.combo.step = Math.min(w.combo.step + 1, CFG.COMBO_LADDER.length - 1);
        else w.combo.step = 0;
        w.combo.timer = CFG.COMBO_WINDOW;
        const base = w.goldenBumperTimer > 0
          ? CFG.SCORE.bumperGold
          : st.lit ? CFG.SCORE.bumperLit : CFG.SCORE.bumper;
        addScore(base, b.x, b.y, `+${base}`, w.combo.step);
        event('bumper', b.x, b.y, 0, 'BUMP');
      }
    });

    // Flippers throw the ball.
    collideFlipper(ball, w.flippers.left, GEOMETRY.flippers.left, CFG.FLIP_LEN);
    collideFlipper(ball, w.flippers.right, GEOMETRY.flippers.right, CFG.FLIP_LEN);

    // Ball against ball, for multiball.
    for (const other of w.balls) {
      if (other === ball || other.state !== 'play') continue;
      const dx = other.x - ball.x;
      const dy = other.y - ball.y;
      const d = Math.hypot(dx, dy);
      const min = CFG.BALL_R * 2;
      if (d > 0.0001 && d < min) {
        const nx = dx / d;
        const ny = dy / d;
        const overlap = (min - d) / 2;
        ball.x -= nx * overlap;
        ball.y -= ny * overlap;
        other.x += nx * overlap;
        other.y += ny * overlap;
        const vn = (other.vx - ball.vx) * nx + (other.vy - ball.vy) * ny;
        if (vn < 0) {
          const imp = (-vn * (1 + CFG.BALL_REST)) / 2;
          ball.vx -= imp * nx;
          ball.vy -= imp * ny;
          other.vx += imp * nx;
          other.vy += imp * ny;
        }
      }
    }

    checkTriggers(ball);
  }

  // Rollover, target, spinner, saucer and ramp entries.
  function checkTriggers(ball) {
    // Rollovers spell U D A.
    GEOMETRY.rollovers.forEach((r, i) => {
      if (w.rollovers[i]) return;
      if (Math.hypot(ball.x - r.x, ball.y - r.y) < r.r + CFG.BALL_R) {
        w.rollovers[i] = true;
        addScore(CFG.SCORE.rollover, r.x, r.y, '+150');
        event('rollover', r.x, r.y, 0, `ROLLOVER ${r.letter}`);
        if (w.skillTimer > 0) {
          w.stats.skillShots += 1;
          addScore(CFG.SCORE.skillShot, r.x, r.y, '+2.500');
          showMessage('SKILL SHOT 2.500!', 2);
          event('skillshot', r.x, r.y, 0, 'SKILL SHOT!');
        }
        checkUda();
      }
    });

    // Drop targets J A Y A (left) and standups G A R (right).
    // Only a hit on the face scores: the face is the side toward the
    // table (right for the drops, left for the standups), so a ball
    // sliding along the wall past a target only bounces, it does not
    // knock the target down.
    // `idx` indexes the target list; `coolIdx` indexes the shared cooldowns.
    const hitTarget = (list, stateArr, coolIdx, idx, faceSign) => {
      const t = list[idx];
      // The face is 14 px wide and 34 px tall, matching the box the
      // renderer draws. Wider faces were tried (20 px): the ball then
      // perched on the target's top corner — a convex corner with an
      // upward contact normal — and sat there for seconds, and the
      // whole game collapsed (bumpers 25 to 5 per game). Keep the
      // face narrow so a ball sliding down the wall passes it with a
      // horizontal normal and keeps falling.
      const hw = 7;
      const hh = 17;
      const cx = Math.max(t.x - hw, Math.min(ball.x, t.x + hw));
      const cy = Math.max(t.y - hh, Math.min(ball.y, t.y + hh));
      const dx = ball.x - cx;
      const dy = ball.y - cy;
      const d2 = dx * dx + dy * dy;
      if (d2 >= CFG.BALL_R * CFG.BALL_R) return;
      let d = Math.sqrt(d2);
      let nx;
      let ny;
      if (d < 0.0001) {
        nx = ball.x < t.x ? -1 : 1;
        ny = 0;
        d = 1;
      } else {
        nx = dx / d;
        ny = dy / d;
      }
      ball.x = cx + nx * CFG.BALL_R;
      ball.y = cy + ny * CFG.BALL_R;
      const vn = ball.vx * nx + ball.vy * ny;
      if (vn < 0) {
        ball.vx -= (1 + CFG.WALL_REST) * vn * nx;
        ball.vy -= (1 + CFG.WALL_REST) * vn * ny;
      }
      // A face hit pushes the target straight back into its bank.
      if (nx * faceSign < 0.3) return;
      if (stateArr[idx] || w.targetCool[coolIdx] > 0) return;
      stateArr[idx] = true;
      w.targetCool[coolIdx] = 0.25;
      w.stats.targets += 1;
      addScore(CFG.SCORE.target, t.x, t.y, '+250');
      event('target', t.x, t.y, 0, `TARGET ${t.letter}`);
      if (list === GEOMETRY.dropTargets) checkJaya();
      else checkGar();
    };
    GEOMETRY.dropTargets.forEach((t, i) => hitTarget(GEOMETRY.dropTargets, w.jaya, i, i, 1));
    GEOMETRY.standups.forEach((t, i) => hitTarget(GEOMETRY.standups, w.gar, i + 4, i, -1));

    // Spinner: crossing the centre post spins it and scores.
    if (w.spinnerCool <= 0 && (ball.px - 360) * (ball.x - 360) < 0 && Math.abs(ball.y - 690) < 30) {
      w.spinnerCool = 0.3;
      w.spinnerVel = ball.vx >= 0 ? 9 : -9;
      addScore(CFG.SCORE.spinner, 360, 690, '+100');
      event('spinner', 360, 690, 0, 'ANGIN');
    }

    // Saucer: only a slow ball drops into the nest. The capture
    // distance is the ball radius (11) plus the dish radius (26)
    // minus a hair: the ball drops in when its edge reaches the
    // dish rim. 1350 px/s still excludes the fastest fly-bys, but it
    // catches the medium-speed balls that drift through the middle of
    // the table — before this, the 1100 cap meant the nest was entered
    // only 0.4 times per game and a lit saucer usually went unused.
    // has a wider mouth (55 px): the glow draws the ball in, so a
    // lit saucer is a real target instead of a 36 px accident. A
    // ball the nest just kicked out is immune for two seconds:
    // without it, the ball falls straight back through the nest it
    // came from and farms the mystery forever.
    const sd = Math.hypot(ball.x - 360, ball.y - 560);
    const spd = Math.hypot(ball.vx, ball.vy);
    const mouth = w.saucerLit ? 55 : 36;
    if (sd < mouth && spd < CFG.SAUCER_MAX_SPEED && w.saucerHeldKind === null && !(ball.saucerImmuneUntil > w.time)) {
      enterSaucer(ball);
      return;
    }

    // Sky ramp: fast and climbing into the sky mouth rides up to the
    // bonus room. Checked before the wing ramps: the sky mouth is
    // lower on the same left wall, so a climbing ball passes it first.
    const lm = GEOMETRY.sky.mouth;
    const lmd = Math.hypot(ball.x - lm.x, ball.y - lm.y);
    if (spd > CFG.RAMP_MIN_SPEED && ball.vy < 0 && lmd < lm.r + 12) {
      enterLangit(ball);
      return;
    }

    // Wing ramps: fast and climbing into a mouth rides the arc.
    if (spd > CFG.RAMP_MIN_SPEED && ball.vy < 0) {
      for (const side of ['left', 'right']) {
        const r = GEOMETRY.ramps[side];
        const md = Math.hypot(ball.x - r.mouth.x, ball.y - r.mouth.y);
        if (md < r.mouth.r + 12) {
          ball.state = 'riding';
          ball.riding = side;
          ball.rampSide = side;
          ball.rampAngle = r.from;
          ball.rampSpeed = Math.min(spd, CFG.RAMP_MAX_SPEED);
          rideRamp(side, r.mouth.x, r.mouth.y);
          return;
        }
      }
    }

    // The drain line.
    if (ball.y > CFG.DRAIN_Y) {
      drainBall(ball);
    }
  }

  // -- autopilot ---------------------------------------------------------

  // The same flip rule as attract mode: tap a flipper when a ball is
  // falling toward it, never hold it up.
  function autopilotInput(power = 1) {
    const input = {
      left: false, right: false,
      plungerHeld: false, plungerRelease: false,
      nudgeLeft: false, nudgeRight: false,
      start: false, pause: false, mute: false,
    };
    if (w.plunger.ready) {
      input.plungerHeld = true;
      if (w.plunger.charge >= power) input.plungerRelease = true;
      return input;
    }
    // Each flipper has its own tap cooldown: in multiball both are
    // needed at once, and one shared cooldown starves the other side.
    for (const ball of w.balls) {
      if (ball.state === 'langit') {
        // Mini-flippers on the deck: fire only once the ball is actually
        // ON one (same rule as the main flippers below). A tap while the
        // ball is still falling leaves the flipper raised when it
        // arrives, and the contact lands late in the swing, throwing the
        // ball up the side it came from. Contact at the start of the
        // swing throws it up across the deck, toward the far lanes.
        for (const side of ['left', 'right']) {
          const g = GEOMETRY.sky.flippers[side];
          const f = w.skyFlippers[side];
          const tip = flipperTip(f, g, CFG.SKY_FLIP_LEN);
          const c = closestOnSegment(g.px, g.py, tip.x, tip.y, ball.x, ball.y);
          const d = Math.hypot(ball.x - c.x, ball.y - c.y);
          if (d < 25) {
            const key = side === 'left' ? 'nextTapL' : 'nextTapR';
            const pressKey = side === 'left' ? 'pressLeftUntil' : 'pressRightUntil';
            if (w.time >= w.auto[key]) {
              w.auto[pressKey] = w.time + 0.09;
              w.auto[key] = w.time + 0.12;
            }
          }
        }
        continue;
      }
      if (ball.state !== 'play') continue;
      const speed = Math.hypot(ball.vx, ball.vy);
      // Fire only once the ball is actually on the flipper: a tap while
      // it is still on the return wall leaves the flipper raised when
      // the ball arrives, and the ball bounces off it into the drain.
      // The flip point varies from ball to ball, so shots spread across
      // the table instead of repeating one orbit.
      if (w.auto.flipX === undefined) w.auto.flipX = 245 + w.rng() * 75;
      const flipX = w.auto.flipX;
      const onLeft = ball.x > flipX && ball.x < 340 && ball.y > 900 && ball.y < 1015;
      const onRight = ball.x < 480 - (flipX - 240) && ball.x > 380 && ball.y > 900 && ball.y < 1015;
      if (onLeft && ball.vy > -100 && w.time >= w.auto.nextTapL) {
        w.auto.pressLeftUntil = w.time + 0.09;
        w.auto.nextTapL = w.time + 0.12;
        w.auto.flipX = undefined;
      } else if (onRight && ball.vy > -100 && w.time >= w.auto.nextTapR) {
        w.auto.pressRightUntil = w.time + 0.09;
        w.auto.nextTapR = w.time + 0.12;
        w.auto.flipX = undefined;
      } else if (ball.y > 930 && speed < 160) {
        // A ball settling on a flipper gets shot at once — but as a
        // tap, not a hold. Re-arming the press every step held the
        // flipper up forever (angle stuck at 25, velocity 0), which
        // wedged the ball against the pin instead of shooting it.
        // The tap cooldown makes the flipper actually swing.
        const dl = Math.hypot(ball.x - 240, ball.y - 950);
        const dr = Math.hypot(ball.x - 480, ball.y - 950);
        if (dl < 130 && w.time >= w.auto.nextTapL) {
          w.auto.pressLeftUntil = w.time + 0.09;
          w.auto.nextTapL = w.time + 0.12;
        } else if (dr < 130 && w.time >= w.auto.nextTapR) {
          w.auto.pressRightUntil = w.time + 0.09;
          w.auto.nextTapR = w.time + 0.12;
        }
      }
    }
    input.left = w.time < w.auto.pressLeftUntil;
    input.right = w.time < w.auto.pressRightUntil;
    return input;
  }

  // -- main step ---------------------------------------------------------

  function step(dt, input, attract) {
    w.events = [];
    w.time += dt;
    if (w.mode === 'over') {
      if (w.gameOverTimer > 0) w.gameOverTimer -= dt;
      if (w.message && w.time > w.message.until) w.message = null;
      return;
    }

    let inp = input || {};
    if (attract || w.mode === 'attract') inp = autopilotInput(CFG.ATTRACT_POWER);

    // Nudge, with a tilt when three land inside 2.5 seconds.
    if (inp.nudgeLeft || inp.nudgeRight) {
      const dir = inp.nudgeLeft ? -1 : 1;
      for (const ball of w.balls) {
        if (ball.state !== 'play') continue;
        ball.vx += dir * CFG.NUDGE_X;
        ball.vy -= CFG.NUDGE_Y;
      }
      w.tiltNudges.push(w.time);
      w.tiltNudges = w.tiltNudges.filter((t) => w.time - t <= CFG.TILT_WINDOW);
      if (w.tiltNudges.length >= 3) {
        w.tiltTimer = CFG.TILT_TIME;
        w.tiltNudges = [];
        showMessage('TILT! FLIPPER MATI', 2);
        event('tilt', 360, 800, 0, 'TILT!');
      } else {
        event('nudge', 360, 900, 0, 'NUDGE');
      }
    }

    // Flippers go dead while tilted. Their angle moves inside the
    // substep loop: a flipper swinging 24 rad/s would otherwise jump
    // clean through a ball resting on it between two steps.
    const tiltDead = w.tiltTimer > 0;
    const pressLeft = !tiltDead && !!inp.left;
    const pressRight = !tiltDead && !!inp.right;

    // Plunger: hold to charge, release to launch. A release edge wins
    // over the held state, so the autopilot can fire on one frame.
    const laneBall = w.balls.find((b) => b.state === 'lane');
    if (w.plunger.ready && laneBall) {
      if (inp.plungerRelease && w.plunger.charging) {
        const speed = CFG.PLUNGE_MIN + w.plunger.charge * (CFG.PLUNGE_MAX - CFG.PLUNGE_MIN);
        laneBall.state = 'play';
        laneBall.vy = -speed;
        laneBall.vx = 0;
        w.plunger.ready = false;
        w.plunger.charging = false;
        w.plunger.charge = 0;
        w.skillTimer = CFG.SKILL_TIME;
        event('launch', CFG.LANE_X, 999, 0, 'LUNCUR!');
      } else if (inp.plungerHeld) {
        w.plunger.charging = true;
        w.plunger.charge = Math.min(1, w.plunger.charge + dt / CFG.PLUNGE_CHARGE);
      } else if (w.plunger.charging) {
        const speed = CFG.PLUNGE_MIN + w.plunger.charge * (CFG.PLUNGE_MAX - CFG.PLUNGE_MIN);
        laneBall.state = 'play';
        laneBall.vy = -speed;
        laneBall.vx = 0;
        w.plunger.ready = false;
        w.plunger.charging = false;
        w.plunger.charge = 0;
        w.skillTimer = CFG.SKILL_TIME;
        event('launch', CFG.LANE_X, 999, 0, 'LUNCUR!');
      }
    }

    // Physics in two substeps so a fast ball cannot tunnel a wall.
    // The flippers swing inside the substeps, in small bites, and the
    // balls are collided after every bite: a flipper turning 24 rad/s
    // would otherwise sweep straight through a ball resting on it and
    // leave the ball on its wrong side.
    const sub = dt / CFG.SUBSTEPS;
    const bites = 4;
    for (let s = 0; s < CFG.SUBSTEPS; s++) {
      for (let m = 0; m < bites; m++) {
        updateFlipper(w.flippers.left, pressLeft, sub / bites);
        updateFlipper(w.flippers.right, pressRight, sub / bites);
        updateFlipper(w.skyFlippers.left, pressLeft, sub / bites);
        updateFlipper(w.skyFlippers.right, pressRight, sub / bites);
        for (const ball of w.balls) {
          if (ball.state === 'play') {
            collideFlipper(ball, w.flippers.left, GEOMETRY.flippers.left, CFG.FLIP_LEN);
            collideFlipper(ball, w.flippers.right, GEOMETRY.flippers.right, CFG.FLIP_LEN);
          } else if (ball.state === 'langit') {
            collideFlipper(ball, w.skyFlippers.left, GEOMETRY.sky.flippers.left, CFG.SKY_FLIP_LEN);
            collideFlipper(ball, w.skyFlippers.right, GEOMETRY.sky.flippers.right, CFG.SKY_FLIP_LEN);
          }
        }
      }
      for (const ball of [...w.balls]) stepBall(ball, sub);
    }

    // Anti-stuck: a ball that has barely moved for two seconds away
    // from the flippers is wedged between rails (the divider top and
    // the slingshot leave a ball-sized notch). Nudge it free; a ball
    // resting on a flipper is never touched.
    // A second trap is a ball that keeps moving but never leaves a
    // small pocket — it wanders inside one 70 px box for a minute
    // (measured: the left slingshot pocket, ~3 slingshot hits a
    // second). Track an anchor per ball: if it stays inside the box
    // for five seconds, kick it up the table. Position alone decides:
    // a live ball (bumpers, ramps, orbits) always travels farther
    // than 70 px in five seconds, so live play is never touched.
    for (const ball of w.balls) {
      if (ball.state !== 'play' || ball.y > 900) {
        ball.still = 0;
        ball.anchor = null;
        continue;
      }
      if (Math.hypot(ball.vx, ball.vy) < 8) {
        ball.still = (ball.still || 0) + dt;
        if (ball.still > 2) {
          ball.vx += (w.rng() - 0.5) * 320;
          ball.vy -= 220;
          ball.still = 0;
          ball.anchor = null;
          event('unstick', ball.x, ball.y, 0, 'LEPAS');
        }
      } else {
        ball.still = 0;
      }
      if (!ball.anchor) {
        ball.anchor = { x: ball.x, y: ball.y, at: w.time };
      } else if (Math.hypot(ball.x - ball.anchor.x, ball.y - ball.anchor.y) > 70) {
        ball.anchor = { x: ball.x, y: ball.y, at: w.time };
      } else if (w.time - ball.anchor.at > 5) {
        // The pocket is too tight for a velocity kick alone: the ball
        // hits a rail within a few pixels and the kick dies. Lift the
        // ball out of the pocket and throw it toward the open table.
        // This only ever fires after five seconds confined in one
        // 70 px box, which never happens in live play.
        const toward = ball.x < 360 ? 1 : -1;
        ball.x += toward * 60;
        ball.y -= 90;
        ball.vx = toward * 350;
        ball.vy -= 500;
        ball.anchor = null;
        event('unstick', ball.x, ball.y, 0, 'LEPAS');
      }
    }

    // Upper layer: a slow ball on the deck is rescued after two
    // seconds. Once per visit it is lobbed into the upper nest, which
    // kicks it back out onto a mini-flipper (and can pay the jackpot
    // when the nest is lit). After that, or if it gets stuck again, it
    // is pushed toward the exit gap — so it can never sit up there
    // forever, and a visit always ends.
    for (const ball of w.balls) {
      if (ball.state !== 'langit') continue;
      if (Math.hypot(ball.vx, ball.vy) < 100) {
        ball.skyStill = (ball.skyStill || 0) + dt;
        if (ball.skyStill > CFG.SKY_SLOW_TIME) {
          if (!w.skyLobUsed) {
            w.skyLobUsed = true;
            const T = 0.6;
            ball.vx = (360 - ball.x) / T;
            ball.vy = (232 - ball.y - 0.5 * CFG.GRAVITY * T * T) / T;
            event('unstick', ball.x, ball.y, 0, 'LEPAS');
          } else {
            // Push gently TOWARD the exit gap (centre x=600): a ball
            // right of the gap must go left, a ball left of it must go
            // right. Setting the velocity (not adding to it) keeps the
            // nudge small enough that the ball falls through the gap
            // instead of flying over it to the far wall and sitting
            // there again (a ball at x=650 pushed right just bounced
            // off the right wall forever).
            const dir = ball.x < 600 ? 1 : -1;
            ball.vx = dir * 180;
            ball.vy = -120;
            event('unstick', ball.x, ball.y, 0, 'TURUN');
          }
          ball.skyStill = 0;
        }
      } else {
        ball.skyStill = 0;
      }
    }

    // A ball that fell back into the lane settles on the plunger floor.
    for (const ball of w.balls) {
      if (ball.state === 'play' && ball.x > GEOMETRY.lane.x0 && ball.y > 900
        && Math.hypot(ball.vx, ball.vy) < 60) {
        ball.state = 'lane';
        ball.x = CFG.LANE_X;
        ball.y = CFG.LANE_REST_Y;
        ball.vx = 0;
        ball.vy = 0;
        w.plunger.ready = true;
        w.plunger.charging = false;
        w.plunger.charge = 0;
        w.ballSaveTimer = CFG.BALL_SAVE_TIME;
        w.saveUsed = false;
      }
    }

    // Spinner and bumper flash decay.
    w.spinnerAngle += w.spinnerVel * dt;
    w.spinnerVel *= Math.pow(0.2, dt);
    if (w.spinnerCool > 0) w.spinnerCool -= dt;
    for (const b of w.bumpers) {
      if (b.cool > 0) b.cool -= dt;
      if (b.flash > 0) b.flash = Math.max(0, b.flash - dt * 3);
    }
    for (let i = 0; i < w.targetCool.length; i++) {
      if (w.targetCool[i] > 0) w.targetCool[i] -= dt;
    }

    // Nest hold: a lock waits out its timer; a mystery draws and kicks out.
    if (w.saucerHeldKind) {
      w.saucerHold -= dt;
      if (w.saucerHold <= 0) {
        if (w.saucerHeldKind === 'mystery') {
          drawMystery(w.mysteryBall);
          const ball = w.mysteryBall;
          if (ball) {
            // Kick out hard: the ball must come back down faster than
            // the nest's capture speed, or it drops straight back in
            // and farms the mystery forever. The kick is -1400 so the
            // return speed still beats the 1350 capture speed, and
            // the two-second immunity covers the trip either way.
            ball.x = 360;
            ball.y = 560;
            ball.vx = (w.rng() - 0.5) * 700;
            ball.vy = -1400;
            ball.saucerImmuneUntil = w.time + 2.0;
            ball.state = 'play';
            w.balls.push(ball);
            addScore(CFG.SCORE.saucerKick, 360, 560, '+100');
            event('saucerKick', 360, 560, 0, 'SARANG');
          }
          w.mysteryBall = null;
        }
        w.saucerHeldKind = null;
      }
    }

    // Upper nest hold: pay, then kick the ball back down onto the deck.
    if (w.skyBall) {
      w.skyHold -= dt;
      if (w.skyHold <= 0) releaseSkySarang();
    }

    // Multiball nest releases.
    while (w.releaseQueue.length > 0 && w.time >= w.releaseQueue[0].at) {
      const rel = w.releaseQueue.shift();
      w.balls.push({
        x: 360, y: 560, vx: rel.vx, vy: rel.vy,
        px: 360, py: 560, state: 'play', riding: null,
        rampAngle: 0, rampSpeed: 0, rampSide: null,
        // Immune to the nest for two seconds: the release speeds
        // (950–1100) are below the capture speed, so without this
        // each released ball would drop straight back into the nest.
        saucerImmuneUntil: w.time + 2.0,
      });
      event('release', 360, 560, 0, 'BOLA KELUAR');
    }

    // Bank letters pop back up 1.2 s after their own bank completes.
    for (const which of ['jaya', 'gar']) {
      if (w.bankReset[which] > 0) {
        w.bankReset[which] -= dt;
        if (w.bankReset[which] <= 0) {
          if (which === 'jaya') w.jaya = [false, false, false, false];
          else w.gar = [false, false, false];
        }
      }
    }

    // Countdowns.
    if (w.combo.timer > 0) {
      w.combo.timer -= dt;
      if (w.combo.timer <= 0) w.combo.step = 0;
    }
    if (w.flightTimer > 0) w.flightTimer -= dt;
    if (w.sayapTimer > 0) w.sayapTimer -= dt;
    if (w.goldenBumperTimer > 0) w.goldenBumperTimer -= dt;
    if (w.mysteryMultTimer > 0) w.mysteryMultTimer -= dt;
    if (w.skillTimer > 0) w.skillTimer -= dt;
    if (w.ballSaveTimer > 0) w.ballSaveTimer -= dt;
    if (w.tiltTimer > 0) w.tiltTimer -= dt;
    if (w.tallyTimer > 0) w.tallyTimer -= dt;
    if (w.skySarangTimer > 0) {
      w.skySarangTimer -= dt;
      if (w.skySarangTimer <= 0) w.skySarangLit = false;
    }
    if (w.rajaTimer > 0) w.rajaTimer -= dt;
    if (w.skyBumperFlash > 0) w.skyBumperFlash = Math.max(0, w.skyBumperFlash - dt * 3);
    for (const c of w.skyChars) {
      if (c.bounce > 0) c.bounce = Math.max(0, c.bounce - dt * 1.5);
    }
    if (w.multiball) {
      w.multiballTimer -= dt;
      if (w.multiballTimer <= 0) endMultiball();
    }
    if (w.wizardTimer > 0) {
      w.wizardTimer -= dt;
      if (w.wizardTimer <= 0) w.wizardActive = false;
    }
    if (w.message && w.time > w.message.until) w.message = null;

    // Serve the next ball when its timer runs out.
    if (w.servePending) {
      w.serveTimer -= dt;
      if (w.serveTimer <= 0) {
        w.servePending = false;
        if (w.mode !== 'over') {
          serveBall(w.rescuePending);
          w.rescuePending = false;
        }
      }
    }

    checkWizard();
  }

  // Staging helper for the screenshot scenes only: mark every letter bank
  // finished, so the nest lights through the normal rule on the next step.
  // Locks and multiball themselves still happen through the real rules.
  function stageCompleteBanks() {
    w.rollovers = [true, true, true];
    w.jaya = [true, true, true, true];
    w.gar = [true, true, true];
    w.bankDone = { uda: false, jaya: false, gar: false };
    checkUda();
    checkJaya();
    checkGar();
  }

  // Staging helper for the screenshot scenes only: put a ball at the
  // sky ramp mouth moving up fast, and let the real entry rule take it
  // up to the bonus room.
  function stageLangit() {
    const ball = w.balls.find((b) => b.state === 'lane') || w.balls[0];
    if (!ball) return false;
    ball.state = 'play';
    ball.x = 110;
    ball.y = 560;
    ball.vx = -60;
    ball.vy = -1200;
    ball.px = 110;
    ball.py = 560;
    w.plunger.ready = false;
    w.plunger.charging = false;
    w.plunger.charge = 0;
    let guard = 0;
    while (ball.state === 'play' && guard < 120) {
      step(CFG.STEP, {}, false);
      guard += 1;
    }
    return ball.state === 'langit';
  }

  // Staging helper for the screenshot scenes and tests only: light all
  // six wizard flags, then let the next step() fire the wizard through
  // the real checkWizard rule — the wizard itself is never set by hand.
  function stageWizardSetup() {
    w.wizardFlags = { bonus: true, mystery: true, super: true, sayap: true, endBonus: true, langit: true };
  }

  // The multiplier the HUD shows right now.
  function currentMultiplier() {
    return multiplier(w.combo.step);
  }

  Object.assign(w, {
    reset, serveBall, startGame, startAttract, step,
    autopilotInput, stageCompleteBanks, stageLangit, stageWizardSetup, currentMultiplier,
    showMessage, addScore,
  });
  return w;
}
