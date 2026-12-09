// Particles, confetti and screen shake, as plain data in logical table
// coordinates. The renderer reads this each frame and draws it with
// Three.js; nothing here knows about the DOM or the scene.

export function createEffects() {
  const fx = {
    particles: [], // {x, y, vx, vy, life, maxLife, size, color, gravity}
    shake: 0, // 0..1 trauma; the renderer turns it into a camera offset
  };

  function burst(x, y, color, count = 14, speed = 320, life = 0.7, size = 5) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = speed * (0.3 + Math.random() * 0.7);
      fx.particles.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 120,
        life, maxLife: life,
        size: size * (0.6 + Math.random() * 0.8),
        color, gravity: 500,
      });
    }
    if (fx.particles.length > 600) fx.particles.splice(0, fx.particles.length - 600);
  }

  function confetti(x, y, count = 60) {
    const colors = ['#ffd166', '#ef476f', '#6ee7ff', '#57e389', '#ff7ad9', '#f4f1e8'];
    for (let i = 0; i < count; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.8;
      const sp = 500 + Math.random() * 700;
      fx.particles.push({
        x: x + (Math.random() - 0.5) * 120,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 1.4 + Math.random() * 0.6,
        maxLife: 2,
        size: 6 + Math.random() * 5,
        color: colors[Math.floor(Math.random() * colors.length)],
        gravity: 900,
      });
    }
    if (fx.particles.length > 600) fx.particles.splice(0, fx.particles.length - 600);
  }

  function goldDrift(count = 2) {
    for (let i = 0; i < count; i++) {
      fx.particles.push({
        x: Math.random() * 720,
        y: 1080,
        vx: (Math.random() - 0.5) * 30,
        vy: -40 - Math.random() * 60,
        life: 3,
        maxLife: 3,
        size: 4 + Math.random() * 4,
        color: '#ffd166',
        gravity: -20,
      });
    }
  }

  function addShake(amount) {
    fx.shake = Math.min(1, fx.shake + amount);
  }

  function update(dt) {
    fx.shake = Math.max(0, fx.shake - dt * 1.6);
    for (let i = fx.particles.length - 1; i >= 0; i--) {
      const p = fx.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        fx.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  // Feed one world event into particles and shake.
  function onEvent(e) {
    switch (e.type) {
      case 'bumper':
        burst(e.x, e.y, '#ffd166', 16, 340, 0.6);
        addShake(0.08);
        break;
      case 'ramp':
        burst(e.x, e.y, '#ff7ad9', 20, 380, 0.7);
        addShake(0.15);
        break;
      case 'jackpot':
        confetti(e.x, e.y, 50);
        addShake(0.45);
        break;
      case 'superjackpot':
        confetti(360, 400, 110);
        addShake(0.9);
        break;
      case 'multiball':
        confetti(360, 500, 80);
        addShake(0.5);
        break;
      case 'flight':
        burst(360, 420, '#ffd166', 40, 420, 0.9);
        break;
      case 'sayap':
        burst(360, 420, '#ffd166', 50, 460, 1.0);
        addShake(0.3);
        break;
      case 'extraball':
        confetti(360, 500, 60);
        break;
      case 'mystery':
        burst(360, 560, '#6ee7ff', 24, 360, 0.8);
        break;
      case 'target':
        burst(e.x, e.y, '#57e389', 10, 260, 0.5);
        break;
      case 'rollover':
        burst(e.x, e.y, '#6ee7ff', 10, 260, 0.5);
        break;
      case 'langitEnter':
        // A burst at the ramp mouth and one where the ball lands on the
        // deck, so the teleport reads as a climb.
        burst(110, 500, '#ffd166', 18, 360, 0.7);
        burst(110, 330, '#ffd166', 18, 360, 0.7);
        addShake(0.15);
        break;
      case 'langitBulu':
        burst(e.x, e.y, '#ffd166', 12, 300, 0.6);
        break;
      case 'langitBumper':
        burst(e.x, e.y, '#6ee7ff', 16, 340, 0.6);
        addShake(0.08);
        break;
      case 'langitSarangOpen':
        burst(360, 180, '#57e389', 24, 380, 0.8);
        break;
      case 'skySarang':
        burst(360, 232, '#57e389', 12, 280, 0.6);
        break;
      case 'langitSarang':
        burst(360, 232, '#57e389', 14, 300, 0.6);
        break;
      case 'langitJackpot':
        confetti(360, 232, 50);
        addShake(0.45);
        break;
      case 'langitSuper':
        confetti(360, 232, 110);
        addShake(0.9);
        break;
      case 'langitExit':
        burst(600, 360, '#ffd166', 10, 260, 0.5);
        break;
      case 'rajaLangit':
        confetti(360, 200, 80);
        addShake(0.5);
        break;
      default:
        break;
    }
  }

  return { ...fx, burst, confetti, goldDrift, addShake, update, onEvent };
}
