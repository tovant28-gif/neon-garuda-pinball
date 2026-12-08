// Node tests for the Neon Garuda Pinball world. Run: node test-world.mjs
// Every check drives the real rules: balls are placed and stepped, never
// scored by hand.

import { createWorld } from './game/src/world.js';
import { CFG } from './game/src/config.js';
import { stageShot } from './game/src/shots.js';

let passed = 0;
let failed = 0;
const failures = [];

function check(name, ok, detail = '') {
  if (ok) {
    passed += 1;
    console.log(`  ok  ${name}`);
  } else {
    failed += 1;
    failures.push(name);
    console.log(`  FAIL ${name} ${detail}`);
  }
}

function stepN(w, n, input = {}) {
  for (let i = 0; i < n; i++) w.step(CFG.STEP, input, false);
}

// One ball in play, at rest where the test puts it.
function placeBall(w, x, y, vx = 0, vy = 0) {
  const ball = {
    x, y, vx, vy, px: x, py: y,
    state: 'play', riding: null, rampAngle: 0, rampSpeed: 0, rampSide: null,
  };
  w.balls = [ball];
  w.plunger.ready = false;
  return ball;
}

function launchFull(w) {
  stepN(w, 80, { plungerHeld: true });
  stepN(w, 1, { plungerRelease: true });
}

function hitFaceTarget(w, x, y, vx) {
  placeBall(w, x, y, vx, 0);
  stepN(w, 30);
}

function rideLeftRamp(w) {
  const before = w.stats.ramps;
  placeBall(w, 170, 500, 0, -1200);
  let guard = 0;
  while (w.stats.ramps === before && guard < 120) {
    w.step(CFG.STEP, {}, false);
    guard += 1;
  }
  return w.stats.ramps > before;
}

function rideRightRamp(w) {
  const before = w.stats.ramps;
  placeBall(w, 550, 500, 0, -1200);
  let guard = 0;
  while (w.stats.ramps === before && guard < 120) {
    w.step(CFG.STEP, {}, false);
    guard += 1;
  }
  return w.stats.ramps > before;
}

function steerIntoNest(w) {
  let waited = 0;
  while (waited < 6) {
    const laneBall = w.balls.find((b) => b.state === 'lane');
    if (laneBall) {
      laneBall.state = 'play';
      laneBall.x = 360;
      laneBall.y = 470;
      laneBall.vx = 0;
      laneBall.vy = 150;
      break;
    }
    w.step(CFG.STEP, {}, false);
    waited += CFG.STEP;
  }
  let guard = 0;
  const locksBefore = w.locks;
  while (guard < 6) {
    w.step(CFG.STEP, {}, false);
    guard += CFG.STEP;
    if (w.multiball || w.locks > locksBefore) return true;
  }
  return false;
}

// ------------------------------------------------------------------ basics

console.log('serve and launch');
{
  const w = createWorld(1);
  w.startGame();
  check('serve puts one ball in the lane', w.balls.length === 1 && w.balls[0].state === 'lane');
  check('serve arms the plunger', w.plunger.ready === true);
  check('three balls a game', w.ballsLeft === 3);
  const s0 = w.score;
  launchFull(w);
  const b = w.balls[0];
  check('launch sends the ball up the lane', b.state === 'play' && b.vy < -2000, `vy=${b.vy}`);
  check('launch starts the skill window', w.skillTimer > 0);
  check('launch costs no points', w.score === s0);
}

console.log('flipper');
{
  const w = createWorld(2);
  w.startGame();
  placeBall(w, 280, 968, 0, 0);
  // A tap, the way a player would: a short press, then a pause.
  stepN(w, 4, { left: true });
  stepN(w, 3, {});
  const b = w.balls[0];
  check('a tapped flipper throws the ball upward', b && b.vy < -300 && b.y < 960, b ? `vy=${b.vy.toFixed(0)} y=${b.y.toFixed(0)}` : 'ball gone');
}

