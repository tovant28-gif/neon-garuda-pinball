// Neon Garuda Pinball — every tuning number and colour in one place.
// Logical table: 720 x 1080, y grows downward, portrait.

export const CFG = {
  // View and table
  TABLE_W: 720,
  TABLE_H: 1080,
  BACKGLASS_H: 120,
  VIEW_W: 720,
  VIEW_H: 1200,
  BEST_KEY: 'neon-garuda-pinball-best',

  // Physics
  STEP: 1 / 60,
  SUBSTEPS: 2,
  BALL_R: 11,
  GRAVITY: 1500,
  MAX_SPEED: 2600,
  WALL_REST: 0.35,
  BALL_REST: 0.45,

  // Flippers
  FLIP_LEN: 100,
  FLIP_REST_DEG: -30,
  FLIP_ACTIVE_DEG: 25,
  FLIP_UP_SPEED: 24,
  FLIP_DOWN_SPEED: 14,
  FLIP_KICK: 260,
  FLIP_LEFT_PIVOT: { x: 240, y: 950 },
  FLIP_RIGHT_PIVOT: { x: 480, y: 950 },

  // Plunger
  PLUNGE_CHARGE: 1.2,
  PLUNGE_MIN: 500,
  PLUNGE_MAX: 2350,
  LANE_X: 660,
  LANE_REST_Y: 999,
  LANE_FLOOR_Y: 1010,

  // Drain and balls
  DRAIN_Y: 1058,
  BALLS_START: 3,
  BALLS_MAX: 5,

  // Scores
  SCORE: {
    bumper: 100,
    bumperLit: 250,
    bumperGold: 500,
    slingshot: 50,
    target: 250,
    rollover: 150,
    spinner: 100,
    ramp: 500,
    jackpot: 10000,
    superJackpot: 50000,
    saucerLock: 1000,
    saucerKick: 100,
    bankUda: 2000,
    bankJaya: 1500,
    bankGar: 1500,
    garudaJaya: 3000,
    skillShot: 2500,
    multiballStart: 5000,
    mysteryPoints: 5000,
  },

  // Rules
  COMBO_LADDER: [1, 2, 3, 5],
  COMBO_WINDOW: 1.5,
  BUMPER_LIGHT_HITS: 3,
  FLIGHT_TIME: 20,
  MULTIBALL_TIME: 30,
  MULTIBALL_BALLS: 3,
  SKILL_TIME: 3,
  BALL_SAVE_TIME: 10,
  BANK_RESET_TIME: 1.2,
  LOCK_SERVE_TIME: 1.2,
  SERVE_FAST_TIME: 1.4,
  SERVE_TALLY_TIME: 3.0,
  TALLY_SHOW_TIME: 1.6,
  TILT_WINDOW: 2.5,
  TILT_TIME: 3,
  NUDGE_X: 220,
  NUDGE_Y: 40,
  RAMP_MIN_SPEED: 480,
  RAMP_MAX_SPEED: 1500,
  RAMP_EXIT_KEEP: 0.85,
  SAUCER_MAX_SPEED: 1350,
  // --- Langit Garuda: bonus room on the upper layer (v3) -----------------
  // The deck is a raised tray across the top band of the table. The ball
  // reaches it through the sky ramp mouth on the left wall; it can never
  // drain from up there — it always comes back down the right inlane.
  SKY_MOUTH: { x: 110, y: 500, r: 28 },
  SKY_FLOOR_Y: 360,
  SKY_EXIT_X0: 560,
  SKY_EXIT_X1: 640,
  SKY_FLIP_LEN: 70,
  SKY_LANES: [
    { x: 240, y: 180, r: 16, letter: 'B' },
    { x: 360, y: 168, r: 16, letter: 'U' },
    { x: 480, y: 180, r: 16, letter: 'L' },
  ],
  SKY_BUMPER: { x: 360, y: 290, r: 26 },
  SKY_SARANG: { x: 360, y: 232, r: 24 },
  SKY_SARANG_MOUTH: 30,
  SKY_SARANG_MOUTH_LIT: 42,
  SKY_CAPTURE_SPEED: 800,
  SKY_HOLD_TIME: 1.0,
  SKY_SARANG_LIT_TIME: 15,
  SKY_SLOW_TIME: 2.0,
  SKY_RAJA_SETS: 3,
  SKY_RAJA_TIME: 20,
  // The entry arc lobs the ball up onto the left mini-flipper, so the
  // deck plays instead of rolling straight along the floor to the exit.
  SKY_ENTRY: { x: 110, y: 330, vx: 300, vy: -480 },
  SKY_DECK_H: 1.2,
  SKY_SCORE: {
    ramp: 500,
    lane: 1000,
    set: 5000,
    bumper: 500,
    sarang: 2000,
    jackpot: 25000,
    super: 75000,
  },
  SKY_JACKPOTS_FOR_SUPER: 4,
  // Locks needed for multiball. Three was the original number, but a
  // bank completes only ~0.4 times per game in real play, so three
  // locks in one game never happened in 100 autopilot games (0/100)
  // and the whole jackpot chain — jackpot, super jackpot 50.000 —
  // never triggered. Two locks still needs two finished banks, and
  // multiball still puts three balls in play (two locked, one fresh).
  LOCKS_FOR_MULTIBALL: 2,
  MYSTERY_HOLD_TIME: 1.0,
  SAYAP_WINDOW: 10,
  SAYAP_TIME: 30,
  MYSTERY_MULT_TIME: 10,
  GOLD_BUMPER_TIME: 15,
  MYSTERY_SAVE_TIME: 10,
  END_BONUS_LETTER: 1000,
  END_BONUS_BANK: 500,
  END_BONUS_ORB: 250,
  JACKPOTS_FOR_SUPER: 4,
  ATTRACT_POWER: 0.85,

  // Palette
  COLORS: {
    night: '#0a0e2a',
    nightDeep: '#05081a',
    gold: '#ffd166',
    goldBright: '#ffe29a',
    goldDim: '#8a6d2f',
    red: '#ef476f',
    redDim: '#7a2440',
    cyan: '#6ee7ff',
    pink: '#ff7ad9',
    white: '#f4f1e8',
    green: '#57e389',
    tableLine: '#3a4a8a',
  },

  FONT: '"Trebuchet MS", "Segoe UI", Verdana, sans-serif',
};
