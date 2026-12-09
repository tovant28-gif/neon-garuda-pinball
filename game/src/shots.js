// The four staged scenes behind ?shot=start|play|multiball|end&seed=N.
// Each plays the real rules forward from a fresh world with the autopilot,
// so the frame is what a short real game looks like and the same seed
// always gives the same frame.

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

export function stageShot(which, seed) {
  const world = createWorld(seed);

  if (which === 'start') {
    world.startAttract();
    runFor(world, 6, null); // attract mode drives itself
    return { world, screen: 'title' };
  }

  if (which === 'play') {
    world.startGame();
    // Twenty-five seconds of autopilot play. If no ramp has been ridden
    // yet, keep playing until the first one lights a BONUS letter
    // (capped, so the scene always finishes).
    let t = 0;
    while (t < 25 || (t < 150 && !world.bonusLetters.some(Boolean))) {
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
    world.startGame();
    // Light the nest through the real bank rule, then steer a ball into
    // it three times. Each lock uses the banks up, so they are completed
    // again before the next steer. The locks and the multiball itself
    // happen through the real rules.
    for (let lock = 0; lock < 3; lock++) {
      world.stageCompleteBanks();
      if (!steerIntoNest(world)) break;
      if (world.multiball) break;
    }
    // Six seconds of multiball play.
    runFor(world, 6, () => world.autopilotInput(0.6));
    return { world, screen: 'play' };
  }

  if (which === 'end') {
    world.startGame();
    // Sixty seconds of good autopilot play to build a real score.
    let t = 0;
    while (t < 60 && world.mode !== 'over') {
      world.step(STEP, world.autopilotInput(0.6), false);
      t += STEP;
    }
    // Then stop flipping and drain the remaining balls with weak
    // launches until the game is over.
    let t2 = 0;
    while (world.mode !== 'over' && t2 < 300) {
      const inp = world.autopilotInput(0.85);
      inp.left = false;
      inp.right = false;
      world.step(STEP, inp, false);
      t2 += STEP;
    }
    return { world, screen: 'over' };
  }

  // Unknown scene: fall back to the title.
  world.startAttract();
  runFor(world, 6, null);
  return { world, screen: 'title' };
}