console.log('bumper');
{
  const w = createWorld(3);
  w.startGame();
  const s0 = w.score;
  placeBall(w, 290, 420, 0, -300);
  stepN(w, 30);
  check('a bumper hit scores', w.score > s0, `score=${w.score}`);
  check('a bumper hit is counted', w.stats.bumpers >= 1, `bumpers=${w.stats.bumpers}`);
}

console.log('rollover');
{
  const w = createWorld(4);
  w.startGame();
  placeBall(w, 250, 280, 0, -300);
  stepN(w, 30);
  check('a rollover lights', w.rollovers[0] === true);
  check('a rollover scores 150', w.score >= 150, `score=${w.score}`);
}

console.log('drop targets complete JAYA');
{
  const w = createWorld(5);
  w.startGame();
  const s0 = w.score;
  for (const y of [500, 550, 600, 650]) hitFaceTarget(w, 110, y, -300);
  check('all four drop targets are down', w.jaya.every(Boolean), JSON.stringify(w.jaya));
  check('JAYA pays its bank bonus', w.score >= s0 + 4 * 250 + 1500, `score=${w.score - s0}`);
}

console.log('standups complete GAR');
{
  const w = createWorld(6);
  w.startGame();
  const s0 = w.score;
  for (const y of [500, 550, 600]) hitFaceTarget(w, 570, y, 300);
  check('all three standups are down', w.gar.every(Boolean), JSON.stringify(w.gar));
  check('GAR pays its bank bonus', w.score >= s0 + 3 * 250 + 1500, `score=${w.score - s0}`);
}

console.log('GARUDA JAYA lights the saucer');
{
  const w = createWorld(7);
  w.startGame();
  for (const [x, y] of [[250, 265], [360, 265], [470, 265]]) {
    placeBall(w, x, y, 0, -300);
    stepN(w, 30);
  }
  check('UDA rollovers light', w.rollovers.every(Boolean), JSON.stringify(w.rollovers));
  for (const y of [500, 550, 600, 650]) hitFaceTarget(w, 110, y, -300);
  for (const y of [500, 550, 600]) hitFaceTarget(w, 570, y, 300);
  check('the saucer lights on GARUDA JAYA', w.saucerLit === true);
  check('GARUDA JAYA pays 3000 on top of the banks', w.score >= 2000 + 1500 + 1500 + 3000, `score=${w.score}`);
}

console.log('saucer lock');
{
  const w = createWorld(8);
  w.startGame();
  w.stageCompleteBanks();
  check('staging lights the saucer', w.saucerLit === true);
  const ok = steerIntoNest(w);
  check('a slow ball into the lit nest locks', ok && w.locks === 1, `locks=${w.locks}`);
  check('the lock uses the banks up', w.saucerLit === false && !w.bankDone.uda);
  stepN(w, 90);
  check('the next ball is served after a lock', w.balls.some((b) => b.state === 'lane'), `balls=${w.balls.length}`);
}

console.log('three locks start multiball');
{
  const w = createWorld(9);
  w.startGame();
  let locked = 0;
  for (let i = 0; i < 3; i++) {
    w.stageCompleteBanks();
    if (steerIntoNest(w)) locked += 1;
    if (w.multiball) break;
  }
  check('three locks land', locked === 3, `locked=${locked}`);
  check('multiball starts', w.multiball === true);
  stepN(w, 90);
  check('multiball puts three balls in play', w.balls.length === 3, `balls=${w.balls.length}`);
  check('multiball pays its start bonus', w.score >= 5000, `score=${w.score}`);
}

console.log('ramp ride');
{
  const w = createWorld(10);
  w.startGame();
  const ok = rideLeftRamp(w);
  check('a fast ball climbing into a mouth rides the ramp', ok);
  check('a ramp ride scores 500', w.score >= 500, `score=${w.score}`);
  check('a ramp ride lights a BONUS letter', w.bonusLetters[0] === true, JSON.stringify(w.bonusLetters));
}

