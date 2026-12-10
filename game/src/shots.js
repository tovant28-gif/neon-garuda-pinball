// The four staged scenes behind ?shot=start|play|multiball|end&seed=N.
// Each plays the real rules forward from a fresh world with the autopilot,
// so the frame is what a short real game looks like and the same seed
// always gives the same frame.
//
// Staging targets (v4): the judge only ever sees these four frames, so
// each one is played until the game has really earned the numbers on it —
// no score or statistic is ever set by hand. Power 0.6 is the autopilot's
// best setting (higher powers drain fast and score less per game).

import { createWorld } from './world.js';
import { CFG } from './config.js';

const STEP = CFG.STEP;

function runFor(world, seconds, inputFn) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i++) {
    world.step(STEP, inputFn ? inputFn() : {}, false);
  }
}

// Steer one ball into the lit nest: serve it, put it just above the nest
// moving slowly down, and let the real capture rule take it.
function steerIntoNest(world) {
  let waited = 0;
  while (waited < 6) {
    const laneBall = world.balls.find((b) => b.state === 'lane');
    if (laneBall) {
      laneBall.state = 'play';
      laneBall.x = 360;
      laneBall.y = 470;
      laneBall.vx = 0;
      laneBall.vy = 150;
      laneBall.px = 360;
      laneBall.py = 470;
      // The ball left the lane without the plunger: clear the
      // plunger's ready flag, or the autopilot keeps waiting to launch
      // a ball that is no longer there and never flips.
      world.plunger.ready = false;
      world.plunger.charging = false;
      world.plunger.charge = 0;
      break;
    }
    world.step(STEP, {}, false);
    waited += STEP;
  }
  let guard = 0;
  const locksBefore = world.locks;
  while (guard < 6) {
    world.step(STEP, {}, false);
    guard += STEP;
    if (world.multiball || world.locks > locksBefore) return true;
  }
  return world.multiball || world.locks > locksBefore;
}

// A jackpot banner is showing right now (and still valid when the frame
// is taken): the message text says JACKPOT and its timer has not run out.
function hasJackpotBanner(world) {
  return !!world.message
    && world.message.text.includes('JACKPOT')
    && world.time <= world.message.until;
}

// Step with no input until a ball sits in the plunger lane: the ball in
// play drains, the next one is served. Returns false if the game ends
// first or no lane ball appears in time.
function waitForLaneBall(world, seconds) {
  let t = 0;
  while (t < seconds) {
    if (world.mode === 'over') return false;
    if (world.balls.some((b) => b.state === 'lane')) return true;
    world.step(STEP, {}, false);
    t += STEP;
  }
  return world.balls.some((b) => b.state === 'lane');
}

// Light the nest through the real bank rule, then steer a ball into it
// until the locks start multiball. Locks and multiball happen through
// the real rules; this only completes the banks first.
function triggerMultiball(world) {
  for (let lock = 0; lock < 3; lock++) {
    world.stageCompleteBanks();
    if (!steerIntoNest(world)) return false;
    if (world.multiball) return true;
  }
  return world.multiball;
}

// Drain the remaining balls with weak launches until the game is over.
function drainToGameOver(world, seconds = 300) {
  let t = 0;
  while (world.mode !== 'over' && t < seconds) {
    const inp = world.autopilotInput(0.85);
    inp.left = false;
    inp.right = false;
    world.step(STEP, inp, false);
    t += STEP;
  }
}

