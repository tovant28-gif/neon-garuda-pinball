// Neon Garuda Pinball — the Three.js scene.
// Physics stays 2D (logical 720 x 1080); this file maps it to a tilted 3D
// table: 1 logical pixel = 0.01 world units, y down becomes +Z toward the
// camera, which sits below the table near the flippers and looks up it.

import { CFG } from './config.js';
import { GEOMETRY } from './world.js';

const DEG = Math.PI / 180;
const S = 0.01; // logical pixels to world units
const WX = (x) => (x - 360) * S;
const WZ = (y) => (y - 540) * S;

// ---------------------------------------------------------------- textures

function makePlayfieldTexture() {
  const cv = document.createElement('canvas');
  cv.width = 720;
  cv.height = 1080;
  const g = cv.getContext('2d');

  // Night sky.
  const grad = g.createLinearGradient(0, 0, 0, 1080);
  grad.addColorStop(0, '#0d1233');
  grad.addColorStop(0.55, '#0a0e2a');
  grad.addColorStop(1, '#070a20');
  g.fillStyle = grad;
  g.fillRect(0, 0, 720, 1080);

  // Stars, from a fixed little generator so the sky never changes.
  let seed = 1234567;
  const rnd = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };
  for (let i = 0; i < 260; i++) {
    const x = rnd() * 720;
    const y = rnd() * 1080;
    const r = 0.6 + rnd() * 1.7;
    g.globalAlpha = 0.25 + rnd() * 0.6;
    g.fillStyle = rnd() > 0.85 ? '#ffe29a' : '#dfe8ff';
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;

  // A soft gold glow behind the Garuda.
  const glow = g.createRadialGradient(360, 480, 40, 360, 480, 420);
  glow.addColorStop(0, 'rgba(255, 209, 102, 0.30)');
  glow.addColorStop(1, 'rgba(255, 209, 102, 0)');
  g.fillStyle = glow;
  g.fillRect(0, 0, 720, 1080);

  // The Garuda: sweeping wings drawn as filled curves, gold and faint.
  g.save();
  g.translate(360, 500);
  g.fillStyle = 'rgba(255, 209, 102, 0.30)';
  g.strokeStyle = 'rgba(255, 209, 102, 0.8)';
  g.lineWidth = 3;
  // Left wing sweeping up to the top-left.
  g.beginPath();
  g.moveTo(0, 40);
  g.bezierCurveTo(-120, -40, -240, -160, -330, -320);
  g.bezierCurveTo(-220, -200, -120, -90, -40, -10);
  g.bezierCurveTo(-90, -60, -160, -140, -210, -240);
  g.bezierCurveTo(-140, -140, -60, -40, 0, 40);
  g.closePath();
  g.fill();
  g.stroke();
  // Right wing, mirrored.
  g.beginPath();
  g.moveTo(0, 40);
  g.bezierCurveTo(120, -40, 240, -160, 330, -320);
  g.bezierCurveTo(220, -200, 120, -90, 40, -10);
  g.bezierCurveTo(90, -60, 160, -140, 210, -240);
  g.bezierCurveTo(140, -140, 60, -40, 0, 40);
  g.closePath();
  g.fill();
  g.stroke();
  // Body and tail feathers.
  g.beginPath();
  g.ellipse(0, 60, 34, 90, 0, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  for (let i = -2; i <= 2; i++) {
    g.beginPath();
    g.moveTo(i * 12 - 6, 130);
    g.lineTo(i * 16, 220);
    g.lineTo(i * 12 + 6, 130);
    g.closePath();
    g.fill();
  }
  // Head and beak, looking up.
  g.beginPath();
  g.arc(0, -48, 26, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  g.beginPath();
  g.moveTo(18, -58);
  g.lineTo(52, -44);
  g.lineTo(18, -36);
  g.closePath();
  g.fillStyle = 'rgba(255, 209, 102, 0.7)';
  g.fill();
  g.restore();

  // Island shapes along the bottom edge.
  g.fillStyle = 'rgba(46, 90, 62, 0.85)';
  g.strokeStyle = 'rgba(255, 209, 102, 0.5)';
  g.lineWidth = 2;
  const islands = [
    [90, 1040, 70, 22], [240, 1055, 90, 18], [420, 1045, 80, 24],
    [580, 1058, 95, 18], [660, 1030, 55, 16],
  ];
  for (const [x, y, rx, ry] of islands) {
    g.beginPath();
    g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();
  }

  // Faint gold frame inside the table edge.
  g.strokeStyle = 'rgba(255, 209, 102, 0.35)';
  g.lineWidth = 3;
  g.strokeRect(14, 14, 692, 1052);

  const tex = new THREE.CanvasTexture(cv);
  tex.anisotropy = 4;
  return tex;
}

function makeLetterTexture(letter, fg = '#ffd166', bg = '#141a3d') {
  const cv = document.createElement('canvas');
  cv.width = 64;
  cv.height = 128;
  const g = cv.getContext('2d');
  g.fillStyle = bg;
  g.fillRect(0, 0, 64, 128);
  g.strokeStyle = 'rgba(255, 209, 102, 0.6)';
  g.lineWidth = 3;
  g.strokeRect(4, 4, 56, 120);
  g.fillStyle = fg;
  g.font = 'bold 64px Trebuchet MS, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(letter, 32, 68);
  return new THREE.CanvasTexture(cv);
}

function makeTextTexture(text, fg = '#ffd166', size = 44) {
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 64;
  const g = cv.getContext('2d');
  g.clearRect(0, 0, 256, 64);
  g.fillStyle = fg;
  g.font = `bold ${size}px Trebuchet MS, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 128, 34);
  return new THREE.CanvasTexture(cv);
}

function makeStarTexture() {
  const cv = document.createElement('canvas');
  cv.width = 64;
  cv.height = 64;
  const g = cv.getContext('2d');
  g.clearRect(0, 0, 64, 64);
  g.fillStyle = '#ffe29a';
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? 28 : 12;
    const x = 32 + Math.cos(a) * r;
    const y = 32 + Math.sin(a) * r;
    if (i === 0) g.moveTo(x, y);
    else g.lineTo(x, y);
  }
  g.closePath();
  g.fill();
  return new THREE.CanvasTexture(cv);
}

// ---------------------------------------------------------------- scene

export function createRenderer(canvas) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  } catch (err) {
    window.__shotError = `WebGL failed: ${err.message}`;
    throw err;
  }
  renderer.setSize(720, 1200, false);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x05081a, 1);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05081a);

  // Camera below the table near the flippers, looking up at about 55-60
  // degrees. The view offset frames the table in the lower 1080 rows,
  // leaving the top 120 rows for the HUD backglass.
  const camera = new THREE.PerspectiveCamera(50, 720 / 1200, 0.1, 100);
  camera.setViewOffset(720, 1200, 0, 120, 720, 1080);
  const CAM_HOME = new THREE.Vector3(0, 4.7, 8.9);
  const CAM_LOOK = new THREE.Vector3(0, 0, -0.7);
  camera.position.copy(CAM_HOME);
  camera.lookAt(CAM_LOOK);

  // Lighting: dim blue ambient, a key light from above, gold at the top
  // of the table and red near the flippers. No shadow maps — the ball
  // gets a blob shadow instead, so software WebGL stays fast.
  scene.add(new THREE.AmbientLight(0x4a5a8a, 0.85));
  const key = new THREE.DirectionalLight(0xffffff, 0.75);
  key.position.set(2, 7, 3);
  scene.add(key);
  const goldLight = new THREE.PointLight(0xffd166, 0.9, 12);
  goldLight.position.set(0, 2.2, -4.2);
  scene.add(goldLight);
  const redLight = new THREE.PointLight(0xef476f, 0.7, 10);
  redLight.position.set(0, 1.6, 4.2);
  scene.add(redLight);

  const goldMat = new THREE.MeshPhongMaterial({
    color: 0xffd166, emissive: 0x8a6d2f, shininess: 60,
  });
  const redMat = new THREE.MeshPhongMaterial({
    color: 0xef476f, emissive: 0x4a0f1e, shininess: 40,
  });
  const darkMat = new THREE.MeshPhongMaterial({ color: 0x1a2044, shininess: 20 });
  const railGoldMat = new THREE.MeshPhongMaterial({
    color: 0xffd166, emissive: 0x8a6d2f, shininess: 80,
  });

  // Playfield slab with the painted night-sky texture.
  const playfield = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 0.18, 10.8),
    new THREE.MeshLambertMaterial({ map: makePlayfieldTexture() }),
  );
  playfield.position.set(0, -0.09, 0);
  scene.add(playfield);
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(7.5, 0.3, 11.1),
    new THREE.MeshPhongMaterial({ color: 0x141a3d, shininess: 10 }),
  );
  base.position.set(0, -0.32, 0);
  scene.add(base);

  // Neon rails along every wall, guide, divider and lane.
  function addRail(ax, ay, bx, by, mat, height = 0.16, thick = 0.07) {
    const dx = bx - ax;
    const dy = by - ay;
    const len = Math.hypot(dx, dy) * S;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(len, height, thick), mat);
    mesh.position.set(WX((ax + bx) / 2), height / 2, WZ((ay + by) / 2));
    mesh.rotation.y = Math.atan2(-(dy * S), dx * S);
    scene.add(mesh);
    return mesh;
  }
  for (const wall of GEOMETRY.walls) {
    const mat = wall.kind === 'sling' ? redMat : railGoldMat;
    addRail(wall.ax, wall.ay, wall.bx, wall.by, mat);
  }
  // The top arch, as short rail segments around the circle.
  const arch = GEOMETRY.arch;
  const archSteps = 28;
  for (let i = 0; i < archSteps; i++) {
    const a0 = Math.PI + (i * Math.PI) / archSteps;
    const a1 = Math.PI + ((i + 1) * Math.PI) / archSteps;
    addRail(
      arch.x + arch.r * Math.cos(a0), arch.y + arch.r * Math.sin(a0),
      arch.x + arch.r * Math.cos(a1), arch.y + arch.r * Math.sin(a1),
      railGoldMat,
    );
  }

  // Slingshot faces: triangular prisms with neon red edges.
  function addSling(points) {
    const shape = new THREE.Shape();
    points.forEach(([x, y], i) => {
      const sx = WX(x);
      const sy = -WZ(y);
      if (i === 0) shape.moveTo(sx, sy);
      else shape.lineTo(sx, sy);
    });
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.14, bevelEnabled: false });
    const mesh = new THREE.Mesh(geo, new THREE.MeshPhongMaterial({
      color: 0xef476f, emissive: 0x3a0a18, shininess: 50,
    }));
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = 0;
    scene.add(mesh);
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(geo),
      new THREE.LineBasicMaterial({ color: 0xffd166 }),
    );
    edges.rotation.x = -Math.PI / 2;
    scene.add(edges);
  }
  addSling([[140, 780], [235, 825], [225, 905]]);
  addSling([[580, 780], [485, 825], [495, 905]]);

  // Garuda-eye bumpers: a dark base, a glowing gold orb, a star on top
  // that shows when the orb is lit.
  const starTex = makeStarTexture();
  const bumpers = GEOMETRY.bumpers.map((b) => {
    const group = new THREE.Group();
    group.position.set(WX(b.x), 0, WZ(b.y));
    const baseCyl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.4, 0.1, 20),
      darkMat,
    );
    baseCyl.position.y = 0.05;
    group.add(baseCyl);
    const orbMat = new THREE.MeshPhongMaterial({
      color: 0xffd166, emissive: 0x8a6d2f, shininess: 90,
    });
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.3, 20, 14), orbMat);
    orb.position.y = 0.24;
    orb.scale.y = 0.75;
    group.add(orb);
    const starMat = new THREE.SpriteMaterial({
      map: starTex, transparent: true, opacity: 0, depthWrite: false,
    });
    const star = new THREE.Sprite(starMat);
    star.position.y = 0.62;
    star.scale.set(0.3, 0.3, 1);
    group.add(star);
    scene.add(group);
    return { group, orbMat, starMat };
  });

  // Targets: small boxes with their letter, sinking when knocked down.
  const targetMeshes = [];
  function addTarget(t, letter) {
    const tex = makeLetterTexture(letter);
    const mat = new THREE.MeshPhongMaterial({ map: tex, shininess: 30 });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.06), mat);
    mesh.position.set(WX(t.x), 0.17, WZ(t.y));
    scene.add(mesh);
    targetMeshes.push(mesh);
  }
  GEOMETRY.dropTargets.forEach((t) => addTarget(t, t.letter));
  GEOMETRY.standups.forEach((t) => addTarget(t, t.letter));

  // Rollovers: glowing rings with a letter sprite.
  const rolloverMeshes = GEOMETRY.rollovers.map((r) => {
    const group = new THREE.Group();
    group.position.set(WX(r.x), 0.02, WZ(r.y));
    const ringMat = new THREE.MeshPhongMaterial({
      color: 0x6ee7ff, emissive: 0x0a2a33, shininess: 60,
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.03, 8, 24), ringMat);
    ring.rotation.x = Math.PI / 2;
    group.add(ring);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: makeTextTexture(r.letter, '#6ee7ff', 40), transparent: true, depthWrite: false,
    }));
    sprite.position.y = 0.12;
    sprite.scale.set(0.22, 0.22, 1);
    group.add(sprite);
    scene.add(group);
    return { ringMat, sprite };
  });

  // Spinner: a thin bar on a centre post, spun by the ball.
  const spinner = new THREE.Group();
  spinner.position.set(WX(360), 0.1, WZ(690));
  const spinnerBar = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.05, 0.07),
    new THREE.MeshPhongMaterial({ color: 0xff7ad9, emissive: 0x3a0a28, shininess: 60 }),
  );
  spinner.add(spinnerBar);
  const spinnerPost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 0.2, 10),
    darkMat,
  );
  spinnerPost.position.y = -0.02;
  spinner.add(spinnerPost);
  scene.add(spinner);

  // The nest: a shallow bowl, a glowing rim, a SARANG label, and three
  // golden-egg lock lights above it.
  const saucer = new THREE.Group();
  saucer.position.set(WX(360), 0, WZ(560));
  const bowl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.26, 0.18, 0.12, 20),
    new THREE.MeshPhongMaterial({ color: 0x0d2b1e, emissive: 0x062015, shininess: 30 }),
  );
  bowl.position.y = 0.06;
  saucer.add(bowl);
  const rimMat = new THREE.MeshPhongMaterial({
    color: 0x57e389, emissive: 0x0a3d22, shininess: 60,
  });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.035, 8, 24), rimMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.12;
  saucer.add(rim);
  const label = new THREE.Sprite(new THREE.SpriteMaterial({
    map: makeTextTexture('SARANG', '#57e389', 34), transparent: true, depthWrite: false,
  }));
  label.position.y = 0.05;
  label.scale.set(0.55, 0.14, 1);
  saucer.add(label);
  scene.add(saucer);
  const lockLights = [0, 1, 2].map((i) => {
    const mat = new THREE.MeshPhongMaterial({
      color: 0xffd166, emissive: 0x8a6d2f, shininess: 80,
    });
    const egg = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), mat);
    egg.position.set(WX(360 - 24 + i * 24), 0.32, WZ(505));
    egg.scale.y = 1.3;
    scene.add(egg);
    return mat;
  });

  // Wing ramps: the same arc drawn twice, at two heights, so the wings
  // read as two separate elevated tracks. Left wing lower and pink-gold,
  // right wing higher and cyan-gold.
  const rampGroups = {};
  function addRamp(side, height, mouthColor) {
    const r = GEOMETRY.ramps[side];
    const group = new THREE.Group();
    const arcLen = Math.abs(r.to - r.from);
    const track = new THREE.Mesh(
      new THREE.TorusGeometry(GEOMETRY.ramps.radius * S, 0.075, 8, 48, arcLen),
      new THREE.MeshPhongMaterial({
        color: mouthColor, emissive: 0x8a6d2f, shininess: 70, transparent: true, opacity: 0.6,
      }),
    );
    track.rotation.x = Math.PI / 2;
    const inner = new THREE.Group();
    inner.add(track);
    // Torus arc starts at +X; rotate it around Y to the arc's start angle.
    inner.rotation.y = -r.from;
    inner.position.y = height;
    group.add(inner);
    // Mouth ring, glowing in the wing's colour.
    const mouthMat = new THREE.MeshPhongMaterial({
      color: mouthColor, emissive: 0x8a6d2f, shininess: 80,
    });
    const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.045, 8, 24), mouthMat);
    mouth.rotation.x = Math.PI / 2;
    mouth.position.set(WX(r.mouth.x), height, WZ(r.mouth.y));
    group.add(mouth);
    // Support posts under the track.
    const postMat = darkMat;
    for (let k = 0; k < 3; k++) {
      const a = r.from + ((r.to - r.from) * (k + 0.5)) / 3;
      const px = GEOMETRY.ramps.center.x + GEOMETRY.ramps.radius * Math.cos(a);
      const py = GEOMETRY.ramps.center.y + GEOMETRY.ramps.radius * Math.sin(a);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, height, 8), postMat);
      post.position.set(WX(px), height / 2, WZ(py));
      group.add(post);
    }
    group.position.set(WX(360), 0, WZ(330));
    scene.add(group);
    rampGroups[side] = { group, mouthMat };
  }
  addRamp('left', 0.55, 0xff7ad9);
  addRamp('right', 0.9, 0x6ee7ff);

  // Flippers: gold rounded boxes pivoting on their pins.
  function addFlipper(side) {
    const g = GEOMETRY.flippers[side];
    const group = new THREE.Group();
    group.position.set(WX(g.px), 0.1, WZ(g.py));
    const mat = new THREE.MeshPhongMaterial({
      color: 0xffd166, emissive: 0x8a6d2f, shininess: 80,
    });
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.12, 0.22), mat);
    bar.position.x = g.dir * 0.5;
    group.add(bar);
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.12, 12), mat);
    tip.position.x = g.dir * 1.0;
    group.add(tip);
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.2, 10), darkMat);
    group.add(pin);
    scene.add(group);
    return group;
  }
  const flipperMeshes = {
    left: addFlipper('left'),
    right: addFlipper('right'),
  };

  // Chrome ball, with a blob shadow on the table. The mesh is drawn
  // bigger than the physics ball (0.16 vs 0.11 world units) and carries
  // a gold glow, so it reads clearly at screenshot size on the dark
  // table instead of vanishing as a white speck.
  const ballMat = new THREE.MeshPhongMaterial({
    color: 0xffe9a8, emissive: 0x6b4d0f, shininess: 140, specular: 0xffffff,
  });
  const ballGeo = new THREE.SphereGeometry(0.16, 18, 14);
  const shadowGeo = new THREE.CircleGeometry(0.2, 16);
  const shadowMat = new THREE.MeshBasicMaterial({
    color: 0x000000, transparent: true, opacity: 0.45, depthWrite: false,
  });
  const ballPool = [];
  for (let i = 0; i < 5; i++) {
    const mesh = new THREE.Mesh(ballGeo, ballMat);
    mesh.visible = false;
    scene.add(mesh);
    const shadow = new THREE.Mesh(shadowGeo, shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.012;
    shadow.visible = false;
    scene.add(shadow);
    ballPool.push({ mesh, shadow });
  }
  // The ball held in the nest, shown while the saucer holds one.
  const heldBall = new THREE.Mesh(ballGeo, ballMat);
  heldBall.position.set(WX(360), 0.14, WZ(560));
  heldBall.visible = false;
  scene.add(heldBall);

  // Plunger: a handle over a coil spring at the bottom of the lane.
  const plunger = new THREE.Group();
  plunger.position.set(WX(660), 0, WZ(1010));
  const springMat = new THREE.MeshPhongMaterial({ color: 0x8a8f9e, shininess: 90 });
  for (let i = 0; i < 4; i++) {
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.02, 6, 14), springMat);
    coil.rotation.x = Math.PI / 2;
    coil.position.y = 0.05 + i * 0.05;
    plunger.add(coil);
  }
  const handle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.11, 0.22, 14),
    new THREE.MeshPhongMaterial({ color: 0xffd166, emissive: 0x8a6d2f, shininess: 70 }),
  );
  handle.position.y = 0.32;
  plunger.add(handle);
  scene.add(plunger);

  // Particles: one THREE.Points cloud, refilled from the effects data.
  const MAX_PARTICLES = 600;
  const pGeo = new THREE.BufferGeometry();
  const pPos = new Float32Array(MAX_PARTICLES * 3);
  const pCol = new Float32Array(MAX_PARTICLES * 3);
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
  const pMat = new THREE.PointsMaterial({
    size: 0.09, vertexColors: true, transparent: true, opacity: 0.95,
    depthWrite: false, sizeAttenuation: true,
  });
  const points = new THREE.Points(pGeo, pMat);
  points.frustumCulled = false;
  scene.add(points);
  const tmpColor = new THREE.Color();

  // -- per-frame update -------------------------------------------------

  function update(world, fx, dt) {
    // Balls: one mesh per ball in play, plus the held nest ball.
    let i = 0;
    for (const ball of world.balls) {
      if (i >= ballPool.length) break;
      const slot = ballPool[i];
      i += 1;
      slot.mesh.visible = true;
      slot.shadow.visible = true;
      let y = 0.11;
      if (ball.state === 'riding') {
        y = (ball.rampSide === 'left' ? 0.55 : 0.9) + 0.12;
      }
      slot.mesh.position.set(WX(ball.x), y, WZ(ball.y));
      slot.shadow.position.set(WX(ball.x), 0.012, WZ(ball.y));
      const h = Math.max(0.1, 1 - (y - 0.11) * 0.35);
      slot.shadow.scale.set(h, h, 1);
    }
    for (; i < ballPool.length; i++) {
      ballPool[i].mesh.visible = false;
      ballPool[i].shadow.visible = false;
    }
    heldBall.visible = !!world.saucerHeldKind;

    // Flippers follow the world's angles.
    flipperMeshes.left.rotation.y = world.flippers.left.angle;
    flipperMeshes.right.rotation.y = -world.flippers.right.angle;

    // Bumpers flash on a hit and glow when lit; golden bumpers glow all.
    world.bumpers.forEach((b, idx) => {
      const bm = bumpers[idx];
      const gold = world.goldenBumperTimer > 0;
      bm.orbMat.emissiveIntensity = gold ? 3 : b.lit ? 2.2 : 1 + b.flash * 2;
      bm.orbMat.emissive.setHex(gold ? 0xffd166 : b.lit ? 0xffd166 : 0x8a6d2f);
      bm.starMat.opacity = b.lit || gold ? 1 : 0;
    });

    // Targets sink when knocked down.
    GEOMETRY.dropTargets.forEach((t, idx) => {
      targetMeshes[idx].position.y = world.jaya[idx] ? 0.05 : 0.17;
    });
    GEOMETRY.standups.forEach((t, idx) => {
      targetMeshes[4 + idx].position.y = world.gar[idx] ? 0.05 : 0.17;
    });

    // Rollover rings glow when lit.
    world.rollovers.forEach((lit, idx) => {
      const rm = rolloverMeshes[idx];
      rm.ringMat.emissive.setHex(lit ? 0x6ee7ff : 0x0a2a33);
      rm.ringMat.emissiveIntensity = lit ? 2 : 1;
    });

    // Spinner turns with the ball's passage.
    spinner.rotation.y = world.spinnerAngle;

    // Nest: rim glows when lit for a lock; eggs light one by one.
    rimMat.emissive.setHex(world.saucerLit ? 0x57e389 : 0x0a3d22);
    rimMat.emissiveIntensity = world.saucerLit ? 2 : 1;
    lockLights.forEach((mat, idx) => {
      const lit = idx < world.locks;
      mat.emissive.setHex(lit ? 0xffd166 : 0x8a6d2f);
      mat.emissiveIntensity = lit ? 2.5 : 0.6;
    });

    // Wing ramps: the lit left wing pulses; golden wings glow gold.
    const sayap = world.sayapTimer > 0;
    rampGroups.left.mouthMat.emissive.setHex(
      sayap ? 0xffd166 : world.rampLitLeft ? 0xff7ad9 : 0x8a6d2f,
    );
    rampGroups.left.mouthMat.emissiveIntensity =
      sayap || world.rampLitLeft ? 2.2 + Math.sin(world.time * 6) * 0.5 : 0.8;
    rampGroups.right.mouthMat.emissive.setHex(sayap ? 0xffd166 : 0x0a2a33);
    rampGroups.right.mouthMat.emissiveIntensity = sayap ? 2.2 : 0.8;

    // Plunger handle dips with the charge.
    handle.position.y = 0.32 - world.plunger.charge * 0.14;

    // Particles from the effects data.
    const parts = fx.particles;
    for (let k = 0; k < MAX_PARTICLES; k++) {
      if (k < parts.length) {
        const p = parts[k];
        pPos[k * 3] = WX(p.x);
        pPos[k * 3 + 1] = 0.25 + (1080 - p.y) * 0.0004;
        pPos[k * 3 + 2] = WZ(p.y);
        const fade = Math.max(0, p.life / p.maxLife);
        tmpColor.set(p.color).multiplyScalar(0.25 + 0.75 * fade);
        pCol[k * 3] = tmpColor.r;
        pCol[k * 3 + 1] = tmpColor.g;
        pCol[k * 3 + 2] = tmpColor.b;
      } else {
        pPos[k * 3 + 1] = -10;
      }
    }
    pGeo.attributes.position.needsUpdate = true;
    pGeo.attributes.color.needsUpdate = true;

    // Camera sway follows the ball; jackpots shake it.
    let bx = 0;
    let bz = 0;
    if (world.balls.length > 0) {
      const b = world.balls[0];
      bx = WX(b.x) * 0.25;
      bz = WZ(b.y) * 0.08;
    }
    const sh = fx.shake;
    const shx = (Math.random() - 0.5) * sh * 0.22;
    const shy = (Math.random() - 0.5) * sh * 0.16;
    camera.position.set(CAM_HOME.x + bx + shx, CAM_HOME.y + shy, CAM_HOME.z + bz);
    camera.lookAt(CAM_LOOK.x + shx * 0.5, CAM_LOOK.y + shy * 0.5, CAM_LOOK.z);

    renderer.render(scene, camera);
  }

  function renderOnce(world, fx) {
    update(world, fx, 0);
  }

  return { update, renderOnce, renderer, scene, camera };
}