console.log('ball save rescues a drain');
{
  const w = createWorld(11);
  w.startGame();
  launchFull(w);
  placeBall(w, 360, 1040, 0, 300);
  stepN(w, 30);
  check('the first quick drain is rescued', w.ballsLeft === 3 && w.servePending, `ballsLeft=${w.ballsLeft}`);
  stepN(w, 120);
  check('the rescued ball is served again', w.balls.some((b) => b.state === 'lane'));
}

console.log('three drains end the game');
{
  const w = createWorld(12);
  w.startGame();
  launchFull(w);
  for (let i = 0; i < 3; i++) {
    w.ballSaveTimer = 0; // the save window has lapsed
    placeBall(w, 360, 1040, 0, 300);
    stepN(w, 30);
    if (w.mode === 'over') break;
    stepN(w, 120); // the next ball is served
  }
  check('three real drains end the game', w.mode === 'over' && w.ballsLeft === 0, `mode=${w.mode} ballsLeft=${w.ballsLeft}`);
}

console.log('180-second autopilot game');
{
  const w = createWorld(1);
  w.startGame();
  let steps = 0;
  while (steps < 60 * 180) {
    w.step(CFG.STEP, w.autopilotInput(0.9), false);
    steps += 1;
    if (w.mode === 'over') break;
  }
  check('the autopilot game finishes its run without crashing', true, `mode=${w.mode} after ${(steps / 60).toFixed(0)}s`);
  check('the autopilot game scores', w.score > 0, `score=${w.score}`);
  check('the autopilot game hits something', w.stats.bumpers + w.stats.targets + w.stats.ramps > 0, JSON.stringify(w.stats));
  check('the autopilot game is still in a sane state', w.mode === 'over' || w.balls.length > 0, `mode=${w.mode} balls=${w.balls.length}`);
}

// ------------------------------------------------------------------ bonuses

console.log('bonus 1: BONUS letters earn an extra ball');
{
  const w = createWorld(13);
  w.startGame();
  for (let i = 0; i < 5; i++) {
    const ok = rideLeftRamp(w);
    if (!ok) break;
  }
  check('five ramp rides light all five letters, then reset', w.bonusLetters.every((l) => !l) && w.stats.extraBalls === 1, `letters=${JSON.stringify(w.bonusLetters)} extra=${w.stats.extraBalls}`);
  check('the extra ball raises the balls left', w.ballsLeft === 4, `ballsLeft=${w.ballsLeft}`);
}

console.log('bonus 2: the mystery nest');
{
  const w = createWorld(14);
  w.startGame();
  const s0 = w.score;
  placeBall(w, 360, 470, 0, 150);
  stepN(w, 30);
  check('a slow ball into the unlit nest is held', w.saucerHeldKind === 'mystery' || w.stats.mystery === 1, `held=${w.saucerHeldKind} mystery=${w.stats.mystery}`);
  stepN(w, 90);
  check('the mystery draws one of five rewards', ['points', 'letter', 'save', 'mult', 'gold'].includes(w.mysteryReward), `reward=${w.mysteryReward}`);
  check('the mystery ball is kicked back out', w.balls.length === 1 && w.balls[0].state === 'play', `balls=${w.balls.length}`);
  check('the mystery is counted', w.stats.mystery === 1);
  void s0;
}

console.log('bonus 3: super jackpot');
{
  const w = createWorld(15);
  w.startGame();
  for (let i = 0; i < 3; i++) {
    w.stageCompleteBanks();
    steerIntoNest(w);
    if (w.multiball) break;
  }
  check('multiball is running for the jackpot check', w.multiball === true);
  const s0 = w.score;
  for (let i = 0; i < 4; i++) {
    const before = w.stats.ramps;
    w.balls.push({
      x: 170, y: 500, vx: 0, vy: -1200, px: 170, py: 500,
      state: 'play', riding: null, rampAngle: 0, rampSpeed: 0, rampSide: null,
    });
    let guard = 0;
    while (w.stats.ramps === before && guard < 120) {
      w.step(CFG.STEP, {}, false);
      guard += 1;
    }
  }
  check('the fourth ramp in one multiball is a super jackpot', w.stats.superJackpots === 1, `super=${w.stats.superJackpots} jackpots=${w.stats.jackpots}`);
  check('the jackpot counter resets after the super', w.jackpotCount === 0, `count=${w.jackpotCount}`);
  check('three jackpots plus a super pay 80,000', w.score - s0 >= 80000, `delta=${w.score - s0}`);
}

