// Neon Garuda Pinball — boot and the one loop.
// In shot mode (?shot=...) it stages the requested scene, paints twice
// and sets window.__shotReady instead of running the loop.

import { createWorld } from './world.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createEffects } from './effects.js';
import { createRenderer } from './render3d.js';
import { createHud } from './hud.js';
import { stageShot } from './shots.js';
import { CFG } from './config.js';

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = parseInt(params.get('seed') || '1', 10) || 1;

const glCanvas = document.getElementById('gl');
const hudCanvas = document.getElementById('hud');
const statusEl = document.getElementById('status');

const audio = createAudio();
const fx = createEffects();
const renderer = createRenderer(glCanvas);
const hud = createHud(hudCanvas);
const input = createInput(glCanvas);

let best = 0;
try {
  best = parseInt(localStorage.getItem(CFG.BEST_KEY) || '0', 10) || 0;
} catch {
  best = 0;
}

function saveBest(score) {
  if (score > best) {
    best = score;
    try {
      localStorage.setItem(CFG.BEST_KEY, String(best));
    } catch {
      // Private mode: the best score just does not persist.
    }
  }
}

const SOUND_FOR_EVENT = {
  bumper: 'bumper', slingshot: 'slingshot', target: 'target',
  rollover: 'rollover', spinner: 'spinner', ramp: 'ramp',
  launch: 'launch', drain: 'drain', save: 'save', lock: 'lock',
  multiball: 'multiball', jackpot: 'jackpot', superjackpot: 'superjackpot',
  flight: 'flight', tilt: 'tilt', extraball: 'extraball',
  mystery: 'mystery', sayap: 'sayap', endbonus: 'endbonus',
  skillshot: 'skillshot', bank: 'bank', garudajaya: 'garudajaya',
  nudge: 'nudge', saucer: 'mystery', saucerKick: 'launch',
  release: 'launch', bonusLetter: 'rollover', gameover: 'drain',
  langitEnter: 'langitEnter', langitBulu: 'langitBulu',
  langitBumper: 'langitBumper', langitSarangOpen: 'langitSarangOpen',
  langitJackpot: 'jackpot', langitSuper: 'superjackpot',
  langitExit: 'langitExit', rajaLangit: 'rajaLangit',
  langitSarang: 'mystery', skySarang: 'lock',
};

function feedEvents(world) {
  for (const e of world.events) {
    const voice = SOUND_FOR_EVENT[e.type];
    if (voice) audio.play(voice);
    fx.onEvent(e);
    if (e.type === 'score' && e.text) hud.addFloat(e.x, e.y, e.text);
  }
}

function setStatus(world, screen) {
  if (!statusEl) return;
  const text = screen === 'title'
    ? 'Neon Garuda Pinball. Tekan Enter atau klik untuk main.'
    : screen === 'over'
      ? `Game over. Skor akhir ${world.score}. Tekan Enter untuk main lagi.`
      : screen === 'pause'
        ? 'Jeda. Tekan P untuk lanjut.'
        : `Skor ${world.score}. Bola tersisa ${world.ballsLeft}.`
          + (world.multiball ? ' Multiball!' : '')
          + (world.sayapTimer > 0 ? ' Sayap Emas x3.' : '')
          + (world.flightTimer > 0 ? ' Terbang x2.' : '')
          + (world.rajaTimer > 0 ? ' Raja Langit 2x.' : '');
  if (statusEl.textContent !== text) statusEl.textContent = text;
}

if (shot) {
  // Shot mode: stage, paint twice, signal readiness. No loop, no audio.
  const { world, screen } = stageShot(shot, seed);
  renderer.renderOnce(world, fx);
  hud.draw(world, best, screen, 0);
  renderer.renderOnce(world, fx);
  hud.draw(world, best, screen, 0);
  window.__shotReady = true;
} else {
  // Normal play.
  const world = createWorld(1);
  world.startAttract();
  let screen = 'title';
  let prevLeft = false;
  let prevRight = false;
  let lastTime = performance.now();
  let acc = 0;

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === 'play') screen = 'pause';
  });

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - lastTime) / 1000);
    lastTime = now;
    const inp = input.poll();

    if (inp.mute) audio.setMuted(!audio.isMuted());
    if (inp.left && !prevLeft) audio.play('flipper');
    if (inp.right && !prevRight) audio.play('flipper');
    prevLeft = inp.left;
    prevRight = inp.right;

    if (screen === 'title' && (inp.start || inp.clicked)) {
      audio.ensure();
      audio.startMusic();
      world.startGame();
      screen = 'play';
    } else if (screen === 'over' && inp.start) {
      audio.ensure();
      world.startGame();
      screen = 'play';
    } else if (screen === 'play' && inp.pause) {
      screen = 'pause';
    } else if (screen === 'pause' && inp.pause) {
      screen = 'play';
    }

    acc += dt;
    let guard = 0;
    while (acc >= CFG.STEP && guard < 5) {
      acc -= CFG.STEP;
      guard += 1;
      if (screen === 'play') {
        world.step(CFG.STEP, inp, false);
        feedEvents(world);
        if (world.mode === 'over') {
          saveBest(world.score);
          screen = 'over';
        }
      } else if (screen === 'title') {
        world.step(CFG.STEP, {}, true);
      }
    }
    if (guard >= 5) acc = 0;

    fx.update(dt);
    if (world.sayapTimer > 0) fx.goldDrift(1);
    renderer.update(world, fx, dt);
    hud.draw(world, best, screen, dt);
    setStatus(world, screen);
  }

  requestAnimationFrame(frame);
}
