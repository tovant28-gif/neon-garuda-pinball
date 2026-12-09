// The 2D overlay canvas: backglass, banner, floating score text and the
// four screens. The WebGL canvas draws only the table; everything else
// is drawn here, in the same 720 x 1200 view, so text stays crisp.

import { CFG } from './config.js';

const W = 720;
const H = 1200;
const BG = 120; // backglass strip height

export function createHud(canvas) {
  const ctx = canvas.getContext('2d');
  const floats = []; // {x, y, text, color, life}

  function addFloat(x, y, text, color = '#ffe29a') {
    floats.push({ x, y: BG + y, text, color, life: 1.1 });
  }

  function fmt(n) {
    return n.toLocaleString('en-US');
  }

  function lettersRow(letters, lit, color) {
    return letters.map((l, i) => (lit[i] ? l : '·')).join(' ');
  }

  function drawBackglass(world, best) {
    ctx.fillStyle = '#070a20';
    ctx.fillRect(0, 0, W, BG);
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, BG - 1);
    ctx.lineTo(W, BG - 1);
    ctx.stroke();

    // Title, left.
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = CFG.COLORS.red;
    ctx.font = `bold 17px ${CFG.FONT}`;
    ctx.fillText('NEON GARUDA', 12, 24);
    ctx.fillStyle = CFG.COLORS.gold;
    ctx.font = `bold 24px ${CFG.FONT}`;
    ctx.fillText('PINBALL', 12, 48);

    // Score, centre.
    ctx.textAlign = 'center';
    ctx.fillStyle = '#8a94c8';
    ctx.font = `bold 12px ${CFG.FONT}`;
    ctx.fillText('SKOR', 360, 18);
    ctx.fillStyle = CFG.COLORS.white;
    ctx.font = `bold 30px ${CFG.FONT}`;
    ctx.fillText(fmt(world.score), 360, 46);

    // Best score and ball icons, right.
    ctx.textAlign = 'right';
    ctx.fillStyle = '#8a94c8';
    ctx.font = `bold 12px ${CFG.FONT}`;
    ctx.fillText(`TERBAIK ${fmt(best)}`, 708, 18);
    for (let i = 0; i < world.ballsLeft; i++) {
      ctx.fillStyle = '#f4f1e8';
      ctx.beginPath();
      ctx.arc(700 - i * 16, 36, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Multiplier and mode tags, own row.
    const tags = [];
    const mult = world.currentMultiplier();
    if (mult > 1) tags.push(`x${mult}`);
    if (world.flightTimer > 0) tags.push('TERBANG');
    if (world.multiball) tags.push('MULTIBALL');
    if (world.sayapTimer > 0) tags.push('SAYAP EMAS');
    if (world.mysteryMultTimer > 0) tags.push('MISTERI 2X');
    if (world.multiball) tags.push(`JACKPOT ${world.jackpotCount}/3`);
    if (world.stats.langit > 0) tags.push(`LANGIT ${world.langitCount}/3`);
    if (world.rajaTimer > 0) tags.push('RAJA LANGIT');
    ctx.textAlign = 'center';
    ctx.fillStyle = world.sayapTimer > 0 ? CFG.COLORS.gold : CFG.COLORS.green;
    ctx.font = `bold 15px ${CFG.FONT}`;
    ctx.fillText(tags.join('   '), 360, 66);

    // BONUS letters, own row.
    ctx.textAlign = 'left';
    ctx.fillStyle = '#8a94c8';
    ctx.font = `bold 14px ${CFG.FONT}`;
    ctx.fillText('BONUS:', 12, 88);
    ctx.font = `bold 16px ${CFG.FONT}`;
    world.bonusLetters.forEach((lit, i) => {
      ctx.fillStyle = lit ? CFG.COLORS.gold : '#3a4470';
      ctx.fillText(lit ? 'BONUS'[i] : '·', 78 + i * 22, 88);
    });

    // Letter banks, own row.
    ctx.fillStyle = '#8a94c8';
    ctx.font = `bold 14px ${CFG.FONT}`;
    const banks = [
      ['UDA', world.rollovers],
      ['JAYA', world.jaya],
      ['GAR', world.gar],
    ];
    let bx = 12;
    for (const [name, arr] of banks) {
      ctx.fillStyle = '#8a94c8';
      ctx.fillText(name, bx, 110);
      bx += name.length * 9 + 4;
      ctx.font = `bold 15px ${CFG.FONT}`;
      arr.forEach((lit, i) => {
        ctx.fillStyle = lit ? CFG.COLORS.green : '#3a4470';
        ctx.fillText(lit ? name[i] : '·', bx + i * 16, 110);
        if (i === arr.length - 1) bx += arr.length * 16;
      });
      ctx.font = `bold 14px ${CFG.FONT}`;
      bx += 22;
    }
    // Saucer lock lights, right of the banks row.
    ctx.textAlign = 'right';
    ctx.fillStyle = '#8a94c8';
    ctx.font = `bold 13px ${CFG.FONT}`;
    ctx.fillText(world.saucerLit ? 'SARANG MENYALA' : `KUNCI ${world.locks}/${CFG.LOCKS_FOR_MULTIBALL}`, 708, 110);
  }

  function drawBanner(world) {
    if (!world.message || world.time > world.message.until) return;
    const remain = world.message.until - world.time;
    const alpha = Math.min(1, remain / 0.4);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `bold 30px ${CFG.FONT}`;
    const tw = ctx.measureText(world.message.text).width;
    ctx.fillStyle = 'rgba(5, 8, 26, 0.82)';
    ctx.fillRect(360 - tw / 2 - 20, BG + 430, tw + 40, 52);
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.8)';
    ctx.lineWidth = 2;
    ctx.strokeRect(360 - tw / 2 - 20, BG + 430, tw + 40, 52);
    ctx.fillStyle = CFG.COLORS.goldBright;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(world.message.text, 360, BG + 457);
    ctx.restore();
  }

  function drawFloats(dt) {
    ctx.textAlign = 'center';
    ctx.font = `bold 20px ${CFG.FONT}`;
    for (let i = floats.length - 1; i >= 0; i--) {
      const f = floats[i];
      f.life -= dt;
      f.y -= 42 * dt;
      if (f.life <= 0) {
        floats.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = Math.min(1, f.life / 0.5);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }

  function drawPlunger(world) {
    if (!world.plunger.ready) return;
    const x = 700;
    const y0 = BG + 930;
    const h = 110;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.fillRect(x, y0, 12, h);
    const fill = world.plunger.charge;
    const grad = ctx.createLinearGradient(0, y0 + h, 0, y0);
    grad.addColorStop(0, '#57e389');
    grad.addColorStop(0.6, '#ffd166');
    grad.addColorStop(1, '#ef476f');
    ctx.fillStyle = grad;
    ctx.fillRect(x, y0 + h * (1 - fill), 12, h * fill);
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.7)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y0, 12, h);
  }

  function drawBallSave(world) {
    if (world.ballSaveTimer <= 0 || world.saveUsed) return;
    if (Math.floor(world.time * 4) % 2 === 0) return;
    ctx.textAlign = 'center';
    ctx.fillStyle = CFG.COLORS.green;
    ctx.font = `bold 20px ${CFG.FONT}`;
    ctx.fillText('BALL SAVE', 360, BG + 1000);
  }

  function dimOverlay() {
    ctx.fillStyle = 'rgba(5, 8, 26, 0.72)';
    ctx.fillRect(0, 0, W, H);
  }

  function drawTitle(world, best) {
    dimOverlay();
    ctx.textAlign = 'center';
    ctx.fillStyle = CFG.COLORS.red;
    ctx.font = `bold 52px ${CFG.FONT}`;
    ctx.fillText('NEON GARUDA', 360, 380);
    ctx.fillStyle = CFG.COLORS.gold;
    ctx.font = `bold 64px ${CFG.FONT}`;
    ctx.fillText('PINBALL', 360, 450);
    ctx.fillStyle = CFG.COLORS.white;
    ctx.font = `22px ${CFG.FONT}`;
    ctx.fillText('Garuda Neon, Sayap Emas, Langit Garuda, Multiball', 360, 500);
    ctx.font = `17px ${CFG.FONT}`;
    ctx.fillStyle = '#c8d0f0';
    const lines = [
      'Z / ←  flipper kiri      / / →  flipper kanan',
      'Tahan SPASI untuk plunger, lepas untuk melontar',
      'Q / E  nudge meja (awas TILT!)    P  jeda    M  suara',
      'Klik kiri / kanan meja untuk flipper',
    ];
    lines.forEach((line, i) => ctx.fillText(line, 360, 550 + i * 28));
    ctx.fillStyle = CFG.COLORS.gold;
    ctx.font = `bold 24px ${CFG.FONT}`;
    ctx.fillText('TEKAN ENTER ATAU KLIK UNTUK MAIN', 360, 700);
    ctx.fillStyle = '#8a94c8';
    ctx.font = `18px ${CFG.FONT}`;
    ctx.fillText(`Skor terbaik: ${fmt(best)}`, 360, 740);
  }

  function drawPause() {
    dimOverlay();
    ctx.textAlign = 'center';
    ctx.fillStyle = CFG.COLORS.gold;
    ctx.font = `bold 56px ${CFG.FONT}`;
    ctx.fillText('JEDA', 360, 560);
    ctx.fillStyle = CFG.COLORS.white;
    ctx.font = `20px ${CFG.FONT}`;
    ctx.fillText('Tekan P atau Esc untuk lanjut', 360, 610);
  }

  function drawGameOver(world, best) {
    dimOverlay();
    ctx.textAlign = 'center';
    ctx.fillStyle = CFG.COLORS.red;
    ctx.font = `bold 56px ${CFG.FONT}`;
    ctx.fillText('GAME OVER', 360, 380);
    ctx.fillStyle = CFG.COLORS.white;
    ctx.font = `26px ${CFG.FONT}`;
    ctx.fillText(`Skor akhir: ${fmt(world.score)}`, 360, 440);
    ctx.fillStyle = '#8a94c8';
    ctx.font = `20px ${CFG.FONT}`;
    ctx.fillText(`Terbaik: ${fmt(best)}`, 360, 476);
    const s = world.stats;
    ctx.fillStyle = CFG.COLORS.white;
    ctx.font = `19px ${CFG.FONT}`;
    ctx.fillText(
      `Bumper ${s.bumpers}  •  Ramp ${s.ramps}  •  Target ${s.targets}`,
      360, 530,
    );
    ctx.fillText(
      `Kunci ${s.locks}  •  Jackpot ${s.jackpots}  •  Skill shot ${s.skillShots}`,
      360, 560,
    );
    ctx.fillStyle = CFG.COLORS.gold;
    ctx.fillText(
      `Extra ball ${s.extraBalls}  •  Misteri ${s.mystery}  •  Super jackpot ${s.superJackpots}  •  Sayap Emas ${s.sayap}  •  Bonus bola ${fmt(s.endBonus)}`,
      360, 590,
    );
    if (s.langit > 0) {
      ctx.fillStyle = CFG.COLORS.green;
      ctx.fillText(
        `Langit ${s.langit}  •  Bulu set ${s.buluSets}  •  Jackpot Langit ${s.langitJackpots}  •  Super Langit ${s.langitSuper}`,
        360, 620,
      );
    }
    ctx.fillStyle = CFG.COLORS.gold;
    ctx.font = `bold 24px ${CFG.FONT}`;
    ctx.fillText('TEKAN ENTER UNTUK MAIN LAGI', 360, 660);
  }

  function draw(world, best, screen, dt) {
    ctx.clearRect(0, 0, W, H);
    drawBackglass(world, best);
    if (screen === 'play') {
      drawBanner(world);
      drawFloats(dt);
      drawBallSave(world);
      drawPlunger(world);
    } else if (screen === 'title') {
      drawFloats(dt);
      drawTitle(world, best);
    } else if (screen === 'pause') {
      drawBanner(world);
      drawFloats(dt);
      drawPause();
    } else if (screen === 'over') {
      drawFloats(dt);
      drawGameOver(world, best);
    }
  }

  return { draw, addFloat };
}