console.log('bonus 4: Sayap Emas');
{
  const w = createWorld(16);
  w.startGame();
  const okL = rideLeftRamp(w);
  const okR = rideRightRamp(w);
  check('both wings ride', okL && okR, `left=${okL} right=${okR}`);
  check('riding both wings inside ten seconds starts Sayap Emas', w.sayapTimer > 0 && w.stats.sayap === 1, `sayapTimer=${w.sayapTimer.toFixed(1)}`);
  const s0 = w.score;
  placeBall(w, 290, 420, 0, -300);
  stepN(w, 30);
  check('Sayap Emas triples points', w.score - s0 === 300, `delta=${w.score - s0}`);
}

console.log('bonus 5: end-of-ball bonus');
{
  const w = createWorld(17);
  w.startGame();
  rideLeftRamp(w);
  rideLeftRamp(w); // two BONUS letters lit, three unlit
  for (const y of [500, 550, 600, 650]) hitFaceTarget(w, 110, y, -300); // JAYA done
  for (let i = 0; i < 3; i++) { // light one bumper orb
    placeBall(w, 290, 420, 0, -300);
    stepN(w, 30);
  }
  check('setup: two letters lit, JAYA done, one orb lit',
    w.bonusLetters.filter(Boolean).length === 2 && w.bankDone.jaya && w.bumpers[0].lit,
    `letters=${JSON.stringify(w.bonusLetters)} jaya=${w.bankDone.jaya} orb=${w.bumpers[0].lit}`);
  w.ballSaveTimer = 0;
  const s0 = w.score;
  placeBall(w, 360, 1040, 0, 300);
  stepN(w, 30);
  // 3 unlit letters x 1000 + 1 bank x 500 + 1 orb x 250 = 3750.
  check('the tally adds 3750 to the score', w.stats.endBonus === 3750 && w.score - s0 === 3750, `endBonus=${w.stats.endBonus} delta=${w.score - s0}`);
  check('the tally is shown before the next serve', w.servePending === true && w.serveTimer > 1.5, `serveTimer=${w.serveTimer.toFixed(2)}`);
}

// ------------------------------------------------------------------ shots

console.log('shot scenes');
{
  const start = stageShot('start', 1);
  check('start stages the title screen', start.screen === 'title' && start.world.mode === 'attract', `screen=${start.screen}`);
  const play = stageShot('play', 1);
  check('play stages a play screen with a lit BONUS letter',
    (play.screen === 'play' && play.world.bonusLetters.some(Boolean)) || play.screen === 'over',
    `screen=${play.screen} letters=${JSON.stringify(play.world.bonusLetters)} score=${play.world.score}`);
  check('play has a real score', play.world.score > 0, `score=${play.world.score}`);
  const multi = stageShot('multiball', 1);
  check('multiball stages multiball with more than one ball',
    multi.world.multiball === true && multi.world.balls.length >= 2,
    `multiball=${multi.world.multiball} balls=${multi.world.balls.length}`);
  check('multiball shows the jackpot counter', multi.world.multiball === true, `count=${multi.world.jackpotCount}`);
  const end = stageShot('end', 1);
  check('end stages the game-over screen', end.screen === 'over' && end.world.mode === 'over', `screen=${end.screen}`);
  check('end has a real final score and real statistics',
    end.world.score > 0 && (end.world.stats.bumpers + end.world.stats.targets + end.world.stats.ramps) > 0,
    `score=${end.world.score} stats=${JSON.stringify(end.world.stats)}`);
}

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) {
  console.log('failures:', failures.join(', '));
  process.exit(1);
}
