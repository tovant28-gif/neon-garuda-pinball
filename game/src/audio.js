// Synthesised sound: every effect is a WebAudio oscillator or noise
// burst, and the music is a quiet pentatonic pluck loop. No audio files.
// The context is created lazily, only after a user gesture.

export function createAudio() {
  let ctx = null;
  let master = null;
  let musicGain = null;
  let muted = false;
  let musicTimer = null;
  let musicStep = 0;

  // Pentatonic ladder, low and calm.
  const SCALE = [220.0, 261.63, 293.66, 329.63, 392.0, 440.0, 523.25];
  const MELODY = [0, 2, 4, 3, 1, 4, 2, 0, 5, 4, 2, 3, 1, 0, -1, -1];

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.5;
      master.connect(ctx.destination);
      musicGain = ctx.createGain();
      musicGain.gain.value = 0.10;
      musicGain.connect(master);
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq, dur, type = 'sine', vol = 0.3, when = 0, slideTo = 0) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, vol = 0.3, low = 400) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = low;
    const g = ctx.createGain();
    g.gain.value = vol;
    src.connect(filter);
    filter.connect(g);
    g.connect(master);
    src.start(t0);
  }

  function pluck(freq, vol = 0.2) {
    if (!ctx || muted) return;
    tone(freq, 0.5, 'triangle', vol);
    tone(freq * 2, 0.25, 'sine', vol * 0.4);
  }

  function startMusic() {
    if (!ctx || musicTimer) return;
    musicTimer = setInterval(() => {
      if (muted || !ctx) return;
      const idx = MELODY[musicStep % MELODY.length];
      musicStep += 1;
      if (idx < 0) return;
      pluck(SCALE[idx % SCALE.length], 0.16);
    }, 340);
  }

  function stopMusic() {
    if (musicTimer) {
      clearInterval(musicTimer);
      musicTimer = null;
    }
  }

  const VOICES = {
    flipper: () => tone(180, 0.07, 'square', 0.12, 0, 320),
    bumper: () => { tone(520, 0.12, 'sine', 0.3, 0, 880); noise(0.05, 0.12, 2500); },
    slingshot: () => tone(300, 0.08, 'square', 0.18, 0, 140),
    target: () => tone(660, 0.09, 'square', 0.2, 0, 990),
    rollover: () => { tone(880, 0.1, 'sine', 0.22); tone(1320, 0.12, 'sine', 0.15, 0.05); },
    spinner: () => tone(1200, 0.06, 'sine', 0.15, 0, 1800),
    ramp: () => { tone(440, 0.15, 'triangle', 0.25, 0, 880); tone(660, 0.15, 'triangle', 0.2, 0.08, 1320); },
    launch: () => { noise(0.18, 0.2, 1200); tone(220, 0.18, 'sawtooth', 0.1, 0, 660); },
    drain: () => tone(320, 0.4, 'sine', 0.25, 0, 90),
    save: () => { tone(660, 0.12, 'sine', 0.25); tone(990, 0.18, 'sine', 0.25, 0.1); },
    lock: () => { tone(523, 0.12, 'triangle', 0.25); tone(784, 0.2, 'triangle', 0.25, 0.1); },
    multiball: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.25, i * 0.09)); },
    jackpot: () => { [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.2, 'square', 0.18, i * 0.07)); noise(0.3, 0.12, 4000); },
    superjackpot: () => { [523, 659, 784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.3, 'square', 0.2, i * 0.08)); noise(0.5, 0.15, 5000); },
    flight: () => { tone(392, 0.2, 'triangle', 0.22, 0, 784); tone(523, 0.25, 'triangle', 0.22, 0.12, 1047); },
    tilt: () => { tone(140, 0.5, 'sawtooth', 0.25, 0, 70); noise(0.2, 0.15, 800); },
    extraball: () => { [659, 784, 988, 1319].forEach((f, i) => tone(f, 0.25, 'triangle', 0.25, i * 0.1)); },
    mystery: () => { [440, 554, 659, 880].forEach((f, i) => tone(f, 0.15, 'sine', 0.2, i * 0.06)); },
    sayap: () => { [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, 0.25, 'triangle', 0.22, i * 0.08)); },
    endbonus: () => { tone(587, 0.15, 'triangle', 0.2); tone(880, 0.25, 'triangle', 0.2, 0.12); },
    skillshot: () => { tone(1047, 0.15, 'sine', 0.25); tone(1568, 0.25, 'sine', 0.25, 0.08); },
    bank: () => { tone(784, 0.12, 'square', 0.18); tone(1047, 0.18, 'square', 0.18, 0.08); },
    garudajaya: () => { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.25, 'triangle', 0.22, i * 0.09)); },
    langitEnter: () => { tone(523, 0.15, 'triangle', 0.25, 0, 1047); tone(784, 0.2, 'triangle', 0.2, 0.08, 1568); },
    langitBulu: () => { tone(988, 0.1, 'sine', 0.22); tone(1319, 0.12, 'sine', 0.15, 0.05); },
    langitBumper: () => { tone(660, 0.12, 'sine', 0.3, 0, 1100); noise(0.05, 0.12, 2500); },
    langitSarangOpen: () => { tone(523, 0.12, 'triangle', 0.25); tone(784, 0.2, 'triangle', 0.25, 0.1); },
    langitExit: () => tone(440, 0.15, 'sine', 0.2, 0, 220),
    rajaLangit: () => { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.25, 'triangle', 0.22, i * 0.09)); },
    nudge: () => noise(0.06, 0.15, 900),
    click: () => tone(1200, 0.04, 'square', 0.1),
  };

  function play(name) {
    if (!ensure()) return;
    const voice = VOICES[name];
    if (voice) voice();
  }

  function setMuted(m) {
    muted = m;
    if (master) master.gain.value = muted ? 0 : 0.5;
  }

  function isMuted() {
    return muted;
  }

  return { ensure, play, startMusic, stopMusic, setMuted, isMuted };
}