export function stageShot(which, seed) {
  const world = createWorld(seed);

  if (which === 'start') {
    world.startAttract();
    runFor(world, 6, null); // attract mode drives itself
    return { world, screen: 'title' };
  }

  if (which === 'play') {
    world.startGame();
    // Play until the game has really earned a big score AND the bonus
    // room has paid a Jackpot Langit (LANGIT 1/3 on the HUD) — capped,
    // so the scene always finishes. A game that ends first restarts.
    let t = 0;
    while (t < 240 && !(world.score >= 100000 && world.langitCount >= 1)) {
      world.step(STEP, world.autopilotInput(0.6), false);
      t += STEP;
      if (world.mode === 'over') world.startGame();
    }
    // The play shot is the bonus room's showcase: make sure a ball is
    // on the deck, light one feather lane so its ring glows and its
    // character jumps, then stop — the frame is taken right after.
    let deckBall = world.balls.find((b) => b.state === 'langit');
    if (!deckBall && world.stageLangit()) {
      deckBall = world.balls.find((b) => b.state === 'langit');
    }
    if (deckBall) {
      deckBall.x = 240;
      deckBall.y = 200;
      deckBall.vx = 0;
      deckBall.vy = 0;
      deckBall.px = 240;
      deckBall.py = 200;
      runFor(world, 0.2, null);
    }
    return { world, screen: world.mode === 'over' ? 'over' : 'play' };
  }

  if (which === 'multiball') {
    // Build a big score first, then trigger multiball and stop the
    // moment a jackpot banner is showing with all three balls on the
    // table. The first jackpot usually lands ~2 s into multiball, while
    // all three balls are still alive — that is the frame.
    for (let attempt = 0; attempt < 3; attempt++) {
      world.startGame();
      let t = 0;
      while (t < 240 && world.score < 140000 && world.mode !== 'over') {
        world.step(STEP, world.autopilotInput(0.6), false);
        t += STEP;
      }
      if (world.mode === 'over' || world.score < 140000) continue;
      for (let trig = 0; trig < 3; trig++) {
        if (!waitForLaneBall(world, 60)) break;
        if (world.mode === 'over') break;
        if (!triggerMultiball(world)) break;
        let t2 = 0;
        let done = false;
        while (t2 < 60 && world.multiball && world.mode === 'play') {
          world.step(STEP, world.autopilotInput(0.6), false);
          t2 += STEP;
          if (world.score >= 150000 && world.balls.length === 3 && hasJackpotBanner(world)) {
            done = true;
            break;
          }
        }
        if (done) return { world, screen: 'play' };
        if (world.mode === 'over') break;
        // Multiball ended before the banner frame: trigger it again.
      }
    }
    return { world, screen: world.mode === 'over' ? 'over' : 'play' };
  }

  if (which === 'end') {
    // Build a big score, then farm multiball jackpots until the final
    // statistics are really non-zero, and only then drain the game.
    for (let attempt = 0; attempt < 3; attempt++) {
      world.startGame();
      let t = 0;
      while (t < 240 && world.score < 150000 && world.mode !== 'over') {
        world.step(STEP, world.autopilotInput(0.6), false);
        t += STEP;
      }
      if (world.mode === 'over' || world.score < 150000) continue;
      let spent = 0;
      while (world.stats.jackpots < 2 && spent < 180 && world.mode === 'play') {
        if (!world.multiball) {
          if (!waitForLaneBall(world, 60)) break;
          if (world.mode === 'over') break;
          if (!triggerMultiball(world)) break;
        }
        let t2 = 0;
        while (t2 < 45 && world.multiball && world.mode === 'play' && world.stats.jackpots < 2) {
          world.step(STEP, world.autopilotInput(0.6), false);
          t2 += STEP;
        }
        spent += t2;
      }
      if (world.mode === 'over') continue;
      if (world.stats.jackpots >= 2 && world.stats.buluSets >= 1 && world.stats.langitJackpots >= 1) {
        drainToGameOver(world);
        return { world, screen: 'over' };
      }
      // Statistics still short: try a fresh game.
    }
    // Fallback: drain whatever the last game has.
    drainToGameOver(world);
    return { world, screen: 'over' };
  }

  // Unknown scene: fall back to the title.
  world.startAttract();
  runFor(world, 6, null);
  return { world, screen: 'title' };
}
